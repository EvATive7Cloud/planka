/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const Recurrence = require('../../../utils/recurrence');
const { isDueDate } = require('../../../utils/validators');
const { idInput } = require('../../../utils/inputs');

const Errors = {
  NOT_ENOUGH_RIGHTS: {
    notEnoughRights: 'Not enough rights',
  },
  CARD_NOT_FOUND: {
    cardNotFound: 'Card not found',
  },
  INVALID_RULE: {
    invalidRule: 'Invalid recurrence rule',
  },
};

module.exports = {
  inputs: {
    cardId: {
      ...idInput,
      required: true,
    },
    frequency: {
      type: 'string',
      isIn: Recurrence.FREQUENCY_VALUES,
    },
    interval: {
      type: 'number',
      min: 1,
      max: 999,
    },
    weekdays: {
      type: 'json',
    },
    dayOfMonth: {
      type: 'number',
      min: -1,
      max: 31,
    },
    month: {
      type: 'number',
      min: 1,
      max: 12,
    },
    timeOfDay: {
      type: 'string',
      maxLength: 5,
    },
    timezone: {
      type: 'string',
      maxLength: 64,
    },
    targetListId: idInput,
    leadDays: {
      type: 'number',
      min: 0,
      max: 365,
    },
    isEnabled: {
      type: 'boolean',
    },
    startAt: {
      type: 'string',
      custom: isDueDate,
    },
  },

  exits: {
    notEnoughRights: {
      responseType: 'forbidden',
    },
    cardNotFound: {
      responseType: 'notFound',
    },
    invalidRule: {
      responseType: 'unprocessableEntity',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    const { card } = await sails.helpers.cardRecurrences.getContext
      .with({
        cardId: inputs.cardId,
        userId: currentUser.id,
      })
      .intercept('cardNotFound', () => Errors.CARD_NOT_FOUND)
      .intercept('notEnoughRights', () => Errors.NOT_ENOUGH_RIGHTS);

    const existing = await CardRecurrence.qm.getOneByCardId(card.id);
    const now = new Date();
    const { defaultTimezone } = sails.config.custom;

    let normalized;
    try {
      normalized = Recurrence.buildRule({
        values: _.omit(inputs, ['cardId']),
        existing,
        now,
        defaultTimezone,
      });
    } catch (error) {
      if (error instanceof Recurrence.RecurrenceRuleError) {
        throw { invalidRule: error.message };
      }

      throw error;
    }

    return {
      items: Recurrence.getPreview(normalized, now, 3),
      defaultTimezone,
    };
  },
};
