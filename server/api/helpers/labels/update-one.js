/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

module.exports = {
  inputs: {
    record: {
      type: 'ref',
      required: true,
    },
    values: {
      type: 'json',
      required: true,
    },
    project: {
      type: 'ref',
      required: true,
    },
    board: {
      type: 'ref',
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
    const { values } = inputs;

    const isBoardLabel = !!inputs.record.boardId;

    const broadcastLabelUpdate = async (data) => {
      if (isBoardLabel) {
        sails.sockets.broadcast(`board:${inputs.record.boardId}`, 'labelUpdate', data);
      } else {
        await sails.helpers.utils.broadcastToProject.with({
          project: inputs.project,
          event: 'labelUpdate',
          data,
        });
      }
    };

    if (!_.isUndefined(values.position)) {
      const labels = isBoardLabel
        ? await Label.qm.getByBoardId(inputs.record.boardId, {
            exceptIdOrIds: inputs.record.id,
          })
        : await Label.qm.getByProjectId(inputs.record.projectId, {
            exceptIdOrIds: inputs.record.id,
          });

      const { position, repositions } = sails.helpers.utils.insertToPositionables(
        values.position,
        labels,
      );

      values.position = position;

      // eslint-disable-next-line no-restricted-syntax
      for (const reposition of repositions) {
        // eslint-disable-next-line no-await-in-loop
        await Label.qm.updateOne(
          {
            id: reposition.record.id,
            ...(isBoardLabel
              ? { boardId: reposition.record.boardId }
              : { projectId: reposition.record.projectId }),
          },
          {
            position: reposition.position,
          },
        );

        // eslint-disable-next-line no-await-in-loop
        await broadcastLabelUpdate({
          item: {
            id: reposition.record.id,
            position: reposition.position,
          },
        });

        // TODO: send webhooks
      }
    }

    const label = await Label.qm.updateOne(inputs.record.id, values);

    if (label) {
      const broadcastData = {
        item: label,
      };

      if (isBoardLabel) {
        sails.sockets.broadcast(
          `board:${label.boardId}`,
          'labelUpdate',
          broadcastData,
          inputs.request,
        );
      } else {
        await sails.helpers.utils.broadcastToProject.with({
          project: inputs.project,
          event: 'labelUpdate',
          data: broadcastData,
          request: inputs.request,
        });
      }

      const webhooks = await Webhook.qm.getAll();

      sails.helpers.utils.sendWebhooks.with({
        webhooks,
        event: Webhook.Events.LABEL_UPDATE,
        buildData: () => ({
          item: label,
          included: {
            projects: [inputs.project],
            ...(inputs.board ? { boards: [inputs.board] } : {}),
          },
        }),
        buildPrevData: () => ({
          item: inputs.record,
        }),
        user: inputs.actorUser,
      });
    }

    return label;
  },
};
