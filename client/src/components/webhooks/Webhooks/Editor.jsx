/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useImperativeHandle, useMemo } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { Dropdown, Input } from 'semantic-ui-react';

import { useNestedRef } from '../../../hooks';
import WEBHOOK_EVENTS from '../../../constants/WebhookEvents';

import styles from './Editor.module.scss';

const Editor = React.forwardRef(
  ({ data, projects, boards, users, isReadOnly, onFieldChange }, ref) => {
    const [t] = useTranslation();

    const [nameFieldRef, handleNameFieldRef] = useNestedRef('inputRef');
    const [urlFieldRef, handleUrlFieldRef] = useNestedRef('inputRef');

    const focusNameField = useCallback(() => {
      nameFieldRef.current.focus({
        preventScroll: true,
      });
    }, [nameFieldRef]);

    const selectNameField = useCallback(() => {
      nameFieldRef.current.select();
    }, [nameFieldRef]);

    const selectUrlField = useCallback(() => {
      urlFieldRef.current.select();
    }, [urlFieldRef]);

    useImperativeHandle(
      ref,
      () => ({
        focusNameField,
        selectNameField,
        selectUrlField,
      }),
      [focusNameField, selectNameField, selectUrlField],
    );

    const handleScopeChange = useCallback(
      (_, { name, value }) => {
        onFieldChange(null, { name, value: value === '' ? null : value });
      },
      [onFieldChange],
    );

    const projectOptions = useMemo(
      () => projects.map((project) => ({ text: project.name, value: project.id })),
      [projects],
    );

    const boardOptions = useMemo(() => {
      const filtered = data.projectId
        ? boards.filter((board) => board.projectId === data.projectId)
        : boards;
      return filtered.map((board) => ({ text: board.name, value: board.id }));
    }, [boards, data.projectId]);

    const listOptions = useMemo(() => {
      const options = projects.flatMap((project) =>
        boards
          .filter((board) => board.projectId === project.id)
          .flatMap((board) =>
            (board.webhookLists || [])
              .filter(
                (list) =>
                  data.listIds.includes(list.id) ||
                  ((!data.projectId || data.projectId === project.id) &&
                    (!data.boardId || data.boardId === board.id)),
              )
              .map((list) => ({
                text: [project.name, board.name, list.name || t(`common.${list.type}`)].join(' / '),
                value: list.id,
              })),
          ),
      );
      data.listIds.forEach((id) => {
        if (!options.some((option) => option.value === id)) options.push({ text: id, value: id });
      });
      return options;
    }, [projects, boards, data.projectId, data.boardId, data.listIds, t]);

    const userOptions = useMemo(
      () =>
        users.map((user) => ({
          text: user.name || user.username || user.email,
          value: user.id,
        })),
      [users],
    );

    return (
      <>
        <div className={styles.text}>{t('common.title')}</div>
        <Input
          fluid
          ref={handleNameFieldRef}
          name="name"
          value={data.name}
          maxLength={128}
          readOnly={isReadOnly}
          className={styles.field}
          onChange={onFieldChange}
        />
        <div className={styles.text}>{t('common.url')}</div>
        <Input
          fluid
          ref={handleUrlFieldRef}
          name="url"
          value={data.url}
          maxLength={2048}
          readOnly={isReadOnly}
          className={styles.field}
          onChange={onFieldChange}
        />
        <div className={styles.text}>
          {t('common.accessToken')} (
          {t('common.optional', {
            context: 'inline',
          })}
          )
        </div>
        <Input
          fluid
          name="accessToken"
          value={data.accessToken}
          maxLength={512}
          readOnly={isReadOnly}
          className={styles.field}
          onChange={onFieldChange}
        />
        <div className={styles.text}>
          {t('common.project')} (
          {t('common.optional', {
            context: 'inline',
          })}
          )
        </div>
        <Dropdown
          selection
          clearable
          fluid
          name="projectId"
          options={projectOptions}
          value={data.projectId || ''}
          placeholder={t('common.all')}
          disabled={isReadOnly}
          className={styles.field}
          onChange={handleScopeChange}
        />
        <div className={styles.text}>
          {t('common.board')} (
          {t('common.optional', {
            context: 'inline',
          })}
          )
        </div>
        <Dropdown
          selection
          clearable
          fluid
          name="boardId"
          options={boardOptions}
          value={data.boardId || ''}
          placeholder={t('common.all')}
          disabled={isReadOnly}
          className={styles.field}
          onChange={handleScopeChange}
        />
        <div className={styles.text}>{t('common.webhookLists')}</div>
        <Dropdown
          fluid
          multiple
          search
          selection
          name="listIds"
          options={listOptions}
          value={data.listIds}
          placeholder={t('common.all')}
          disabled={isReadOnly}
          className={styles.field}
          onChange={onFieldChange}
        />
        <div className={styles.text}>
          {t('common.account')} (
          {t('common.optional', {
            context: 'inline',
          })}
          )
        </div>
        <Dropdown
          selection
          clearable
          fluid
          name="userId"
          options={userOptions}
          value={data.userId || ''}
          placeholder={t('common.all')}
          disabled={isReadOnly}
          className={styles.field}
          onChange={handleScopeChange}
        />
        {data.excludedEvents.length === 0 && (
          <>
            <div className={styles.text}>
              {t('common.events')} (
              {t('common.optional', {
                context: 'inline',
              })}
              )
            </div>
            <Dropdown
              selection
              multiple
              fluid
              name="events"
              options={WEBHOOK_EVENTS.map((event) => ({
                text: event,
                value: event,
              }))}
              value={data.events}
              placeholder="All"
              readOnly={isReadOnly}
              className={styles.field}
              onChange={onFieldChange}
            />
          </>
        )}
        {data.events.length === 0 && (
          <>
            <div className={styles.text}>
              {t('common.excludedEvents')} (
              {t('common.optional', {
                context: 'inline',
              })}
              )
            </div>
            <Dropdown
              selection
              multiple
              fluid
              name="excludedEvents"
              options={WEBHOOK_EVENTS.map((event) => ({
                text: event,
                value: event,
              }))}
              value={data.excludedEvents}
              placeholder="None"
              readOnly={isReadOnly}
              className={styles.field}
              onChange={onFieldChange}
            />
          </>
        )}
      </>
    );
  },
);

Editor.propTypes = {
  data: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  projects: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  boards: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  users: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  isReadOnly: PropTypes.bool,
  onFieldChange: PropTypes.func.isRequired,
};

Editor.defaultProps = {
  isReadOnly: false,
};

export default React.memo(Editor);
