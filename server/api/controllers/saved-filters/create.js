/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * @swagger
 * /boards/{boardId}/saved-filters:
 *   post:
 *     summary: Create saved filter
 *     description: Creates a saved filter for the current user on a board.
 *     tags:
 *       - Saved Filters
 *     operationId: createSavedFilter
 *     parameters:
 *       - name: boardId
 *         in: path
 *         required: true
 *         description: ID of the board
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - criteria
 *             properties:
 *               name:
 *                 type: string
 *                 maxLength: 128
 *               criteria:
 *                 type: object
 *               position:
 *                 type: number
 *                 minimum: 0
 *     responses:
 *       200:
 *         description: Saved filter created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required:
 *                 - item
 *               properties:
 *                 item:
 *                   $ref: '#/components/schemas/SavedFilter'
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */

const { idInput } = require('../../../utils/inputs');
const { isSavedFilterCriteria } = require('../../../utils/validators');

const Errors = {
  BOARD_NOT_FOUND: {
    boardNotFound: 'Board not found',
  },
};

const POSITION_GAP = 65536;

module.exports = {
  inputs: {
    boardId: {
      ...idInput,
      required: true,
    },
    name: {
      type: 'string',
      maxLength: 128,
      required: true,
      custom: (value) => typeof value === 'string' && value.trim().length > 0,
    },
    criteria: {
      type: 'json',
      required: true,
      custom: isSavedFilterCriteria,
    },
    position: {
      type: 'number',
      min: 0,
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

    const existing = await SavedFilter.qm.getByUserIdAndBoardId(currentUser.id, board.id);

    const lastPosition = existing.reduce(
      (maxPosition, savedFilter) => Math.max(maxPosition, savedFilter.position),
      0,
    );

    const savedFilter = await SavedFilter.qm.createOne({
      name: inputs.name.trim(),
      criteria: inputs.criteria,
      position: _.isUndefined(inputs.position) ? lastPosition + POSITION_GAP : inputs.position,
      userId: currentUser.id,
      boardId: board.id,
    });

    return {
      item: savedFilter,
    };
  },
};
