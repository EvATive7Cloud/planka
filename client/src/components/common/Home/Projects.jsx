/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Grid } from 'semantic-ui-react';

import selectors from '../../../selectors';
import { isUserAdminOrProjectOwner } from '../../../utils/record-helpers';
import { ProjectGroups } from '../../../constants/Enums';
import ProjectCard from '../../projects/ProjectCard';
import PlusIcon from '../../../assets/images/plus-icon.svg?react';

import styles from './Projects.module.scss';

const renderGroupIcon = (group) => {
  switch (group) {
    case ProjectGroups.MY_OWN:
      return (
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={styles.titleIcon}
        >
          <circle cx="8" cy="5.25" r="2.5" />
          <path d="M3.25 13.25c.6-2.3 2.4-3.5 4.75-3.5s4.15 1.2 4.75 3.5" />
        </svg>
      );
    case ProjectGroups.TEAM:
      return (
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={styles.titleIcon}
        >
          <circle cx="6" cy="5.5" r="2.25" />
          <path d="M2 13c.5-2 2-3.25 4-3.25s3.5 1.25 4 3.25" />
          <circle cx="11.25" cy="6.25" r="1.75" />
          <path d="M11.25 9.75c1.35 0 2.45.85 2.75 2.5" />
        </svg>
      );
    case ProjectGroups.SHARED_WITH_ME:
      return (
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={styles.titleIcon}
        >
          <path d="M2.75 8.5v4a1.25 1.25 0 0 0 1.25 1.25h8a1.25 1.25 0 0 0 1.25-1.25v-4" />
          <path d="M8 2.5v7M5.25 6.75L8 9.5l2.75-2.75" />
        </svg>
      );
    case ProjectGroups.OTHERS:
      return (
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={styles.titleIcon}
        >
          <path d="M2.25 5.25A1.25 1.25 0 0 1 3.5 4h2.8l1.2 1.25h5a1.25 1.25 0 0 1 1.25 1.25v5.25A1.25 1.25 0 0 1 12.5 13h-9a1.25 1.25 0 0 1-1.25-1.25V5.25z" />
        </svg>
      );
    default:
      return null;
  }
};

const Projects = React.memo(({ ids, title, titleGroup, withTypeIndicator, onAdd }) => {
  const canAdd = useSelector((state) => {
    const user = selectors.selectCurrentUser(state);
    return isUserAdminOrProjectOwner(user);
  });

  const [t] = useTranslation();

  return (
    <div className={classNames(styles.wrapper, !title && styles.wrapperWithoutTitle)}>
      {title && (
        <div className={styles.title}>
          {titleGroup && renderGroupIcon(titleGroup)}
          <span>
            {t(title, {
              context: 'title',
            })}
          </span>
        </div>
      )}
      <Grid>
        {ids.map((id) => (
          <Grid.Column key={id} className={styles.column}>
            <ProjectCard
              withDescription
              withFavoriteButton
              id={id}
              withTypeIndicator={withTypeIndicator}
              className={styles.card}
            />
          </Grid.Column>
        ))}
        {onAdd && canAdd && (
          <Grid.Column className={styles.column}>
            <button
              type="button"
              className={classNames(styles.card, styles.addButton)}
              onClick={onAdd}
            >
              <div className={styles.addButtonCover} />
              <div className={styles.addButtonTitleWrapper}>
                <div className={styles.addButtonTitle}>
                  <PlusIcon className={styles.addButtonTitleIcon} />
                  {t('action.createProject')}
                </div>
              </div>
            </button>
          </Grid.Column>
        )}
      </Grid>
    </div>
  );
});

Projects.propTypes = {
  ids: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  title: PropTypes.string,
  titleGroup: PropTypes.string,
  withTypeIndicator: PropTypes.bool, // TODO: use plural form?
  onAdd: PropTypes.func,
};

Projects.defaultProps = {
  title: undefined,
  titleGroup: undefined,
  withTypeIndicator: false,
  onAdd: undefined,
};

export default Projects;
