/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

module.exports.up = async (knex) => {
  await knex.schema.createTable('label_group', (table) => {
    /* Columns */

    table.bigInteger('id').primary().defaultTo(knex.raw('next_id()'));

    table.bigInteger('project_id');
    table.bigInteger('board_id');

    table.specificType('position', 'double precision').notNullable();
    table.text('name').notNullable();
    table.boolean('is_exclusive').notNullable().defaultTo(false);

    table.timestamp('created_at', true);
    table.timestamp('updated_at', true);

    /* Indexes */

    table.index('project_id');
    table.index('board_id');
    table.index('position');
  });

  await knex.schema.alterTable('label', (table) => {
    table.bigInteger('project_id');
    table.bigInteger('group_id');
  });

  await knex.raw('ALTER TABLE label ALTER COLUMN board_id DROP NOT NULL');

  await knex.raw('CREATE INDEX label_project_id_index ON label (project_id)');
  await knex.raw('CREATE INDEX label_group_id_index ON label (group_id)');
};

module.exports.down = async (knex) => {
  await knex.raw(
    'DELETE FROM card_label WHERE label_id IN (SELECT id FROM label WHERE board_id IS NULL)',
  );
  await knex.raw('DELETE FROM label WHERE board_id IS NULL');
  await knex.raw('UPDATE label SET group_id = NULL WHERE group_id IS NOT NULL');
  await knex.raw('ALTER TABLE label ALTER COLUMN board_id SET NOT NULL');
  await knex.raw('DROP INDEX IF EXISTS label_group_id_index');
  await knex.raw('DROP INDEX IF EXISTS label_project_id_index');

  await knex.schema.alterTable('label', (table) => {
    table.dropColumns('project_id', 'group_id');
  });

  await knex.schema.dropTable('label_group');
};
