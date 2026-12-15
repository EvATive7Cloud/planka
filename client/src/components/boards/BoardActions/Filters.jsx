/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import camelCase from 'lodash/camelCase';
import debounce from 'lodash/debounce';
import upperFirst from 'lodash/upperFirst';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { useDidUpdate } from '../../../lib/hooks';
import { usePopup } from '../../../lib/popup';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import api from '../../../api';
import { BoardViews, DueFilterModes, LabelFilterModes } from '../../../constants/Enums';
import UserAvatar from '../../users/UserAvatar';
import globalStyles from '../../../styles.module.scss';
import FilterMenuStep from './FilterMenuStep';
import {
  clearLastFilter,
  clearSavedFilters,
  normalizeFilter,
  readLastFilter,
  readSavedFilters,
  writeLastFilter,
} from './useFilterStorage';

import styles from './Filters.module.scss';

// Membership comparison — order carries no meaning for a filter selection.
const sameIds = (a, b) => a.length === b.length && a.every((id) => b.includes(id));

const sortSavedFilters = (items) =>
  [...items].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));

const toSavedFilterFromServer = (item) => ({
  id: item.id,
  name: item.name,
  position: item.position,
  ...normalizeFilter(item.criteria || {}),
});

const DUE_FILTER_TRANSLATION_KEYS = {
  [DueFilterModes.OVERDUE]: 'common.dueFilterOverdue',
  [DueFilterModes.TODAY]: 'common.dueFilterToday',
  [DueFilterModes.THIS_WEEK]: 'common.dueFilterThisWeek',
  [DueFilterModes.NO_DUE_DATE]: 'common.dueFilterNoDueDate',
  [DueFilterModes.DUE_COMPLETED]: 'common.dueFilterCompleted',
};

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden="true"
      className={styles.chipCloseIcon}
    >
      <path d="M3 3l6 6M9 3l-6 6" />
    </svg>
  );
}

const FilterUserChip = React.memo(({ id, onRemove }) => {
  const selectUserById = useMemo(() => selectors.makeSelectUserById(), []);
  const user = useSelector((state) => selectUserById(state, id));

  const handleClick = useCallback(() => {
    onRemove(id);
  }, [id, onRemove]);

  if (!user) {
    return null;
  }

  return (
    <button type="button" className={styles.chip} title={user.name} onClick={handleClick}>
      <UserAvatar id={id} size="tiny" className={styles.chipAvatar} />
      <span className={styles.chipText}>{user.name}</span>
      <CloseIcon />
    </button>
  );
});

FilterUserChip.propTypes = {
  id: PropTypes.string.isRequired,
  onRemove: PropTypes.func.isRequired,
};

const FilterLabelChip = React.memo(({ id, isExcluded, onRemove }) => {
  const selectLabelById = useMemo(() => selectors.makeSelectLabelById(), []);
  const label = useSelector((state) => selectLabelById(state, id));

  const handleClick = useCallback(() => {
    onRemove(id);
  }, [id, onRemove]);

  if (!label) {
    return null;
  }

  return (
    <button type="button" className={styles.chip} title={label.name} onClick={handleClick}>
      <span
        className={classNames(
          styles.chipDot,
          globalStyles[`background${upperFirst(camelCase(label.color))}`],
        )}
      />
      <span className={classNames(styles.chipText, isExcluded && styles.chipTextExcluded)}>
        {label.name}
      </span>
      <CloseIcon />
    </button>
  );
});

FilterLabelChip.propTypes = {
  id: PropTypes.string.isRequired,
  isExcluded: PropTypes.bool,
  onRemove: PropTypes.func.isRequired,
};

FilterLabelChip.defaultProps = {
  isExcluded: false,
};

