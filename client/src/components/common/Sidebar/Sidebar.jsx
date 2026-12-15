/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icon } from 'semantic-ui-react';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import Paths from '../../../constants/Paths';
import { UserRoles } from '../../../constants/Enums';
import UserAvatar from '../../users/UserAvatar';

import styles from './Sidebar.module.scss';

const BoardItem = React.memo(({ id }) => {
  const selectBoardById = useMemo(() => selectors.makeSelectBoardById(), []);

  const board = useSelector((state) => selectBoardById(state, id));
  const isActive = useSelector((state) => selectors.selectPath(state).boardId === id);

  if (!board) {
    return null;
  }

  return (
    <Link
      to={Paths.BOARDS.replace(':id', id)}
      title={board.name}
      className={classNames(styles.boardLink, isActive && styles.itemActive)}
    >
      <Icon fitted name="columns" className={styles.boardIcon} />
      <span className={styles.itemText}>{board.name}</span>
    </Link>
  );
});

BoardItem.propTypes = {
  id: PropTypes.string.isRequired,
};

const ProjectItem = React.memo(
  ({ id, isActive, isRowActive, isCollapsed, isExpanded, onToggle }) => {
    const selectProjectById = useMemo(() => selectors.makeSelectProjectById(), []);
    const selectBoardIdsByProjectId = useMemo(() => selectors.makeSelectBoardIdsByProjectId(), []);

    const project = useSelector((state) => selectProjectById(state, id));
    const boardIds = useSelector((state) => selectBoardIdsByProjectId(state, id));

    const canEdit = useSelector((state) => {
      if (!isActive) {
        return false;
      }

      const { role } = selectors.selectCurrentUser(state);
      if (role === UserRoles.ADMIN && !project.ownerProjectManagerId) {
        return true;
      }

      return selectors.selectIsCurrentUserManagerForCurrentProject(state);
    });

    const dispatch = useDispatch();
    const [t] = useTranslation();

    const hasBoards = boardIds.length > 0;
    const isProjectExpanded = !isCollapsed && hasBoards && isExpanded;

    const handleToggleClick = useCallback(
      (event) => {
        event.stopPropagation();
        event.preventDefault();
        if (hasBoards) {
          onToggle(id);
        }
      },
      [hasBoards, id, onToggle],
    );

    const handleSettingsClick = useCallback(
      (event) => {
        event.stopPropagation();
        event.preventDefault();
        dispatch(entryActions.openProjectSettingsModal());
      },
      [dispatch],
    );

    if (!project) {
      return null;
    }

    const projectTarget = hasBoards
      ? Paths.BOARDS.replace(':id', boardIds[0])
      : Paths.PROJECTS.replace(':id', id);

    if (isCollapsed) {
      return (
        <div className={styles.project}>
          <Link
            to={projectTarget}
            title={project.name}
            className={classNames(styles.collapsedProjectLink, isActive && styles.itemActive)}
          >
            {project.name.trim().charAt(0).toUpperCase()}
          </Link>
        </div>
      );
    }

    return (
      <div className={styles.project}>
        <div className={classNames(styles.projectRow, isRowActive && styles.itemActive)}>
          <button
            type="button"
            className={classNames(styles.caretButton, !hasBoards && styles.caretButtonDisabled)}
            aria-expanded={hasBoards ? isProjectExpanded : undefined}
            aria-label={project.name}
            tabIndex={hasBoards ? 0 : -1}
            onClick={handleToggleClick}
          >
            <Icon
              fitted
              name="caret right"
              className={classNames(
                styles.caretIcon,
                isProjectExpanded && styles.caretIconExpanded,
              )}
            />
          </button>
          <Link to={projectTarget} className={styles.projectLink} title={project.name}>
            {project.name}
          </Link>
          {canEdit && (
            <button
              type="button"
              className={styles.settingsButton}
              aria-label={t('common.openProjectSettings')}
              title={t('common.openProjectSettings')}
              onClick={handleSettingsClick}
            >
              <Icon fitted name="setting" />
            </button>
          )}
        </div>
        {isProjectExpanded && (
          <div className={styles.boards}>
            {boardIds.map((boardId) => (
              <BoardItem key={boardId} id={boardId} />
            ))}
          </div>
        )}
      </div>
    );
  },
);

ProjectItem.propTypes = {
  id: PropTypes.string.isRequired,
  isActive: PropTypes.bool.isRequired,
  isRowActive: PropTypes.bool.isRequired,
  isCollapsed: PropTypes.bool.isRequired,
  isExpanded: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
};

