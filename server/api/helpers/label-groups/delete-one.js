/*!
 * Copyright (c) 2026 PLANKA Software GmbH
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
    const labels = await Label.find({ groupId: inputs.record.id });
    const labelIds = sails.helpers.utils.mapRecords(labels);

    if (labelIds.length > 0) {
      await Label.update({ id: labelIds }).set({ groupId: null });
    }

    const isBoardLabelGroup = !!inputs.record.boardId;

    // eslint-disable-next-line no-restricted-syntax
    for (const label of labels) {
      const updatedLabel = {
        ...label,
        groupId: null,
      };

      if (isBoardLabelGroup) {
        sails.sockets.broadcast(`board:${inputs.record.boardId}`, 'labelUpdate', {
          item: updatedLabel,
        });
      } else {
        // eslint-disable-next-line no-await-in-loop
        await sails.helpers.utils.broadcastToProject.with({
          project: inputs.project,
          event: 'labelUpdate',
          data: {
            item: updatedLabel,
          },
        });
      }
    }

    const labelGroup = await LabelGroup.qm.deleteOne(inputs.record.id);

    if (labelGroup) {
      const broadcastData = {
        item: labelGroup,
      };

      if (isBoardLabelGroup) {
        sails.sockets.broadcast(
          `board:${labelGroup.boardId}`,
          'labelGroupDelete',
          broadcastData,
          inputs.request,
        );
      } else {
        await sails.helpers.utils.broadcastToProject.with({
          project: inputs.project,
          event: 'labelGroupDelete',
          data: broadcastData,
          request: inputs.request,
        });
      }
    }

    return labelGroup;
  },
};
