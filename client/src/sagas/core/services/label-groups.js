/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { call, put, select } from 'redux-saga/effects';

import request from '../request';
import selectors from '../../../selectors';
import actions from '../../../actions';
import api from '../../../api';
import { createLocalId } from '../../../utils/local-id';

export function* createLabelGroup(scopeType, scopeId, data) {
  const localId = yield call(createLocalId);

  const nextData = {
    ...data,
    position: yield select(selectors.selectNextLabelGroupPosition, scopeType, scopeId),
  };

  const scopeData = scopeType === 'project' ? { projectId: scopeId } : { boardId: scopeId };

  yield put(
    actions.createLabelGroup({
      ...nextData,
      ...scopeData,
      id: localId,
    }),
  );

  let labelGroup;
  try {
    ({ item: labelGroup } = yield call(
      request,
      scopeType === 'project' ? api.createLabelGroupInProject : api.createLabelGroupInBoard,
      scopeId,
      nextData,
    ));
  } catch (error) {
    yield put(actions.createLabelGroup.failure(localId, error));
    return;
  }

  yield put(actions.createLabelGroup.success(localId, labelGroup));
}

export function* createLabelGroupInCurrentProject(data) {
  const { projectId } = yield select(selectors.selectPath);

  yield call(createLabelGroup, 'project', projectId, data);
}

export function* createLabelGroupInCurrentBoard(data) {
  const { boardId } = yield select(selectors.selectPath);

  yield call(createLabelGroup, 'board', boardId, data);
}

export function* handleLabelGroupCreate(labelGroup) {
  yield put(actions.handleLabelGroupCreate(labelGroup));
}

export function* updateLabelGroup(id, data) {
  yield put(actions.updateLabelGroup(id, data));

  let labelGroup;
  try {
    ({ item: labelGroup } = yield call(request, api.updateLabelGroup, id, data));
  } catch (error) {
    yield put(actions.updateLabelGroup.failure(id, error));
    return;
  }

  yield put(actions.updateLabelGroup.success(labelGroup));
}

export function* handleLabelGroupUpdate(labelGroup) {
  yield put(actions.handleLabelGroupUpdate(labelGroup));
}

export function* deleteLabelGroup(id) {
  yield put(actions.deleteLabelGroup(id));

  let labelGroup;
  try {
    ({ item: labelGroup } = yield call(request, api.deleteLabelGroup, id));
  } catch (error) {
    yield put(actions.deleteLabelGroup.failure(id, error));
    return;
  }

  yield put(actions.deleteLabelGroup.success(labelGroup));
}

export function* handleLabelGroupDelete(labelGroup) {
  yield put(actions.handleLabelGroupDelete(labelGroup));
}

export default {
  createLabelGroup,
  createLabelGroupInCurrentProject,
  createLabelGroupInCurrentBoard,
  handleLabelGroupCreate,
  updateLabelGroup,
  handleLabelGroupUpdate,
  deleteLabelGroup,
  handleLabelGroupDelete,
};
