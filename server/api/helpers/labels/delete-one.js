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
    await sails.helpers.labels.deleteRelated(inputs.record);

    const label = await Label.qm.deleteOne(inputs.record.id);

    if (label) {
      const broadcastData = {
        item: label,
      };

      if (label.boardId) {
        sails.sockets.broadcast(
          `board:${label.boardId}`,
          'labelDelete',
          broadcastData,
          inputs.request,
        );
      } else {
        await sails.helpers.utils.broadcastToProject.with({
          project: inputs.project,
          event: 'labelDelete',
          data: broadcastData,
          request: inputs.request,
        });
      }

      const webhooks = await Webhook.qm.getAll();

      sails.helpers.utils.sendWebhooks.with({
        webhooks,
        event: Webhook.Events.LABEL_DELETE,
        buildData: () => ({
          item: label,
          included: {
            projects: [inputs.project],
            ...(inputs.board ? { boards: [inputs.board] } : {}),
          },
        }),
        user: inputs.actorUser,
      });
    }

    return label;
  },
};
