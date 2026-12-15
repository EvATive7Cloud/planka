/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const { POSITION_GAP } = require('../../../constants');

const hasSameNameAndColor = (first, second) =>
  (first.name || null) === (second.name || null) && first.color === second.color;

module.exports = {
  inputs: {
    record: {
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
    actorUser: {
      type: 'ref',
      required: true,
    },
    request: {
      type: 'ref',
    },
  },

  async fn(inputs) {
    const { record, project } = inputs;

    const boards = await Board.qm.getByProjectId(project.id);
    const boardIds = sails.helpers.utils.mapRecords(boards);

    const broadcastToProject = async (event, data) => {
      await sails.helpers.utils.broadcastToProject.with({
        project,
        event,
        data,
      });
    };

    const broadcastLabelDelete = async (label) => {
      await broadcastToProject('labelDelete', { item: label });

      const webhooks = await Webhook.qm.getAll();

      sails.helpers.utils.sendWebhooks.with({
        webhooks,
        event: Webhook.Events.LABEL_DELETE,
        buildData: () => ({
          item: label,
          included: {
            projects: [project],
          },
        }),
        user: inputs.actorUser,
      });
    };

    const broadcastLabelUpdate = async (label) => {
      await broadcastToProject('labelUpdate', { item: label });

      const webhooks = await Webhook.qm.getAll();

      sails.helpers.utils.sendWebhooks.with({
        webhooks,
        event: Webhook.Events.LABEL_UPDATE,
        buildData: () => ({
          item: label,
          included: {
            projects: [project],
          },
        }),
        user: inputs.actorUser,
      });
    };

    const mergeInto = async (source, target) => {
      const sourceCardLabels = await CardLabel.qm.getByLabelId(source.id);
      const cardIds = sails.helpers.utils.mapRecords(sourceCardLabels, 'cardId', true, true);
      const cards = cardIds.length > 0 ? await Card.qm.getByIds(cardIds) : [];
      const cardById = _.keyBy(cards, 'id');

      // eslint-disable-next-line no-restricted-syntax
      for (const sourceCardLabel of sourceCardLabels) {
        const card = cardById[sourceCardLabel.cardId];

        if (!card) {
          // eslint-disable-next-line no-await-in-loop
          await CardLabel.qm.deleteOne(sourceCardLabel.id);
          continue; // eslint-disable-line no-continue
        }

        // eslint-disable-next-line no-await-in-loop
        const existingCardLabel = await CardLabel.qm.getOneByCardIdAndLabelId(
          sourceCardLabel.cardId,
          target.id,
        );

        if (existingCardLabel) {
          // eslint-disable-next-line no-await-in-loop
          await CardLabel.qm.deleteOne(sourceCardLabel.id);

          sails.sockets.broadcast(`board:${card.boardId}`, 'cardLabelDelete', {
            item: sourceCardLabel,
          });
        } else {
          // eslint-disable-next-line no-await-in-loop
          const updatedCardLabel = await CardLabel.qm.updateOne(sourceCardLabel.id, {
            labelId: target.id,
          });

          sails.sockets.broadcast(`board:${card.boardId}`, 'cardLabelDelete', {
            item: sourceCardLabel,
          });

          sails.sockets.broadcast(`board:${card.boardId}`, 'cardLabelCreate', {
            item: updatedCardLabel || {
              ...sourceCardLabel,
              labelId: target.id,
            },
          });
        }
      }

      await Label.qm.deleteOne(source.id);
      await broadcastLabelDelete(source);
    };

    const projectLabels = await Label.qm.getByProjectId(project.id);
    const existingProjectLabel = projectLabels.find((projectLabel) =>
      hasSameNameAndColor(projectLabel, record),
    );

    if (existingProjectLabel && existingProjectLabel.id !== record.id) {
      await mergeInto(record, existingProjectLabel);

      return existingProjectLabel;
    }

    let { groupId } = record;
    if (groupId) {
      const group = await LabelGroup.qm.getOneById(groupId);

      if (!group || group.projectId !== project.id) {
        groupId = null;
      }
    }

    const lastProjectLabel = projectLabels[projectLabels.length - 1];

    const target = await Label.qm.updateOne(record.id, {
      boardId: null,
      projectId: project.id,
      groupId,
      position: lastProjectLabel ? lastProjectLabel.position + POSITION_GAP : POSITION_GAP,
    });

    await broadcastLabelUpdate(target);

    if (boardIds.length > 0) {
      const boardLabels = await Label.qm.getByBoardIds(boardIds);
      const duplicateBoardLabels = boardLabels.filter(
        (boardLabel) =>
          boardLabel.id !== target.id &&
          !!boardLabel.boardId &&
          hasSameNameAndColor(boardLabel, target),
      );

      // eslint-disable-next-line no-restricted-syntax
      for (const duplicateBoardLabel of duplicateBoardLabels) {
        // eslint-disable-next-line no-await-in-loop
        await mergeInto(duplicateBoardLabel, target);
      }
    }

    return target;
  },
};