const FilterListChip = React.memo(({ id, onRemove }) => {
  const selectListById = useMemo(() => selectors.makeSelectListById(), []);
  const list = useSelector((state) => selectListById(state, id));
  const [t] = useTranslation();

  const handleClick = useCallback(() => {
    onRemove(id);
  }, [id, onRemove]);

  if (!list) {
    return null;
  }

  const label = list.name || t(`common.${list.type}`);

  return (
    <button type="button" className={styles.chip} title={label} onClick={handleClick}>
      <span className={styles.chipText}>{label}</span>
      <CloseIcon />
    </button>
  );
});

FilterListChip.propTypes = {
  id: PropTypes.string.isRequired,
  onRemove: PropTypes.func.isRequired,
};

const Filters = React.memo(() => {
  const board = useSelector(selectors.selectCurrentBoard);
  const userIds = useSelector(selectors.selectFilterUserIdsForCurrentBoard);
  const labelIds = useSelector(selectors.selectFilterLabelIdsForCurrentBoard);
  const excludedLabelIds = useSelector(selectors.selectFilterExcludedLabelIdsForCurrentBoard);
  const listIds = useSelector(selectors.selectFilterListIdsForCurrentBoard);
  const dueFilter = useSelector(selectors.selectFilterDueFilterForCurrentBoard);
  const currentUserId = useSelector(selectors.selectCurrentUserId);
  const accessToken = useSelector(selectors.selectAccessToken);

  const withCurrentUserSelector = useSelector(
    (state) => !!selectors.selectCurrentUserMembershipForCurrentBoard(state),
  );

  const dispatch = useDispatch();
  const [t] = useTranslation();
  const [search, setSearch] = useState(board.search);
  const [isSearchExpanded, setIsSearchExpanded] = useState(Boolean(board.search));
  const [savedFilters, setSavedFilters] = useState([]);
  // Cache-buster for the localStorage last-filter snapshot.
  const [storageRev, setStorageRev] = useState(0);

  const searchInputRef = useRef(null);

  const debouncedSearch = useMemo(
    () =>
      debounce((nextSearch) => {
        dispatch(entryActions.searchInCurrentBoard(nextSearch));
      }, 400),
    [dispatch],
  );

  // The `f` shortcut asks for the caret through the store, since it fires from
  // outside this tree. Watching the counter rather than a flag means a second
  // press brings the focus back even though nothing else changed.
  const filterFocusNonce = useSelector(selectors.selectFilterFocusNonce);
  const handledFocusNonceRef = useRef(filterFocusNonce);

  useEffect(() => {
    if (handledFocusNonceRef.current === filterFocusNonce) {
      return;
    }

    handledFocusNonceRef.current = filterFocusNonce;
    setIsSearchExpanded(true);

    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [filterFocusNonce]);

  useEffect(() => {
    if (isSearchExpanded && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isSearchExpanded]);

  useEffect(() => {
    let isCancelled = false;

    const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined;

    const loadSavedFilters = async () => {
      try {
        const { items } = await api.getSavedFilters(board.id, headers);

        if (isCancelled) {
          return;
        }

        const serverItems = (Array.isArray(items) ? items : []).map(toSavedFilterFromServer);
        const localItems = readSavedFilters(currentUserId, board.id);

        let uploadedItems = [];
        let hasUploadFailure = false;

        if (localItems.length > 0) {
          const existingNames = new Set(serverItems.map((item) => item.name));
          const pendingItems = localItems.filter((item) => !existingNames.has(item.name));
          const basePosition = serverItems.reduce(
            (maxPosition, item) => Math.max(maxPosition, item.position),
            0,
          );

          const results = await Promise.all(
            pendingItems.map(async (item, index) => {
              try {
                const { item: createdItem } = await api.createSavedFilter(
                  board.id,
                  {
                    name: item.name,
                    criteria: normalizeFilter(item),
                    position: basePosition + (index + 1) * 65536,
                  },
                  headers,
                );

                return toSavedFilterFromServer(createdItem);
              } catch {
                hasUploadFailure = true;
                return null;
              }
            }),
          );

          uploadedItems = results.filter(Boolean);
        }

        if (!isCancelled) {
          if (!hasUploadFailure) {
            clearSavedFilters(currentUserId, board.id);
          }

          setSavedFilters(sortSavedFilters([...serverItems, ...uploadedItems]));
        }
      } catch {
        if (!isCancelled) {
          setSavedFilters([]);
        }
      }
    };

    loadSavedFilters();

    return () => {
      isCancelled = true;
    };
  }, [accessToken, board.id, currentUserId]);

  const labelModes = useMemo(
    () => ({
      ...labelIds.reduce(
        (result, labelId) => ({
          ...result,
          [labelId]: LabelFilterModes.INCLUDE,
        }),
        {},
      ),
      ...excludedLabelIds.reduce(
        (result, labelId) => ({
          ...result,
          [labelId]: LabelFilterModes.EXCLUDE,
        }),
        {},
      ),
    }),
    [labelIds, excludedLabelIds],
  );

  const currentFilter = useMemo(
    () => ({
      userIds,
      labelIds,
      search: board.search || '',
      excludedLabelIds,
      listIds,
      noMember: !!board.filterNoMember,
      dueFilter: dueFilter || null,
    }),
    [board.filterNoMember, board.search, dueFilter, excludedLabelIds, labelIds, listIds, userIds],
  );

  const hasFilter =
    userIds.length > 0 ||
    labelIds.length > 0 ||
    excludedLabelIds.length > 0 ||
    listIds.length > 0 ||
    !!board.filterNoMember ||
    !!dueFilter ||
    currentFilter.search.length > 0;

  const isListView = board.view === BoardViews.LIST;
  const labelsCount = labelIds.length + excludedLabelIds.length;
  const activeFilterCount =
    userIds.length +
    labelsCount +
    (isListView ? listIds.length : 0) +
    (board.filterNoMember ? 1 : 0) +
    (dueFilter ? 1 : 0);

  const lastFilter = useMemo(
    () => (hasFilter ? null : readLastFilter(currentUserId, board.id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [board.id, currentUserId, hasFilter, storageRev],
  );

  const activeSavedFilterId = useMemo(() => {
    const match = savedFilters.find(
      (item) =>
        sameIds(item.userIds || [], currentFilter.userIds) &&
        sameIds(item.labelIds || [], currentFilter.labelIds) &&
        sameIds(item.excludedLabelIds || [], currentFilter.excludedLabelIds) &&
        sameIds(item.listIds || [], currentFilter.listIds) &&
        !!item.noMember === currentFilter.noMember &&
        (item.dueFilter || null) === currentFilter.dueFilter &&
        (item.search || '') === currentFilter.search,
    );

    return match && match.id;
  }, [currentFilter, savedFilters]);

  const invalidateLastFilter = useCallback(() => {
    clearLastFilter(currentUserId, board.id);
    setStorageRev((prevStorageRev) => prevStorageRev + 1);
  }, [board.id, currentUserId]);

  const cancelSearch = useCallback(() => {
    debouncedSearch.cancel();
    setSearch('');
    setIsSearchExpanded(false);
    dispatch(entryActions.searchInCurrentBoard(''));
    invalidateLastFilter();
  }, [dispatch, debouncedSearch, invalidateLastFilter]);

  const handleUserSelect = useCallback(
    (userId) => {
      dispatch(entryActions.addUserToFilterInCurrentBoard(userId));
    },
    [dispatch],
  );

  const handleUserDeselect = useCallback(
    (userId) => {
      dispatch(entryActions.removeUserFromFilterInCurrentBoard(userId));
      invalidateLastFilter();
    },
    [dispatch, invalidateLastFilter],
  );

  const isOnlyMine = userIds.includes(currentUserId);

  const handleToggleOnlyMine = useCallback(() => {
    if (isOnlyMine) {
      dispatch(entryActions.removeUserFromFilterInCurrentBoard(currentUserId));
      invalidateLastFilter();
    } else {
      dispatch(entryActions.addUserToFilterInCurrentBoard(currentUserId));
    }
  }, [currentUserId, dispatch, invalidateLastFilter, isOnlyMine]);

  const handleListSelect = useCallback(
    (listId) => {
      dispatch(entryActions.addListToFilterInCurrentBoard(listId));
    },
    [dispatch],
  );

  const handleListDeselect = useCallback(
    (listId) => {
      dispatch(entryActions.removeListFromFilterInCurrentBoard(listId));
      invalidateLastFilter();
    },
    [dispatch, invalidateLastFilter],
  );

  const handleLabelRemove = useCallback(
    (labelId) => {
      dispatch(entryActions.updateLabelFilterInCurrentBoard(labelId, LabelFilterModes.NONE));
      invalidateLastFilter();
    },
    [dispatch, invalidateLastFilter],
  );

  const handleLabelModeChange = useCallback(
    (labelId, mode) => {
      dispatch(entryActions.updateLabelFilterInCurrentBoard(labelId, mode));

      if (mode === LabelFilterModes.NONE) {
        invalidateLastFilter();
      }
    },
    [dispatch, invalidateLastFilter],
  );

  const handleDueFilterChange = useCallback(
    ({ currentTarget: { value } }) => {
      dispatch(entryActions.updateDueFilterInCurrentBoard(value || null));
      invalidateLastFilter();
    },
    [dispatch, invalidateLastFilter],
  );

  const handleDueFilterClear = useCallback(() => {
    dispatch(entryActions.updateDueFilterInCurrentBoard(null));
    invalidateLastFilter();
  }, [dispatch, invalidateLastFilter]);

  const handleSearchOpenClick = useCallback(() => {
    setIsSearchExpanded(true);
  }, []);

  const handleSearchChange = useCallback(
    ({ currentTarget: { value } }) => {
      setSearch(value);
      debouncedSearch(value);
    },
    [debouncedSearch],
  );

  const handleSearchKeyDown = useCallback(
    (event) => {
      if (event.key === 'Escape') {
        cancelSearch();
      }
    },
    [cancelSearch],
  );

  const handleSearchBlur = useCallback(() => {
    if (!search) {
      setIsSearchExpanded(false);
    }
  }, [search]);

  const handleNoMemberToggle = useCallback(() => {
    if (board.filterNoMember) {
      dispatch(entryActions.removeNoMemberFromFilterInCurrentBoard());
      invalidateLastFilter();
    } else {
      dispatch(entryActions.setNoMemberToFilterInCurrentBoard());
    }
  }, [board.filterNoMember, dispatch, invalidateLastFilter]);

  const clearCurrentFilter = useCallback(() => {
    userIds.forEach((userId) => {
      dispatch(entryActions.removeUserFromFilterInCurrentBoard(userId));
    });

    [...labelIds, ...excludedLabelIds].forEach((labelId) => {
      dispatch(entryActions.updateLabelFilterInCurrentBoard(labelId, LabelFilterModes.NONE));
    });

    listIds.forEach((listId) => {
      dispatch(entryActions.removeListFromFilterInCurrentBoard(listId));
    });

    if (board.filterNoMember) {
      dispatch(entryActions.removeNoMemberFromFilterInCurrentBoard());
    }

    if (dueFilter) {
      dispatch(entryActions.updateDueFilterInCurrentBoard(null));
    }

    debouncedSearch.cancel();
    setSearch('');
    setIsSearchExpanded(false);

    if (board.search) {
      dispatch(entryActions.searchInCurrentBoard(''));
    }
  }, [
    board.filterNoMember,
    board.search,
    debouncedSearch,
    dispatch,
    dueFilter,
    excludedLabelIds,
    labelIds,
    listIds,
    userIds,
  ]);

  const applyFilter = useCallback(
    (filter) => {
      if (filter.noMember) {
        dispatch(entryActions.setNoMemberToFilterInCurrentBoard());
      }

      (filter.userIds || []).forEach((userId) => {
        dispatch(entryActions.addUserToFilterInCurrentBoard(userId));
      });

      (filter.labelIds || []).forEach((labelId) => {
        dispatch(entryActions.updateLabelFilterInCurrentBoard(labelId, LabelFilterModes.INCLUDE));
      });

      (filter.excludedLabelIds || []).forEach((labelId) => {
        dispatch(entryActions.updateLabelFilterInCurrentBoard(labelId, LabelFilterModes.EXCLUDE));
      });

      (filter.listIds || []).forEach((listId) => {
        dispatch(entryActions.addListToFilterInCurrentBoard(listId));
      });

      if (filter.dueFilter) {
        dispatch(entryActions.updateDueFilterInCurrentBoard(filter.dueFilter));
      }

      if (filter.search) {
        debouncedSearch.cancel();
        setSearch(filter.search);
        setIsSearchExpanded(true);
        dispatch(entryActions.searchInCurrentBoard(filter.search));
      }
    },
    [debouncedSearch, dispatch],
  );

  const handleClearClick = useCallback(() => {
    writeLastFilter(currentUserId, board.id, currentFilter);
    clearCurrentFilter();
    setStorageRev((prevStorageRev) => prevStorageRev + 1);
  }, [board.id, clearCurrentFilter, currentFilter, currentUserId]);

  const handleRestoreClick = useCallback(() => {
    if (lastFilter) {
      applyFilter(lastFilter);
    }
  }, [applyFilter, lastFilter]);

  const handleSavedFilterApply = useCallback(
    (item) => {
      clearCurrentFilter();

      if (item.id !== activeSavedFilterId) {
        applyFilter(item);
      }
    },
    [activeSavedFilterId, applyFilter, clearCurrentFilter],
  );

  const handleSavedFilterRemove = useCallback(
    async (id) => {
      const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined;

      try {
        await api.deleteSavedFilter(id, headers);
        setSavedFilters((prevSavedFilters) => prevSavedFilters.filter((item) => item.id !== id));
      } catch {
        // The filter stays in the list so the deletion can be retried.
      }
    },
    [accessToken],
  );

  const handleSaveFilter = useCallback(
    async (name) => {
      const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined;
      const criteria = normalizeFilter(currentFilter);
      const existing = savedFilters.find((item) => item.name === name);

      try {
        if (existing) {
          const { item } = await api.updateSavedFilter(existing.id, { criteria }, headers);

          setSavedFilters((prevSavedFilters) =>
            sortSavedFilters(
              prevSavedFilters.map((savedFilter) =>
                savedFilter.id === existing.id ? toSavedFilterFromServer(item) : savedFilter,
              ),
            ),
          );
        } else {
          const { item } = await api.createSavedFilter(board.id, { name, criteria }, headers);

          setSavedFilters((prevSavedFilters) =>
            sortSavedFilters([...prevSavedFilters, toSavedFilterFromServer(item)]),
          );
        }
      } catch {
        // Nothing is added locally when the server rejects the save.
      }
    },
    [accessToken, board.id, currentFilter, savedFilters],
  );

  useDidUpdate(() => {
    setSearch(board.search);
    if (board.search) {
      setIsSearchExpanded(true);
    }
  }, [board.search]);

  const FilterMenuPopup = usePopup(FilterMenuStep);
  const showSearchInput = isSearchExpanded || Boolean(search);

  return (
    <div className={styles.wrapper}>
      <FilterMenuPopup
        userIds={userIds}
        labelModes={labelModes}
        labelsCount={labelsCount}
        listIds={listIds}
        isListView={isListView}
        noMember={!!board.filterNoMember}
        isOnlyMine={isOnlyMine}
        withCurrentUserSelector={withCurrentUserSelector}
        dueFilter={dueFilter}
        hasFilter={hasFilter}
        hasLastFilter={!!lastFilter}
        savedFilters={savedFilters}
        activeSavedFilterId={activeSavedFilterId}
        onToggleOnlyMine={handleToggleOnlyMine}
        onToggleNoMember={handleNoMemberToggle}
        onUserSelect={handleUserSelect}
        onUserDeselect={handleUserDeselect}
        onLabelModeChange={handleLabelModeChange}
        onListSelect={handleListSelect}
        onListDeselect={handleListDeselect}
        onDueFilterChange={handleDueFilterChange}
        onClear={handleClearClick}
        onRestore={handleRestoreClick}
        onSaveFilter={handleSaveFilter}
        onSavedFilterApply={handleSavedFilterApply}
        onSavedFilterRemove={handleSavedFilterRemove}
      >
        <button
          type="button"
          aria-label={t('common.filter')}
          title={t('common.filter')}
          className={classNames(
            styles.filterTrigger,
            activeFilterCount > 0 && styles.filterTriggerActive,
          )}
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={styles.filterTriggerIcon}
          >
            <path d="M2.25 3.25h11.5L9.5 8.25v4l-3 1.5v-5.5L2.25 3.25z" />
          </svg>
          <span className={styles.filterTriggerLabel}>{t('common.filter')}</span>
          {activeFilterCount > 0 && <span className={styles.filterBadge}>{activeFilterCount}</span>}
        </button>
      </FilterMenuPopup>

      {activeFilterCount > 0 && (
        <div className={styles.chips}>
          {board.filterNoMember && (
            <button type="button" className={styles.chip} onClick={handleNoMemberToggle}>
              <span className={styles.chipText}>{t('common.noMember')}</span>
              <CloseIcon />
            </button>
          )}
          {userIds.map((userId) => (
            <FilterUserChip key={userId} id={userId} onRemove={handleUserDeselect} />
          ))}
          {labelIds.map((labelId) => (
            <FilterLabelChip key={labelId} id={labelId} onRemove={handleLabelRemove} />
          ))}
          {excludedLabelIds.map((labelId) => (
            <FilterLabelChip key={labelId} id={labelId} isExcluded onRemove={handleLabelRemove} />
          ))}
          {isListView &&
            listIds.map((listId) => (
              <FilterListChip key={listId} id={listId} onRemove={handleListDeselect} />
            ))}
          {dueFilter && (
            <button type="button" className={styles.chip} onClick={handleDueFilterClear}>
              <span className={styles.chipText}>
                {`${t('common.dueFilter')}: ${t(DUE_FILTER_TRANSLATION_KEYS[dueFilter])}`}
              </span>
              <CloseIcon />
            </button>
          )}
          <button type="button" className={styles.clearButton} onClick={handleClearClick}>
            {t('common.filterClear')}
          </button>
        </div>
      )}

      {showSearchInput ? (
        <div className={styles.searchBox}>
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.55"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={styles.searchBoxIcon}
          >
            <circle cx="7.25" cy="7.25" r="4.5" />
            <path d="M10.75 10.75L13.75 13.75" />
          </svg>
          <input
            ref={searchInputRef}
            type="text"
            value={search}
            maxLength={128}
            placeholder={t('common.searchCards')}
            className={styles.searchInput}
            onChange={handleSearchChange}
            onKeyDown={handleSearchKeyDown}
            onBlur={handleSearchBlur}
          />
          <button
            type="button"
            aria-label={t('action.close')}
            className={styles.searchClearButton}
            onMouseDown={(event) => event.preventDefault()}
            onClick={cancelSearch}
          >
            <CloseIcon />
          </button>
        </div>
      ) : (
        <button
          type="button"
          title={t('common.searchCards')}
          aria-label={t('common.searchCards')}
          className={styles.searchIconButton}
          onClick={handleSearchOpenClick}
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.55"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={styles.searchIconSvg}
          >
            <circle cx="7.25" cy="7.25" r="4.5" />
            <path d="M10.75 10.75L13.75 13.75" />
          </svg>
        </button>
      )}
    </div>
  );
});

export default Filters;
