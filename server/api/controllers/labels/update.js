/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * @swagger
 * /labels/{id}:
 *   patch:
 *     summary: Update label
 *     description: Updates a label. Requires board editor permissions for board labels and project manager permissions for project-level labels.
 *     tags:
 *       - Labels
 *     operationId: updateLabel
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the label to update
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
 *                 description: Position of the label within the board or project
 *                 example: 65536
 *               name:
 *                 type: string
 *                 maxLength: 128
 *                 nullable: true
 *                 description: Name/title of the label
 *                 example: Bug
 *               color:
 *                 type: string
 *                 description: Color of the label
 *                 example: berry-red
 *               groupId:
 *                 type: string
 *                 nullable: true
 *                 description: ID of the label group the label belongs to
 *                 example: "1357158568008091266"
 *     responses:
 *       200:
 *         description: Label updated successfully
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
      allowNull: true,
    },
    color: {
      type: 'string',
      isIn: Label.COLORS,
    },
    groupId: {
      ...idInput,
      allowNull: true,
    },
  },

  exits: {
    notEnoughRights: {
      responseType: 'forbidden',
    },
    labelNotFound: {
      responseType: 'notFound',
    },
    labelGroupNotFound: {
      responseType: 'notFound',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    const pathToProject = await sails.helpers.labels
      .getPathToProjectById(inputs.id)
      .intercept('pathNotFound', () => Errors.LABEL_NOT_FOUND);

    let { label } = pathToProject;
    const { board, project } = pathToProject;

    if (board) {
      const boardMembership = await BoardMembership.qm.getOneByBoardIdAndUserId(
        board.id,
        currentUser.id,
      );

      if (!boardMembership) {
        throw Errors.LABEL_NOT_FOUND; // Forbidden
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
        throw Errors.LABEL_NOT_FOUND; // Forbidden
      }
    }

    if (!_.isUndefined(inputs.groupId) && !_.isNull(inputs.groupId)) {
      const labelGroup = await LabelGroup.qm.getOneById(inputs.groupId);

      const isAvailableGroup =
        labelGroup &&
        (labelGroup.projectId === project.id ||
          (!!label.boardId && !!labelGroup.boardId && labelGroup.boardId === label.boardId));

      if (!isAvailableGroup) {
        throw Errors.LABEL_GROUP_NOT_FOUND;
      }
    }

    const values = _.pick(inputs, ['position', 'name', 'color', 'groupId']);

    label = await sails.helpers.labels.updateOne.with({
      values,
      project,
      board,
      record: label,
      actorUser: currentUser,
      request: this.req,
    });

    if (!label) {
      throw Errors.LABEL_NOT_FOUND;
    }

    return {
      item: label,
    };
  },
};
