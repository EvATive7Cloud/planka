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

    const isBoardLabelGroup = !!inputs.record.boardId;

    const broadcastLabelGroupUpdate = async (data, request) => {
      if (isBoardLabelGroup) {
        sails.sockets.broadcast(
          `board:${inputs.record.boardId}`,
          'labelGroupUpdate',
          data,
          request,
        );
      } else {
        await sails.helpers.utils.broadcastToProject.with({
          project: inputs.project,
          event: 'labelGroupUpdate',
          data,
          request,
        });
      }
    };

    if (!_.isUndefined(values.position)) {
      const labelGroups = isBoardLabelGroup
        ? await LabelGroup.qm.getByBoardId(inputs.record.boardId, {
            exceptIdOrIds: inputs.record.id,
          })
        : await LabelGroup.qm.getByProjectId(inputs.record.projectId, {
            exceptIdOrIds: inputs.record.id,
          });

      const { position, repositions } = sails.helpers.utils.insertToPositionables(
        values.position,
        labelGroups,
      );

      values.position = position;

      // eslint-disable-next-line no-restricted-syntax
      for (const reposition of repositions) {
        // eslint-disable-next-line no-await-in-loop
        await LabelGroup.qm.updateOne(
          {
            id: reposition.record.id,
            ...(isBoardLabelGroup
              ? { boardId: reposition.record.boardId }
              : { projectId: reposition.record.projectId }),
          },
          {
            position: reposition.position,
          },
        );

        // eslint-disable-next-line no-await-in-loop
        await broadcastLabelGroupUpdate({
          item: {
            id: reposition.record.id,
            position: reposition.position,
          },
        });
      }
    }

    const labelGroup = await LabelGroup.qm.updateOne(inputs.record.id, values);

    if (labelGroup) {
      await broadcastLabelGroupUpdate(
        {
          item: labelGroup,
        },
        inputs.request,
      );
    }

    return labelGroup;
  },
};
