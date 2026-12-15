module.exports.up = (knex) =>
  knex.schema.alterTable('webhook', (table) => {
    table.specificType('list_ids', 'text[]');
  });

module.exports.down = (knex) =>
  knex.schema.alterTable('webhook', (table) => {
    table.dropColumn('list_ids');
  });
