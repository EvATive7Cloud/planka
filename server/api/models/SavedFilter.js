/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * SavedFilter.js
 *
 * @description :: A model definition represents a database table/collection.
 * @docs        :: https://sailsjs.com/docs/concepts/models-and-orm/models
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     SavedFilter:
 *       type: object
 *       required:
 *         - id
 *         - userId
 *         - boardId
 *         - name
 *         - criteria
 *         - position
 *         - createdAt
 *         - updatedAt
 *       properties:
 *         id:
 *           type: string
 *           description: Unique identifier for the saved filter
 *           example: "1357158568008091264"
 *         userId:
 *           type: string
 *           description: ID of the user who owns the saved filter
 *           example: "1357158568008091265"
 *         boardId:
 *           type: string
 *           description: ID of the board the saved filter belongs to
 *           example: "1357158568008091266"
 *         name:
 *           type: string
 *           description: Name of the saved filter
 *           example: My cards
 *         criteria:
 *           type: object
 *           description: Filter criteria
 *           example: { userIds: ["1357158568008091265"], dueFilter: "overdue" }
 *         position:
 *           type: number
 *           description: Position of the saved filter within the user's board filters
 *           example: 65536
 *         createdAt:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           description: When the saved filter was created
 *           example: 2024-01-01T00:00:00.000Z
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           description: When the saved filter was last updated
 *           example: 2024-01-01T00:00:00.000Z
 */

module.exports = {
  attributes: {
    //  ╔═╗╦═╗╦╔╦╗╦╔╦╗╦╦  ╦╔═╗╔═╗
    //  ╠═╝╠╦╝║║║║║ ║ ║╚╗╔╝║╣ ╚═╗
    //  ╩  ╩╚═╩╩ ╩╩ ╩ ╩ ╚╝ ╚═╝╚═╝

    name: {
      type: 'string',
      required: true,
    },
    criteria: {
      type: 'json',
      required: true,
    },
    position: {
      type: 'number',
      required: true,
    },

    //  ╔═╗╔╦╗╔╗ ╔═╗╔╦╗╔═╗
    //  ║╣ ║║║╠╩╗║╣  ║║╚═╗
    //  ╚═╝╩ ╩╚═╝╚═╝═╩╝╚═╝

    //  ╔═╗╔═╗╔═╗╔═╗╔═╗╦╔═╗╔╦╗╦╔═╗╔╗╔╔═╗
    //  ╠═╣╚═╗╚═╗║ ║║  ║╠═╣ ║ ║║ ║║║║╚═╗
    //  ╩ ╩╚═╝╚═╝╚═╝╩╩ ╩ ╩ ╩╚═╝╝╚╝╚═╝

    userId: {
      model: 'User',
      required: true,
      columnName: 'user_id',
    },
    boardId: {
      model: 'Board',
      required: true,
      columnName: 'board_id',
    },
  },

  tableName: 'saved_filter',
};
