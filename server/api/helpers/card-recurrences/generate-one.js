/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const Recurrence = require('../../../utils/recurrence');

module.exports = {
  inputs: {
    rule: {
      type: 'ref',
      required: true,
    },
    now: {
      type: 'ref',
    },
    db: {
      type: 'ref',
    },
  },

  async fn(inputs) {
    const { rule } = inputs;
    const now = inputs.now ? new Date(inputs.now) : new Date();

    const updateRule = (values) => {
      if (inputs.db) {
        return CardRecurrence.updateOne(rule.id).set(values).usingConnection(inputs.db);
      }

      return CardRecurrence.qm.updateOne(rule.id, values);
    };

    const disableRule = async (reason) => {
      await updateRule({
        isEnabled: false,
        nextRunAt: null,
      });

      return {
        ruleId: rule.id,
        cardId: null,
        reason,
      };
    };

    const templateCard = await Card.qm.getOneById(rule.cardId);

    if (!templateCard) {
      return disableRule('cardNotFound');
    }

    const targetList = await List.qm.getOneById(rule.targetListId);

    if (
      !targetList ||
      !sails.helpers.lists.isKanban(targetList) ||
      targetList.boardId !== templateCard.boardId
    ) {
      return disableRule('listNotFound');
    }

    const board = await Board.qm.getOneById(targetList.boardId);

    if (!board) {
      return disableRule('boardNotFound');
    }

    const project = await Project.qm.getOneById(board.projectId);

    if (!project) {
      return disableRule('projectNotFound');
    }

    const schedule = {
      frequency: rule.frequency,
      interval: rule.interval,
      weekdays: rule.weekdays,
      dayOfMonth: rule.dayOfMonth,
      month: rule.month,
      timeOfDay: rule.timeOfDay,
      timezone: rule.timezone,
      leadDays: rule.leadDays,
      startAt: rule.startAt,
      nextRunAt: rule.nextRunAt,
    };

    const { occurrence, nextRunAt } = Recurrence.getDueOccurrenceAndNextRunAt(schedule, now);

    if (!occurrence) {
      await updateRule({
        nextRunAt: nextRunAt ? nextRunAt.toISOString() : null,
      });

      return {
        ruleId: rule.id,
        cardId: null,
        reason: 'notDue',
      };
    }

    let actorUser = null;

    if (rule.creatorUserId) {
      actorUser = await User.qm.getOneById(rule.creatorUserId);
    }

    if (!actorUser && templateCard.creatorUserId) {
      actorUser = await User.qm.getOneById(templateCard.creatorUserId);
    }

    if (!actorUser) {
      const boardMemberships = await BoardMembership.qm.getByBoardId(board.id);

      for (let i = 0; i < boardMemberships.length; i += 1) {
        // eslint-disable-next-line no-await-in-loop
        actorUser = await User.qm.getOneById(boardMemberships[i].userId);

        if (actorUser) {
          break;
        }
      }
    }

    if (!actorUser) {
      return disableRule('userNotFound');
    }

    const card = await sails.helpers.cards.createOne.with({
      project,
      values: {
        type: templateCard.type,
        position: 0,
        name: templateCard.name,
        description: templateCard.description,
        dueDate: occurrence.toISOString(),
        isDueCompleted: false,
        board,
        list: targetList,
        creatorUser: actorUser,
      },
    });

    const boardMemberUserIds = await sails.helpers.boards.getMemberUserIds(board.id);
    const boardMemberUserIdsSet = new Set(boardMemberUserIds);

    const templateCardMemberships = await CardMembership.qm.getByCardId(templateCard.id);
    const memberUserIds = _.uniq(
      templateCardMemberships
        .map((cardMembership) => cardMembership.userId)
        .filter((userId) => boardMemberUserIdsSet.has(userId)),
    );

    let cardMemberships = [];
    if (memberUserIds.length > 0) {
      cardMemberships = await CardMembership.qm.create(
        memberUserIds.map((userId) => ({
          cardId: card.id,
          userId,
        })),
      );

      cardMemberships.forEach((cardMembership) => {
        sails.sockets.broadcast(`board:${card.boardId}`, 'cardMembershipCreate', {
          item: cardMembership,
        });
      });
    }

    const boardLabels = await Label.qm.getByBoardId(board.id);
    const boardLabelIdsSet = new Set(sails.helpers.utils.mapRecords(boardLabels));

    const templateCardLabels = await CardLabel.qm.getByCardId(templateCard.id);
    const labelIds = _.uniq(
      templateCardLabels
        .map((cardLabel) => cardLabel.labelId)
        .filter((labelId) => boardLabelIdsSet.has(labelId)),
    );

    let cardLabels = [];
    if (labelIds.length > 0) {
      cardLabels = await CardLabel.qm.create(
        labelIds.map((labelId) => ({
          cardId: card.id,
          labelId,
        })),
      );

      cardLabels.forEach((cardLabel) => {
        sails.sockets.broadcast(`board:${card.boardId}`, 'cardLabelCreate', {
          item: cardLabel,
        });
      });
    }

    const templateTaskLists = await TaskList.qm.getByCardId(templateCard.id);
    const templateTaskListIds = sails.helpers.utils.mapRecords(templateTaskLists);
    const templateTasks = await Task.qm.getByTaskListIds(templateTaskListIds);

    let nextTaskLists = [];
    let nextTasks = [];

    if (templateTaskLists.length > 0) {
      const ids = await sails.helpers.utils.generateIds(
        templateTaskLists.length + templateTasks.length,
      );
      const nextTaskListIdByTaskListId = {};

      const nextTaskListsValues = templateTaskLists.map((taskList) => {
        const id = ids.shift();
        nextTaskListIdByTaskListId[taskList.id] = id;

        return {
          ..._.pick(taskList, ['position', 'name', 'showOnFrontOfCard', 'hideCompletedTasks']),
          id,
          cardId: card.id,
        };
      });

      nextTaskLists = await TaskList.qm.create(nextTaskListsValues);

      nextTaskLists.forEach((taskList) => {
        sails.sockets.broadcast(`board:${card.boardId}`, 'taskListCreate', {
          item: taskList,
        });
      });

      if (templateTasks.length > 0) {
        const nextTasksValues = templateTasks.map((task) => ({
          ..._.pick(task, ['linkedCardId', 'position', 'name']),
          taskListId: nextTaskListIdByTaskListId[task.taskListId],
          assigneeUserId: boardMemberUserIdsSet.has(task.assigneeUserId)
            ? task.assigneeUserId
            : null,
          isCompleted: false,
        }));

        nextTasks = await Task.qm.create(nextTasksValues);

        nextTasks.forEach((task) => {
          sails.sockets.broadcast(`board:${card.boardId}`, 'taskCreate', {
            item: task,
          });
        });
      }
    }

    const { customFieldGroups, customFields, customFieldValues } =
      await sails.helpers.cards.copyCustomFields.with({
        fromRecord: templateCard,
        toRecord: card,
        detachBoardCustomFieldGroups: false,
        detachBaseCustomFieldGroups: false,
      });

    customFieldGroups.forEach((customFieldGroup) => {
      sails.sockets.broadcast(`board:${card.boardId}`, 'customFieldGroupCreate', {
        item: customFieldGroup,
      });
    });

    customFields.forEach((customField) => {
      sails.sockets.broadcast(`board:${card.boardId}`, 'customFieldCreate', {
        item: customField,
      });
    });

    customFieldValues.forEach((customFieldValue) => {
      sails.sockets.broadcast(`board:${card.boardId}`, 'customFieldValueUpdate', {
        item: customFieldValue,
      });
    });

    const nextRunAtIso = nextRunAt ? nextRunAt.toISOString() : null;

    await updateRule({
      lastGeneratedCardId: card.id,
      nextRunAt: nextRunAtIso,
    });

    return {
      ruleId: rule.id,
      cardId: card.id,
      occurrenceAt: occurrence.toISOString(),
      runAt: nextRunAtIso,
      cardMemberships,
      cardLabels,
      taskLists: nextTaskLists,
      tasks: nextTasks,
      customFieldGroups,
      customFields,
      customFieldValues,
    };
  },
};
