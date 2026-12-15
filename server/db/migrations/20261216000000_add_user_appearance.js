module.exports.up = (knex) =>
  knex.schema.alterTable('user_account', (table) => {
    table.string('appearance').notNullable().defaultTo('system');
    table.string('accent_color').notNullable().defaultTo('indigo');
    table.string('density').notNullable().defaultTo('comfortable');
    table.boolean('is_sidebar_collapsed').notNullable().defaultTo(false);
  });

module.exports.down = (knex) =>
  knex.schema.alterTable('user_account', (table) => {
    table.dropColumns('appearance', 'accent_color', 'density', 'is_sidebar_collapsed');
  });
