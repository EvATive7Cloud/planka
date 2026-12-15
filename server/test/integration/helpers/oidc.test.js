const { expect } = require('chai');

// Like the access-token integration tests, this suite uses PostgreSQL.
describe('OIDC account matching', () => {
  const email = `oidc-${Date.now()}@example.test`;
  const claims = { sub: email, email, email_verified: true, name: 'Remote' };
  let getClient;
  let user;

  before(async () => {
    user = await User.qm.createOne({
      email,
      name: 'Local',
      role: User.Roles.ADMIN,
    });
    getClient = sails.hooks.oidc.getClient;
    sails.hooks.oidc.getClient = async () => ({
      callback: async () => ({}),
      userinfo: async () => claims,
    });
  });

  after(async () => {
    sails.hooks.oidc.getClient = getClient;
    await User.destroy({ id: user.id });
  });

  const login = () => sails.helpers.users.getOrCreateOneWithOidc('code', 'nonce');

  it('preserves local credentials, profile and role on a verified email match', async () => {
    expect(await login()).to.include({
      id: user.id,
      name: 'Local',
      role: User.Roles.ADMIN,
      isSsoUser: false,
    });
  });

  it('matches when the identity provider omits the display name', async () => {
    delete claims.name;
    expect(await login()).to.include({ id: user.id, name: 'Local' });
    claims.name = 'Remote';
  });

  it('requires a verified email', async () => {
    claims.email_verified = false;
    expect(await login().tolerate('missingValues', () => null)).to.equal(null);
  });

  it('does not reactivate a disabled account', async () => {
    claims.email_verified = true;
    await User.updateOne(user.id).set({ isDeactivated: true });
    expect(await login().tolerate('invalidCodeOrNonce', () => null)).to.equal(null);
  });
});
