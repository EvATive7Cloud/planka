/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

// Project-level records (labels, label groups) are not tied to one board, yet
// every board of the project displays them and the project settings screen
// subscribes through the user room. Broadcasting to all of those rooms keeps
// every open view in sync without adding a project-wide socket room.
module.exports = {
  inputs: {
    project: {
      type: 'ref',
      required: true,
    },
    event: {
      type: 'string',
      required: true,
    },
    data: {
      type: 'ref',
      required: true,
    },
    request: {
      type: 'ref',
    },
  },

  async fn(inputs) {
    const boards = await Board.qm.getByProjectId(inputs.project.id);
    const boardIds = sails.helpers.utils.mapRecords(boards);

    const projectManagers = await ProjectManager.qm.getByProjectId(inputs.project.id);
    const managerUserIds = sails.helpers.utils.mapRecords(projectManagers, 'userId', true, true);

    const roomNames = _.uniq([
      ...boardIds.map((boardId) => `board:${boardId}`),
      ...managerUserIds.map((userId) => `user:${userId}`),
    ]);

    roomNames.forEach((roomName) => {
      sails.sockets.broadcast(roomName, inputs.event, inputs.data, inputs.request);
    });
  },
};
