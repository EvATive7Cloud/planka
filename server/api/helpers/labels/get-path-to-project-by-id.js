/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

module.exports = {
  inputs: {
    id: {
      type: 'string',
      required: true,
    },
  },

  exits: {
    pathNotFound: {},
  },

  async fn(inputs) {
    const label = await Label.qm.getOneById(inputs.id);

    if (!label) {
      throw 'pathNotFound';
    }

    if (label.boardId) {
      const pathToProject = await sails.helpers.boards
        .getPathToProjectById(label.boardId)
        .intercept('pathNotFound', (nodes) => ({
          pathNotFound: {
            label,
            ...nodes,
          },
        }));

      return {
        label,
        ...pathToProject,
      };
    }

    const project = await Project.qm.getOneById(label.projectId);

    if (!project) {
      throw {
        pathNotFound: {
          label,
        },
      };
    }

    return {
      label,
      project,
      board: null,
    };
  },
};
