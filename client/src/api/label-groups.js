/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import socket from './socket';

/* Actions */

const createLabelGroupInBoard = (boardId, data, headers) =>
  socket.post(`/boards/${boardId}/label-groups`, data, headers);

const createLabelGroupInProject = (projectId, data, headers) =>
  socket.post(`/projects/${projectId}/label-groups`, data, headers);

const updateLabelGroup = (id, data, headers) => socket.patch(`/label-groups/${id}`, data, headers);

const deleteLabelGroup = (id, headers) => socket.delete(`/label-groups/${id}`, undefined, headers);

export default {
  createLabelGroupInBoard,
  createLabelGroupInProject,
  updateLabelGroup,
  deleteLabelGroup,
};
