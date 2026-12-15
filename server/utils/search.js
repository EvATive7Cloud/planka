/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const MAX_SNIPPET_LENGTH = 160;
const MAX_MATCHES_PER_FIELD = 3;
const MAX_MATCHES = 10;

const escapeLike = (value) => value.replace(/([\\%_])/g, (character) => `\\${character}`);

const findOccurrences = (text, query) => {
  const textLower = text.toLowerCase();
  const queryLower = query.toLowerCase();

  if (!queryLower) {
    return [];
  }

  const occurrences = [];
  let index = textLower.indexOf(queryLower);

  while (index !== -1) {
    occurrences.push({ start: index, end: index + queryLower.length });
    index = textLower.indexOf(queryLower, index + queryLower.length);
  }

  return occurrences;
};

const buildSnippet = (text, query, maxLength = MAX_SNIPPET_LENGTH) => {
  const occurrences = findOccurrences(text, query);

  if (text.length <= maxLength) {
    return { snippet: text, highlights: occurrences };
  }

  const first = occurrences[0];
  let start = 0;

  if (first) {
    const available = Math.max(0, maxLength - query.length);
    start = Math.max(0, first.start - Math.floor(available / 2));
  }

  const end = Math.min(text.length, start + maxLength);

  if (end - start < maxLength) {
    start = Math.max(0, end - maxLength);
  }

  const prefix = start > 0 ? '…' : '';
  const suffix = end < text.length ? '…' : '';
  const snippet = `${prefix}${text.slice(start, end)}${suffix}`;
  const highlights = findOccurrences(snippet, query);

  return { snippet, highlights };
};

const buildSearchMatches = (sources, query) => {
  const trimmedQuery = typeof query === 'string' ? query.trim() : '';

  if (!trimmedQuery) {
    return [];
  }

  const queryLower = trimmedQuery.toLowerCase();
  const matches = [];

  const addMatches = (field, texts) => {
    let added = 0;

    texts.forEach((text) => {
      if (added >= MAX_MATCHES_PER_FIELD || matches.length >= MAX_MATCHES) {
        return;
      }

      if (typeof text !== 'string' || !text.toLowerCase().includes(queryLower)) {
        return;
      }

      const { snippet, highlights } = buildSnippet(text, trimmedQuery);

      matches.push({
        field,
        snippet,
        highlights,
      });

      added += 1;
    });
  };

  addMatches('name', [sources.name]);
  addMatches('description', [sources.description]);
  addMatches('task', sources.tasks || []);
  addMatches('comment', sources.comments || []);
  addMatches('attachment', sources.attachments || []);

  return matches;
};

const appendInCondition = (conditions, values, expression, items) => {
  if (!items || items.length === 0) {
    return;
  }

  const placeholders = items.map((item) => {
    values.push(item);
    return `$${values.length}`;
  });

  conditions.push(`${expression} IN (${placeholders.join(', ')})`);
};

