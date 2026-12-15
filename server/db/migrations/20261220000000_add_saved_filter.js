/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

// Saved board filters belong to one user: a name plus the filter criteria as JSON,
// ordered per user and board.
module.exports.up = (knex) =>
  knex.schema.createTable('saved_filter', (table) => {
    /* Columns */

    table.bigInteger('id').primary().defaultTo(knex.raw('next_id()'));

    table.bigInteger('user_id').notNullable();
    table.bigInteger('board_id').notNullable();
    table.text('name').notNullable();
    table.jsonb('criteria').notNullable();
    table.specificType('position', 'double precision').notNullable();

    table.timestamp('created_at', true);
    table.timestamp('updated_at', true);

    /* Indexes */

    table.index(['user_id', 'board_id']);
    table.index('board_id');
  });

module.exports.down = (knex) => knex.schema.dropTable('saved_filter');
