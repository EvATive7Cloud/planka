/*!
 * Copyright (c) 2026 PLANKA Software GmbH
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
    request: {
      type: 'ref',
    },
  },

  async fn(inputs) {
    const { values } = inputs;

    const board = values.board || null;
    const project = values.project || null;

    const labelGroups = board
      ? await LabelGroup.qm.getByBoardId(board.id)
      : await LabelGroup.qm.getByProjectId(project.id);

    let position;
    let repositions = [];

    if (_.isUndefined(values.position)) {
      const lastLabelGroup = labelGroups[labelGroups.length - 1];
      position = lastLabelGroup ? lastLabelGroup.position + POSITION_GAP : POSITION_GAP;
    } else {
      ({ position, repositions } = sails.helpers.utils.insertToPositionables(
        values.position,
        labelGroups,
      ));
    }

    // eslint-disable-next-line no-restricted-syntax
    for (const reposition of repositions) {
      // eslint-disable-next-line no-await-in-loop
      await LabelGroup.qm.updateOne(
        {
          id: reposition.record.id,
          ...(board ? { boardId: board.id } : { projectId: project.id }),
        },
        {
          position: reposition.position,
        },
      );

      if (board) {
        sails.sockets.broadcast(`board:${board.id}`, 'labelGroupUpdate', {
          item: {
            id: reposition.record.id,
            position: reposition.position,
          },
        });
      } else {
        // eslint-disable-next-line no-await-in-loop
        await sails.helpers.utils.broadcastToProject.with({
          project,
          event: 'labelGroupUpdate',
          data: {
            item: {
              id: reposition.record.id,
              position: reposition.position,
            },
          },
        });
      }
    }

    const labelGroup = await LabelGroup.qm.createOne({
      ..._.omit(values, ['board', 'project']),
      position,
      boardId: board ? board.id : null,
      projectId: project ? project.id : null,
    });

    if (board) {
      sails.sockets.broadcast(
        `board:${labelGroup.boardId}`,
        'labelGroupCreate',
        {
          item: labelGroup,
        },
        inputs.request,
      );
    } else {
      await sails.helpers.utils.broadcastToProject.with({
        project,
        event: 'labelGroupCreate',
        data: {
          item: labelGroup,
        },
        request: inputs.request,
      });
    }

    return labelGroup;
  },
};
