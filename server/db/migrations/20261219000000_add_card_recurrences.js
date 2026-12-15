/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

module.exports.up = (knex) =>
  knex.schema.createTable('card_recurrence', (table) => {
    table.bigInteger('id').primary().defaultTo(knex.raw('next_id()'));

    table.bigInteger('card_id').notNullable();
    table.bigInteger('target_list_id').notNullable();
    table.bigInteger('last_generated_card_id');
    table.bigInteger('creator_user_id');

    table.text('frequency').notNullable();
    table.integer('interval').notNullable().defaultTo(1);
    table.specificType('weekdays', 'integer[]');
    table.integer('day_of_month');
    table.integer('month');
    table.text('time_of_day').notNullable();
    table.text('timezone').notNullable();
    table.integer('lead_days').notNullable().defaultTo(0);
    table.boolean('is_enabled').notNullable().defaultTo(true);

    table.timestamp('start_at', true).notNullable();
    table.timestamp('next_run_at', true);

    table.timestamp('created_at', true);
    table.timestamp('updated_at', true);

    table.unique('card_id');
    table.index('target_list_id');
    table.index('last_generated_card_id');
    table.index('is_enabled');
    table.index('next_run_at');
  });

module.exports.down = (knex) => knex.schema.dropTable('card_recurrence');
