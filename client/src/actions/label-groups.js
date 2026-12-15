/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import ActionTypes from '../constants/ActionTypes';

const createLabelGroup = (labelGroup) => ({
  type: ActionTypes.LABEL_GROUP_CREATE,
  payload: {
    labelGroup,
  },
});

createLabelGroup.success = (localId, labelGroup) => ({
  type: ActionTypes.LABEL_GROUP_CREATE__SUCCESS,
  payload: {
    localId,
    labelGroup,
  },
});

createLabelGroup.failure = (localId, error) => ({
  type: ActionTypes.LABEL_GROUP_CREATE__FAILURE,
  payload: {
    localId,
    error,
  },
});

const handleLabelGroupCreate = (labelGroup) => ({
  type: ActionTypes.LABEL_GROUP_CREATE_HANDLE,
  payload: {
    labelGroup,
  },
});

const updateLabelGroup = (id, data) => ({
  type: ActionTypes.LABEL_GROUP_UPDATE,
  payload: {
    id,
    data,
  },
});

updateLabelGroup.success = (labelGroup) => ({
  type: ActionTypes.LABEL_GROUP_UPDATE__SUCCESS,
  payload: {
    labelGroup,
  },
});

updateLabelGroup.failure = (id, error) => ({
  type: ActionTypes.LABEL_GROUP_UPDATE__FAILURE,
  payload: {
    id,
    error,
  },
});

const handleLabelGroupUpdate = (labelGroup) => ({
  type: ActionTypes.LABEL_GROUP_UPDATE_HANDLE,
  payload: {
    labelGroup,
  },
});

const deleteLabelGroup = (id) => ({
  type: ActionTypes.LABEL_GROUP_DELETE,
  payload: {
    id,
  },
});

deleteLabelGroup.success = (labelGroup) => ({
  type: ActionTypes.LABEL_GROUP_DELETE__SUCCESS,
  payload: {
    labelGroup,
  },
});

deleteLabelGroup.failure = (id, error) => ({
  type: ActionTypes.LABEL_GROUP_DELETE__FAILURE,
  payload: {
    id,
    error,
  },
});

const handleLabelGroupDelete = (labelGroup) => ({
  type: ActionTypes.LABEL_GROUP_DELETE_HANDLE,
  payload: {
    labelGroup,
  },
});

export default {
  createLabelGroup,
  handleLabelGroupCreate,
  updateLabelGroup,
  handleLabelGroupUpdate,
  deleteLabelGroup,
  handleLabelGroupDelete,
};
