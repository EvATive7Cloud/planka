/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

module.exports = {
  inputs: {
    code: {
      type: 'string',
      required: true,
    },
    nonce: {
      type: 'string',
      required: true,
    },
  },

  exits: {
    invalidOidcConfiguration: {},
    invalidCodeOrNonce: {},
    invalidUserinfoConfiguration: {},
    missingValues: {},
    emailAlreadyInUse: {},
    usernameAlreadyInUse: {},
    activeLimitReached: {},
  },

  async fn(inputs) {
    const client = await sails.hooks.oidc.getClient();

    if (!client) {
      throw 'invalidOidcConfiguration';
    }

    let tokenSet;
    try {
      if (sails.config.custom.oidcUseOauthCallback) {
        tokenSet = await client.oauthCallback(
          sails.config.custom.oidcRedirectUri,
          {
            iss: sails.config.custom.oidcIssuer,
            code: inputs.code,
          },
          {
            nonce: inputs.nonce,
          },
        );
      } else {
        tokenSet = await client.callback(
          sails.config.custom.oidcRedirectUri,
          {
            iss: sails.config.custom.oidcIssuer,
            code: inputs.code,
          },
          {
            nonce: inputs.nonce,
          },
        );
      }
    } catch (error) {
      sails.log.warn(`Error while exchanging OIDC code: ${error}`);
      throw 'invalidCodeOrNonce';
    }

    let claims;
    if (sails.config.custom.oidcClaimsSource === 'id_token') {
      claims = tokenSet.claims();
    } else {
      try {
        claims = await client.userinfo(tokenSet);
      } catch (error) {
        let errorText;
        if (
          error instanceof SyntaxError &&
          error.message.includes('Unexpected token e in JSON at position 0')
        ) {
          errorText = 'response is signed';
        } else {
          errorText = error.toString();
        }

        sails.log.warn(`Error while fetching OIDC userinfo: ${errorText}`);
        throw 'invalidUserinfoConfiguration';
      }
    }

    const email = _.get(claims, sails.config.custom.oidcEmailAttribute);
    // Identity providers may omit the display name when first and last names are empty.
    const name =
      _.get(claims, sails.config.custom.oidcNameAttribute) ||
      _.get(claims, sails.config.custom.oidcUsernameAttribute) ||
      email;

    // Linking a local account requires a verified address from the configured issuer.
    if (!claims.sub || claims.email_verified !== true || !_.isString(email) || !email || !name) {
      throw 'missingValues';
    }

    let role = User.Roles.BOARD_USER;
    if (!sails.config.custom.oidcIgnoreRoles) {
      const claimsRoles = _.get(claims, sails.config.custom.oidcRolesAttribute);

      if (Array.isArray(claimsRoles)) {
        // Use a Set here to avoid quadratic time complexity
        const claimsRolesSet = new Set(claimsRoles);

        const foundRole = [User.Roles.ADMIN, User.Roles.PROJECT_OWNER, User.Roles.BOARD_USER].find(
          (roleItem) => {
            const configRoles = sails.config.custom[`oidc${_.upperFirst(roleItem)}Roles`];

            if (configRoles.includes('*')) {
              return true;
            }

            return configRoles.some((configRole) => claimsRolesSet.has(configRole));
          },
        );

        if (foundRole) {
          role = foundRole;
        }
      }
    }

    const values = {
      email,
      role,
      name,
      isSsoUser: true,
    };
    if (!sails.config.custom.oidcIgnoreUsername) {
      values.username = _.get(claims, sails.config.custom.oidcUsernameAttribute);
    }

    const link = await IdentityProviderUser.qm.getOneByIssuerAndSub(
      sails.config.custom.oidcIssuer,
      claims.sub,
    );

    let user = link ? await User.qm.getOneById(link.userId) : await User.qm.getOneByEmail(email);

    if (link && (!user || !user.isSsoUser)) {
      throw 'invalidCodeOrNonce';
    }

    if (user) {
      if (user.isDeactivated) {
        throw 'invalidCodeOrNonce';
      }

      // Re-check the email on every login for local accounts. Never take over
      // management of their credentials, name or permissions from the IdP.
      if (!user.isSsoUser) {
        return user;
      }

      const changes = _.omitBy(values, (value, key) => value === user[key]);
      if (sails.config.custom.oidcIgnoreRoles) {
        delete changes.role;
      }
      if (!_.isEmpty(changes)) {
        user = await sails.helpers.users.updateOne
          .with({ record: user, values: changes, actorUser: User.OIDC })
          .intercept('emailAlreadyInUse', 'emailAlreadyInUse')
          .intercept('usernameAlreadyInUse', 'usernameAlreadyInUse')
          .intercept('activeLimitReached', 'activeLimitReached');
      }
    } else {
      user = await sails.helpers.users.createOne
        .with({ values, actorUser: User.OIDC })
        .intercept('emailAlreadyInUse', 'emailAlreadyInUse')
        .intercept('usernameAlreadyInUse', 'usernameAlreadyInUse')
        .intercept('activeLimitReached', 'activeLimitReached');
    }

    if (!link) {
      await IdentityProviderUser.qm.createOne({
        userId: user.id,
        issuer: sails.config.custom.oidcIssuer,
        sub: claims.sub,
      });
    }

    return user;
  },
};
