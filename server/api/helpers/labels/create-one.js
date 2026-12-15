/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const { POSITION_GAP } = require('../../../constants');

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
    actorUser: {
      type: 'ref',
      required: true,
    },
    webhooks: {
      type: 'ref',
    },
    request: {
      type: 'ref',
    },
  },

  async fn(inputs) {
    const { values } = inputs;

    const board = values.board || null;
    const project = values.project || null;

    const labels = board
      ? await Label.qm.getByBoardId(board.id)
      : await Label.qm.getByProjectId(project.id);

    let position;
    let repositions = [];

    if (_.isUndefined(values.position)) {
      const lastLabel = labels[labels.length - 1];
      position = lastLabel ? lastLabel.position + POSITION_GAP : POSITION_GAP;
    } else {
      ({ position, repositions } = sails.helpers.utils.insertToPositionables(
        values.position,
        labels,
      ));
    }

    // eslint-disable-next-line no-restricted-syntax
    for (const reposition of repositions) {
      // eslint-disable-next-line no-await-in-loop
      await Label.qm.updateOne(
        {
          id: reposition.record.id,
          ...(board ? { boardId: board.id } : { projectId: project.id }),
        },
        {
          position: reposition.position,
        },
      );

      if (board) {
        sails.sockets.broadcast(`board:${board.id}`, 'labelUpdate', {
          item: {
            id: reposition.record.id,
            position: reposition.position,
          },
        });
      } else {
        // eslint-disable-next-line no-await-in-loop
        await sails.helpers.utils.broadcastToProject.with({
          project,
          event: 'labelUpdate',
          data: {
            item: {
              id: reposition.record.id,
              position: reposition.position,
            },
          },
        });
      }

      // TODO: send webhooks
    }

    const label = await Label.qm.createOne({
      ..._.omit(values, ['board', 'project']),
      position,
      boardId: board ? board.id : null,
      projectId: project ? project.id : null,
    });

    const broadcastData = {
      item: label,
    };

    if (board) {
      sails.sockets.broadcast(
        `board:${label.boardId}`,
        'labelCreate',
        broadcastData,
        inputs.request,
      );
    } else {
      await sails.helpers.utils.broadcastToProject.with({
        project,
        event: 'labelCreate',
        data: broadcastData,
        request: inputs.request,
      });
    }

    const { webhooks = await Webhook.qm.getAll() } = inputs;

    sails.helpers.utils.sendWebhooks.with({
      webhooks,
      event: Webhook.Events.LABEL_CREATE,
      buildData: () => ({
        item: label,
        included: {
          projects: [inputs.project],
          ...(board ? { boards: [board] } : {}),
        },
      }),
      user: inputs.actorUser,
    });

    return label;
  },
};
