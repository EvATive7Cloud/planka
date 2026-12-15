/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_ITERATIONS = 100000;

const FREQUENCIES = {
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  YEARLY: 'yearly',
};

const FREQUENCY_VALUES = Object.values(FREQUENCIES);
const TIME_OF_DAY_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

class RecurrenceRuleError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'RecurrenceRuleError';
    this.code = code;
  }
}

const isValidTimeZone = (timeZone) => {
  if (typeof timeZone !== 'string' || timeZone.length === 0) {
    return false;
  }

  try {
    new Intl.DateTimeFormat('en-US', { timeZone }); // eslint-disable-line no-new
    return true;
  } catch (error) {
    return false;
  }
};

const getZonedParts = (date, timeZone) => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  const result = {};
  formatter.formatToParts(date).forEach((part) => {
    if (part.type !== 'literal') {
      result[part.type] = Number(part.value);
    }
  });

  if (result.hour === 24) {
    result.hour = 0;
  }

  return result;
};

const getTimeZoneOffsetMs = (date, timeZone) => {
  const parts = getZonedParts(date, timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );

  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
};

const zonedTimeToUtc = (parts, timeZone) => {
  const utcGuess = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, 0, 0);
  let timestamp = utcGuess;

  for (let i = 0; i < 4; i += 1) {
    const offset = getTimeZoneOffsetMs(new Date(timestamp), timeZone);
    const nextTimestamp = utcGuess - offset;

    if (nextTimestamp === timestamp) {
      break;
    }

    timestamp = nextTimestamp;
  }

  return new Date(timestamp);
};

const dayNumberFromParts = ({ year, month, day }) =>
  Math.floor(Date.UTC(year, month - 1, day) / DAY_MS);

const partsFromDayNumber = (dayNumber) => {
  const date = new Date(dayNumber * DAY_MS);

  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
};

const weekdayFromDayNumber = (dayNumber) => (((dayNumber + 4) % 7) + 7) % 7;

const daysInMonth = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();

const parseTimeOfDay = (timeOfDay) => {
  const [hour, minute] = timeOfDay.split(':').map(Number);
  return { hour, minute };
};

