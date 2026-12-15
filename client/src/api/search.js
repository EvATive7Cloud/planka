/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import socket from './socket';

/* Actions */

const searchCards = (params, headers) =>
  socket.get('/search', params, headers).then((body) => ({
    ...body,
    items: body.items.map((item) => ({
      ...item,
      ...(item.dueDate && {
        dueDate: new Date(item.dueDate),
      }),
      ...(item.updatedAt && {
        updatedAt: new Date(item.updatedAt),
      }),
    })),
  }));

export default {
  searchCards,
};
