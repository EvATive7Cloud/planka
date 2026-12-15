/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Button, Dropdown, Icon, Input, Radio, Tab } from 'semantic-ui-react';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import { useForm } from '../../../hooks';
import LABEL_COLORS from '../../../constants/LabelColors';
import { isLocalId } from '../../../utils/local-id';
import Editor from '../../labels/LabelsStep/Editor';
import LabelChip from '../../labels/LabelChip';

import styles from './LabelsPane.module.scss';

const LabelsPane = React.memo(() => {
  const labels = useSelector(selectors.selectLabelsForCurrentProject);
  const labelGroups = useSelector(selectors.selectLabelGroupsForCurrentProject);

  const labelsList = useMemo(() => labels || [], [labels]);
  const labelGroupsList = useMemo(() => labelGroups || [], [labelGroups]);

  const dispatch = useDispatch();
  const [t] = useTranslation();

  const [newGroup, handleNewGroupFieldChange, setNewGroup] = useForm(() => ({
    name: '',
    isExclusive: false,
  }));

  const [newLabel, handleNewLabelFieldChange, setNewLabel] = useForm(() => ({
    name: '',
    color: LABEL_COLORS[0],
    groupId: '',
  }));

  const [editingGroupId, setEditingGroupId] = useState(null);
  const [editingGroup, handleEditingGroupFieldChange, setEditingGroup] = useForm(() => ({
    name: '',
    isExclusive: false,
  }));

  const [editingLabelId, setEditingLabelId] = useState(null);
  const [editingLabel, handleEditingLabelFieldChange, setEditingLabel] = useForm(() => ({
    name: '',
    color: LABEL_COLORS[0],
    groupId: '',
  }));

  const [confirmDeleteKey, setConfirmDeleteKey] = useState(null);

  useEffect(() => {
    dispatch(entryActions.fetchLabelsInCurrentProject());
  }, [dispatch]);

  const groupOptions = useMemo(
    () => [
      {
        key: 'none',
        text: t('common.noLabelGroup'),
        value: '',
      },
      ...labelGroupsList.map((labelGroup) => ({
        key: labelGroup.id,
        text: labelGroup.name,
        value: labelGroup.id,
      })),
    ],
    [labelGroupsList, t],
  );

  const labelSections = useMemo(() => {
    const labelsByGroupId = {};
    const ungroupedLabels = [];

    labelsList.forEach((label) => {
      if (label.groupId && labelGroupsList.some((labelGroup) => labelGroup.id === label.groupId)) {
        (labelsByGroupId[label.groupId] || (labelsByGroupId[label.groupId] = [])).push(label);
      } else {
        ungroupedLabels.push(label);
      }
    });

    const sections = labelGroupsList
      .map((labelGroup) => ({
        group: labelGroup,
        labels: labelsByGroupId[labelGroup.id] || [],
      }))
      .filter(({ labels: sectionLabels }) => sectionLabels.length > 0);

    if (ungroupedLabels.length > 0) {
      sections.push({
        group: null,
        labels: ungroupedLabels,
      });
    }

    return sections;
  }, [labelsList, labelGroupsList]);

  const handleNewGroupExclusiveChange = useCallback(
    (_, { checked }) => {
      setNewGroup((prevData) => ({
        ...prevData,
        isExclusive: checked,
      }));
    },
    [setNewGroup],
  );

  const handleNewGroupSubmit = useCallback(
    (event) => {
      event.preventDefault();

      const name = newGroup.name.trim();

      if (!name) {
        return;
      }

      dispatch(
        entryActions.createLabelGroupInCurrentProject({
          name,
          isExclusive: newGroup.isExclusive,
        }),
      );

      setNewGroup({
        name: '',
        isExclusive: false,
      });
    },
    [dispatch, newGroup, setNewGroup],
  );

  const handleEditingGroupExclusiveChange = useCallback(
    (_, { checked }) => {
      setEditingGroup((prevData) => ({
        ...prevData,
        isExclusive: checked,
      }));
    },
    [setEditingGroup],
  );

  const handleGroupEditClick = useCallback(
    (labelGroup) => {
      setEditingGroupId(labelGroup.id);
      setEditingGroup({
        name: labelGroup.name,
        isExclusive: !!labelGroup.isExclusive,
      });
      setConfirmDeleteKey(null);
    },
    [setEditingGroup],
  );

  const handleGroupCancelClick = useCallback(() => {
    setEditingGroupId(null);
  }, []);

  const handleGroupSaveClick = useCallback(
    (event) => {
      event.preventDefault();

      const name = editingGroup.name.trim();

      if (!name || !editingGroupId) {
        return;
      }

      dispatch(
        entryActions.updateLabelGroup(editingGroupId, {
          name,
          isExclusive: editingGroup.isExclusive,
        }),
      );

      setEditingGroupId(null);
    },
    [dispatch, editingGroup, editingGroupId],
  );

  const handleGroupDeleteClick = useCallback(
    (id) => {
      dispatch(entryActions.deleteLabelGroup(id));
      setConfirmDeleteKey(null);

      if (editingGroupId === id) {
        setEditingGroupId(null);
      }
    },
    [dispatch, editingGroupId],
  );

  const handleNewLabelGroupChange = useCallback(
    (_, { value }) => {
      setNewLabel((prevData) => ({
        ...prevData,
        groupId: value,
      }));
    },
    [setNewLabel],
  );

  const handleNewLabelSubmit = useCallback(
    (event) => {
      event.preventDefault();

      dispatch(
        entryActions.createLabelInCurrentProject({
          name: newLabel.name.trim() || null,
          color: newLabel.color,
          groupId: newLabel.groupId || null,
        }),
      );

      setNewLabel({
        name: '',
        color: LABEL_COLORS[0],
        groupId: '',
      });
    },
    [dispatch, newLabel, setNewLabel],
  );

  const handleLabelEditClick = useCallback(
    (label) => {
      setEditingLabelId(label.id);
      setEditingLabel({
        name: label.name || '',
        color: label.color,
        groupId: label.groupId || '',
      });
      setConfirmDeleteKey(null);
    },
    [setEditingLabel],
  );

  const handleLabelCancelClick = useCallback(() => {
    setEditingLabelId(null);
  }, []);

  const handleEditingLabelGroupChange = useCallback(
    (_, { value }) => {
      setEditingLabel((prevData) => ({
        ...prevData,
        groupId: value,
      }));
    },
    [setEditingLabel],
  );

  const handleLabelSaveClick = useCallback(
    (event) => {
      event.preventDefault();

      if (!editingLabelId) {
        return;
      }

      dispatch(
        entryActions.updateLabel(editingLabelId, {
          name: editingLabel.name.trim() || null,
          color: editingLabel.color,
          groupId: editingLabel.groupId || null,
        }),
      );

      setEditingLabelId(null);
    },
    [dispatch, editingLabel, editingLabelId],
  );

  const handleLabelGroupChange = useCallback(
    (id, groupId) => {
      dispatch(
        entryActions.updateLabel(id, {
          groupId: groupId || null,
        }),
      );
    },
    [dispatch],
  );

  const handleLabelDeleteClick = useCallback(
    (id) => {
      dispatch(entryActions.deleteLabel(id));
      setConfirmDeleteKey(null);

      if (editingLabelId === id) {
        setEditingLabelId(null);
      }
    },
    [dispatch, editingLabelId],
  );

  return (
    <Tab.Pane attached={false} className={styles.wrapper}>
      <div className={styles.section}>
        <div className={styles.sectionTitle}>
          {t('common.labelGroups', {
            context: 'title',
          })}
        </div>
        <p className={styles.hint}>{t('common.labelGroupsHint')}</p>
        {labelGroupsList.length > 0 && (
          <div className={styles.list}>
            {labelGroupsList.map((labelGroup) => {
              const isEditing = editingGroupId === labelGroup.id;
              const deleteKey = `group:${labelGroup.id}`;

              if (isEditing) {
                return (
                  <div key={labelGroup.id} className={styles.editingRow}>
                    <Input
                      fluid
                      name="name"
                      value={editingGroup.name}
                      maxLength={128}
                      className={styles.field}
                      onChange={handleEditingGroupFieldChange}
                    />
                    <Radio
                      toggle
                      name="isExclusive"
                      checked={editingGroup.isExclusive}
                      label={t('common.exclusiveLabelGroup')}
                      className={styles.exclusiveRadio}
                      onChange={handleEditingGroupExclusiveChange}
                    />
                    <div className={styles.rowActions}>
                      <Button
                        type="button"
                        primary
                        icon
                        size="small"
                        onClick={handleGroupSaveClick}
                      >
                        <Icon name="check" />
                      </Button>
                      <Button type="button" icon size="small" onClick={handleGroupCancelClick}>
                        <Icon name="times" />
                      </Button>
                    </div>
                  </div>
                );
              }

              return (
                <div key={labelGroup.id} className={styles.row}>
                  <div className={styles.rowMain}>
                    <span className={styles.name}>{labelGroup.name}</span>
                    {labelGroup.isExclusive && (
                      <span className={styles.badge}>{t('common.exclusiveLabelGroup')}</span>
                    )}
                  </div>
                  <div className={styles.rowActions}>
                    {confirmDeleteKey === deleteKey ? (
                      <>
                        <Button
                          type="button"
                          negative
                          icon
                          size="small"
                          onClick={() => handleGroupDeleteClick(labelGroup.id)}
                        >
                          <Icon name="check" />
                        </Button>
                        <Button
                          type="button"
                          icon
                          size="small"
                          onClick={() => setConfirmDeleteKey(null)}
                        >
                          <Icon name="times" />
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          type="button"
                          icon
                          size="small"
                          onClick={() => handleGroupEditClick(labelGroup)}
                        >
                          <Icon name="pencil" />
                        </Button>
                        <Button
                          type="button"
                          icon
                          size="small"
                          onClick={() => setConfirmDeleteKey(deleteKey)}
                        >
                          <Icon name="trash alternate outline" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <form className={styles.inlineForm} onSubmit={handleNewGroupSubmit}>
          <Input
            name="name"
            value={newGroup.name}
            placeholder={t('common.enterGroupName')}
            maxLength={128}
            className={styles.field}
            onChange={handleNewGroupFieldChange}
          />
          <Radio
            toggle
            name="isExclusive"
            checked={newGroup.isExclusive}
            label={t('common.exclusiveLabelGroup')}
            className={styles.exclusiveRadio}
            onChange={handleNewGroupExclusiveChange}
          />
          <Button
            positive
            type="submit"
            content={t('common.createLabelGroup')}
            disabled={!newGroup.name.trim()}
          />
        </form>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionTitle}>
          {t('common.labels', {
            context: 'title',
          })}
        </div>
        <p className={styles.hint}>{t('common.projectLabelsHint')}</p>
        {labelSections.map(({ group, labels: sectionLabels }) => (
          <div key={group ? group.id : 'ungrouped'} className={styles.section}>
            {group && (
              <div className={styles.groupCaption}>
                <span className={styles.groupCaptionName}>{group.name}</span>
                {group.isExclusive && (
                  <span className={styles.badge}>{t('common.exclusiveLabelGroup')}</span>
                )}
              </div>
            )}
            <div className={styles.list}>
              {sectionLabels.map((label) => {
                if (editingLabelId === label.id) {
                  return (
                    <div key={label.id} className={styles.editingRow}>
                      <div className={styles.editorWrapper}>
                        <Editor data={editingLabel} onFieldChange={handleEditingLabelFieldChange} />
                      </div>
                      <Dropdown
                        selection
                        placeholder={t('common.noLabelGroup')}
                        options={groupOptions}
                        value={editingLabel.groupId}
                        className={styles.groupSelect}
                        onChange={handleEditingLabelGroupChange}
                      />
                      <div className={styles.rowActions}>
                        <Button
                          type="button"
                          primary
                          icon
                          size="small"
                          onClick={handleLabelSaveClick}
                        >
                          <Icon name="check" />
                        </Button>
                        <Button type="button" icon size="small" onClick={handleLabelCancelClick}>
                          <Icon name="times" />
                        </Button>
                      </div>
                    </div>
                  );
                }

                const deleteKey = `label:${label.id}`;
                const isPersisted = !isLocalId(label.id);

                return (
                  <div key={label.id} className={styles.row}>
                    <div className={styles.rowMain}>
                      <LabelChip id={label.id} />
                      {!label.name && <span className={styles.unnamed}>{t('common.noName')}</span>}
                    </div>
                    <Dropdown
                      selection
                      compact
                      placeholder={t('common.noLabelGroup')}
                      options={groupOptions}
                      value={label.groupId || ''}
                      disabled={!isPersisted}
                      className={styles.groupSelect}
                      onChange={(_, { value }) => handleLabelGroupChange(label.id, value)}
                    />
                    <div className={styles.rowActions}>
                      {confirmDeleteKey === deleteKey ? (
                        <>
                          <Button
                            type="button"
                            negative
                            icon
                            size="small"
                            onClick={() => handleLabelDeleteClick(label.id)}
                          >
                            <Icon name="check" />
                          </Button>
                          <Button
                            type="button"
                            icon
                            size="small"
                            onClick={() => setConfirmDeleteKey(null)}
                          >
                            <Icon name="times" />
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            type="button"
                            icon
                            size="small"
                            disabled={!isPersisted}
                            onClick={() => handleLabelEditClick(label)}
                          >
                            <Icon name="pencil" />
                          </Button>
                          <Button
                            type="button"
                            icon
                            size="small"
                            disabled={!isPersisted}
                            onClick={() => setConfirmDeleteKey(deleteKey)}
                          >
                            <Icon name="trash alternate outline" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        <div className={styles.newLabelForm}>
          <div className={styles.sectionTitle}>
            {t('action.createLabel', {
              context: 'title',
            })}
          </div>
          <form onSubmit={handleNewLabelSubmit}>
            <Editor data={newLabel} onFieldChange={handleNewLabelFieldChange} />
            <div className={styles.inlineForm}>
              <Dropdown
                selection
                placeholder={t('common.noLabelGroup')}
                options={groupOptions}
                value={newLabel.groupId}
                className={styles.groupSelect}
                onChange={handleNewLabelGroupChange}
              />
              <Button positive type="submit" content={t('action.createLabel')} />
            </div>
          </form>
        </div>
      </div>
    </Tab.Pane>
  );
});

export default LabelsPane;
