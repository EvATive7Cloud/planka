/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import classNames from 'classnames';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { DragDropContext, Droppable } from 'react-beautiful-dnd';
import { useDidUpdate } from '../../../../lib/hooks';
import { closePopup } from '../../../../lib/popup';

import selectors from '../../../../selectors';
import entryActions from '../../../../entry-actions';
import parseDndId from '../../../../utils/parse-dnd-id';
import DroppableTypes from '../../../../constants/DroppableTypes';
import { BoardMembershipRoles } from '../../../../constants/Enums';
import AddList from './AddList';
import List from '../../../lists/List';
import PlusMathIcon from '../../../../assets/images/plus-math-icon.svg?react';

import styles from './KanbanContent.module.scss';
import globalStyles from '../../../../styles.module.scss';

const MOBILE_MEDIA_QUERY = '(max-width: 768px)';

const KanbanContent = React.memo(() => {
  const listIds = useSelector(selectors.selectKanbanListIdsForCurrentBoard);
  const availableLists = useSelector(selectors.selectAvailableListsForCurrentBoard);

  const canAddList = useSelector((state) => {
    const isEditModeEnabled = selectors.selectIsEditModeEnabled(state); // TODO: move out?

    if (!isEditModeEnabled) {
      return isEditModeEnabled;
    }

    const boardMembership = selectors.selectCurrentUserMembershipForCurrentBoard(state);
    return !!boardMembership && boardMembership.role === BoardMembershipRoles.EDITOR;
  });

  const dispatch = useDispatch();
  const [t] = useTranslation();
  const [isAddListOpened, setIsAddListOpened] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [activeColumnIndex, setActiveColumnIndex] = useState(0);

  const wrapperRef = useRef(null);
  const listsRef = useRef(null);
  const prevPositionRef = useRef(null);
  const dragPointerXRef = useRef(null);

  const columnsMeta = useMemo(() => {
    const listMap = new Map((availableLists || []).map((list) => [list.id, list]));
    const items = listIds.map((listId) => {
      const list = listMap.get(listId);
      const name = list ? list.name || t(`common.${list.type}`) : '';
      return { id: listId, name };
    });

    if (canAddList) {
      items.push({
        id: '__add_list__',
        name: listIds.length > 0 ? t('action.addAnotherList') : t('action.addList'),
      });
    }

    return items;
  }, [availableLists, canAddList, listIds, t]);

  const getColumnElements = useCallback(
    () =>
      Array.from(listsRef.current?.children || []).filter((el) =>
        el.hasAttribute('data-drag-scroller'),
      ),
    [],
  );

  const updateActiveColumnFromScroll = useCallback(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) {
      return;
    }

    const columns = getColumnElements();
    if (columns.length === 0) {
      setActiveColumnIndex(0);
      return;
    }

    const viewportCenter = wrapper.scrollLeft + wrapper.clientWidth / 2;
    let closestIndex = 0;
    let closestDistance = Infinity;

    columns.forEach((col, index) => {
      const colCenter = col.offsetLeft + col.offsetWidth / 2;
      const distance = Math.abs(colCenter - viewportCenter);
      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = index;
      }
    });

    setActiveColumnIndex(closestIndex);
  }, [getColumnElements]);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) {
      return undefined;
    }

    let frameId = null;
    const handleScroll = () => {
      if (frameId !== null) {
        return;
      }
      frameId = requestAnimationFrame(() => {
        frameId = null;
        updateActiveColumnFromScroll();
      });
    };

    updateActiveColumnFromScroll();
    wrapper.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      wrapper.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }
    };
  }, [columnsMeta.length, updateActiveColumnFromScroll]);

  const handleDotClick = useCallback(
    (index) => {
      const wrapper = wrapperRef.current;
      const columns = getColumnElements();
      const target = columns[index];

      if (!wrapper || !target) {
        return;
      }

      const targetLeft = target.offsetLeft - (wrapper.clientWidth - target.offsetWidth) / 2;
      wrapper.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: 'smooth',
      });
      setActiveColumnIndex(index);
    },
    [getColumnElements],
  );

  const handleDragStart = useCallback(() => {
    setIsDragging(true);
    dragPointerXRef.current = null;
    document.body.classList.add(globalStyles.dragging);
    closePopup();
  }, []);

  const handleDragEnd = useCallback(
    ({ draggableId, type, source, destination }) => {
      setIsDragging(false);
      dragPointerXRef.current = null;
      document.body.classList.remove(globalStyles.dragging);

      if (!destination) {
        return;
      }

      if (source.droppableId === destination.droppableId && source.index === destination.index) {
        return;
      }

      const id = parseDndId(draggableId);

      switch (type) {
        case DroppableTypes.LIST:
          dispatch(entryActions.moveList(id, destination.index));

          break;
        case DroppableTypes.CARD:
          dispatch(
            entryActions.moveCard(id, parseDndId(destination.droppableId), destination.index),
          );

          break;
        default:
      }
    },
    [dispatch],
  );

  const handleAddListClick = useCallback(() => {
    setIsAddListOpened(true);
  }, []);

  const handleAddListClose = useCallback(() => {
    setIsAddListOpened(false);
  }, []);

  const handleMouseDown = useCallback((event) => {
    // If button is defined and not equal to 0 (left click)
    if (event.button) {
      return;
    }

    if (event.target !== wrapperRef.current && !event.target.dataset.dragScroller) {
      return;
    }

    prevPositionRef.current = event.clientX;

    window.getSelection().removeAllRanges();
    document.body.classList.add(globalStyles.dragScrolling);
  }, []);

  const handleWindowMouseMove = useCallback((event) => {
    if (prevPositionRef.current === null) {
      return;
    }

    event.preventDefault();

    if (wrapperRef.current) {
      wrapperRef.current.scrollBy({
        left: prevPositionRef.current - event.clientX,
      });
    }

    prevPositionRef.current = event.clientX;
  }, []);

  const handleWindowMouseRelease = useCallback(() => {
    if (prevPositionRef.current === null) {
      return;
    }

    prevPositionRef.current = null;
    document.body.classList.remove(globalStyles.dragScrolling);
  }, []);

  useEffect(() => {
    window.addEventListener('mousemove', handleWindowMouseMove);

    window.addEventListener('mouseup', handleWindowMouseRelease);
    window.addEventListener('blur', handleWindowMouseRelease);
    window.addEventListener('contextmenu', handleWindowMouseRelease);

    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);

      window.removeEventListener('mouseup', handleWindowMouseRelease);
      window.removeEventListener('blur', handleWindowMouseRelease);
      window.removeEventListener('contextmenu', handleWindowMouseRelease);
    };
  }, [handleWindowMouseMove, handleWindowMouseRelease]);

  // On phones each list is almost as wide as the screen, so react-beautiful-dnd's own auto-scroll
  // (driven by the centre of the dragged card) stops once that centre leaves the screen. Scroll by
  // the finger position instead; the board is the lists' only scroll container there (see the
  // stylesheet), so react-beautiful-dnd follows the scroll and keeps drop targets in sync.
  useEffect(() => {
    if (!isDragging || !window.matchMedia(MOBILE_MEDIA_QUERY).matches) {
      return undefined;
    }

    const updatePointerX = (event) => {
      if (event.touches && event.touches.length > 0) {
        dragPointerXRef.current = event.touches[0].clientX;
      } else if (typeof event.clientX === 'number') {
        dragPointerXRef.current = event.clientX;
      }
    };

    let frameId = null;
    const edgeZone = 48;

    const tick = () => {
      const wrapper = wrapperRef.current;
      const clientX = dragPointerXRef.current;

      if (wrapper && clientX !== null && wrapper.scrollWidth > wrapper.clientWidth) {
        const rect = wrapper.getBoundingClientRect();

        if (clientX > rect.right - edgeZone) {
          const ratio = Math.min(1, (clientX - (rect.right - edgeZone)) / edgeZone);
          wrapper.scrollLeft += Math.ceil(6 + ratio * 10);
        } else if (clientX < rect.left + edgeZone) {
          const ratio = Math.min(1, (rect.left + edgeZone - clientX) / edgeZone);
          wrapper.scrollLeft -= Math.ceil(6 + ratio * 10);
        }
      }

      frameId = requestAnimationFrame(tick);
    };

    window.addEventListener('touchmove', updatePointerX, { passive: true });
    window.addEventListener('pointermove', updatePointerX, { passive: true });
    window.addEventListener('mousemove', updatePointerX, { passive: true });
    frameId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('touchmove', updatePointerX);
      window.removeEventListener('pointermove', updatePointerX);
      window.removeEventListener('mousemove', updatePointerX);
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }
    };
  }, [isDragging]);

  useDidUpdate(() => {
    if (isAddListOpened && wrapperRef.current) {
      wrapperRef.current.scrollTo(wrapperRef.current.scrollWidth, 0);
    }
  }, [listIds, isAddListOpened]);

  const clampedActiveIndex = Math.min(activeColumnIndex, Math.max(0, columnsMeta.length - 1));
  const currentColumn = columnsMeta[clampedActiveIndex];

  return (
    <div className={styles.boardContainer}>
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <div
        ref={wrapperRef}
        className={classNames(styles.wrapper, isDragging && styles.wrapperDragging)}
        onMouseDown={handleMouseDown}
      >
        <div className={styles.innerWrapper}>
          <DragDropContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
            <Droppable droppableId="board" type={DroppableTypes.LIST} direction="horizontal">
              {({ innerRef, droppableProps, placeholder }) => (
                <div
                  {...droppableProps} // eslint-disable-line react/jsx-props-no-spreading
                  data-drag-scroller
                  ref={(el) => {
                    listsRef.current = el;
                    innerRef(el);
                  }}
                  className={styles.lists}
                >
                  {listIds.map((listId, index) => (
                    <List key={listId} id={listId} index={index} />
                  ))}
                  {placeholder}
                  {canAddList && (
                    <div data-drag-scroller className={styles.list}>
                      {isAddListOpened ? (
                        <AddList onClose={handleAddListClose} />
                      ) : (
                        <button
                          type="button"
                          className={styles.addListButton}
                          onClick={handleAddListClick}
                        >
                          <PlusMathIcon className={styles.addListButtonIcon} />
                          <span className={styles.addListButtonText}>
                            {listIds.length > 0 ? t('action.addAnotherList') : t('action.addList')}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        </div>
      </div>
      {columnsMeta.length > 0 && (
        <div className={styles.columnIndicator}>
          <div className={styles.columnIndicatorInfo}>
            <span className={styles.columnIndicatorName}>{currentColumn?.name}</span>
            <span className={styles.columnIndicatorCount}>
              {`${clampedActiveIndex + 1} / ${columnsMeta.length}`}
            </span>
          </div>
          <div className={styles.columnIndicatorDots}>
            {columnsMeta.map((col, idx) => (
              <button
                key={col.id}
                type="button"
                aria-label={col.name}
                aria-current={idx === clampedActiveIndex ? 'true' : undefined}
                className={classNames(
                  styles.columnIndicatorDotButton,
                  idx === clampedActiveIndex && styles.columnIndicatorDotButtonActive,
                )}
                onClick={() => handleDotClick(idx)}
              >
                <span className={styles.columnIndicatorDot} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});

export default KanbanContent;
