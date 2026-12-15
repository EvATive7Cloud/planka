/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router';
import { DragDropContext, Draggable, Droppable } from 'react-beautiful-dnd';
import { useTranslation } from 'react-i18next';
import { Popup } from '../../../lib/custom-ui';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import { useSteps } from '../../../hooks';
import Paths from '../../../constants/Paths';
import DroppableTypes from '../../../constants/DroppableTypes';
import AddBoardStep from '../../boards/AddBoardStep';

import styles from './BoardsStep.module.scss';
import globalStyles from '../../../styles.module.scss';

const StepTypes = {
  ADD: 'ADD',
};

const BoardItem = React.memo(({ id, index, canManage, onClose }) => {
  const selectBoardById = useMemo(() => selectors.makeSelectBoardById(), []);
  const selectNotificationsTotalByBoardId = useMemo(
    () => selectors.makeSelectNotificationsTotalByBoardId(),
    [],
  );

  const board = useSelector((state) => selectBoardById(state, id));
  const notificationsTotal = useSelector((state) => selectNotificationsTotalByBoardId(state, id));
  const isActive = useSelector((state) => id === selectors.selectPath(state).boardId);

  const dispatch = useDispatch();
  const [t] = useTranslation();

  const handleSettingsClick = useCallback(
    (event) => {
      event.preventDefault();
      event.stopPropagation();
      dispatch(entryActions.openBoardSettingsModal(id));
      onClose();
    },
    [id, dispatch, onClose],
  );

  if (!board) {
    return null;
  }

  const isDragDisabled = !board.isPersisted || !canManage;

  return (
    <Draggable draggableId={id} index={index} isDragDisabled={isDragDisabled}>
      {({ innerRef, draggableProps, dragHandleProps }, { isDragging }) => {
        const rowNode = (
          <div
            // eslint-disable-next-line react/jsx-props-no-spreading
            {...draggableProps}
            // eslint-disable-next-line react/jsx-props-no-spreading
            {...dragHandleProps}
            ref={innerRef}
            className={classNames(
              styles.row,
              isActive && styles.rowActive,
              isDragging && styles.rowDragging,
            )}
          >
            {canManage && board.isPersisted && (
              <span className={styles.dragHandle} aria-hidden="true">
                <svg viewBox="0 0 12 16" fill="currentColor" className={styles.dragHandleIcon}>
                  <circle cx="4" cy="4" r="1.15" />
                  <circle cx="8" cy="4" r="1.15" />
                  <circle cx="4" cy="8" r="1.15" />
                  <circle cx="8" cy="8" r="1.15" />
                  <circle cx="4" cy="12" r="1.15" />
                  <circle cx="8" cy="12" r="1.15" />
                </svg>
              </span>
            )}
            {board.isPersisted ? (
              <Link
                to={Paths.BOARDS.replace(':id', id)}
                title={board.name}
                className={classNames(
                  styles.link,
                  canManage && board.isPersisted && styles.linkWithHandle,
                )}
                onClick={onClose}
              >
                <span className={styles.name}>{board.name}</span>
                {notificationsTotal > 0 && (
                  <span className={styles.notifications}>{notificationsTotal}</span>
                )}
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
              </Link>
            ) : (
              <span className={classNames(styles.link, styles.name)}>{board.name}</span>
            )}
            {canManage && board.isPersisted && (
              <button
                type="button"
                className={styles.settingsButton}
                aria-label={t('common.boardSettings')}
                title={t('common.boardSettings')}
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

        if (isDragging) {
          const portalTarget = document.getElementById('app') || document.body;
          return createPortal(rowNode, portalTarget);
        }

        return rowNode;
      }}
    </Draggable>
  );
});

BoardItem.propTypes = {
  id: PropTypes.string.isRequired,
  index: PropTypes.number.isRequired,
  canManage: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

const BoardsStep = React.memo(({ onClose }) => {
  const boardIds = useSelector(selectors.selectBoardIdsForCurrentProject);
  const canManage = useSelector(selectors.selectIsCurrentUserManagerForCurrentProject);

  const dispatch = useDispatch();
  const [t] = useTranslation();
  const [step, openStep, handleBack] = useSteps();

  const handleDragStart = useCallback(() => {
    document.body.classList.add(globalStyles.dragging);
  }, []);

  const handleDragEnd = useCallback(
    ({ draggableId, source, destination }) => {
      document.body.classList.remove(globalStyles.dragging);

      if (!destination || source.index === destination.index) {
        return;
      }

      dispatch(entryActions.moveBoard(draggableId, destination.index));
    },
    [dispatch],
  );

  const handleAddClick = useCallback(() => {
    openStep(StepTypes.ADD);
  }, [openStep]);

  if (step && step.type === StepTypes.ADD) {
    return <AddBoardStep onBack={handleBack} onClose={onClose} />;
  }

  return (
    <>
      <Popup.Header>{t('common.boards')}</Popup.Header>
      <Popup.Content>
        {boardIds.length === 0 ? (
          <div className={styles.empty}>{t('common.noBoards')}</div>
        ) : (
          <DragDropContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
            <Droppable droppableId="boards" type={DroppableTypes.BOARD} direction="vertical">
              {({ innerRef, droppableProps, placeholder }) => (
                // eslint-disable-next-line react/jsx-props-no-spreading
                <div {...droppableProps} ref={innerRef} className={styles.list}>
                  {boardIds.map((boardId, index) => (
                    <BoardItem
                      key={boardId}
                      id={boardId}
                      index={index}
                      canManage={canManage}
                      onClose={onClose}
                    />
                  ))}
                  {placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        )}
        {canManage && (
          <div className={styles.footer}>
            <button type="button" className={styles.addButton} onClick={handleAddClick}>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                aria-hidden="true"
                className={styles.addIcon}
              >
                <path d="M8 3.5v9M3.5 8h9" />
              </svg>
              <span>{t('action.createBoard')}</span>
            </button>
          </div>
        )}
      </Popup.Content>
    </>
  );
});

BoardsStep.propTypes = {
  onClose: PropTypes.func.isRequired,
};

export default BoardsStep;
