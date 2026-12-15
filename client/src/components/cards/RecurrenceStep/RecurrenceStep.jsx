/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Button, Checkbox, Dropdown, Form, Input, Message } from 'semantic-ui-react';
import { Popup } from '../../../lib/custom-ui';

import selectors from '../../../selectors';
import api from '../../../api';
import { getAccessToken } from '../../../utils/access-token-storage';

import styles from './RecurrenceStep.module.scss';

const FREQUENCIES = ['daily', 'weekly', 'monthly', 'yearly'];
const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];
const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const DAYS_OF_MONTH = Array.from({ length: 31 }, (_, index) => index + 1);

const FREQUENCY_TRANSLATION_KEYS = {
  daily: 'common.recurrenceDaily',
  weekly: 'common.recurrenceWeekly',
  monthly: 'common.recurrenceMonthly',
  yearly: 'common.recurrenceYearly',
};

const buildPayload = (data, overrides = {}) => {
  const frequency = overrides.frequency || data.frequency;

  const payload = {
    frequency,
    interval: parseInt(data.interval, 10) || 1,
    timeOfDay: data.timeOfDay,
    timezone: data.timezone.trim(),
    targetListId: data.targetListId,
    leadDays: parseInt(data.leadDays, 10) || 0,
    isEnabled: overrides.isEnabled !== undefined ? overrides.isEnabled : data.isEnabled,
  };

  if (frequency === 'weekly') {
    payload.weekdays = [...data.weekdays].sort((a, b) => a - b);
  }

  if (frequency === 'monthly' || frequency === 'yearly') {
    payload.dayOfMonth = parseInt(data.dayOfMonth, 10);
  }

  if (frequency === 'yearly') {
    payload.month = parseInt(data.month, 10);
  }

  return payload;
};

const getWeekdayLabel = (weekday, language) =>
  new Intl.DateTimeFormat(language, {
    weekday: 'short',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(2024, 0, 7 + weekday)));

const getMonthLabel = (month, language) =>
  new Intl.DateTimeFormat(language, {
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(2024, month - 1, 1)));

const getAuthHeaders = () => ({
  Authorization: `Bearer ${getAccessToken()}`,
});

const formatInTimeZone = (value, timeZone, language) => {
  try {
    return new Intl.DateTimeFormat(language, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone,
    }).format(new Date(value));
  } catch (error) {
    return new Date(value).toLocaleString();
  }
};

const createDefaultData = (item, defaultTimezone, defaultTargetListId) => {
  const now = new Date();

  return {
    frequency: item ? item.frequency : 'daily',
    interval: String(item ? item.interval : 1),
    weekdays: item && item.weekdays ? item.weekdays : [now.getDay()],
    dayOfMonth: String(item && item.dayOfMonth ? item.dayOfMonth : now.getDate()),
    month: String(item && item.month ? item.month : now.getMonth() + 1),
    timeOfDay: item ? item.timeOfDay : '09:00',
    timezone: item ? item.timezone : defaultTimezone,
    targetListId: item ? item.targetListId : defaultTargetListId,
    leadDays: String(item ? item.leadDays : 0),
    isEnabled: item ? item.isEnabled : true,
  };
};

