/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback } from 'react';
import classNames from 'classnames';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from 'semantic-ui-react';
import { Tooltip } from '../../../lib/custom-ui';
import { usePopup } from '../../../lib/popup';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import Paths from '../../../constants/Paths';
import { BoardMembershipRoles, BoardViews, UserRoles } from '../../../constants/Enums';
import Config from '../../../constants/Config';
import UserAvatar from '../../users/UserAvatar';
import UserActionsStep from '../../users/UserActionsStep';
import NotificationsStep from '../../notifications/NotificationsStep';
import ProjectsStep from './ProjectsStep';
import BoardsStep from './BoardsStep';

import styles from './Header.module.scss';

const LEFT_POPUP_PROPS = {
  position: 'bottom left',
};

const RIGHT_POPUP_PROPS = {
  position: 'bottom right',
};

const Header = React.memo(() => {
  const user = useSelector(selectors.selectCurrentUser);
  const project = useSelector(selectors.selectCurrentProject);
  const board = useSelector(selectors.selectCurrentBoard);
  const notificationIds = useSelector(selectors.selectNotificationIdsForCurrentUser);
  const favoriteProjectIds = useSelector(selectors.selectFavoriteProjectIdsForCurrentUser);
  const isEditModeEnabled = useSelector(selectors.selectIsEditModeEnabled);

  const { withEditModeToggler, canEditProject } = useSelector((state) => {
    if (!project) {
      return {
        withEditModeToggler: false,
        canEditProject: false,
      };
    }

    const isAdminInSharedProject = user.role === UserRoles.ADMIN && !project.ownerProjectManagerId;
    const isManager = selectors.selectIsCurrentUserManagerForCurrentProject(state);

    if (isAdminInSharedProject || isManager) {
      return {
        withEditModeToggler: true,
        canEditProject: isEditModeEnabled,
      };
    }

    if (!board) {
      return {
        withEditModeToggler: false,
        canEditProject: false,
      };
    }

    const boardMembership = selectors.selectCurrentUserMembershipForCurrentBoard(state);
    const isEditor = !!boardMembership && boardMembership.role === BoardMembershipRoles.EDITOR;

    return {
      withEditModeToggler: board.view === BoardViews.KANBAN && isEditor,
      canEditProject: false,
    };
  }, shallowEqual);

  const dispatch = useDispatch();
  const [t] = useTranslation();

  const handleToggleEditModeClick = useCallback(() => {
    dispatch(entryActions.toggleEditMode(!isEditModeEnabled));
  }, [isEditModeEnabled, dispatch]);

  const handleProjectSettingsClick = useCallback(() => {
    if (!canEditProject) {
      return;
    }

    dispatch(entryActions.openProjectSettingsModal());
  }, [canEditProject, dispatch]);

  const ProjectsPopup = usePopup(ProjectsStep, LEFT_POPUP_PROPS);
  const BoardsPopup = usePopup(BoardsStep, LEFT_POPUP_PROPS);
  const NotificationsPopup = usePopup(NotificationsStep, RIGHT_POPUP_PROPS);
  const UserActionsPopup = usePopup(UserActionsStep, RIGHT_POPUP_PROPS);

  const shortcutLabel = Config.IS_MAC ? '⌘K' : 'Ctrl K';

  return (
    <header className={styles.wrapper}>
      <div className={styles.left}>
        {!project ? (
          <div className={styles.homeNav}>
            <Link to={Paths.ROOT} className={classNames(styles.logo, styles.title)}>
              PLANKA
            </Link>
            {favoriteProjectIds.length > 0 && (
              <ProjectsPopup>
                <button
                  type="button"
                  className={classNames(styles.item, styles.itemHoverable, styles.favoritesButton)}
                  title={t('common.favorites')}
                  aria-label={t('common.favorites')}
                >
                  <svg
                    viewBox="0 0 16 16"
                    fill="currentColor"
                    aria-hidden="true"
                    className={styles.favoritesIcon}
                  >
                    <path d="M8 2.2l1.72 3.49 3.85.56-2.78 2.71.66 3.83L8 10.98l-3.45 1.81.66-3.83-2.78-2.71 3.85-.56L8 2.2z" />
                  </svg>
                </button>
              </ProjectsPopup>
            )}
          </div>
        ) : (
          <nav className={styles.breadcrumbs} aria-label="breadcrumb">
            <Tooltip content={t('action.returnToProjects')}>
              <Link to={Paths.ROOT} className={classNames(styles.item, styles.itemHoverable)}>
                <Icon fitted name="arrow left" />
              </Link>
            </Tooltip>
            <div className={styles.projectGroup}>
              <ProjectsPopup>
                <button
                  type="button"
                  className={classNames(styles.projectName, styles.itemHoverable)}
                  title={project.name}
                  aria-label={t('common.switchProject')}
                >
                  <span className={styles.breadcrumbText}>{project.name}</span>
                </button>
              </ProjectsPopup>
              {canEditProject && (
                <Tooltip content={t('common.openProjectSettings')}>
                  <button
                    type="button"
                    aria-label={t('common.openProjectSettings')}
                    className={classNames(styles.item, styles.itemHoverable, styles.editButton)}
                    onClick={handleProjectSettingsClick}
                  >
                    <Icon fitted name="pencil" />
                  </button>
                </Tooltip>
              )}
            </div>
            <span className={styles.separator}>/</span>
            <BoardsPopup>
              <button
                type="button"
                className={classNames(
                  styles.boardTrigger,
                  styles.itemHoverable,
                  !board && styles.boardTriggerPlaceholder,
                )}
                title={board ? board.name : t('common.selectBoard')}
                aria-label={t('common.switchBoard')}
              >
                <span className={styles.breadcrumbText}>
                  {board ? board.name : t('common.selectBoard')}
                </span>
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.65"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className={styles.chevronIcon}
                >
                  <path d="M4.25 6.25L8 10L11.75 6.25" />
                </svg>
              </button>
            </BoardsPopup>
          </nav>
        )}
      </div>
      <button
        type="button"
        className={styles.searchSlot}
        onClick={() => dispatch(entryActions.openSearchModal())}
      >
        <Icon fitted name="search" className={styles.searchIcon} />
        <span className={styles.searchText}>{t('common.searchPlaceholder')}</span>
        <kbd className={styles.searchShortcut}>{shortcutLabel}</kbd>
      </button>
      <div className={styles.right}>
        {withEditModeToggler && (
          <Tooltip
            content={t(isEditModeEnabled ? 'action.disableEditMode' : 'action.enableEditMode')}
          >
            <button
              type="button"
              className={classNames(
                styles.item,
                styles.itemHoverable,
                isEditModeEnabled && styles.itemActive,
              )}
              onClick={handleToggleEditModeClick}
            >
              <Icon
                fitted
                name={isEditModeEnabled ? 'unlock' : 'lock'}
                className={classNames(!isEditModeEnabled && styles.itemIconMuted)}
              />
            </button>
          </Tooltip>
        )}
        <NotificationsPopup>
          <Tooltip content={t('common.openNotifications')}>
            <button type="button" className={classNames(styles.item, styles.itemHoverable)}>
              <Icon fitted name="bell" />
              {notificationIds.length > 0 && (
                <span className={styles.notification}>{notificationIds.length}</span>
              )}
            </button>
          </Tooltip>
        </NotificationsPopup>
        <UserActionsPopup>
          <button
            type="button"
            className={classNames(styles.item, styles.itemHoverable, styles.userButton)}
          >
            <span className={styles.userName}>{user.name}</span>
            <UserAvatar id={user.id} size="small" />
          </button>
        </UserActionsPopup>
      </div>
    </header>
  );
});

export default Header;
