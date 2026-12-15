/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const { idInput } = require('../../../utils/inputs');

const Errors = {
  NOT_ENOUGH_RIGHTS: {
    notEnoughRights: 'Not enough rights',
  },
  CARD_NOT_FOUND: {
    cardNotFound: 'Card not found',
  },
};

module.exports = {
  inputs: {
    cardId: {
      ...idInput,
      required: true,
    },
  },

  exits: {
    notEnoughRights: {
      responseType: 'forbidden',
    },
    cardNotFound: {
      responseType: 'notFound',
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

    const recurrence = await CardRecurrence.qm.getOneByCardId(card.id);

    if (recurrence) {
      await CardRecurrence.qm.deleteOne(recurrence.id);

      sails.sockets.broadcast(
        `board:${card.boardId}`,
        'cardUpdate',
        {
          item: {
            id: card.id,
            isRecurrenceTemplate: false,
          },
        },
        this.req,
      );
    }

    return {
      item: recurrence || null,
    };
  },
};
