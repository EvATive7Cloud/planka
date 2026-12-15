/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * @swagger
 * /labels/{id}/promote:
 *   post:
 *     summary: Promote a board label to a project-level label
 *     description: Moves a board label to the project so every board of the project can use it. Board labels of the same project with the same name and color are merged into it and card associations are moved over. Requires project manager permissions.
 *     tags:
 *       - Labels
 *     operationId: promoteLabel
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the board label to promote
 *         schema:
 *           type: string
 *           example: "1357158568008091264"
 *     responses:
 *       200:
 *         description: Label promoted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required:
 *                 - item
 *               properties:
 *                 item:
 *                   $ref: '#/components/schemas/Label'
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
  LABEL_NOT_FOUND: {
    labelNotFound: 'Label not found',
  },
  LABEL_ALREADY_IN_PROJECT: {
    labelAlreadyInProject: 'Label already belongs to the project',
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
    labelNotFound: {
      responseType: 'notFound',
    },
    labelAlreadyInProject: {
      responseType: 'unprocessableEntity',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    const pathToProject = await sails.helpers.labels
      .getPathToProjectById(inputs.id)
      .intercept('pathNotFound', () => Errors.LABEL_NOT_FOUND);

    const { label, project, board } = pathToProject;

    if (!board) {
      throw Errors.LABEL_ALREADY_IN_PROJECT;
    }

    const isProjectManager = await sails.helpers.users.isProjectManager(currentUser.id, project.id);

    if (!isProjectManager) {
      const boardMembership = await BoardMembership.qm.getOneByBoardIdAndUserId(
        board.id,
        currentUser.id,
      );

      if (!boardMembership) {
        throw Errors.LABEL_NOT_FOUND; // Forbidden
      }

      throw Errors.NOT_ENOUGH_RIGHTS;
    }

    const promotedLabel = await sails.helpers.labels.promoteOne.with({
      record: label,
      project,
      board,
      actorUser: currentUser,
      request: this.req,
    });

    return {
      item: promotedLabel,
    };
  },
};
