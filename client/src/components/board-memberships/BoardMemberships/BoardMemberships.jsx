/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React from 'react';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Tooltip } from '../../../lib/custom-ui';
import { usePopup } from '../../../lib/popup';

import selectors from '../../../selectors';
import { isUserAdminOrProjectOwner } from '../../../utils/record-helpers';
import MembersStep from './MembersStep';

import styles from './BoardMemberships.module.scss';

const BoardMemberships = React.memo(() => {
  const boardMemberships = useSelector(selectors.selectMembershipsForCurrentBoard);
  const [t] = useTranslation();

  const canAdd = useSelector((state) => {
    const user = selectors.selectCurrentUser(state);

    if (!isUserAdminOrProjectOwner(user)) {
      return !selectors.selectCurrentUserMembershipForCurrentBoard(state);
    }

    return selectors.selectIsCurrentUserManagerForCurrentProject(state);
  });

  const MembersPopup = usePopup(MembersStep, {
    position: 'bottom right',
  });

  if (boardMemberships.length === 0 && !canAdd) {
    return null;
  }

  return (
    <MembersPopup canAdd={canAdd}>
      <Tooltip content={t('common.members')}>
        <button type="button" className={styles.trigger}>
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={styles.icon}
          >
            <circle cx="6" cy="5.25" r="2.5" />
            <path d="M1.75 13.25c0-2.35 1.9-4 4.25-4s4.25 1.65 4.25 4" />
            <path d="M10.5 3.1a2.5 2.5 0 0 1 0 4.3M12 9.6c1.35.5 2.25 1.85 2.25 3.65" />
          </svg>
          {boardMemberships.length > 0 && (
            <span className={styles.count}>{boardMemberships.length}</span>
          )}
        </button>
      </Tooltip>
    </MembersPopup>
  );
});

export default BoardMemberships;
