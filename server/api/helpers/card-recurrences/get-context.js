/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

module.exports = {
  inputs: {
    cardId: {
      type: 'string',
      required: true,
    },
    userId: {
      type: 'string',
      required: true,
    },
  },

  exits: {
    cardNotFound: {},
    notEnoughRights: {},
  },

  async fn(inputs) {
    let pathToProject;
    try {
      pathToProject = await sails.helpers.cards.getPathToProjectById(inputs.cardId);
    } catch (error) {
      throw 'cardNotFound';
    }

    const { card, list, board, project } = pathToProject;

    const boardMembership = await BoardMembership.qm.getOneByBoardIdAndUserId(
      board.id,
      inputs.userId,
    );

    if (!boardMembership) {
      throw 'cardNotFound';
    }

    if (boardMembership.role !== BoardMembership.Roles.EDITOR) {
      throw 'notEnoughRights';
    }

    return {
      card,
      list,
      board,
      project,
      boardMembership,
    };
  },
};
