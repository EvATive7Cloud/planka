/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const defaultFind = (criteria, { sort = 'id' } = {}) => LabelGroup.find(criteria).sort(sort);

/* Query methods */

const createOne = (values) => LabelGroup.create({ ...values }).fetch();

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

const getByBoardIds = (boardIds) => defaultFind({ boardId: boardIds });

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

const getByProjectIds = (projectIds) => defaultFind({ projectId: projectIds });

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

  return LabelGroup.findOne(criteria);
};

const updateOne = (criteria, values) => LabelGroup.updateOne(criteria).set({ ...values });

// eslint-disable-next-line no-underscore-dangle
const delete_ = (criteria) => LabelGroup.destroy(criteria).fetch();

const deleteOne = (criteria) => LabelGroup.destroyOne(criteria);

module.exports = {
  createOne,
  getByIds,
  getByBoardId,
  getByBoardIds,
  getByProjectId,
  getByProjectIds,
  getByBoardIdOrProjectId,
  getOneById,
  updateOne,
  deleteOne,
  delete: delete_,
};
