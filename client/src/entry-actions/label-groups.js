/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import EntryActionTypes from '../constants/EntryActionTypes';

const createLabelGroupInCurrentProject = (data) => ({
  type: EntryActionTypes.LABEL_GROUP_IN_CURRENT_PROJECT_CREATE,
  payload: {
    data,
  },
});

const handleLabelGroupCreate = (labelGroup) => ({
  type: EntryActionTypes.LABEL_GROUP_CREATE_HANDLE,
  payload: {
    labelGroup,
  },
});

const updateLabelGroup = (id, data) => ({
  type: EntryActionTypes.LABEL_GROUP_UPDATE,
  payload: {
    id,
    data,
  },
});

const handleLabelGroupUpdate = (labelGroup) => ({
  type: EntryActionTypes.LABEL_GROUP_UPDATE_HANDLE,
  payload: {
    labelGroup,
  },
});

const deleteLabelGroup = (id) => ({
  type: EntryActionTypes.LABEL_GROUP_DELETE,
  payload: {
    id,
  },
});

const handleLabelGroupDelete = (labelGroup) => ({
  type: EntryActionTypes.LABEL_GROUP_DELETE_HANDLE,
  payload: {
    labelGroup,
  },
});

export default {
  createLabelGroupInCurrentProject,
  handleLabelGroupCreate,
  updateLabelGroup,
  handleLabelGroupUpdate,
  deleteLabelGroup,
  handleLabelGroupDelete,
};
