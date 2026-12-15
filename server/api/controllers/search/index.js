/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * @swagger
 * /search:
 *   get:
 *     summary: Search cards
 *     description: Searches cards in boards the current user can access, matching the title, description, comments, attachments and checklist items.
 *     tags:
 *       - Search
 *     operationId: searchCards
 *     parameters:
 *       - name: q
 *         in: query
 *         required: true
 *         description: Search text
 *         schema:
 *           type: string
 *           maxLength: 128
 *           example: login
 *       - name: projectId
 *         in: query
 *         required: false
 *         description: Only search cards in this project
 *         schema:
 *           type: string
 *       - name: boardIds
 *         in: query
 *         required: false
 *         description: Comma-separated board IDs to search in
 *         schema:
 *           type: string
 *       - name: listIds
 *         in: query
 *         required: false
 *         description: Comma-separated list IDs to search in
 *         schema:
 *           type: string
 *       - name: labelIds
 *         in: query
 *         required: false
 *         description: Comma-separated label IDs; cards must have at least one of them
 *         schema:
 *           type: string
 *       - name: dueFrom
 *         in: query
 *         required: false
 *         description: Minimum due date (ISO 8601)
 *         schema:
 *           type: string
 *       - name: dueTo
 *         in: query
 *         required: false
 *         description: Maximum due date (ISO 8601)
 *         schema:
 *           type: string
 *       - name: isDueCompleted
 *         in: query
 *         required: false
 *         description: Filter by completed due date state
 *         schema:
 *           type: boolean
 *       - name: includeClosed
 *         in: query
 *         required: false
 *         description: Include cards in completed columns and archived lists
 *         schema:
 *           type: boolean
 *       - name: limit
 *         in: query
 *         required: false
 *         description: Maximum number of results (1-100, default 20)
 *         schema:
 *           type: number
 *       - name: offset
 *         in: query
 *         required: false
 *         description: Number of results to skip
 *         schema:
 *           type: number
 *     responses:
 *       200:
 *         description: Search results retrieved successfully
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */

const moment = require('moment');

const { isDueDate } = require('../../../utils/validators');
const { idInput, idsInput } = require('../../../utils/inputs');
const { buildSearchMatches } = require('../../../utils/search');

const normalizeDueDate = (value, isEnd) => {
  if (!value) {
    return undefined;
  }

  const date = moment.utc(value, moment.ISO_8601, true);

  // A date without a time covers the whole day in either direction
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return (isEnd ? date.endOf('day') : date.startOf('day')).toISOString();
  }

  return date.toISOString();
};

const splitIds = (value) => (value ? _.uniq(value.split(',')) : undefined);

module.exports = {
  inputs: {
    q: {
      type: 'string',
      required: true,
      isNotEmptyString: true,
      maxLength: 128,
    },
    projectId: idInput,
    boardIds: idsInput,
    listIds: idsInput,
    labelIds: idsInput,
    dueFrom: {
      type: 'string',
      custom: isDueDate,
    },
    dueTo: {
      type: 'string',
      custom: isDueDate,
    },
    isDueCompleted: {
      type: 'boolean',
    },
    includeClosed: {
      type: 'boolean',
      defaultsTo: false,
    },
    limit: {
      type: 'number',
      min: 1,
      max: 100,
      defaultsTo: 20,
    },
    offset: {
      type: 'number',
      min: 0,
      defaultsTo: 0,
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    const query = inputs.q.trim();

    if (!query) {
      return {
        items: [],
        limit: inputs.limit,
        offset: inputs.offset,
        hasMore: false,
      };
    }

    const cards = await Card.qm.search({
      query,
      userId: currentUser.id,
      isAdmin: currentUser.role === User.Roles.ADMIN,
      projectId: inputs.projectId,
      boardIds: splitIds(inputs.boardIds),
      listIds: splitIds(inputs.listIds),
      labelIds: splitIds(inputs.labelIds),
      dueFrom: normalizeDueDate(inputs.dueFrom, false),
      dueTo: normalizeDueDate(inputs.dueTo, true),
      isDueCompleted: inputs.isDueCompleted,
      includeClosed: inputs.includeClosed,
      limit: inputs.limit + 1,
      offset: inputs.offset,
    });

    const cardIds = sails.helpers.utils.mapRecords(cards);

    let cardLabels = [];
    let labels = [];
    let comments = [];
    let attachments = [];
    let taskLists = [];
    let tasks = [];

    if (cardIds.length > 0) {
      [cardLabels, comments, attachments, taskLists] = await Promise.all([
        CardLabel.qm.getByCardIds(cardIds),
        Comment.find({ cardId: cardIds }).sort('id'),
        Attachment.qm.getByCardIds(cardIds),
        TaskList.qm.getByCardIds(cardIds),
      ]);

      labels = await Label.qm.getByIds(
        _.uniq(sails.helpers.utils.mapRecords(cardLabels, 'labelId', true)),
      );

      const taskListIds = sails.helpers.utils.mapRecords(taskLists);

      if (taskListIds.length > 0) {
        tasks = await Task.qm.getByTaskListIds(taskListIds);
      }
    }

    const labelsById = _.keyBy(labels, 'id');
    const cardIdsByTaskListId = _.mapValues(_.keyBy(taskLists, 'id'), 'cardId');

    const sourcesByCardId = _.mapValues(
      _.keyBy(cardIds, (cardId) => cardId),
      () => ({
        labels: [],
        comments: [],
        attachments: [],
        tasks: [],
      }),
    );

    cardLabels.forEach(({ cardId, labelId }) => {
      const label = labelsById[labelId];

      if (!label || !sourcesByCardId[cardId]) {
        return;
      }

      sourcesByCardId[cardId].labels.push({
        id: label.id,
        name: label.name,
        color: label.color,
      });
    });

    comments.forEach((comment) => {
      if (!sourcesByCardId[comment.cardId]) {
        return;
      }

      sourcesByCardId[comment.cardId].comments.push(comment.text);
    });

    attachments.forEach((attachment) => {
      if (!sourcesByCardId[attachment.cardId]) {
        return;
      }

      sourcesByCardId[attachment.cardId].attachments.push(attachment.name);
    });

    tasks.forEach((task) => {
      const cardId = cardIdsByTaskListId[task.taskListId];

      if (!cardId || !sourcesByCardId[cardId]) {
        return;
      }

      sourcesByCardId[cardId].tasks.push(task.name);
    });

    const hasMore = cards.length > inputs.limit;
    const pageCards = hasMore ? cards.slice(0, inputs.limit) : cards;

    const items = pageCards.map((card) => {
      const source = sourcesByCardId[card.id];

      return {
        id: card.id,
        name: card.name,
        description: card.description,
        projectId: card.projectId,
        projectName: card.projectName,
        boardId: card.boardId,
        boardName: card.boardName,
        listId: card.listId,
        listName: card.listName,
        listType: card.listType,
        dueDate: card.dueDate,
        isDueCompleted: card.isDueCompleted,
        isClosed: card.isClosed,
        updatedAt: card.updatedAt,
        labels: source.labels,
        matches: buildSearchMatches(
          {
            name: card.name,
            description: card.description,
            tasks: source.tasks,
            comments: source.comments,
            attachments: source.attachments,
          },
          query,
        ),
      };
    });

    return {
      items,
      limit: inputs.limit,
      offset: inputs.offset,
      hasMore,
    };
  },
};
