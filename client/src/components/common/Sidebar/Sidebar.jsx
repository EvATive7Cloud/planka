/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useMemo, useState } from 'react';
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
      <Icon name="columns" className={styles.boardIcon} />
      <span className={styles.itemText}>{board.name}</span>
    </Link>
  );
});

BoardItem.propTypes = {
  id: PropTypes.string.isRequired,
};

const ProjectItem = React.memo(({ id, isActive, isExpanded, onToggle }) => {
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

  return (
    <div className={styles.project}>
      <div
        className={classNames(styles.projectRow, isActive && styles.itemActive)}
        role="button"
        tabIndex={0}
        onClick={() => onToggle(id)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onToggle(id);
          }
        }}
      >
        <Icon
          name={isExpanded ? 'caret down' : 'caret right'}
          className={styles.caretIcon}
          onClick={(event) => {
            event.stopPropagation();
            onToggle(id);
          }}
        />
        <Link
          to={
            boardIds.length > 0
              ? Paths.BOARDS.replace(':id', boardIds[0])
              : Paths.PROJECTS.replace(':id', id)
          }
          className={styles.projectLink}
          title={project.name}
        >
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
            <Icon fitted name="setting" size="small" />
          </button>
        )}
      </div>
      {isExpanded && boardIds.length > 0 && (
        <div className={styles.boards}>
          {boardIds.map((boardId) => (
            <BoardItem key={boardId} id={boardId} />
          ))}
        </div>
      )}
    </div>
  );
});

ProjectItem.propTypes = {
  id: PropTypes.string.isRequired,
  isActive: PropTypes.bool.isRequired,
  isExpanded: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
};

const Sidebar = React.memo(() => {
  const user = useSelector(selectors.selectCurrentUser);
  const projectIds = useSelector(selectors.selectProjectIdsForCurrentUser);
  const favoriteProjectIds = useSelector(selectors.selectFavoriteProjectIdsForCurrentUser);
  const { projectId: currentProjectId } = useSelector(selectors.selectPath);

  const isCollapsed = user.isSidebarCollapsed;

  const dispatch = useDispatch();
  const [t] = useTranslation();

  const [expandedProjectIds, setExpandedProjectIds] = useState(() =>
    currentProjectId ? [currentProjectId] : [],
  );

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

  const expandedIds = currentProjectId
    ? [...new Set([...expandedProjectIds, currentProjectId])]
    : expandedProjectIds;

  const favoriteProjectIdSet = new Set(favoriteProjectIds);
  const remainingProjectIds = projectIds.filter((id) => !favoriteProjectIdSet.has(id));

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
        {!isCollapsed && favoriteProjectIds.length > 0 && (
          <div className={styles.section}>
            <div className={styles.sectionLabel}>{t('common.favorites')}</div>
            {favoriteProjectIds.map((id) => (
              <ProjectItem
                key={id}
                id={id}
                isActive={id === currentProjectId}
                isExpanded={expandedIds.includes(id)}
                onToggle={handleToggleProject}
              />
            ))}
          </div>
        )}
        <div className={styles.section}>
          {!isCollapsed && (
            <div className={styles.sectionLabel}>
              {favoriteProjectIds.length > 0 && t('common.projects')}
            </div>
          )}
          {remainingProjectIds.map((id) => (
            <ProjectItem
              key={id}
              id={id}
              isActive={id === currentProjectId}
              isExpanded={expandedIds.includes(id)}
              onToggle={handleToggleProject}
            />
          ))}
        </div>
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
              {user.name}
              <Icon name="setting" className={styles.userSettingsIcon} />
            </span>
          )}
        </button>
      </div>
    </aside>
  );
});

export default Sidebar;
