/*!
 * Copyright (c) 2026 PLANKA Software GmbH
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
    const labelGroup = await LabelGroup.qm.getOneById(inputs.id);

    if (!labelGroup) {
      throw 'pathNotFound';
    }

    if (labelGroup.boardId) {
      const pathToProject = await sails.helpers.boards
        .getPathToProjectById(labelGroup.boardId)
        .intercept('pathNotFound', (nodes) => ({
          pathNotFound: {
            labelGroup,
            ...nodes,
          },
        }));

      return {
        labelGroup,
        ...pathToProject,
      };
    }

    const project = await Project.qm.getOneById(labelGroup.projectId);

    if (!project) {
      throw {
        pathNotFound: {
          labelGroup,
        },
      };
    }

    return {
      labelGroup,
      project,
      board: null,
    };
  },
};
