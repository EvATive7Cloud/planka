module.exports.up = async (knex) => {
  await knex.schema.alterTable('user_account', (table) => {
    table.string('accent_color').notNullable().defaultTo('blue').alter();
  });

  await knex('user_account').where('accent_color', 'indigo').update({ accent_color: 'blue' });
};

module.exports.down = async (knex) => {
  await knex('user_account').where('accent_color', 'blue').update({ accent_color: 'indigo' });

  await knex.schema.alterTable('user_account', (table) => {
    table.string('accent_color').notNullable().defaultTo('indigo').alter();
  });
};
