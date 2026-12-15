/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * @swagger
 * /saved-filters/{id}:
 *   patch:
 *     summary: Update saved filter
 *     description: Updates one of the current user's saved filters.
 *     tags:
 *       - Saved Filters
 *     operationId: updateSavedFilter
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the saved filter
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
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
 *         description: Saved filter updated successfully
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
  SAVED_FILTER_NOT_FOUND: {
    savedFilterNotFound: 'Saved filter not found',
  },
};

module.exports = {
  inputs: {
    id: {
      ...idInput,
      required: true,
    },
    name: {
      type: 'string',
      maxLength: 128,
      custom: (value) => typeof value === 'string' && value.trim().length > 0,
    },
    criteria: {
      type: 'json',
      custom: isSavedFilterCriteria,
    },
    position: {
      type: 'number',
      min: 0,
    },
  },

  exits: {
    savedFilterNotFound: {
      responseType: 'notFound',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    const savedFilter = await SavedFilter.qm.getOneByIdAndUserId(inputs.id, currentUser.id);

    if (!savedFilter) {
      throw Errors.SAVED_FILTER_NOT_FOUND;
    }

    const values = _.pick(inputs, ['criteria', 'position']);

    if (!_.isUndefined(inputs.name)) {
      values.name = inputs.name.trim();
    }

    const updatedSavedFilter = await SavedFilter.qm.updateOne(
      {
        id: savedFilter.id,
        userId: currentUser.id,
      },
      values,
    );

    if (!updatedSavedFilter) {
      throw Errors.SAVED_FILTER_NOT_FOUND;
    }

    return {
      item: updatedSavedFilter,
    };
  },
};
