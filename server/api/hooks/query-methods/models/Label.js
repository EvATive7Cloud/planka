/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const defaultFind = (criteria, { sort = 'id' } = {}) => Label.find(criteria).sort(sort);

/* Query methods */

const createOne = (values) => Label.create({ ...values }).fetch();

const getByIds = (ids) => defaultFind(ids);

const getByBoardId = (boardId, { exceptIdOrIds, sort = ['position', 'id'] } = {}) => {
  const criteria = {
    boardId,
  };

  if (exceptIdOrIds) {
    criteria.id = {
      '!=': exceptIdOrIds,
    };
  }

  return defaultFind(criteria, { sort });
};

const getByBoardIds = (boardIds, { sort = ['position', 'id'] } = {}) =>
  defaultFind(
    {
      boardId: boardIds,
    },
    { sort },
  );

const getByProjectId = (projectId, { exceptIdOrIds, sort = ['position', 'id'] } = {}) => {
  const criteria = {
    projectId,
  };

  if (exceptIdOrIds) {
    criteria.id = {
      '!=': exceptIdOrIds,
    };
  }

  return defaultFind(criteria, { sort });
};

// Every label that can be used on the given board: the board's own labels
// plus the labels defined for the project it belongs to.
const getByBoardIdOrProjectId = (
  boardId,
  projectId,
  { exceptIdOrIds, sort = ['position', 'id'] } = {},
) => {
  const criteria = {
    or: [{ boardId }, { projectId }],
  };

  if (exceptIdOrIds) {
    criteria.id = {
      '!=': exceptIdOrIds,
    };
  }

  return defaultFind(criteria, { sort });
};

const getOneById = (id, { boardId, projectId } = {}) => {
  const criteria = {
    id,
  };

  if (boardId) {
    criteria.boardId = boardId;
  }

  if (projectId) {
    criteria.projectId = projectId;
  }

  return Label.findOne(criteria);
};

const updateOne = (criteria, values) => Label.updateOne(criteria).set({ ...values });

// eslint-disable-next-line no-underscore-dangle
const delete_ = (criteria) => Label.destroy(criteria).fetch();

const deleteOne = (criteria) => Label.destroyOne(criteria);

module.exports = {
  createOne,
  getByIds,
  getByBoardId,
  getByBoardIds,
  getByProjectId,
  getByBoardIdOrProjectId,
  getOneById,
  updateOne,
  deleteOne,
  delete: delete_,
};
