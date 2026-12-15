const { expect } = require('chai');

const Recurrence = require('../../utils/recurrence');

const iso = (value) => new Date(value).toISOString();

describe('card recurrence calculation', () => {
  it('calculates daily occurrences across a timezone boundary', () => {
    const rule = Recurrence.normalizeRule({
      frequency: 'daily',
      interval: 1,
      timeOfDay: '09:00',
      timezone: 'Asia/Tokyo',
      startAt: '2026-01-01T00:00:00.000Z',
    });

    expect(
      Recurrence.getPreview(rule, new Date('2026-01-01T23:30:00.000Z'), 2).map((item) =>
        iso(item.occurrenceAt),
      ),
    ).to.deep.equal(['2026-01-02T00:00:00.000Z', '2026-01-03T00:00:00.000Z']);
  });

  it('calculates weekly intervals with multiple weekdays', () => {
    const rule = Recurrence.normalizeRule({
      frequency: 'weekly',
      interval: 2,
      weekdays: [3, 1],
      timeOfDay: '10:00',
      timezone: 'UTC',
      startAt: '2026-01-05T00:00:00.000Z',
    });

    expect(
      Recurrence.getPreview(rule, new Date('2026-01-01T00:00:00.000Z'), 3).map((item) =>
        iso(item.occurrenceAt),
      ),
    ).to.deep.equal([
      '2026-01-05T10:00:00.000Z',
      '2026-01-07T10:00:00.000Z',
      '2026-01-19T10:00:00.000Z',
    ]);
  });

  it('supports the last day of every month including leap years', () => {
    const leapRule = Recurrence.normalizeRule({
      frequency: 'monthly',
      interval: 1,
      dayOfMonth: -1,
      timeOfDay: '12:00',
      timezone: 'UTC',
      startAt: '2024-01-01T00:00:00.000Z',
    });

    expect(
      Recurrence.getPreview(leapRule, new Date('2024-01-01T00:00:00.000Z'), 3).map((item) =>
        iso(item.occurrenceAt),
      ),
    ).to.deep.equal([
      '2024-01-31T12:00:00.000Z',
      '2024-02-29T12:00:00.000Z',
      '2024-03-31T12:00:00.000Z',
    ]);

    const commonRule = Recurrence.normalizeRule({
      frequency: 'monthly',
      interval: 1,
      dayOfMonth: -1,
      timeOfDay: '12:00',
      timezone: 'UTC',
      startAt: '2025-01-01T00:00:00.000Z',
    });

    expect(
      Recurrence.getPreview(commonRule, new Date('2025-01-01T00:00:00.000Z'), 3).map((item) =>
        iso(item.occurrenceAt),
      ),
    ).to.deep.equal([
      '2025-01-31T12:00:00.000Z',
      '2025-02-28T12:00:00.000Z',
      '2025-03-31T12:00:00.000Z',
    ]);
  });

  it('clamps an explicit day of month to the end of shorter months', () => {
    const rule = Recurrence.normalizeRule({
      frequency: 'monthly',
      interval: 1,
      dayOfMonth: 31,
      timeOfDay: '08:00',
      timezone: 'UTC',
      startAt: '2024-01-01T00:00:00.000Z',
    });

    expect(
      Recurrence.getPreview(rule, new Date('2024-01-01T00:00:00.000Z'), 3).map((item) =>
        iso(item.occurrenceAt),
      ),
    ).to.deep.equal([
      '2024-01-31T08:00:00.000Z',
      '2024-02-29T08:00:00.000Z',
      '2024-03-31T08:00:00.000Z',
    ]);
  });

  it('handles yearly recurrence on February 29', () => {
    const rule = Recurrence.normalizeRule({
      frequency: 'yearly',
      interval: 1,
      month: 2,
      dayOfMonth: 29,
      timeOfDay: '09:00',
      timezone: 'UTC',
      startAt: '2024-02-01T00:00:00.000Z',
    });

    expect(
      Recurrence.getPreview(rule, new Date('2024-02-01T00:00:00.000Z'), 3).map((item) =>
        iso(item.occurrenceAt),
      ),
    ).to.deep.equal([
      '2024-02-29T09:00:00.000Z',
      '2025-02-28T09:00:00.000Z',
      '2026-02-28T09:00:00.000Z',
    ]);
  });

  it('keeps local time across daylight saving changes', () => {
    const rule = Recurrence.normalizeRule({
      frequency: 'daily',
      interval: 1,
      timeOfDay: '09:00',
      timezone: 'America/New_York',
      startAt: '2026-03-06T14:00:00.000Z',
    });

    expect(
      Recurrence.getPreview(rule, new Date('2026-03-06T15:00:00.000Z'), 3).map((item) =>
        iso(item.occurrenceAt),
      ),
    ).to.deep.equal([
      '2026-03-07T14:00:00.000Z',
      '2026-03-08T13:00:00.000Z',
      '2026-03-09T13:00:00.000Z',
    ]);
  });

  it('subtracts lead days when scheduling generation', () => {
    const rule = Recurrence.normalizeRule({
      frequency: 'daily',
      interval: 1,
      timeOfDay: '09:00',
      timezone: 'UTC',
      leadDays: 2,
      startAt: '2026-01-01T00:00:00.000Z',
    });

    const now = new Date('2026-01-01T08:00:00.000Z');
    expect(iso(Recurrence.getNextRunAt(rule, now))).to.equal('2026-01-01T09:00:00.000Z');

    const preview = Recurrence.getPreview(rule, now, 2);
    expect(preview.map((item) => iso(item.occurrenceAt))).to.deep.equal([
      '2026-01-03T09:00:00.000Z',
      '2026-01-04T09:00:00.000Z',
    ]);
    expect(preview.map((item) => iso(item.runAt))).to.deep.equal([
      '2026-01-01T09:00:00.000Z',
      '2026-01-02T09:00:00.000Z',
    ]);
  });

  it('picks only the most recent missed occurrence after downtime', () => {
    const rule = Recurrence.normalizeRule({
      frequency: 'daily',
      interval: 1,
      timeOfDay: '09:00',
      timezone: 'UTC',
      startAt: '2026-01-01T00:00:00.000Z',
    });

    const result = Recurrence.getDueOccurrenceAndNextRunAt(
      {
        ...rule,
        nextRunAt: '2026-01-01T09:00:00.000Z',
      },
      new Date('2026-01-03T10:00:00.000Z'),
    );

    expect(iso(result.occurrence)).to.equal('2026-01-03T09:00:00.000Z');
    expect(iso(result.nextRunAt)).to.equal('2026-01-04T09:00:00.000Z');
  });

  it('resets the anchor only when the schedule changes', () => {
    const existing = {
      ...Recurrence.normalizeRule({
        frequency: 'weekly',
        interval: 2,
        weekdays: [1],
        timeOfDay: '09:00',
        timezone: 'UTC',
        startAt: '2026-01-05T00:00:00.000Z',
      }),
      id: 'rule-1',
    };
    const now = new Date('2026-02-01T00:00:00.000Z');

    const paused = Recurrence.buildRule({
      values: { isEnabled: false },
      existing,
      now,
    });

    expect(paused.isEnabled).to.equal(false);
    expect(iso(paused.startAt)).to.equal('2026-01-05T00:00:00.000Z');

    const changed = Recurrence.buildRule({
      values: { timeOfDay: '10:00' },
      existing,
      now,
    });

    expect(changed.timeOfDay).to.equal('10:00');
    expect(iso(changed.startAt)).to.equal('2026-02-01T00:00:00.000Z');
  });
});
