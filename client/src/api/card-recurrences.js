/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import socket from './socket';

const transformCardRecurrence = (item) =>
  item && {
    ...item,
    startAt: item.startAt ? new Date(item.startAt) : null,
    nextRunAt: item.nextRunAt ? new Date(item.nextRunAt) : null,
    ...(item.createdAt && {
      createdAt: new Date(item.createdAt),
    }),
    ...(item.updatedAt && {
      updatedAt: new Date(item.updatedAt),
    }),
  };

const transformCardRecurrenceData = (data) => ({
  ...data,
  ...(data.startAt && {
    startAt: new Date(data.startAt).toISOString(),
  }),
});

/* Actions */

const getCardRecurrence = (cardId, headers) =>
  socket.get(`/cards/${cardId}/recurrence`, undefined, headers).then((body) => ({
    ...body,
    item: transformCardRecurrence(body.item),
  }));

const updateCardRecurrence = (cardId, data, headers) =>
  socket
    .put(`/cards/${cardId}/recurrence`, transformCardRecurrenceData(data), headers)
    .then((body) => ({
      ...body,
      item: transformCardRecurrence(body.item),
    }));

const previewCardRecurrence = (cardId, data, headers) =>
  socket.post(`/cards/${cardId}/recurrence/preview`, data, headers);

const deleteCardRecurrence = (cardId, headers) =>
  socket.delete(`/cards/${cardId}/recurrence`, undefined, headers).then((body) => ({
    ...body,
    item: transformCardRecurrence(body.item),
  }));

export default {
  getCardRecurrence,
  updateCardRecurrence,
  previewCardRecurrence,
  deleteCardRecurrence,
};
