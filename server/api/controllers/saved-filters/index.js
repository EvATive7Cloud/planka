/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * @swagger
 * /boards/{boardId}/saved-filters:
 *   get:
 *     summary: Get saved filters
 *     description: Retrieves the current user's saved filters for a board.
 *     tags:
 *       - Saved Filters
 *     operationId: getSavedFilters
 *     parameters:
 *       - name: boardId
 *         in: path
 *         required: true
 *         description: ID of the board
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Saved filters retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required:
 *                 - items
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/SavedFilter'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */

const { idInput } = require('../../../utils/inputs');

const Errors = {
  BOARD_NOT_FOUND: {
    boardNotFound: 'Board not found',
  },
};

module.exports = {
  inputs: {
    boardId: {
      ...idInput,
      required: true,
    },
  },

  exits: {
    boardNotFound: {
      responseType: 'notFound',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    const { board } = await sails.helpers.savedFilters.getBoardById
      .with({
        id: inputs.boardId,
        user: currentUser,
      })
      .intercept('boardNotFound', () => Errors.BOARD_NOT_FOUND);

    const savedFilters = await SavedFilter.qm.getByUserIdAndBoardId(currentUser.id, board.id);

    return {
      items: savedFilters,
    };
  },
};
