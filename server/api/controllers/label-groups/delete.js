/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * @swagger
 * /label-groups/{id}:
 *   delete:
 *     summary: Delete label group
 *     description: Deletes a label group. Labels in the group are kept and become ungrouped. Requires board editor permissions for board groups and project manager permissions for project groups.
 *     tags:
 *       - Label Groups
 *     operationId: deleteLabelGroup
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the label group to delete
 *         schema:
 *           type: string
 *           example: "1357158568008091264"
 *     responses:
 *       200:
 *         description: Label group deleted successfully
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

    labelGroup = await sails.helpers.labelGroups.deleteOne.with({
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
