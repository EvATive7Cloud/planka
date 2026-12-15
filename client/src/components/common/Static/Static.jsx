/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useRef } from 'react';
import classNames from 'classnames';
import { useSelector } from 'react-redux';
import { useTranslation, Trans } from 'react-i18next';
import { Button, Icon, Loader } from 'semantic-ui-react';
import { useTransitioning } from '../../../lib/hooks';
import { usePopup } from '../../../lib/popup';

import selectors from '../../../selectors';
import { BoardViews } from '../../../constants/Enums';
import Home from '../Home';
import GhostError from '../GhostError';
import Board from '../../boards/Board';
import AddBoardStep from '../../boards/AddBoardStep';

import styles from './Static.module.scss';

const Static = React.memo(() => {
  const { cardId, projectId } = useSelector(selectors.selectPath);
  const project = useSelector(selectors.selectCurrentProject);
  const board = useSelector(selectors.selectCurrentBoard);
  const isFetching = useSelector(selectors.selectIsContentFetching);

  const canAddBoard = useSelector((state) =>
    selectors.selectIsCurrentUserManagerForCurrentProject(state),
  );

  const [t] = useTranslation();

  const wrapperRef = useRef(null);

  const handleTransitionEnd = useTransitioning(wrapperRef, styles.wrapperTransitioning, []);

  const AddBoardPopup = usePopup(AddBoardStep);

  let wrapperClassNames;
  let contentNode;

  if (isFetching) {
    wrapperClassNames = [styles.wrapperLoader];
    contentNode = <Loader active size="huge" />;
  } else if (projectId === undefined) {
    wrapperClassNames = [styles.wrapperVertical];
    contentNode = <Home />;
  } else if (cardId === null) {
    wrapperClassNames = [styles.wrapperFlex];
    contentNode = <GhostError message="common.cardNotFound" />;
  } else if (board === null) {
    wrapperClassNames = [styles.wrapperFlex];
    contentNode = <GhostError message="common.boardNotFound" />;
  } else if (projectId === null) {
    wrapperClassNames = [styles.wrapperFlex];
    contentNode = <GhostError message="common.projectNotFound" />;
  } else if (board === undefined) {
    const hasBackground = Boolean(project && project.backgroundType);

    wrapperClassNames = [styles.wrapperProject, styles.wrapperFlex];

    contentNode = (
      <div className={classNames(styles.message, hasBackground && styles.messageOverBackground)}>
        <Icon
          inverted={hasBackground}
          name="hand point up outline"
          size="huge"
          className={styles.messageIcon}
        />
        <h1 className={styles.messageTitle}>
          {t('common.openBoard', {
            context: 'title',
          })}
        </h1>
        <div className={styles.messageContent}>
          <Trans i18nKey="common.createNewOneOrSelectExistingOne" />
        </div>
        {canAddBoard && (
          <AddBoardPopup>
            <Button positive size="large" className={styles.button}>
              <Icon name="plus" />
              {t('action.createBoard')}
            </Button>
          </AddBoardPopup>
        )}
      </div>
    );
  } else if (board.isFetching) {
    wrapperClassNames = [styles.wrapperLoader, styles.wrapperProject];

    contentNode = <Loader active size="big" />;
  } else {
    wrapperClassNames = [
      styles.wrapperBoard,
      [BoardViews.GRID, BoardViews.LIST].includes(board.view) && styles.wrapperVertical,
      styles.wrapperFlex,
    ];

    contentNode = <Board />;
  }

  return (
    <div
      ref={wrapperRef}
      className={classNames(styles.wrapper, ...wrapperClassNames)}
      onTransitionEnd={handleTransitionEnd}
    >
      {contentNode}
    </div>
  );
});

export default Static;
