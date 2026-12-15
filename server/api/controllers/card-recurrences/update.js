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
  LIST_NOT_FOUND: {
    listNotFound: 'List not found',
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
    listNotFound: {
      responseType: 'notFound',
    },
    invalidRule: {
      responseType: 'unprocessableEntity',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    const { card, board } = await sails.helpers.cardRecurrences.getContext
      .with({
        cardId: inputs.cardId,
        userId: currentUser.id,
      })
      .intercept('cardNotFound', () => Errors.CARD_NOT_FOUND)
      .intercept('notEnoughRights', () => Errors.NOT_ENOUGH_RIGHTS);

    const existing = await CardRecurrence.qm.getOneByCardId(card.id);
    const now = new Date();
    const { defaultTimezone } = sails.config.custom;

    const targetListId =
      inputs.targetListId !== undefined ? inputs.targetListId : existing && existing.targetListId;

    if (!targetListId) {
      throw { invalidRule: 'Target list is required' };
    }

    const targetList = await List.qm.getOneById(targetListId, {
      boardId: board.id,
    });

    if (!targetList || !sails.helpers.lists.isKanban(targetList)) {
      throw Errors.LIST_NOT_FOUND;
    }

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

    const nextRunAt = Recurrence.getNextRunAt(normalized, now);

    const values = {
      ...normalized,
      nextRunAt: nextRunAt ? nextRunAt.toISOString() : null,
      cardId: card.id,
      targetListId: targetList.id,
      creatorUserId: existing ? existing.creatorUserId : currentUser.id,
    };

    let recurrence;
    if (existing) {
      recurrence = await CardRecurrence.qm.updateOne(existing.id, values);
    } else {
      recurrence = await CardRecurrence.qm.createOne(values);
    }

    sails.sockets.broadcast(
      `board:${card.boardId}`,
      'cardUpdate',
      {
        item: {
          id: card.id,
          isRecurrenceTemplate: true,
        },
      },
      this.req,
    );

    return {
      item: recurrence,
      defaultTimezone,
    };
  },
};