const Sidebar = React.memo(() => {
  const user = useSelector(selectors.selectCurrentUser);
  const projectIds = useSelector(selectors.selectProjectIdsForCurrentUser);
  const favoriteProjectIds = useSelector(selectors.selectFavoriteProjectIdsForCurrentUser);
  const { projectId: currentProjectId, boardId: currentBoardId } = useSelector(
    selectors.selectPath,
  );

  const isCollapsed = user.isSidebarCollapsed;

  const dispatch = useDispatch();
  const [t] = useTranslation();

  const [expandedProjectIds, setExpandedProjectIds] = useState(() =>
    currentProjectId ? [currentProjectId] : [],
  );

  useEffect(() => {
    if (!currentProjectId) {
      return;
    }

    setExpandedProjectIds((ids) =>
      ids.includes(currentProjectId) ? ids : [...ids, currentProjectId],
    );
  }, [currentProjectId]);

  const handleToggleProject = useCallback((id) => {
    setExpandedProjectIds((ids) =>
      ids.includes(id) ? ids.filter((itemId) => itemId !== id) : [...ids, id],
    );
  }, []);

  const handleCollapseClick = useCallback(() => {
    dispatch(entryActions.updateCurrentUser({ isSidebarCollapsed: !isCollapsed }));
  }, [dispatch, isCollapsed]);

  const handleSettingsClick = useCallback(() => {
    dispatch(entryActions.openUserSettingsModal());
  }, [dispatch]);

  const favoriteProjectIdSet = new Set(favoriteProjectIds);
  const remainingProjectIds = projectIds.filter((id) => !favoriteProjectIdSet.has(id));
  const collapsedProjectIds = [...favoriteProjectIds, ...remainingProjectIds];

  return (
    <aside className={classNames(styles.wrapper, isCollapsed && styles.wrapperCollapsed)}>
      <div className={styles.top}>
        <button
          type="button"
          className={styles.iconButton}
          aria-label={t(isCollapsed ? 'common.expandSidebar' : 'common.collapseSidebar')}
          title={t(isCollapsed ? 'common.expandSidebar' : 'common.collapseSidebar')}
          onClick={handleCollapseClick}
        >
          <Icon fitted name="bars" />
        </button>
        {!isCollapsed && <span className={styles.sectionTitle}>{t('common.projects')}</span>}
      </div>
      <div className={styles.scroll}>
        {isCollapsed ? (
          <div className={styles.section}>
            {collapsedProjectIds.map((id) => (
              <ProjectItem
                key={id}
                id={id}
                isActive={id === currentProjectId}
                isRowActive={id === currentProjectId}
                isCollapsed
                isExpanded={false}
                onToggle={handleToggleProject}
              />
            ))}
          </div>
        ) : (
          <>
            {favoriteProjectIds.length > 0 && (
              <div className={styles.section}>
                <div className={styles.sectionLabel}>{t('common.favorites')}</div>
                {favoriteProjectIds.map((id) => (
                  <ProjectItem
                    key={id}
                    id={id}
                    isActive={id === currentProjectId}
                    isRowActive={id === currentProjectId && !currentBoardId}
                    isCollapsed={false}
                    isExpanded={expandedProjectIds.includes(id)}
                    onToggle={handleToggleProject}
                  />
                ))}
              </div>
            )}
            {remainingProjectIds.length > 0 && (
              <div className={styles.section}>
                {favoriteProjectIds.length > 0 && (
                  <div className={styles.sectionLabel}>{t('common.projects')}</div>
                )}
                {remainingProjectIds.map((id) => (
                  <ProjectItem
                    key={id}
                    id={id}
                    isActive={id === currentProjectId}
                    isRowActive={id === currentProjectId && !currentBoardId}
                    isCollapsed={false}
                    isExpanded={expandedProjectIds.includes(id)}
                    onToggle={handleToggleProject}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
      <div className={styles.footer}>
        <button
          type="button"
          className={styles.userButton}
          title={t('common.settings', { context: 'title' })}
          onClick={handleSettingsClick}
        >
          <UserAvatar id={user.id} size="small" />
          {!isCollapsed && (
            <span className={styles.userName}>
              <span className={styles.itemText}>{user.name}</span>
              <Icon fitted name="setting" className={styles.userSettingsIcon} />
            </span>
          )}
        </button>
      </div>
    </aside>
  );
});

export default Sidebar;
