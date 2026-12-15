/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

module.exports = {
  inputs: {
    now: {
      type: 'ref',
    },
  },

  async fn(inputs) {
    const now = inputs.now ? new Date(inputs.now) : new Date();

    return sails.getDatastore().transaction(async (db) => {
      const rules = await CardRecurrence.qm.getDueForUpdate(db, now);
      const generated = [];

      for (let i = 0; i < rules.length; i += 1) {
        // eslint-disable-next-line no-await-in-loop
        const result = await sails.helpers.cardRecurrences.generateOne.with({
          rule: rules[i],
          now,
          db,
        });

        generated.push(result);
      }

      return {
        processed: rules.length,
        generated,
      };
    });
  },
};
