/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback } from 'react';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import selectors from '../../../selectors';
import { useSteps } from '../../../hooks';
import ActionsStep from './ActionsStep';
import AddStep from './AddStep';
import PureBoardMembershipsStep from '../PureBoardMembershipsStep';

import styles from './MembersStep.module.scss';

const StepTypes = {
  SELECT: 'SELECT',
  ADD: 'ADD',
};

const MembersStep = React.memo(({ canAdd, onClose }) => {
  const boardMemberships = useSelector(selectors.selectMembershipsForCurrentBoard);

  const [t] = useTranslation();
  const [step, openStep, handleBack] = useSteps();

  const handleUserClick = useCallback(
    (userId) => {
      openStep(StepTypes.SELECT, {
        userId,
      });
    },
    [openStep],
  );

  const handleAddClick = useCallback(() => {
    openStep(StepTypes.ADD);
  }, [openStep]);

  if (step) {
    if (step.type === StepTypes.ADD) {
      return <AddStep onBack={handleBack} onClose={onClose} />;
    }

    if (step.type === StepTypes.SELECT) {
      const currentItem = boardMemberships.find((item) => item.userId === step.params.userId);

      if (currentItem) {
        return (
          <ActionsStep boardMembershipId={currentItem.id} onBack={handleBack} onClose={onClose} />
        );
      }

      openStep(null);
    }
  }

  return (
    <PureBoardMembershipsStep
      items={boardMemberships}
      onUserSelect={handleUserClick}
      footer={
        canAdd && (
          <>
            <div className={styles.divider} />
            <button type="button" className={styles.addButton} onClick={handleAddClick}>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                aria-hidden="true"
                className={styles.addIcon}
              >
                <path d="M8 3.5v9M3.5 8h9" />
              </svg>
              {t('action.addMember')}
            </button>
          </>
        )
      }
    />
  );
});

MembersStep.propTypes = {
  canAdd: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default MembersStep;
