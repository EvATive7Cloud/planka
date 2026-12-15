/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

module.exports = function defineRecurrenceHook(sails) {
  const processDue = async () => {
    try {
      await sails.helpers.cardRecurrences.processDue.with({
        now: new Date(),
      });
    } catch (error) {
      sails.log.error('Failed to process card recurrences', error);
    }
  };

  return {
    async initialize() {
      sails.log.info('Initializing custom hook (`recurrence`)');

      const interval = setInterval(processDue, 60 * 1000);

      if (interval.unref) {
        interval.unref();
      }
    },
  };
};