const normalizeRule = (raw, { now = new Date(), defaultTimezone = 'Asia/Tokyo' } = {}) => {
  const frequency = raw.frequency === undefined ? FREQUENCIES.DAILY : raw.frequency;

  if (!FREQUENCY_VALUES.includes(frequency)) {
    throw new RecurrenceRuleError('invalidFrequency', 'Invalid recurrence frequency');
  }

  const interval = raw.interval === undefined ? 1 : raw.interval;

  if (!Number.isInteger(interval) || interval < 1 || interval > 999) {
    throw new RecurrenceRuleError(
      'invalidInterval',
      'Interval must be an integer between 1 and 999',
    );
  }

  const leadDays = raw.leadDays === undefined ? 0 : raw.leadDays;

  if (!Number.isInteger(leadDays) || leadDays < 0 || leadDays > 365) {
    throw new RecurrenceRuleError(
      'invalidLeadDays',
      'Lead days must be an integer between 0 and 365',
    );
  }

  const timezone = raw.timezone === undefined ? defaultTimezone : raw.timezone;

  if (!isValidTimeZone(timezone)) {
    throw new RecurrenceRuleError('invalidTimezone', 'Invalid time zone');
  }

  const timeOfDay = raw.timeOfDay === undefined ? '09:00' : raw.timeOfDay;

  if (typeof timeOfDay !== 'string' || !TIME_OF_DAY_REGEX.test(timeOfDay)) {
    throw new RecurrenceRuleError('invalidTimeOfDay', 'Time of day must use HH:mm');
  }

  const startAtDate = raw.startAt === undefined ? now : new Date(raw.startAt);

  if (Number.isNaN(startAtDate.getTime())) {
    throw new RecurrenceRuleError('invalidStartAt', 'Invalid start date');
  }

  if (raw.isEnabled !== undefined && typeof raw.isEnabled !== 'boolean') {
    throw new RecurrenceRuleError('invalidIsEnabled', 'Enabled must be a boolean');
  }

  const isEnabled = raw.isEnabled === undefined ? true : raw.isEnabled;
  const startAt = startAtDate.toISOString();
  const anchorParts = getZonedParts(startAtDate, timezone);
  const anchorWeekday = weekdayFromDayNumber(dayNumberFromParts(anchorParts));

  let weekdays = null;
  if (frequency === FREQUENCIES.WEEKLY) {
    const rawWeekdays = raw.weekdays == null ? [anchorWeekday] : raw.weekdays;

    if (!Array.isArray(rawWeekdays) || rawWeekdays.length === 0) {
      throw new RecurrenceRuleError(
        'invalidWeekdays',
        'Weekly recurrence requires at least one weekday',
      );
    }

    if (
      !rawWeekdays.every((weekday) => Number.isInteger(weekday) && weekday >= 0 && weekday <= 6)
    ) {
      throw new RecurrenceRuleError('invalidWeekdays', 'Weekdays must be integers between 0 and 6');
    }

    weekdays = [...new Set(rawWeekdays)].sort((a, b) => a - b);
  }

  let dayOfMonth = null;
  if (frequency === FREQUENCIES.MONTHLY || frequency === FREQUENCIES.YEARLY) {
    const value = raw.dayOfMonth == null ? anchorParts.day : raw.dayOfMonth;

    if (!Number.isInteger(value) || (value !== -1 && (value < 1 || value > 31))) {
      throw new RecurrenceRuleError(
        'invalidDayOfMonth',
        'Day of month must be between 1 and 31, or -1 for the last day',
      );
    }

    dayOfMonth = value;
  }

  let month = null;
  if (frequency === FREQUENCIES.YEARLY) {
    const value = raw.month == null ? anchorParts.month : raw.month;

    if (!Number.isInteger(value) || value < 1 || value > 12) {
      throw new RecurrenceRuleError('invalidMonth', 'Month must be between 1 and 12');
    }

    month = value;
  }

  return {
    frequency,
    interval,
    weekdays,
    dayOfMonth,
    month,
    timeOfDay,
    timezone,
    leadDays,
    startAt,
    isEnabled,
  };
};

const buildRule = ({ values = {}, existing = null, now = new Date(), defaultTimezone } = {}) => {
  const pick = (field, fallback) => {
    if (values[field] !== undefined) {
      return values[field];
    }

    if (existing && existing[field] !== undefined && existing[field] !== null) {
      return existing[field];
    }

    if (existing && existing[field] === null && field !== 'timezone') {
      return null;
    }

    return fallback;
  };

  const raw = {
    frequency: pick('frequency', FREQUENCIES.DAILY),
    interval: pick('interval', 1),
    weekdays: pick('weekdays', null),
    dayOfMonth: pick('dayOfMonth', null),
    month: pick('month', null),
    timeOfDay: pick('timeOfDay', '09:00'),
    timezone: pick('timezone', defaultTimezone),
    leadDays: pick('leadDays', 0),
    isEnabled: pick('isEnabled', true),
  };

  let initialStartAt;
  if (values.startAt !== undefined) {
    initialStartAt = values.startAt;
  } else if (existing && existing.startAt) {
    initialStartAt = existing.startAt;
  } else {
    initialStartAt = now.toISOString();
  }

  const normalized = normalizeRule({ ...raw, startAt: initialStartAt }, { now, defaultTimezone });

  if (existing && values.startAt === undefined) {
    const scheduleFields = [
      'frequency',
      'interval',
      'weekdays',
      'dayOfMonth',
      'month',
      'timeOfDay',
      'timezone',
      'leadDays',
    ];

    const existingNormalized = normalizeRule(
      { ...existing, startAt: existing.startAt },
      { now, defaultTimezone },
    );

    const isScheduleChanged = scheduleFields.some(
      (field) => JSON.stringify(normalized[field]) !== JSON.stringify(existingNormalized[field]),
    );

    if (isScheduleChanged) {
      return normalizeRule({ ...raw, startAt: now.toISOString() }, { now, defaultTimezone });
    }
  }

  return normalized;
};

