/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const validator = require('validator');
const zxcvbn = require('zxcvbn');
const moment = require('moment');

const MAX_STRING_ID = '9223372036854775807';

const ID_REGEX = /^[1-9][0-9]*$/;
const IDS_WITH_COMMA_REGEX = /^[1-9][0-9]*(,[1-9][0-9]*)*$/;
const USERNAME_REGEX = /^[a-zA-Z0-9]+((_|\.)?[a-zA-Z0-9])*$/;

const is = (defaultValue) => (value) => value === defaultValue;

const isUrl = (value) =>
  validator.isURL(value, {
    protocols: ['http', 'https'],
    require_tld: false,
    require_protocol: true,
  });

const isIdInRange = (value) => value.length < MAX_STRING_ID.length || value <= MAX_STRING_ID;

const isIdsWithCommaInRange = (value) => _.every(value.split(','), isIdInRange);

const isId = (value) =>
  value.length <= MAX_STRING_ID.length && ID_REGEX.test(value) && isIdInRange(value);

const isIds = (values) => _.every(values, isId);

const isPassword = (value) => zxcvbn(value).score >= 2; // TODO: move to config

const isEmailOrUsername = (value) =>
  value.includes('@')
    ? validator.isEmail(value)
    : value.length >= 3 && value.length <= 32 && USERNAME_REGEX.test(value);

const isDueDate = (value) => moment(value, moment.ISO_8601, true).isValid();

const SAVED_FILTER_DUE_FILTERS = ['overdue', 'today', 'thisWeek', 'noDueDate', 'dueCompleted'];

const isSavedFilterIdList = (value) =>
  Array.isArray(value) &&
  value.length <= 1000 &&
  value.every((item) => typeof item === 'string' && item.length > 0 && item.length <= 64);

const isSavedFilterCriteria = (value) => {
  if (!_.isPlainObject(value)) {
    return false;
  }

  const allowedKeys = [
    'userIds',
    'labelIds',
    'excludedLabelIds',
    'listIds',
    'search',
    'noMember',
    'dueFilter',
  ];

  if (!Object.keys(value).every((key) => allowedKeys.includes(key))) {
    return false;
  }

  if (
    !['userIds', 'labelIds', 'excludedLabelIds', 'listIds'].every(
      (key) => value[key] === undefined || isSavedFilterIdList(value[key]),
    )
  ) {
    return false;
  }

  if (
    value.search !== undefined &&
    (typeof value.search !== 'string' || value.search.length > 128)
  ) {
    return false;
  }

  if (value.noMember !== undefined && typeof value.noMember !== 'boolean') {
    return false;
  }

  if (
    value.dueFilter !== undefined &&
    value.dueFilter !== null &&
    !SAVED_FILTER_DUE_FILTERS.includes(value.dueFilter)
  ) {
    return false;
  }

  return true;
};

const isStopwatch = (value) => {
  if (!_.isPlainObject(value) || _.size(value) !== 2) {
    return false;
  }

  if (!_.isNull(value.startedAt) && !moment(value.startedAt, moment.ISO_8601, true).isValid()) {
    return false;
  }

  if (!_.isFinite(value.total) || value.total < 0) {
    return false;
  }

  return true;
};

module.exports = {
  MAX_STRING_ID,

  ID_REGEX,
  IDS_WITH_COMMA_REGEX,
  USERNAME_REGEX,

  is,
  isUrl,
  isIdInRange,
  isIdsWithCommaInRange,
  isId,
  isIds,
  isPassword,
  isEmailOrUsername,
  isDueDate,
  isStopwatch,
  SAVED_FILTER_DUE_FILTERS,
  isSavedFilterCriteria,
};
