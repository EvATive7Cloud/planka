/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback } from 'react';
import classNames from 'classnames';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button, Icon } from 'semantic-ui-react';
import { Tooltip } from '../../../lib/custom-ui';
import { usePopup } from '../../../lib/popup';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import Paths from '../../../constants/Paths';
import { BoardMembershipRoles, BoardViews, UserRoles } from '../../../constants/Enums';
import UserAvatar from '../../users/UserAvatar';
import UserActionsStep from '../../users/UserActionsStep';
import NotificationsStep from '../../notifications/NotificationsStep';

import styles from './Header.module.scss';

const POPUP_PROPS = {
  position: 'bottom right',
};

const Header = React.memo(() => {
  const user = useSelector(selectors.selectCurrentUser);
  const project = useSelector(selectors.selectCurrentProject);
  const board = useSelector(selectors.selectCurrentBoard);
  const notificationIds = useSelector(selectors.selectNotificationIdsForCurrentUser);
  const isFavoritesEnabled = useSelector(selectors.selectIsFavoritesEnabled);
  const isEditModeEnabled = useSelector(selectors.selectIsEditModeEnabled);

  const withFavoritesToggler = useSelector(
    // TODO: use selector instead?
    (state) => selectors.selectFavoriteProjectIdsForCurrentUser(state).length > 0,
  );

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

  const handleToggleFavoritesClick = useCallback(() => {
    dispatch(entryActions.toggleFavorites(!isFavoritesEnabled));
  }, [isFavoritesEnabled, dispatch]);

  const handleToggleEditModeClick = useCallback(() => {
    dispatch(entryActions.toggleEditMode(!isEditModeEnabled));
  }, [isEditModeEnabled, dispatch]);

  const handleProjectSettingsClick = useCallback(() => {
    if (!canEditProject) {
      return;
    }

    dispatch(entryActions.openProjectSettingsModal());
  }, [canEditProject, dispatch]);

  const NotificationsPopup = usePopup(NotificationsStep, POPUP_PROPS);
  const UserActionsPopup = usePopup(UserActionsStep, POPUP_PROPS);

  return (
    <header className={styles.wrapper}>
      <div className={styles.left}>
        {!project ? (
          <Link to={Paths.ROOT} className={classNames(styles.logo, styles.title)}>
            PLANKA
          </Link>
        ) : (
          <nav className={styles.breadcrumbs} aria-label="breadcrumb">
            <Tooltip content={t('action.returnToProjects')}>
              <Link to={Paths.ROOT} className={classNames(styles.item, styles.itemHoverable)}>
                <Icon fitted name="arrow left" />
              </Link>
            </Tooltip>
            <Link
              to={Paths.PROJECTS.replace(':id', project.id)}
              className={classNames(styles.projectName, styles.itemHoverable)}
              title={project.name}
            >
              {project.name}
            </Link>
            {canEditProject && (
              <Tooltip content={t('common.openProjectSettings')}>
                <Button className={styles.editButton} onClick={handleProjectSettingsClick}>
                  <Icon fitted name="pencil" size="small" />
                </Button>
              </Tooltip>
            )}
            {board && (
              <>
                <span className={styles.separator}>/</span>
                <span className={styles.boardName} title={board.name}>
                  {board.name}
                </span>
              </>
            )}
          </nav>
        )}
      </div>
      <div className={styles.searchSlot}>
        <Icon name="search" className={styles.searchIcon} />
        <span className={styles.searchText}>{t('common.searchPlaceholder')}</span>
        <kbd className={styles.searchShortcut}>⌘K</kbd>
      </div>
      <div className={styles.right}>
        {withFavoritesToggler && (
          <Tooltip
            content={t(isFavoritesEnabled ? 'action.hideProjectList' : 'action.showProjectList')}
          >
            <button
              type="button"
              className={classNames(styles.item, styles.itemHoverable)}
              onClick={handleToggleFavoritesClick}
            >
              <Icon
                fitted
                name={isFavoritesEnabled ? 'star' : 'star outline'}
                className={classNames(isFavoritesEnabled && styles.itemIconEnabled)}
              />
            </button>
          </Tooltip>
        )}
        {withEditModeToggler && (
          <Tooltip
            content={t(isEditModeEnabled ? 'action.disableEditMode' : 'action.enableEditMode')}
          >
            <button
              type="button"
              className={classNames(styles.item, styles.itemHoverable)}
              onClick={handleToggleEditModeClick}
            >
              <Icon
                fitted
                name={isEditModeEnabled ? 'unlock' : 'lock'}
                className={classNames(isEditModeEnabled && styles.itemIconEnabled)}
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
