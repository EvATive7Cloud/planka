/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/* Query methods */

const createOne = (values) => SavedFilter.create({ ...values }).fetch();

const getByUserIdAndBoardId = (userId, boardId) =>
  SavedFilter.find({
    userId,
    boardId,
  }).sort(['position', 'id']);

const getOneById = (id) => SavedFilter.findOne(id);

const getOneByIdAndUserId = (id, userId) =>
  SavedFilter.findOne({
    id,
    userId,
  });

const updateOne = (criteria, values) => SavedFilter.updateOne(criteria).set({ ...values });

// eslint-disable-next-line no-underscore-dangle
const delete_ = (criteria) => SavedFilter.destroy(criteria).fetch();

const deleteOne = (criteria) => SavedFilter.destroyOne(criteria);

module.exports = {
  createOne,
  getByUserIdAndBoardId,
  getOneById,
  getOneByIdAndUserId,
  updateOne,
  deleteOne,
  delete: delete_,
};
