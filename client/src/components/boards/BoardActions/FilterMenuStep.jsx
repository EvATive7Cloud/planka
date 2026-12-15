/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useTranslation } from 'react-i18next';
import { Popup } from '../../../lib/custom-ui';

import { useSteps } from '../../../hooks';
import { DueFilterModes } from '../../../constants/Enums';
import BoardMembershipsStep from '../../board-memberships/BoardMembershipsStep';
import LabelsStep from '../../labels/LabelsStep';
import ListsFilterStep from '../../lists/ListsFilterStep';
import SaveFilterStep from './SaveFilterStep';
import SavedFiltersStep from './SavedFiltersStep';

import styles from './FilterMenuStep.module.scss';

const StepTypes = {
  MEMBERS: 'MEMBERS',
  LABELS: 'LABELS',
  LISTS: 'LISTS',
  SAVE: 'SAVE',
  SAVED: 'SAVED',
};

const FilterMenuStep = React.memo(
  ({
    userIds,
    labelModes,
    labelsCount,
    listIds,
    isListView,
    noMember,
    isOnlyMine,
    withCurrentUserSelector,
    dueFilter,
    hasFilter,
    hasLastFilter,
    savedFilters,
    activeSavedFilterId,
    onToggleOnlyMine,
    onToggleNoMember,
    onUserSelect,
    onUserDeselect,
    onLabelModeChange,
    onListSelect,
    onListDeselect,
    onDueFilterChange,
    onClear,
    onRestore,
    onSaveFilter,
    onSavedFilterApply,
    onSavedFilterRemove,
    onClose,
  }) => {
    const [t] = useTranslation();
    const [step, openStep, handleBack] = useSteps();

    const handleMembersClick = useCallback(() => {
      openStep(StepTypes.MEMBERS);
    }, [openStep]);

    const handleLabelsClick = useCallback(() => {
      openStep(StepTypes.LABELS);
    }, [openStep]);

    const handleListsClick = useCallback(() => {
      openStep(StepTypes.LISTS);
    }, [openStep]);

    const handleSaveClick = useCallback(() => {
      openStep(StepTypes.SAVE);
    }, [openStep]);

    const handleManageSavedClick = useCallback(() => {
      openStep(StepTypes.SAVED);
    }, [openStep]);

    const handleClearClick = useCallback(() => {
      onClear();
      onClose();
    }, [onClear, onClose]);

    const handleRestoreClick = useCallback(() => {
      onRestore();
      onClose();
    }, [onRestore, onClose]);

    const handleSavedItemClick = useCallback(
      (item) => {
        onSavedFilterApply(item);
        onClose();
      },
      [onSavedFilterApply, onClose],
    );

    if (step) {
      switch (step.type) {
        case StepTypes.MEMBERS:
          return (
            <BoardMembershipsStep
              currentUserIds={userIds}
              title="common.filterByMembers"
              onUserSelect={onUserSelect}
              onUserDeselect={onUserDeselect}
              onBack={handleBack}
            />
          );
        case StepTypes.LABELS:
          return (
            <LabelsStep
              currentIds={[]}
              currentModes={labelModes}
              isFilterModeEnabled
              title="common.filterByLabels"
              onModeChange={onLabelModeChange}
              onBack={handleBack}
            />
          );
        case StepTypes.LISTS:
          return (
            <ListsFilterStep
              currentIds={listIds}
              title="common.filterByLists"
              onSelect={onListSelect}
              onDeselect={onListDeselect}
              onBack={handleBack}
            />
          );
        case StepTypes.SAVE:
          return <SaveFilterStep onSave={onSaveFilter} onBack={handleBack} onClose={onClose} />;
        case StepTypes.SAVED:
          return (
            <SavedFiltersStep
              items={savedFilters}
              activeId={activeSavedFilterId}
              onApply={onSavedFilterApply}
              onRemove={onSavedFilterRemove}
              onBack={handleBack}
              onClose={onClose}
            />
          );
        default:
      }
    }

    return (
      <>
        <Popup.Header>{t('common.filter')}</Popup.Header>
        <Popup.Content>
          <div className={styles.panel}>
            <div className={styles.section}>
              {withCurrentUserSelector && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={isOnlyMine}
                  className={styles.row}
                  onClick={onToggleOnlyMine}
                >
                  <span className={styles.rowLabel}>{t('common.filterOnlyMine')}</span>
                  <span className={classNames(styles.switch, isOnlyMine && styles.switchChecked)}>
                    <span className={styles.switchThumb} />
                  </span>
                </button>
              )}
              <button
                type="button"
                role="switch"
                aria-checked={noMember}
                className={styles.row}
                onClick={onToggleNoMember}
              >
                <span className={styles.rowLabel}>{t('common.noMember')}</span>
                <span className={classNames(styles.switch, noMember && styles.switchChecked)}>
                  <span className={styles.switchThumb} />
                </span>
              </button>
            </div>
            <div className={styles.divider} />
            <div className={styles.section}>
              <button type="button" className={styles.row} onClick={handleMembersClick}>
                <span className={styles.rowLabel}>{t('common.members')}</span>
                <span className={styles.rowMeta}>
                  {userIds.length > 0 && <span className={styles.count}>{userIds.length}</span>}
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className={styles.chevron}
                  >
                    <path d="M6.25 4.25L10 8l-3.75 3.75" />
                  </svg>
                </span>
              </button>
              <button type="button" className={styles.row} onClick={handleLabelsClick}>
                <span className={styles.rowLabel}>{t('common.labels')}</span>
                <span className={styles.rowMeta}>
                  {labelsCount > 0 && <span className={styles.count}>{labelsCount}</span>}
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className={styles.chevron}
                  >
                    <path d="M6.25 4.25L10 8l-3.75 3.75" />
                  </svg>
                </span>
              </button>
              {isListView && (
                <button type="button" className={styles.row} onClick={handleListsClick}>
                  <span className={styles.rowLabel}>{t('common.lists')}</span>
                  <span className={styles.rowMeta}>
                    {listIds.length > 0 && <span className={styles.count}>{listIds.length}</span>}
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className={styles.chevron}
                    >
                      <path d="M6.25 4.25L10 8l-3.75 3.75" />
                    </svg>
                  </span>
                </button>
              )}
              <div className={styles.dueRow}>
                <span className={styles.rowLabel}>{t('common.dueFilter')}</span>
                <select
                  aria-label={t('common.dueFilter')}
                  value={dueFilter || ''}
                  className={styles.dueSelect}
                  onChange={onDueFilterChange}
                >
                  <option value="">{t('common.all')}</option>
                  <option value={DueFilterModes.OVERDUE}>{t('common.dueFilterOverdue')}</option>
                  <option value={DueFilterModes.TODAY}>{t('common.dueFilterToday')}</option>
                  <option value={DueFilterModes.THIS_WEEK}>{t('common.dueFilterThisWeek')}</option>
                  <option value={DueFilterModes.NO_DUE_DATE}>
                    {t('common.dueFilterNoDueDate')}
                  </option>
                  <option value={DueFilterModes.DUE_COMPLETED}>
                    {t('common.dueFilterCompleted')}
                  </option>
                </select>
              </div>
            </div>
            {savedFilters.length > 0 && (
              <>
                <div className={styles.divider} />
                <div className={styles.section}>
                  <div className={styles.sectionHeader}>
                    <span className={styles.sectionTitle}>
                      {t('common.savedFilters', { context: 'title' })}
                    </span>
                    <button
                      type="button"
                      className={styles.manageButton}
                      onClick={handleManageSavedClick}
                    >
                      {t('action.edit', { context: 'title' })}
                    </button>
                  </div>
                  <div className={styles.savedList}>
                    {savedFilters.map((item) => {
                      const isActive = item.id === activeSavedFilterId;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={classNames(styles.row, isActive && styles.rowActive)}
                          onClick={() => handleSavedItemClick(item)}
                        >
                          <span className={styles.savedName}>{item.name}</span>
                          {isActive && (
                            <svg
                              viewBox="0 0 16 16"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                              className={styles.checkIcon}
                            >
                              <path d="M3.5 8.5l3 3 6-6.5" />
                            </svg>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
            {(hasFilter || hasLastFilter) && (
              <>
                <div className={styles.divider} />
                <div className={styles.footer}>
                  {hasFilter && (
                    <>
                      <button
                        type="button"
                        className={styles.footerButton}
                        onClick={handleSaveClick}
                      >
                        {t('common.saveFilter', { context: 'title' })}
                      </button>
                      <button
                        type="button"
                        className={classNames(styles.footerButton, styles.footerButtonDanger)}
                        onClick={handleClearClick}
                      >
                        {t('common.clearFilter')}
                      </button>
                    </>
                  )}
                  {!hasFilter && hasLastFilter && (
                    <button
                      type="button"
                      className={styles.footerButton}
                      onClick={handleRestoreClick}
                    >
                      {t('common.restoreFilter')}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </Popup.Content>
      </>
    );
  },
);

FilterMenuStep.propTypes = {
  userIds: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  labelModes: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  labelsCount: PropTypes.number.isRequired,
  listIds: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  isListView: PropTypes.bool.isRequired,
  noMember: PropTypes.bool.isRequired,
  isOnlyMine: PropTypes.bool.isRequired,
  withCurrentUserSelector: PropTypes.bool.isRequired,
  dueFilter: PropTypes.string,
  hasFilter: PropTypes.bool.isRequired,
  hasLastFilter: PropTypes.bool.isRequired,
  savedFilters: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  activeSavedFilterId: PropTypes.string,
  onToggleOnlyMine: PropTypes.func.isRequired,
  onToggleNoMember: PropTypes.func.isRequired,
  onUserSelect: PropTypes.func.isRequired,
  onUserDeselect: PropTypes.func.isRequired,
  onLabelModeChange: PropTypes.func.isRequired,
  onListSelect: PropTypes.func.isRequired,
  onListDeselect: PropTypes.func.isRequired,
  onDueFilterChange: PropTypes.func.isRequired,
  onClear: PropTypes.func.isRequired,
  onRestore: PropTypes.func.isRequired,
  onSaveFilter: PropTypes.func.isRequired,
  onSavedFilterApply: PropTypes.func.isRequired,
  onSavedFilterRemove: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

FilterMenuStep.defaultProps = {
  dueFilter: null,
  activeSavedFilterId: undefined,
};

export default FilterMenuStep;