const getDaysInYearMonth = (year, month) => daysInMonth(year, month);

const getOccurrenceDayAndParts = (rule, year, month) => {
  const lastDay = getDaysInYearMonth(year, month);
  const day = rule.dayOfMonth === -1 ? lastDay : Math.min(rule.dayOfMonth, lastDay);

  return { year, month, day };
};

const getOccurrencesAfter = (rule, afterInput, count = 1) => {
  const after = afterInput instanceof Date ? afterInput : new Date(afterInput);
  const startAt = new Date(rule.startAt);
  const { timezone } = rule;
  const time = parseTimeOfDay(rule.timeOfDay);
  const startParts = getZonedParts(startAt, timezone);
  const startDayNumber = dayNumberFromParts(startParts);
  const minInstant = Math.max(after.getTime() + 1, startAt.getTime());
  const thresholdParts = getZonedParts(new Date(minInstant), timezone);
  const thresholdDayNumber = dayNumberFromParts(thresholdParts);
  const results = [];

  const pushCandidate = (year, month, day) => {
    const occurrence = zonedTimeToUtc(
      { year, month, day, hour: time.hour, minute: time.minute },
      timezone,
    );

    if (occurrence.getTime() >= minInstant) {
      results.push(occurrence);
    }
  };

  if (rule.frequency === FREQUENCIES.DAILY) {
    let k = Math.max(0, Math.ceil((thresholdDayNumber - startDayNumber) / rule.interval));

    for (let i = 0; i < MAX_ITERATIONS && results.length < count; i += 1) {
      const parts = partsFromDayNumber(startDayNumber + k * rule.interval);
      pushCandidate(parts.year, parts.month, parts.day);
      k += 1;
    }

    return results;
  }

  if (rule.frequency === FREQUENCIES.WEEKLY) {
    const weekdays = [...rule.weekdays].sort((a, b) => a - b);
    const anchorWeekStart = startDayNumber - weekdayFromDayNumber(startDayNumber);
    const weekMilliseconds = 7 * rule.interval;
    let k = Math.max(0, Math.floor((thresholdDayNumber - anchorWeekStart) / weekMilliseconds));

    for (let i = 0; i < MAX_ITERATIONS && results.length < count; i += 1) {
      const weekStart = anchorWeekStart + k * weekMilliseconds;

      for (let j = 0; j < weekdays.length && results.length < count; j += 1) {
        const parts = partsFromDayNumber(weekStart + weekdays[j]);
        pushCandidate(parts.year, parts.month, parts.day);
      }

      k += 1;
    }

    return results;
  }

  if (rule.frequency === FREQUENCIES.MONTHLY) {
    const anchorMonthIndex = startParts.year * 12 + (startParts.month - 1);
    const thresholdMonthIndex = thresholdParts.year * 12 + (thresholdParts.month - 1);
    let k = Math.max(0, Math.floor((thresholdMonthIndex - anchorMonthIndex) / rule.interval));

    for (let i = 0; i < MAX_ITERATIONS && results.length < count; i += 1) {
      const monthIndex = anchorMonthIndex + k * rule.interval;
      const year = Math.floor(monthIndex / 12);
      const month = (monthIndex % 12) + 1;
      const { day } = getOccurrenceDayAndParts(rule, year, month);
      pushCandidate(year, month, day);
      k += 1;
    }

    return results;
  }

  const anchorYear = startParts.year;
  let k = Math.max(0, Math.floor((thresholdParts.year - anchorYear) / rule.interval));

  for (let i = 0; i < MAX_ITERATIONS && results.length < count; i += 1) {
    const year = anchorYear + k * rule.interval;
    const month = rule.month === null ? startParts.month : rule.month;
    const { day } = getOccurrenceDayAndParts(rule, year, month);
    pushCandidate(year, month, day);
    k += 1;
  }

  return results;
};

