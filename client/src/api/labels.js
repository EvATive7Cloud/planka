/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import socket from './socket';

/* Actions */

const getLabelsInBoard = (boardId, headers) =>
  socket.get(`/boards/${boardId}/labels`, undefined, headers);

const getLabelsInProject = (projectId, headers) =>
  socket.get(`/projects/${projectId}/labels`, undefined, headers);

const createLabel = (boardId, data, headers) =>
  socket.post(`/boards/${boardId}/labels`, data, headers);

const createLabelInProject = (projectId, data, headers) =>
  socket.post(`/projects/${projectId}/labels`, data, headers);

const promoteLabel = (id, headers) => socket.post(`/labels/${id}/promote`, undefined, headers);

const updateLabel = (id, data, headers) => socket.patch(`/labels/${id}`, data, headers);

const deleteLabel = (id, headers) => socket.delete(`/labels/${id}`, undefined, headers);

export default {
  getLabelsInBoard,
  getLabelsInProject,
  createLabel,
  createLabelInProject,
  promoteLabel,
  updateLabel,
  deleteLabel,
};
