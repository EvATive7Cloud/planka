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
import UserAvatar from '../../users/UserAvatar';

import styles from './BoardMemberships.module.scss';

const MAX_AVATARS = 4;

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

  // Show one fewer avatar when the overflow counter would otherwise hide only one member.
  const visibleTotal =
    boardMemberships.length > MAX_AVATARS ? MAX_AVATARS - 1 : boardMemberships.length;
  const hiddenTotal = boardMemberships.length - visibleTotal;

  return (
    <MembersPopup canAdd={canAdd}>
      <Tooltip content={t('common.members')}>
        <button type="button" className={styles.trigger}>
          {visibleTotal > 0 && (
            <span className={styles.avatars}>
              {boardMemberships.slice(0, visibleTotal).map((item) => (
                <span key={item.id} className={styles.avatar}>
                  <UserAvatar id={item.user.id} size="tiny" isDisabled={!item.isPersisted} />
                </span>
              ))}
              {hiddenTotal > 0 && (
                <span className={styles.others}>+{hiddenTotal < 99 ? hiddenTotal : 99}</span>
              )}
            </span>
          )}
          {canAdd && (
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className={styles.addIcon}
            >
              <circle cx="6.5" cy="5.5" r="2.5" />
              <path d="M2 13c0-2.2 2-3.75 4.5-3.75S11 10.8 11 13" />
              <path d="M13 5v4M11 7h4" />
            </svg>
          )}
        </button>
      </Tooltip>
    </MembersPopup>
  );
});

export default BoardMemberships;