// Builds the native query used by the global card search. Values are collected
// alongside the placeholders so every filter stays parameterized.
const buildSearchQuery = ({
  query,
  userId,
  isAdmin = false,
  projectId,
  boardIds,
  listIds,
  labelIds,
  dueFrom,
  dueTo,
  isDueCompleted,
  includeClosed = false,
  limit = 20,
  offset = 0,
}) => {
  const values = [];
  const bind = (value) => {
    values.push(value);
    return `$${values.length}`;
  };

  const patternPlaceholder = bind(`%${escapeLike(query.trim())}%`);
  const userIdPlaceholder = bind(userId);
  const isAdminPlaceholder = bind(!!isAdmin);

  const pattern = `${patternPlaceholder} ESCAPE '\\'`;
  const conditions = [];

  // Only cards on boards the user can reach: project manager, board member,
  // or admin on a project without an owner.
  conditions.push(`(
    EXISTS (
      SELECT 1 FROM project_manager pm
      WHERE pm.project_id = project.id AND pm.user_id = ${userIdPlaceholder}
    )
    OR EXISTS (
      SELECT 1 FROM board_membership bm
      WHERE bm.board_id = card.board_id AND bm.user_id = ${userIdPlaceholder}
    )
    OR (${isAdminPlaceholder} = TRUE AND project.owner_project_manager_id IS NULL)
  )`);

  conditions.push(`(
    card.name ILIKE ${pattern}
    OR card.description ILIKE ${pattern}
    OR EXISTS (
      SELECT 1 FROM comment c
      WHERE c.card_id = card.id AND c.text ILIKE ${pattern}
    )
    OR EXISTS (
      SELECT 1 FROM attachment a
      WHERE a.card_id = card.id AND a.name ILIKE ${pattern}
    )
    OR EXISTS (
      SELECT 1
      FROM task_list tl
      JOIN task t ON t.task_list_id = tl.id
      WHERE tl.card_id = card.id AND t.name ILIKE ${pattern}
    )
  )`);

  conditions.push(includeClosed ? `list.type <> 'trash'` : `list.type = 'active'`);

  if (projectId) {
    conditions.push(`project.id = ${bind(projectId)}`);
  }

  appendInCondition(conditions, values, 'card.board_id', boardIds);
  appendInCondition(conditions, values, 'card.list_id', listIds);

  if (labelIds && labelIds.length > 0) {
    const labelPlaceholders = labelIds.map((labelId) => bind(labelId));
    conditions.push(`EXISTS (
      SELECT 1 FROM card_label cl
      WHERE cl.card_id = card.id AND cl.label_id IN (${labelPlaceholders.join(', ')})
    )`);
  }

  if (dueFrom) {
    conditions.push(`card.due_date >= ${bind(dueFrom)}`);
  }

  if (dueTo) {
    conditions.push(`card.due_date <= ${bind(dueTo)}`);
  }

  if (isDueCompleted !== undefined) {
    conditions.push(`card.is_due_completed = ${bind(isDueCompleted)}`);
  }

  const limitPlaceholder = bind(limit);
  const offsetPlaceholder = bind(offset);

  const queryText = `
    SELECT
      card.id,
      card.board_id,
      card.list_id,
      card.name,
      card.description,
      card.due_date,
      card.is_due_completed,
      card.is_closed,
      card.updated_at,
      project.id AS project_id,
      project.name AS project_name,
      board.name AS board_name,
      list.name AS list_name,
      list.type AS list_type,
      (
        CASE WHEN card.name ILIKE ${pattern} THEN 4 ELSE 0 END
        + CASE WHEN card.description ILIKE ${pattern} THEN 3 ELSE 0 END
        + CASE WHEN EXISTS (
            SELECT 1
            FROM task_list tl
            JOIN task t ON t.task_list_id = tl.id
            WHERE tl.card_id = card.id AND t.name ILIKE ${pattern}
          ) THEN 2 ELSE 0 END
        + CASE WHEN EXISTS (
            SELECT 1 FROM comment c
            WHERE c.card_id = card.id AND c.text ILIKE ${pattern}
          ) THEN 1.5 ELSE 0 END
        + CASE WHEN EXISTS (
            SELECT 1 FROM attachment a
            WHERE a.card_id = card.id AND a.name ILIKE ${pattern}
          ) THEN 1 ELSE 0 END
      ) AS relevance
    FROM card
    JOIN list ON list.id = card.list_id
    JOIN board ON board.id = card.board_id
    JOIN project ON project.id = board.project_id
    WHERE ${conditions.join('\n      AND ')}
    ORDER BY relevance DESC, card.updated_at DESC, card.id DESC
    LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder}
  `;

  return { query: queryText, values };
};

module.exports = {
  MAX_SNIPPET_LENGTH,
  escapeLike,
  findOccurrences,
  buildSnippet,
  buildSearchMatches,
  buildSearchQuery,
};
