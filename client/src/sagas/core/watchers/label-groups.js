/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { all, takeEvery } from 'redux-saga/effects';

import services from '../services';
import EntryActionTypes from '../../../constants/EntryActionTypes';

export default function* labelGroupsWatchers() {
  yield all([
    takeEvery(EntryActionTypes.LABEL_GROUP_IN_CURRENT_PROJECT_CREATE, ({ payload: { data } }) =>
      services.createLabelGroupInCurrentProject(data),
    ),
    takeEvery(EntryActionTypes.LABEL_GROUP_CREATE_HANDLE, ({ payload: { labelGroup } }) =>
      services.handleLabelGroupCreate(labelGroup),
    ),
    takeEvery(EntryActionTypes.LABEL_GROUP_UPDATE, ({ payload: { id, data } }) =>
      services.updateLabelGroup(id, data),
    ),
    takeEvery(EntryActionTypes.LABEL_GROUP_UPDATE_HANDLE, ({ payload: { labelGroup } }) =>
      services.handleLabelGroupUpdate(labelGroup),
    ),
    takeEvery(EntryActionTypes.LABEL_GROUP_DELETE, ({ payload: { id } }) =>
      services.deleteLabelGroup(id),
    ),
    takeEvery(EntryActionTypes.LABEL_GROUP_DELETE_HANDLE, ({ payload: { labelGroup } }) =>
      services.handleLabelGroupDelete(labelGroup),
    ),
  ]);
}
