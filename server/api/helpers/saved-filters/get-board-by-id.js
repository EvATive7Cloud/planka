/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

module.exports = {
  inputs: {
    id: {
      type: 'string',
      required: true,
    },
    user: {
      type: 'ref',
      required: true,
    },
  },

  exits: {
    boardNotFound: {},
  },

  async fn(inputs) {
    const board = await Board.qm.getOneById(inputs.id);

    if (!board) {
      throw 'boardNotFound';
    }

    const project = await Project.qm.getOneById(board.projectId);

    if (!project) {
      throw 'boardNotFound';
    }

    if (inputs.user.role !== User.Roles.ADMIN || project.ownerProjectManagerId) {
      const isProjectManager = await sails.helpers.users.isProjectManager(
        inputs.user.id,
        project.id,
      );

      if (!isProjectManager) {
        const boardMembership = await BoardMembership.qm.getOneByBoardIdAndUserId(
          board.id,
          inputs.user.id,
        );

        if (!boardMembership) {
          throw 'boardNotFound';
        }
      }
    }

    return {
      board,
      project,
    };
  },
};
