/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import upperFirst from 'lodash/upperFirst';
import camelCase from 'lodash/camelCase';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Icon, Loader } from 'semantic-ui-react';
import { push } from '../../../lib/redux-router';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import api from '../../../api';
import { useClosableModal } from '../../../hooks';
import Paths from '../../../constants/Paths';

import styles from './SearchPanel.module.scss';
import globalStyles from '../../../styles.module.scss';

const FIELD_TRANSLATION_KEYS = {
  name: 'common.searchFieldName',
  description: 'common.searchFieldDescription',
  task: 'common.searchFieldTask',
  comment: 'common.searchFieldComment',
  attachment: 'common.searchFieldAttachment',
};

const renderHighlighted = (text, highlights, markClassName) => {
  const nodes = [];
  let position = 0;

  highlights.forEach(({ start, end }) => {
    if (start > position) {
      nodes.push(<span key={`text-${position}`}>{text.slice(position, start)}</span>);
    }

    nodes.push(
      <mark key={`mark-${start}`} className={markClassName}>
        {text.slice(start, end)}
      </mark>,
    );

    position = Math.max(position, end);
  });

  if (position < text.length) {
    nodes.push(<span key={`text-${position}`}>{text.slice(position)}</span>);
  }

  return nodes;
};

const SearchPanel = React.memo(() => {
  const projects = useSelector(selectors.selectProjects);
  const accessToken = useSelector(selectors.selectAccessToken);

  const dispatch = useDispatch();
  const [t] = useTranslation();

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [projectId, setProjectId] = useState('');
  const [dueFrom, setDueFrom] = useState('');
  const [dueTo, setDueTo] = useState('');
  const [dueStatus, setDueStatus] = useState('');
  const [includeClosed, setIncludeClosed] = useState(false);
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const inputRef = useRef(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 250);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [query]);

  useEffect(() => {
    if (!debouncedQuery) {
      setItems([]);
      setIsLoading(false);
      setIsError(false);
      return undefined;
    }

    let cancelled = false;

    setIsLoading(true);
    setIsError(false);

    const params = {
      q: debouncedQuery,
      ...(projectId && { projectId }),
      ...(dueFrom && { dueFrom }),
      ...(dueTo && { dueTo }),
      ...(dueStatus && { isDueCompleted: dueStatus }),
      ...(includeClosed && { includeClosed: true }),
      limit: 30,
    };

    api
      .searchCards(params, {
        Authorization: `Bearer ${accessToken}`,
      })
      .then((body) => {
        if (cancelled) {
          return;
        }

        setItems(body.items);
        setIsLoading(false);
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        setItems([]);
        setIsError(true);
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, projectId, dueFrom, dueTo, dueStatus, includeClosed, accessToken]);

  const handleClose = useCallback(() => {
    dispatch(entryActions.closeModal());
  }, [dispatch]);

  const handleItemClick = useCallback(
    (cardId) => {
      dispatch(entryActions.closeModal());
      dispatch(push(Paths.CARDS.replace(':id', cardId)));
    },
    [dispatch],
  );

  const [ClosableModal] = useClosableModal();

  return (
    <ClosableModal closeIcon className={styles.modal} centered={false} onClose={handleClose}>
      <ClosableModal.Content className={styles.content}>
        <div className={styles.searchRow}>
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={styles.searchIcon}
          >
            <circle cx="7.25" cy="7.25" r="4.75" />
            <path d="M10.75 10.75L14 14" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            className={styles.searchInput}
            placeholder={t('common.searchPlaceholder')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div className={styles.filters}>
          <div className={styles.filter}>
            <span className={styles.filterLabel}>{t('common.searchFilterProject')}</span>
            <select
              aria-label={t('common.searchFilterProject')}
              className={styles.select}
              value={projectId}
              onChange={(event) => setProjectId(event.target.value)}
            >
              <option value="">{t('common.searchAllProjects')}</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.filter}>
            <span className={styles.filterLabel}>{t('common.searchDueStatus')}</span>
            <select
              aria-label={t('common.searchDueStatus')}
              className={styles.select}
              value={dueStatus}
              onChange={(event) => setDueStatus(event.target.value)}
            >
              <option value="">{t('common.searchDueStatusAny')}</option>
              <option value="false">{t('common.searchDueStatusOpen')}</option>
              <option value="true">{t('common.searchDueStatusCompleted')}</option>
            </select>
          </div>
          <div className={styles.filter}>
            <span className={styles.filterLabel}>{t('common.searchDueFrom')}</span>
            <input
              type="date"
              aria-label={t('common.searchDueFrom')}
              className={styles.dateInput}
              value={dueFrom}
              onChange={(event) => setDueFrom(event.target.value)}
            />
          </div>
          <div className={styles.filter}>
            <span className={styles.filterLabel}>{t('common.searchDueTo')}</span>
            <input
              type="date"
              aria-label={t('common.searchDueTo')}
              className={styles.dateInput}
              value={dueTo}
              onChange={(event) => setDueTo(event.target.value)}
            />
          </div>
          <label htmlFor="search-include-closed" className={styles.checkbox}>
            <input
              id="search-include-closed"
              type="checkbox"
              checked={includeClosed}
              onChange={(event) => setIncludeClosed(event.target.checked)}
            />
            <span>{t('common.searchIncludeClosed')}</span>
          </label>
        </div>
        <div className={styles.results}>
          {!debouncedQuery && <div className={styles.message}>{t('common.searchStartTyping')}</div>}
          {debouncedQuery && isLoading && (
            <div className={styles.message}>
              <Loader active inline size="small" />
            </div>
          )}
          {debouncedQuery && !isLoading && isError && (
            <div className={classNames(styles.message, styles.messageError)}>
              {t('common.searchError')}
            </div>
          )}
          {debouncedQuery && !isLoading && !isError && items.length === 0 && (
            <div className={styles.message}>{t('common.searchNoResults')}</div>
          )}
          {debouncedQuery &&
            !isLoading &&
            !isError &&
            items.map((item) => {
              const nameMatch = item.matches.find(({ field }) => field === 'name');
              const otherMatches = item.matches.filter(({ field }) => field !== 'name').slice(0, 3);

              return (
                <button
                  key={item.id}
                  type="button"
                  className={styles.item}
                  onClick={() => handleItemClick(item.id)}
                >
                  <div className={styles.itemTitle}>
                    {nameMatch
                      ? renderHighlighted(nameMatch.snippet, nameMatch.highlights, styles.mark)
                      : item.name}
                  </div>
                  <div className={styles.itemPath}>
                    <span>{item.projectName}</span>
                    <span className={styles.pathSeparator}>/</span>
                    <span>{item.boardName}</span>
                    <span className={styles.pathSeparator}>/</span>
                    <span>{item.listName || t(`common.${item.listType}`)}</span>
                  </div>
                  {(item.labels.length > 0 || item.dueDate) && (
                    <div className={styles.itemMeta}>
                      {item.labels.map((label) => (
                        <span key={label.id} className={styles.labelChip}>
                          <span
                            className={classNames(
                              styles.labelDot,
                              globalStyles[`background${upperFirst(camelCase(label.color))}`],
                            )}
                          />
                          {label.name}
                        </span>
                      ))}
                      {item.dueDate && (
                        <span
                          className={classNames(
                            styles.dueDate,
                            item.isDueCompleted && styles.dueDateCompleted,
                          )}
                        >
                          <Icon name="calendar outline" />
                          {t('format:date', {
                            value: item.dueDate,
                            postProcess: 'formatDate',
                          })}
                        </span>
                      )}
                    </div>
                  )}
                  {otherMatches.map((match) => (
                    <div key={`${match.field}-${match.snippet}`} className={styles.match}>
                      <span className={styles.matchField}>
                        {t(FIELD_TRANSLATION_KEYS[match.field])}
                      </span>
                      <span className={styles.matchText}>
                        {renderHighlighted(match.snippet, match.highlights, styles.mark)}
                      </span>
                    </div>
                  ))}
                </button>
              );
            })}
        </div>
      </ClosableModal.Content>
    </ClosableModal>
  );
});

export default SearchPanel;
