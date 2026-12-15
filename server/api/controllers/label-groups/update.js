/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * @swagger
 * /label-groups/{id}:
 *   patch:
 *     summary: Update label group
 *     description: Updates a label group. Requires board editor permissions for board groups and project manager permissions for project groups.
 *     tags:
 *       - Label Groups
 *     operationId: updateLabelGroup
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the label group to update
 *         schema:
 *           type: string
 *           example: "1357158568008091264"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               position:
 *                 type: number
 *                 minimum: 0
 *                 description: Position of the label group within the board or project
 *                 example: 65536
 *               name:
 *                 type: string
 *                 maxLength: 128
 *                 description: Name/title of the label group
 *                 example: Priority
 *               isExclusive:
 *                 type: boolean
 *                 description: Whether only one label of the group can be assigned to a card
 *                 example: true
 *     responses:
 *       200:
 *         description: Label group updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required:
 *                 - item
 *               properties:
 *                 item:
 *                   $ref: '#/components/schemas/LabelGroup'
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */

const { idInput } = require('../../../utils/inputs');

const Errors = {
  NOT_ENOUGH_RIGHTS: {
    notEnoughRights: 'Not enough rights',
  },
  LABEL_GROUP_NOT_FOUND: {
    labelGroupNotFound: 'Label group not found',
  },
};

module.exports = {
  inputs: {
    id: {
      ...idInput,
      required: true,
    },
    position: {
      type: 'number',
      min: 0,
    },
    name: {
      type: 'string',
      isNotEmptyString: true,
      maxLength: 128,
    },
    isExclusive: {
      type: 'boolean',
    },
  },

  exits: {
    notEnoughRights: {
      responseType: 'forbidden',
    },
    labelGroupNotFound: {
      responseType: 'notFound',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    const pathToProject = await sails.helpers.labelGroups
      .getPathToProjectById(inputs.id)
      .intercept('pathNotFound', () => Errors.LABEL_GROUP_NOT_FOUND);

    let { labelGroup } = pathToProject;
    const { project, board } = pathToProject;

    if (board) {
      const boardMembership = await BoardMembership.qm.getOneByBoardIdAndUserId(
        board.id,
        currentUser.id,
      );

      if (!boardMembership) {
        throw Errors.LABEL_GROUP_NOT_FOUND; // Forbidden
      }

      if (boardMembership.role !== BoardMembership.Roles.EDITOR) {
        throw Errors.NOT_ENOUGH_RIGHTS;
      }
    } else {
      const isProjectManager = await sails.helpers.users.isProjectManager(
        currentUser.id,
        project.id,
      );

      if (!isProjectManager) {
        throw Errors.LABEL_GROUP_NOT_FOUND; // Forbidden
      }
    }

    const values = _.pick(inputs, ['position', 'name', 'isExclusive']);

    labelGroup = await sails.helpers.labelGroups.updateOne.with({
      values,
      project,
      board,
      record: labelGroup,
      actorUser: currentUser,
      request: this.req,
    });

    if (!labelGroup) {
      throw Errors.LABEL_GROUP_NOT_FOUND;
    }

    return {
      item: labelGroup,
    };
  },
};
