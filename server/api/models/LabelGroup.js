/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * LabelGroup.js
 *
 * @description :: A model definition represents a database table/collection.
 * @docs        :: https://sailsjs.com/docs/concepts/models-and-orm/models
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     LabelGroup:
 *       type: object
 *       required:
 *         - id
 *         - position
 *         - name
 *         - isExclusive
 *         - createdAt
 *         - updatedAt
 *       properties:
 *         id:
 *           type: string
 *           description: Unique identifier for the label group
 *           example: "1357158568008091264"
 *         boardId:
 *           type: string
 *           nullable: true
 *           description: ID of the board the label group belongs to
 *           example: "1357158568008091265"
 *         projectId:
 *           type: string
 *           nullable: true
 *           description: ID of the project the label group belongs to
 *           example: "1357158568008091266"
 *         position:
 *           type: number
 *           description: Position of the label group within the board or project
 *           example: 65536
 *         name:
 *           type: string
 *           description: Name/title of the label group
 *           example: Priority
 *         isExclusive:
 *           type: boolean
 *           description: Whether only one label of the group can be assigned to a card
 *           example: false
 *         createdAt:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           description: When the label group was created
 *           example: 2024-01-01T00:00:00.000Z
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           description: When the label group was last updated
 *           example: 2024-01-01T00:00:00.000Z
 */

module.exports = {
  attributes: {
    position: {
      type: 'number',
      required: true,
    },
    name: {
      type: 'string',
      required: true,
      isNotEmptyString: true,
    },
    isExclusive: {
      type: 'boolean',
      defaultsTo: false,
      columnName: 'is_exclusive',
    },

    boardId: {
      model: 'Board',
      columnName: 'board_id',
    },
    projectId: {
      model: 'Project',
      columnName: 'project_id',
    },
    labels: {
      collection: 'Label',
      via: 'groupId',
    },
  },

  tableName: 'label_group',
};
