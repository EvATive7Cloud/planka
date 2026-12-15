/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * CardRecurrence.js
 *
 * @description :: A model definition represents a database table/collection.
 * @docs        :: https://sailsjs.com/docs/concepts/models-and-orm/models
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     CardRecurrence:
 *       type: object
 *       required:
 *         - id
 *         - cardId
 *         - targetListId
 *         - frequency
 *         - interval
 *         - timeOfDay
 *         - timezone
 *         - leadDays
 *         - isEnabled
 *         - startAt
 *         - createdAt
 *         - updatedAt
 *       properties:
 *         id:
 *           type: string
 *           description: Unique identifier for the recurrence rule
 *         cardId:
 *           type: string
 *           description: ID of the template card
 *         targetListId:
 *           type: string
 *           description: ID of the list where generated cards are created
 *         lastGeneratedCardId:
 *           type: string
 *           nullable: true
 *           description: ID of the most recently generated card
 *         frequency:
 *           type: string
 *           enum: [daily, weekly, monthly, yearly]
 *         interval:
 *           type: integer
 *         weekdays:
 *           type: array
 *           nullable: true
 *           items:
 *             type: integer
 *         dayOfMonth:
 *           type: integer
 *           nullable: true
 *         month:
 *           type: integer
 *           nullable: true
 *         timeOfDay:
 *           type: string
 *           example: "09:00"
 *         timezone:
 *           type: string
 *           example: Asia/Tokyo
 *         leadDays:
 *           type: integer
 *         isEnabled:
 *           type: boolean
 *         startAt:
 *           type: string
 *           format: date-time
 *         nextRunAt:
 *           type: string
 *           format: date-time
 *           nullable: true
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 */

const { FREQUENCIES, FREQUENCY_VALUES } = require('../../utils/recurrence');

module.exports = {
  FREQUENCIES,

  attributes: {
    frequency: {
      type: 'string',
      isIn: FREQUENCY_VALUES,
      required: true,
    },
    interval: {
      type: 'number',
      defaultsTo: 1,
    },
    weekdays: {
      type: 'ref',
      columnType: 'integer[]',
    },
    dayOfMonth: {
      type: 'number',
      allowNull: true,
      columnName: 'day_of_month',
    },
    month: {
      type: 'number',
      allowNull: true,
    },
    timeOfDay: {
      type: 'string',
      required: true,
      columnName: 'time_of_day',
    },
    timezone: {
      type: 'string',
      required: true,
    },
    leadDays: {
      type: 'number',
      defaultsTo: 0,
      columnName: 'lead_days',
    },
    isEnabled: {
      type: 'boolean',
      defaultsTo: true,
      columnName: 'is_enabled',
    },
    startAt: {
      type: 'ref',
      required: true,
      columnName: 'start_at',
    },
    nextRunAt: {
      type: 'ref',
      columnName: 'next_run_at',
    },

    cardId: {
      model: 'Card',
      required: true,
      columnName: 'card_id',
    },
    targetListId: {
      model: 'List',
      required: true,
      columnName: 'target_list_id',
    },
    lastGeneratedCardId: {
      model: 'Card',
      columnName: 'last_generated_card_id',
    },
    creatorUserId: {
      model: 'User',
      columnName: 'creator_user_id',
    },
  },

  tableName: 'card_recurrence',
};
