/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Popup } from '../../../lib/custom-ui';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import Paths from '../../../constants/Paths';
import { UserRoles } from '../../../constants/Enums';

import styles from './ProjectsStep.module.scss';

const ProjectItem = React.memo(({ id, isActive, isFavorite, onClose }) => {
  const selectProjectById = useMemo(() => selectors.makeSelectProjectById(), []);
  const selectFirstBoardIdByProjectId = useMemo(
    () => selectors.makeSelectFirstBoardIdByProjectId(),
    [],
  );
  const selectNotificationsTotalByProjectId = useMemo(
    () => selectors.makeSelectNotificationsTotalByProjectId(),
    [],
  );

  const project = useSelector((state) => selectProjectById(state, id));
  const firstBoardId = useSelector((state) => selectFirstBoardIdByProjectId(state, id));
  const notificationsTotal = useSelector((state) => selectNotificationsTotalByProjectId(state, id));

  const canEdit = useSelector((state) => {
    if (!isActive || !project) {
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
      event.preventDefault();
      event.stopPropagation();
      dispatch(entryActions.openProjectSettingsModal());
      onClose();
    },
    [dispatch, onClose],
  );

  if (!project) {
    return null;
  }

  const target = firstBoardId
    ? Paths.BOARDS.replace(':id', firstBoardId)
    : Paths.PROJECTS.replace(':id', id);

  return (
    <div className={classNames(styles.row, isActive && styles.rowActive)}>
      <Link to={target} title={project.name} className={styles.link} onClick={onClose}>
        {isFavorite && (
          <svg
            viewBox="0 0 16 16"
            fill="currentColor"
            aria-hidden="true"
            className={styles.starIcon}
          >
            <path d="M8 2.2l1.72 3.49 3.85.56-2.78 2.71.66 3.83L8 10.98l-3.45 1.81.66-3.83-2.78-2.71 3.85-.56L8 2.2z" />
          </svg>
        )}
        <span className={styles.name}>{project.name}</span>
        {notificationsTotal > 0 && (
          <span className={styles.notifications}>{notificationsTotal}</span>
        )}
      </Link>
      {canEdit && (
        <button
          type="button"
          className={styles.settingsButton}
          aria-label={t('common.openProjectSettings')}
          title={t('common.openProjectSettings')}
          onClick={handleSettingsClick}
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={styles.settingsIcon}
          >
            <circle cx="8" cy="8" r="2.2" />
            <path d="M13 8a5 5 0 0 0-.08-.88l1.33-1.04-1.25-2.16-1.57.63a5.1 5.1 0 0 0-1.52-.88L9.67 2h-2.5l-.24 1.67a5.1 5.1 0 0 0-1.52.88l-1.57-.63-1.25 2.16 1.33 1.04a5 5 0 0 0 0 1.76L2.59 9.92l1.25 2.16 1.57-.63c.46.37.97.67 1.52.88L7.17 14h2.5l.24-1.67c.55-.21 1.06-.51 1.52-.88l1.57.63 1.25-2.16-1.33-1.04c.05-.29.08-.58.08-.88z" />
          </svg>
        </button>
      )}
    </div>
  );
});

ProjectItem.propTypes = {
  id: PropTypes.string.isRequired,
  isActive: PropTypes.bool.isRequired,
  isFavorite: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

const ProjectsStep = React.memo(({ onClose }) => {
  const projectIds = useSelector(selectors.selectProjectIdsForCurrentUser);
  const favoriteProjectIds = useSelector(selectors.selectFavoriteProjectIdsForCurrentUser);
  const { projectId: currentProjectId } = useSelector(selectors.selectPath);

  const [t] = useTranslation();

  const favoriteProjectIdSet = new Set(favoriteProjectIds);
  const remainingProjectIds = projectIds.filter((id) => !favoriteProjectIdSet.has(id));

  return (
    <>
      <Popup.Header>{t('common.projects')}</Popup.Header>
      <Popup.Content>
        <div className={styles.list}>
          {favoriteProjectIds.length > 0 && (
            <div className={styles.section}>
              <div className={styles.sectionLabel}>{t('common.favorites')}</div>
              {favoriteProjectIds.map((id) => (
                <ProjectItem
                  key={id}
                  id={id}
                  isActive={id === currentProjectId}
                  isFavorite
                  onClose={onClose}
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
                  isFavorite={false}
                  onClose={onClose}
                />
              ))}
            </div>
          )}
        </div>
        <div className={styles.footer}>
          <Link to={Paths.ROOT} className={styles.footerLink} onClick={onClose}>
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className={styles.footerIcon}
            >
              <path d="M10.5 3.5L6 8l4.5 4.5" />
            </svg>
            <span>{t('action.returnToProjects')}</span>
          </Link>
        </div>
      </Popup.Content>
    </>
  );
});

ProjectsStep.propTypes = {
  onClose: PropTypes.func.isRequired,
};

export default ProjectsStep;