const RecurrenceStep = React.memo(({ cardId, onBack, onClose }) => {
  const selectCardById = useMemo(() => selectors.makeSelectCardById(), []);
  const card = useSelector((state) => selectCardById(state, cardId));
  const availableLists = useSelector(selectors.selectAvailableListsForCurrentBoard);

  const [t, i18n] = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || 'en-US';

  const [data, setData] = useState(null);
  const [hasRule, setHasRule] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [previewItems, setPreviewItems] = useState([]);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const isEnabled = data ? data.isEnabled : false;

  useEffect(() => {
    let isCancelled = false;

    api
      .getCardRecurrence(cardId, getAuthHeaders())
      .then(({ item, defaultTimezone }) => {
        if (isCancelled) {
          return;
        }

        const defaultTargetListId =
          availableLists.find((list) => list.id === card.listId)?.id ||
          (availableLists[0] && availableLists[0].id) ||
          null;

        setHasRule(!!item);
        setData(createDefaultData(item, defaultTimezone, defaultTargetListId));
      })
      .catch(() => {
        if (isCancelled) {
          return;
        }

        setError(t('common.recurrenceLoadError'));
        setData(
          createDefaultData(
            null,
            'Asia/Tokyo',
            (availableLists[0] && availableLists[0].id) || null,
          ),
        );
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [availableLists, card.listId, cardId, t]);

  useEffect(() => {
    if (!data) {
      return undefined;
    }

    if (data.frequency === 'weekly' && data.weekdays.length === 0) {
      setPreviewItems([]);
      return undefined;
    }

    let isCancelled = false;
    const timeout = setTimeout(() => {
      setIsPreviewLoading(true);

      api
        .previewCardRecurrence(cardId, buildPayload(data), getAuthHeaders())
        .then(({ items }) => {
          if (!isCancelled) {
            setPreviewItems(items);
          }
        })
        .catch(() => {
          if (!isCancelled) {
            setPreviewItems([]);
          }
        })
        .finally(() => {
          if (!isCancelled) {
            setIsPreviewLoading(false);
          }
        });
    }, 250);

    return () => {
      isCancelled = true;
      clearTimeout(timeout);
    };
  }, [cardId, data]);

  const targetListOptions = useMemo(
    () =>
      availableLists.map((list) => ({
        text: list.name || t(`common.${list.type}`),
        value: list.id,
      })),
    [availableLists, t],
  );

  const frequencyOptions = useMemo(
    () =>
      FREQUENCIES.map((frequency) => ({
        text: t(FREQUENCY_TRANSLATION_KEYS[frequency]),
        value: frequency,
      })),
    [t],
  );

  const dayOfMonthOptions = useMemo(
    () => [
      ...DAYS_OF_MONTH.map((day) => ({ text: String(day), value: String(day) })),
      { text: t('common.recurrenceLastDay'), value: '-1' },
    ],
    [t],
  );

  const monthOptions = useMemo(
    () =>
      MONTHS.map((month) => ({
        text: getMonthLabel(month, language),
        value: String(month),
      })),
    [language],
  );

  const handleFieldChange = useCallback((fieldName, value) => {
    setData((prevData) => ({
      ...prevData,
      [fieldName]: value,
    }));
  }, []);

  const handleWeekdayToggle = useCallback((weekday) => {
    setData((prevData) => ({
      ...prevData,
      weekdays: prevData.weekdays.includes(weekday)
        ? prevData.weekdays.filter((value) => value !== weekday)
        : [...prevData.weekdays, weekday].sort((a, b) => a - b),
    }));
  }, []);

  const saveRule = useCallback(
    async (overrides) => {
      setIsSaving(true);
      setError(null);

      try {
        const { item } = await api.updateCardRecurrence(
          cardId,
          buildPayload(data, overrides),
          getAuthHeaders(),
        );

        setHasRule(true);
        setData((prevData) => ({
          ...createDefaultData(item, prevData.timezone, prevData.targetListId),
        }));
      } catch (saveError) {
        setError(t('common.recurrenceSaveError'));
      } finally {
        setIsSaving(false);
      }
    },
    [cardId, data, t],
  );

  const handleSubmit = useCallback(() => {
    saveRule();
  }, [saveRule]);

  const handleToggleEnabled = useCallback(() => {
    saveRule({ isEnabled: !isEnabled });
  }, [isEnabled, saveRule]);

  const handleDelete = useCallback(async () => {
    setIsSaving(true);
    setError(null);

    try {
      await api.deleteCardRecurrence(cardId, getAuthHeaders());
      setHasRule(false);
      onClose();
    } catch (deleteError) {
      setError(t('common.recurrenceSaveError'));
      setIsSaving(false);
    }
  }, [cardId, onClose, t]);

  if (isLoading || !data) {
    return (
      <>
        <Popup.Header onBack={onBack}>{t('common.recurrence_title')}</Popup.Header>
        <Popup.Content>
          <div className={styles.wrapper}>{t('common.recurrenceLoading')}</div>
        </Popup.Content>
      </>
    );
  }

  return (
    <>
      <Popup.Header onBack={onBack}>{t('common.recurrence_title')}</Popup.Header>
      <Popup.Content>
        <Form onSubmit={handleSubmit} className={styles.wrapper}>
          {error && <Message negative size="small" content={error} />}
          <div className={styles.field}>
            <div className={styles.label}>{t('common.recurrenceFrequency')}</div>
            <Dropdown
              fluid
              selection
              options={frequencyOptions}
              value={data.frequency}
              onChange={(_, { value }) => handleFieldChange('frequency', value)}
            />
          </div>
          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <div className={styles.label}>{t('common.recurrenceInterval')}</div>
              <Input
                fluid
                type="number"
                min={1}
                max={999}
                value={data.interval}
                onChange={(_, { value }) => handleFieldChange('interval', value)}
              />
            </div>
            <div className={styles.field}>
              <div className={styles.label}>{t('common.recurrenceTime')}</div>
              <Input
                fluid
                type="time"
                value={data.timeOfDay}
                onChange={(_, { value }) => handleFieldChange('timeOfDay', value)}
              />
            </div>
          </div>
          {data.frequency === 'weekly' && (
            <div className={styles.field}>
              <div className={styles.label}>{t('common.recurrenceWeekdays')}</div>
              <div className={styles.weekdays}>
                {WEEKDAYS.map((weekday) => (
                  <button
                    key={weekday}
                    type="button"
                    className={classNames(
                      styles.weekday,
                      data.weekdays.includes(weekday) && styles.weekdayActive,
                    )}
                    onClick={() => handleWeekdayToggle(weekday)}
                  >
                    {getWeekdayLabel(weekday, language)}
                  </button>
                ))}
              </div>
            </div>
          )}
          {(data.frequency === 'monthly' || data.frequency === 'yearly') && (
            <div className={styles.fieldRow}>
              {data.frequency === 'yearly' && (
                <div className={styles.field}>
                  <div className={styles.label}>{t('common.recurrenceMonth')}</div>
                  <Dropdown
                    fluid
                    selection
                    options={monthOptions}
                    value={data.month}
                    onChange={(_, { value }) => handleFieldChange('month', value)}
                  />
                </div>
              )}
              <div className={styles.field}>
                <div className={styles.label}>{t('common.recurrenceDayOfMonth')}</div>
                <Dropdown
                  fluid
                  selection
                  options={dayOfMonthOptions}
                  value={data.dayOfMonth}
                  onChange={(_, { value }) => handleFieldChange('dayOfMonth', value)}
                />
              </div>
            </div>
          )}
          <div className={styles.field}>
            <div className={styles.label}>{t('common.recurrenceTimezone')}</div>
            <Input
              fluid
              value={data.timezone}
              onChange={(_, { value }) => handleFieldChange('timezone', value)}
            />
          </div>
          <div className={styles.field}>
            <div className={styles.label}>{t('common.recurrenceTargetList')}</div>
            <Dropdown
              fluid
              selection
              options={targetListOptions}
              value={data.targetListId}
              onChange={(_, { value }) => handleFieldChange('targetListId', value)}
            />
          </div>
          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <div className={styles.label}>{t('common.recurrenceLeadDays')}</div>
              <Input
                fluid
                type="number"
                min={0}
                max={365}
                value={data.leadDays}
                onChange={(_, { value }) => handleFieldChange('leadDays', value)}
              />
            </div>
            <div className={classNames(styles.field, styles.enabledField)}>
              <Checkbox
                toggle
                label={t('common.recurrenceEnabled')}
                checked={data.isEnabled}
                onChange={(_, { checked }) => handleFieldChange('isEnabled', checked)}
              />
            </div>
          </div>
          <div className={styles.preview}>
            <div className={styles.label}>{t('common.recurrenceNextRuns')}</div>
            {isPreviewLoading && (
              <div className={styles.previewItem}>{t('common.recurrencePreviewLoading')}</div>
            )}
            {!isPreviewLoading &&
              previewItems.map((item) => (
                <div key={item.occurrenceAt} className={styles.previewItem}>
                  {formatInTimeZone(item.occurrenceAt, data.timezone, language)}
                </div>
              ))}
            {!isPreviewLoading && previewItems.length === 0 && (
              <div className={styles.previewItem}>{t('common.recurrenceNoPreview')}</div>
            )}
          </div>
          <div className={styles.buttons}>
            <Button
              type="submit"
              positive
              size="small"
              content={t('action.save')}
              disabled={isSaving}
            />
            {hasRule && (
              <Button
                type="button"
                size="small"
                content={
                  data.isEnabled
                    ? t('action.pauseRecurrence', { context: 'title' })
                    : t('action.resumeRecurrence', { context: 'title' })
                }
                disabled={isSaving}
                onClick={handleToggleEnabled}
              />
            )}
            {hasRule && (
              <Button
                type="button"
                negative
                size="small"
                content={t('action.deleteRecurrence', { context: 'title' })}
                disabled={isSaving}
                onClick={handleDelete}
              />
            )}
          </div>
        </Form>
      </Popup.Content>
    </>
  );
});

RecurrenceStep.propTypes = {
  cardId: PropTypes.string.isRequired,
  onBack: PropTypes.func,
  onClose: PropTypes.func.isRequired,
};

RecurrenceStep.defaultProps = {
  onBack: undefined,
};

export default RecurrenceStep;
