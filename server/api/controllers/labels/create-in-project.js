/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * @swagger
 * /projects/{projectId}/labels:
 *   post:
 *     summary: Create project-level label
 *     description: Creates a label available on every board of the project. Requires project manager permissions.
 *     tags:
 *       - Labels
 *     operationId: createProjectLabel
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         description: ID of the project to create the label in
 *         schema:
 *           type: string
 *           example: "1357158568008091264"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - color
 *             properties:
 *               position:
 *                 type: number
 *                 minimum: 0
 *                 description: Position of the label within the project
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
 *                 description: ID of the project label group the label belongs to
 *                 example: "1357158568008091266"
 *     responses:
 *       200:
 *         description: Label created successfully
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
  PROJECT_NOT_FOUND: {
    projectNotFound: 'Project not found',
  },
  LABEL_GROUP_NOT_FOUND: {
    labelGroupNotFound: 'Label group not found',
  },
};

module.exports = {
  inputs: {
    projectId: {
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
      required: true,
    },
    groupId: {
      ...idInput,
      allowNull: true,
    },
  },

  exits: {
    projectNotFound: {
      responseType: 'notFound',
    },
    labelGroupNotFound: {
      responseType: 'notFound',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    const project = await Project.qm.getOneById(inputs.projectId);

    if (!project) {
      throw Errors.PROJECT_NOT_FOUND;
    }

    const isProjectManager = await sails.helpers.users.isProjectManager(currentUser.id, project.id);

    if (!isProjectManager) {
      throw Errors.PROJECT_NOT_FOUND; // Forbidden
    }

    if (inputs.groupId) {
      const labelGroup = await LabelGroup.qm.getOneById(inputs.groupId, {
        projectId: project.id,
      });

      if (!labelGroup) {
        throw Errors.LABEL_GROUP_NOT_FOUND;
      }
    }

    const values = _.pick(inputs, ['position', 'name', 'color', 'groupId']);

    const label = await sails.helpers.labels.createOne.with({
      project,
      values: {
        ...values,
        project,
      },
      actorUser: currentUser,
      request: this.req,
    });

    return {
      item: label,
    };
  },
};
