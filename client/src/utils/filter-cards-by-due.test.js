import filterCardsByDue, { getDueFilterQueryParams, matchesDueFilter } from './filter-cards-by-due';
import { DueFilterModes } from '../constants/Enums';

const NOW = new Date(2026, 11, 16, 12, 0, 0); // Wednesday, 2026-12-16 12:00 local time

const makeCard = (id, dueDate, isDueCompleted = false) => ({
  id,
  dueDate,
  isDueCompleted,
});

describe('matchesDueFilter', () => {
  const cards = [
    makeCard('overdue', new Date(2026, 11, 14, 9, 0, 0)),
    makeCard('today', new Date(2026, 11, 16, 18, 0, 0)),
    makeCard('this-week', new Date(2026, 11, 19, 9, 0, 0)),
    makeCard('next-week', new Date(2026, 11, 22, 9, 0, 0)),
    makeCard('completed', new Date(2026, 11, 14, 9, 0, 0), true),
    makeCard('none', null),
  ];

  it('matches overdue incomplete cards before now', () => {
    expect(cards.filter((card) => matchesDueFilter(card, DueFilterModes.OVERDUE, NOW))).toEqual([
      cards[0],
    ]);
  });

  it('matches cards due today in local time, excluding completed ones', () => {
    expect(cards.filter((card) => matchesDueFilter(card, DueFilterModes.TODAY, NOW))).toEqual([
      cards[1],
    ]);
  });

  it('matches cards due this Monday-to-Sunday week, excluding completed ones', () => {
    expect(cards.filter((card) => matchesDueFilter(card, DueFilterModes.THIS_WEEK, NOW))).toEqual([
      cards[0],
      cards[1],
      cards[2],
    ]);
  });

  it('matches cards without a due date', () => {
    expect(cards.filter((card) => matchesDueFilter(card, DueFilterModes.NO_DUE_DATE, NOW))).toEqual(
      [cards[5]],
    );
  });

  it('matches cards whose due date is completed', () => {
    expect(
      cards.filter((card) => matchesDueFilter(card, DueFilterModes.DUE_COMPLETED, NOW)),
    ).toEqual([cards[4]]);
  });
});

describe('filterCardsByDue', () => {
  it('returns all cards when no due filter is set', () => {
    const cards = [makeCard('a', null), makeCard('b', NOW)];

    expect(filterCardsByDue(cards, null, NOW)).toEqual(cards);
  });
});

describe('getDueFilterQueryParams', () => {
  it('returns empty params for no filter', () => {
    expect(getDueFilterQueryParams(null, NOW)).toEqual({});
  });

  it('returns a range and incomplete state for today', () => {
    const params = getDueFilterQueryParams(DueFilterModes.TODAY, NOW);

    expect(Object.keys(params).sort()).toEqual(['dueFrom', 'dueState', 'dueTo']);
    expect(params.dueState).toBe('incomplete');
    expect(new Date(params.dueFrom)).toEqual(new Date(2026, 11, 16, 0, 0, 0));
    expect(new Date(params.dueTo)).toEqual(new Date(2026, 11, 17, 0, 0, 0));
  });

  it('returns a Monday-based range for this week', () => {
    const params = getDueFilterQueryParams(DueFilterModes.THIS_WEEK, NOW);

    expect(new Date(params.dueFrom)).toEqual(new Date(2026, 11, 14, 0, 0, 0));
    expect(new Date(params.dueTo)).toEqual(new Date(2026, 11, 21, 0, 0, 0));
  });

  it('maps no due date and completed filters', () => {
    expect(getDueFilterQueryParams(DueFilterModes.NO_DUE_DATE, NOW)).toEqual({
      hasDueDate: 'false',
    });
    expect(getDueFilterQueryParams(DueFilterModes.DUE_COMPLETED, NOW)).toEqual({
      hasDueDate: 'true',
      dueState: 'completed',
    });
  });
});
