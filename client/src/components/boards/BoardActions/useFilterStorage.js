/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

// LocalStorage helpers behind the filter-recall behaviours:
//
//   • "last filter" — clearing the whole filter via the X leaves a
//     snapshot here, so the next click of the restore button can put
//     it back.
//   • "saved filters" — named filter recipes. Saved filters now live on
//     the server; the local bucket is only read once to upload filters
//     saved by older versions, and then cleared.
//
// NOTHING IN HERE IS EVER APPLIED ON ITS OWN. There is no effect that
// reads a stored filter when a board opens; every read below happens
// inside a click handler, or to decide whether a button is worth
// rendering.

const LAST_KEY_PREFIX = 'planka:filter:last';
const SAVED_KEY_PREFIX = 'planka:filter:saved';

const buildKey = (prefix, userId, boardId) => {
  if (!userId || !boardId) {
    return null;
  }

  return `${prefix}:${userId}:${boardId}`;
};

// A filter worth remembering. Every dimension Community can filter on
// counts, including the ones Pro has no equivalent for — otherwise a
// "cards without a member" filter could never be saved.
const isFilterMeaningful = (filter) =>
  !!filter &&
  ((filter.userIds && filter.userIds.length > 0) ||
    (filter.labelIds && filter.labelIds.length > 0) ||
    (filter.excludedLabelIds && filter.excludedLabelIds.length > 0) ||
    (filter.listIds && filter.listIds.length > 0) ||
    !!filter.noMember ||
    !!filter.dueFilter ||
    (filter.search && filter.search.length > 0));

// One shape for both buckets. `userIds` / `labelIds` / `search` are the
// fields Pro reads; the rest are Community-only and additive.
export const normalizeFilter = (filter) => ({
  userIds: filter.userIds || [],
  labelIds: filter.labelIds || [],
  search: filter.search || '',
  excludedLabelIds: filter.excludedLabelIds || [],
  listIds: filter.listIds || [],
  noMember: !!filter.noMember,
  dueFilter: filter.dueFilter || null,
});

export const readLastFilter = (userId, boardId) => {
  const key = buildKey(LAST_KEY_PREFIX, userId, boardId);

  if (!key) {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(key);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw);

    return isFilterMeaningful(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

export const writeLastFilter = (userId, boardId, filter) => {
  const key = buildKey(LAST_KEY_PREFIX, userId, boardId);

  if (!key) {
    return;
  }

  try {
    if (isFilterMeaningful(filter)) {
      window.localStorage.setItem(key, JSON.stringify(normalizeFilter(filter)));
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Storage may be full, blocked (private mode), or otherwise
    // unavailable. The feature degrades silently — worst case the user
    // just doesn't get the recall behaviour.
  }
};

export const clearLastFilter = (userId, boardId) => {
  const key = buildKey(LAST_KEY_PREFIX, userId, boardId);

  if (!key) {
    return;
  }

  try {
    window.localStorage.removeItem(key);
  } catch {
    // See writeLastFilter.
  }
};

// A list of { id, name, ...filter } saved by older versions of the app in
// this browser. Read once for upload, then removed.
export const readSavedFilters = (userId, boardId) => {
  const key = buildKey(SAVED_KEY_PREFIX, userId, boardId);

  if (!key) {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(key);

    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (entry) =>
        entry &&
        typeof entry.id === 'string' &&
        typeof entry.name === 'string' &&
        isFilterMeaningful(entry),
    );
  } catch {
    return [];
  }
};

export const clearSavedFilters = (userId, boardId) => {
  const key = buildKey(SAVED_KEY_PREFIX, userId, boardId);

  if (!key) {
    return;
  }

  try {
    window.localStorage.removeItem(key);
  } catch {
    // See writeLastFilter.
  }
};
