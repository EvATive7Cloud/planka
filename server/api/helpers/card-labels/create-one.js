/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

module.exports = {
  inputs: {
    values: {
      type: 'ref',
      required: true,
    },
    project: {
      type: 'ref',
      required: true,
    },
    board: {
      type: 'ref',
      required: true,
    },
    list: {
      type: 'ref',
      required: true,
    },
    actorUser: {
      type: 'ref',
      required: true,
    },
    request: {
      type: 'ref',
    },
  },

  exits: {
    labelAlreadyInCard: {},
  },

  async fn(inputs) {
    const { values } = inputs;

    let cardLabel;
    try {
      cardLabel = await CardLabel.qm.createOne({
        ...values,
        cardId: values.card.id,
        labelId: values.label.id,
      });
    } catch (error) {
      if (error.code === 'E_UNIQUE') {
        throw 'labelAlreadyInCard';
      }

      throw error;
    }

    sails.sockets.broadcast(
      `board:${inputs.board.id}`,
      'cardLabelCreate',
      {
        item: cardLabel,
      },
      inputs.request,
    );

    const webhooks = await Webhook.qm.getAll();

    sails.helpers.utils.sendWebhooks.with({
      webhooks,
      event: Webhook.Events.CARD_LABEL_CREATE,
      buildData: () => ({
        item: cardLabel,
        included: {
          projects: [inputs.project],
          boards: [inputs.board],
          labels: [values.label],
          lists: [inputs.list],
          cards: [values.card],
        },
      }),
      user: inputs.actorUser,
    });

    await sails.helpers.actions.createOne.with({
      webhooks,
      values: {
        card: values.card,
        type: Action.Types.ADD_LABEL_TO_CARD,
        data: {
          card: _.pick(values.card, ['name']),
          label: _.pick(values.label, ['id', 'name', 'color']),
        },
        user: inputs.actorUser,
      },
      project: inputs.project,
      board: inputs.board,
      list: inputs.list,
    });

    // Labels of an exclusive group are mutually exclusive on a card: adding one
    // removes the others from the same group, logging and broadcasting each
    // removal like an explicit unassign would.
    const removedCardLabels = [];

    if (values.label.groupId) {
      const labelGroup = await LabelGroup.qm.getOneById(values.label.groupId);

      if (labelGroup && labelGroup.isExclusive) {
        const cardLabels = await CardLabel.qm.getByCardId(values.card.id);
        const otherCardLabels = cardLabels.filter(
          (existingCardLabel) =>
            existingCardLabel.id !== cardLabel.id && existingCardLabel.labelId !== values.label.id,
        );
        const otherLabelIds = sails.helpers.utils.mapRecords(
          otherCardLabels,
          'labelId',
          true,
          true,
        );

        if (otherLabelIds.length > 0) {
          const otherLabels = await Label.qm.getByIds(otherLabelIds);
          const otherLabelById = _.keyBy(otherLabels, 'id');

          const conflictingCardLabels = otherCardLabels.filter(
            (existingCardLabel) =>
              otherLabelById[existingCardLabel.labelId] &&
              otherLabelById[existingCardLabel.labelId].groupId === values.label.groupId,
          );

          // eslint-disable-next-line no-restricted-syntax
          for (const conflictingCardLabel of conflictingCardLabels) {
            // eslint-disable-next-line no-await-in-loop
            const removedCardLabel = await sails.helpers.cardLabels.deleteOne.with({
              project: inputs.project,
              board: inputs.board,
              list: inputs.list,
              card: values.card,
              record: conflictingCardLabel,
              actorUser: inputs.actorUser,
              request: inputs.request,
            });

            if (removedCardLabel) {
              removedCardLabels.push(removedCardLabel);
            }
          }
        }
      }
    }

    return {
      cardLabel,
      removedCardLabels,
    };
  },
};
