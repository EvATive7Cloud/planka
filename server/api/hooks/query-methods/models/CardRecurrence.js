/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const { makeRowToModelTransformer } = require('../helpers');

const transformRowToModel = makeRowToModelTransformer(CardRecurrence);

const defaultFind = (criteria, { sort = 'id' } = {}) => CardRecurrence.find(criteria).sort(sort);

/* Query methods */

const createOne = (values) => CardRecurrence.create({ ...values }).fetch();

const getByIds = (ids) => defaultFind(ids);

const getByCardId = (cardId) =>
  defaultFind({
    cardId,
  });

const getByCardIds = (cardIds) =>
  defaultFind({
    cardId: cardIds,
  });

const getOneById = (id) => CardRecurrence.findOne(id);

const getOneByCardId = (cardId) =>
  CardRecurrence.findOne({
    cardId,
  });

const updateOne = (criteria, values) => CardRecurrence.updateOne(criteria).set({ ...values });

const update = (criteria, values) =>
  CardRecurrence.update(criteria)
    .set({ ...values })
    .fetch();

// eslint-disable-next-line no-underscore-dangle
const delete_ = (criteria) => CardRecurrence.destroy(criteria).fetch();

const deleteOne = (criteria) => CardRecurrence.destroyOne(criteria);

const getDueForUpdate = async (db, now) => {
  const queryResult = await sails
    .sendNativeQuery(
      `SELECT *
       FROM card_recurrence
       WHERE is_enabled = true
         AND next_run_at IS NOT NULL
         AND next_run_at <= $1
       ORDER BY next_run_at ASC, id ASC
       FOR UPDATE SKIP LOCKED`,
      [now.toISOString()],
    )
    .usingConnection(db);

  return queryResult.rows.map((row) => transformRowToModel(row));
};

module.exports = {
  createOne,
  getByIds,
  getByCardId,
  getByCardIds,
  getOneById,
  getOneByCardId,
  updateOne,
  update,
  deleteOne,
  delete: delete_,
  getDueForUpdate,
};
