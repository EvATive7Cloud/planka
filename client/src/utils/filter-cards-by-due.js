/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { DueFilterModes } from '../constants/Enums';

const toDate = (value) => {
  if (!value) {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const startOfNextDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);

// Weeks start on Monday.
const startOfWeek = (date) => {
  const dayStart = startOfDay(date);
  const offset = (dayStart.getDay() + 6) % 7;

  dayStart.setDate(dayStart.getDate() - offset);

  return dayStart;
};

const startOfNextWeek = (date) => {
  const weekStart = startOfWeek(date);

  return new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 7);
};

export const matchesDueFilter = (card, dueFilter, now = new Date()) => {
  if (!dueFilter) {
    return true;
  }

  const dueDate = toDate(card.dueDate);
  const isDueCompleted = !!card.isDueCompleted;

  switch (dueFilter) {
    case DueFilterModes.OVERDUE:
      return !!dueDate && !isDueCompleted && dueDate.getTime() < now.getTime();

    case DueFilterModes.TODAY: {
      if (!dueDate || isDueCompleted) {
        return false;
      }

      const from = startOfDay(now).getTime();
      const to = startOfNextDay(now).getTime();

      return dueDate.getTime() >= from && dueDate.getTime() < to;
    }

    case DueFilterModes.THIS_WEEK: {
      if (!dueDate || isDueCompleted) {
        return false;
      }

      const from = startOfWeek(now).getTime();
      const to = startOfNextWeek(now).getTime();

      return dueDate.getTime() >= from && dueDate.getTime() < to;
    }

    case DueFilterModes.NO_DUE_DATE:
      return !dueDate;

    case DueFilterModes.DUE_COMPLETED:
      return isDueCompleted;

    default:
      return true;
  }
};

const filterCardsByDue = (cards, dueFilter, now = new Date()) =>
  dueFilter ? cards.filter((card) => matchesDueFilter(card, dueFilter, now)) : cards;

// The same conditions expressed as query parameters for the server-side card
// list endpoint. Day/week boundaries are computed in the browser's local time,
// so "today" means the user's today rather than the server's.
export const getDueFilterQueryParams = (dueFilter, now = new Date()) => {
  switch (dueFilter) {
    case DueFilterModes.OVERDUE:
      return {
        dueTo: now.toISOString(),
        dueState: 'incomplete',
      };

    case DueFilterModes.TODAY:
      return {
        dueFrom: startOfDay(now).toISOString(),
        dueTo: startOfNextDay(now).toISOString(),
        dueState: 'incomplete',
      };

    case DueFilterModes.THIS_WEEK:
      return {
        dueFrom: startOfWeek(now).toISOString(),
        dueTo: startOfNextWeek(now).toISOString(),
        dueState: 'incomplete',
      };

    case DueFilterModes.NO_DUE_DATE:
      return {
        hasDueDate: 'false',
      };

    case DueFilterModes.DUE_COMPLETED:
      return {
        hasDueDate: 'true',
        dueState: 'completed',
      };

    default:
      return {};
  }
};

export default filterCardsByDue;