const getRunAt = (rule, occurrenceInput) => {
  const occurrence = occurrenceInput instanceof Date ? occurrenceInput : new Date(occurrenceInput);
  const leadDays = rule.leadDays || 0;

  if (leadDays === 0) {
    return new Date(occurrence.getTime());
  }

  const parts = getZonedParts(occurrence, rule.timezone);
  const runDayNumber = dayNumberFromParts(parts) - leadDays;
  const runParts = partsFromDayNumber(runDayNumber);
  const time = parseTimeOfDay(rule.timeOfDay);

  return zonedTimeToUtc(
    {
      year: runParts.year,
      month: runParts.month,
      day: runParts.day,
      hour: time.hour,
      minute: time.minute,
    },
    rule.timezone,
  );
};

const getOccurrenceForRunAt = (rule, runAtInput) => {
  const runAt = runAtInput instanceof Date ? runAtInput : new Date(runAtInput);
  const parts = getZonedParts(runAt, rule.timezone);
  const occurrenceDayNumber = dayNumberFromParts(parts) + (rule.leadDays || 0);
  const occurrenceParts = partsFromDayNumber(occurrenceDayNumber);
  const time = parseTimeOfDay(rule.timeOfDay);

  return zonedTimeToUtc(
    {
      year: occurrenceParts.year,
      month: occurrenceParts.month,
      day: occurrenceParts.day,
      hour: time.hour,
      minute: time.minute,
    },
    rule.timezone,
  );
};

const getNextRunAt = (rule, nowInput = new Date()) => {
  const now = nowInput instanceof Date ? nowInput : new Date(nowInput);
  let currentAfter = now;

  for (let i = 0; i < MAX_ITERATIONS; i += 1) {
    const [occurrence] = getOccurrencesAfter(rule, currentAfter, 1);

    if (!occurrence) {
      return null;
    }

    const runAt = getRunAt(rule, occurrence);

    if (runAt.getTime() > now.getTime()) {
      return runAt;
    }

    currentAfter = occurrence;
  }

  return null;
};

const getPreview = (rule, nowInput = new Date(), count = 3) => {
  const now = nowInput instanceof Date ? nowInput : new Date(nowInput);
  const items = [];
  let currentAfter = now;

  for (let i = 0; i < MAX_ITERATIONS && items.length < count; i += 1) {
    const [occurrence] = getOccurrencesAfter(rule, currentAfter, 1);

    if (!occurrence) {
      break;
    }

    const runAt = getRunAt(rule, occurrence);

    if (runAt.getTime() > now.getTime()) {
      items.push({
        occurrenceAt: occurrence.toISOString(),
        runAt: runAt.toISOString(),
      });
    }

    currentAfter = occurrence;
  }

  return items;
};

const getDueOccurrenceAndNextRunAt = (rule, nowInput = new Date()) => {
  const now = nowInput instanceof Date ? nowInput : new Date(nowInput);
  let next = getOccurrenceForRunAt(rule, rule.nextRunAt);
  let last = null;

  for (let i = 0; i < MAX_ITERATIONS; i += 1) {
    const runAt = getRunAt(rule, next);

    if (runAt.getTime() > now.getTime()) {
      break;
    }

    last = next;
    const [following] = getOccurrencesAfter(rule, next, 1);

    if (!following) {
      next = null;
      break;
    }

    next = following;
  }

  if (!last) {
    return { occurrence: null, nextRunAt: new Date(rule.nextRunAt) };
  }

  return {
    occurrence: last,
    nextRunAt: next ? getRunAt(rule, next) : null,
  };
};

module.exports = {
  FREQUENCIES,
  FREQUENCY_VALUES,
  TIME_OF_DAY_REGEX,
  RecurrenceRuleError,
  isValidTimeZone,
  getZonedParts,
  zonedTimeToUtc,
  dayNumberFromParts,
  partsFromDayNumber,
  weekdayFromDayNumber,
  daysInMonth,
  normalizeRule,
  buildRule,
  getOccurrencesAfter,
  getRunAt,
  getOccurrenceForRunAt,
  getNextRunAt,
  getPreview,
  getDueOccurrenceAndNextRunAt,
};
