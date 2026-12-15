/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

// Trigram indexes back the case-insensitive substring (ILIKE) search used by
// the global search endpoint. Card titles and descriptions already have trigram
// indexes from the version 2 migration.
module.exports.up = async (knex) => {
  await knex.raw(`
    CREATE EXTENSION IF NOT EXISTS pg_trgm;

    CREATE INDEX IF NOT EXISTS comment_text_gin_index ON comment USING GIN (text gin_trgm_ops);
    CREATE INDEX IF NOT EXISTS attachment_name_gin_index ON attachment USING GIN (name gin_trgm_ops);
    CREATE INDEX IF NOT EXISTS task_name_gin_index ON task USING GIN (name gin_trgm_ops);
  `);
};

module.exports.down = async (knex) => {
  // The extension stays: the card title and description trigram indexes created
  // by the version 2 migration depend on it.
  await knex.raw(`
    DROP INDEX IF EXISTS comment_text_gin_index;
    DROP INDEX IF EXISTS attachment_name_gin_index;
    DROP INDEX IF EXISTS task_name_gin_index;
  `);
};
