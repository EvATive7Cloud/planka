const { expect } = require('chai');
const request = require('supertest');
const bcrypt = require('bcrypt');

const DAY_MS = 24 * 60 * 60 * 1000;

describe('Card recurrence', () => {
  const suffix = Date.now().toString(36);
  const userIds = [];
  const tokens = [];
  let counter = 0;

  let owner;
  let member;
  let viewer;
  let project;
  let board;
  let templateList;
  let targetList;
  let templateCard;
  let existingTargetCard;
  let label;
  let taskList;
  let task;
  let customFieldGroup;
  let customField;
  let customFieldValue;
  let ownerToken;
  let viewerToken;

  const createUser = async (role = User.Roles.BOARD_USER) => {
    counter += 1;

    const user = await User.qm.createOne({
      email: `recurrence-${suffix}-${counter}@test.test`,
      password: await bcrypt.hash('password', 4),
      role,
      name: `Recurrence Test ${counter}`,
      subscribeToOwnCards: false,
    });

    userIds.push(user.id);
    return user;
  };

  const createToken = async (user) => {
    const { token } = sails.helpers.utils.createJwtToken(user.id, new Date(), 60 * 60);

    await Session.qm.createOne({
      accessToken: token,
      userId: user.id,
      remoteAddress: '127.0.0.1',
    });

    tokens.push(token);
    return token;
  };

  before(async () => {
    owner = await createUser();
    member = await createUser();
    viewer = await createUser();

    ownerToken = await createToken(owner);
    viewerToken = await createToken(viewer);

    ({ project } = await Project.qm.createOne(
      {
        name: `Recurrence project ${suffix}`,
        type: Project.Types.SHARED,
      },
      { user: owner },
    ));

    ({ board } = await Board.qm.createOne(
      {
        projectId: project.id,
        position: 65536,
        name: `Recurrence board ${suffix}`,
      },
      { user: owner },
    ));

    await BoardMembership.qm.createOne({
      projectId: project.id,
      boardId: board.id,
      userId: member.id,
      role: BoardMembership.Roles.EDITOR,
    });

    await BoardMembership.qm.createOne({
      projectId: project.id,
      boardId: board.id,
      userId: viewer.id,
      role: BoardMembership.Roles.VIEWER,
    });

    templateList = await List.qm.createOne({
      boardId: board.id,
      type: List.Types.ACTIVE,
      position: 65536,
      name: 'Templates',
    });

    targetList = await List.qm.createOne({
      boardId: board.id,
      type: List.Types.ACTIVE,
      position: 131072,
      name: 'Target',
    });

    label = await Label.qm.createOne({
      boardId: board.id,
      position: 65536,
      name: 'Recurring',
      color: 'berry-red',
    });

    templateCard = await Card.qm.createOne({
      boardId: board.id,
      listId: templateList.id,
      creatorUserId: owner.id,
      type: Card.Types.PROJECT,
      position: 65536,
      name: 'Weekly report',
      description: 'Prepare the weekly report',
      listChangedAt: new Date().toISOString(),
    });

    existingTargetCard = await Card.qm.createOne({
      boardId: board.id,
      listId: targetList.id,
      creatorUserId: owner.id,
      type: Card.Types.PROJECT,
      position: 65536,
      name: 'Existing target card',
      listChangedAt: new Date().toISOString(),
    });

    await CardLabel.qm.createOne({
      cardId: templateCard.id,
      labelId: label.id,
    });

    await CardMembership.qm.createOne({
      cardId: templateCard.id,
      userId: member.id,
    });

    taskList = await TaskList.qm.createOne({
      cardId: templateCard.id,
      position: 65536,
      name: 'Checklist',
      showOnFrontOfCard: true,
      hideCompletedTasks: false,
    });

    task = await Task.qm.createOne({
      taskListId: taskList.id,
      position: 65536,
      name: 'Collect numbers',
      isCompleted: true,
      assigneeUserId: member.id,
    });

    customFieldGroup = await CustomFieldGroup.qm.createOne({
      cardId: templateCard.id,
      position: 65536,
      name: 'Details',
    });

    customField = await CustomField.qm.createOne({
      customFieldGroupId: customFieldGroup.id,
      position: 65536,
      name: 'Priority',
      showOnFrontOfCard: true,
    });

    customFieldValue = await CustomFieldValue.qm.createOrUpdateOne({
      cardId: templateCard.id,
      customFieldGroupId: customFieldGroup.id,
      customFieldId: customField.id,
      content: 'High',
    });
  });

  after(async () => {
    const cards = board ? await Card.find({ boardId: board.id }) : [];
    const cardIds = cards.map((card) => card.id);

    if (cardIds.length > 0) {
      await CardRecurrence.destroy({ cardId: cardIds });
      await Action.destroy({ cardId: cardIds });
      await Notification.destroy({ cardId: cardIds });
      await CardSubscription.destroy({ cardId: cardIds });
      await Comment.destroy({ cardId: cardIds });
      await CardLabel.destroy({ cardId: cardIds });
      await CardMembership.destroy({ cardId: cardIds });

      const taskLists = await TaskList.find({ cardId: cardIds });
      const taskListIds = taskLists.map((item) => item.id);
      if (taskListIds.length > 0) {
        await Task.destroy({ taskListId: taskListIds });
      }
      await TaskList.destroy({ cardId: cardIds });

      const fieldGroups = await CustomFieldGroup.find({ cardId: cardIds });
      const fieldGroupIds = fieldGroups.map((item) => item.id);
      if (fieldGroupIds.length > 0) {
        await CustomField.destroy({ customFieldGroupId: fieldGroupIds });
      }
      await CustomFieldValue.destroy({ cardId: cardIds });
      await CustomFieldGroup.destroy({ cardId: cardIds });
      await Card.destroy({ id: cardIds });
    }

    if (label) {
      await Label.destroy({ id: label.id });
    }

    if (board) {
      await BoardMembership.destroy({ boardId: board.id });
      await BoardSubscription.destroy({ boardId: board.id });
      const lists = await List.find({ boardId: board.id });
      const listIds = lists.map((list) => list.id);
      if (listIds.length > 0) {
        await CardRecurrence.destroy({ targetListId: listIds });
        await List.destroy({ id: listIds });
      }
      await Board.destroy({ id: board.id });
    }

    if (project) {
      await ProjectManager.destroy({ projectId: project.id });
      await Project.destroy({ id: project.id });
    }

    if (userIds.length > 0) {
      await Session.destroy({ userId: userIds });
      await BoardSubscription.destroy({ userId: userIds });
      await User.destroy({ id: userIds });
    }
  });

  const api = () => request(sails.hooks.http.app);

  const putRule = (data, token = ownerToken) =>
    api()
      .put(`/api/cards/${templateCard.id}/recurrence`)
      .set('Authorization', `Bearer ${token}`)
      .send(data);

  const preview = (data, token = ownerToken) =>
    api()
      .post(`/api/cards/${templateCard.id}/recurrence/preview`)
      .set('Authorization', `Bearer ${token}`)
      .send(data);

  it('creates, reads, updates, previews and deletes a recurrence rule', async () => {
    const empty = await api()
      .get(`/api/cards/${templateCard.id}/recurrence`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(empty.body.item).to.equal(null);
    expect(empty.body.defaultTimezone).to.equal('Asia/Tokyo');

    const previewResponse = await preview({
      frequency: 'daily',
      interval: 1,
      timeOfDay: '09:00',
      timezone: 'UTC',
      targetListId: targetList.id,
      leadDays: 0,
      startAt: '2030-01-01T00:00:00.000Z',
    }).expect(200);

    expect(previewResponse.body.items.map((item) => item.occurrenceAt)).to.deep.equal([
      '2030-01-01T09:00:00.000Z',
      '2030-01-02T09:00:00.000Z',
      '2030-01-03T09:00:00.000Z',
    ]);

    const created = await putRule({
      frequency: 'daily',
      interval: 1,
      timeOfDay: '09:00',
      timezone: 'Asia/Tokyo',
      targetListId: targetList.id,
      leadDays: 2,
      startAt: '2030-01-01T00:00:00.000Z',
    }).expect(200);

    expect(created.body.item).to.include({
      cardId: templateCard.id,
      targetListId: targetList.id,
      frequency: 'daily',
      interval: 1,
      timeOfDay: '09:00',
      timezone: 'Asia/Tokyo',
      leadDays: 2,
      isEnabled: true,
      startAt: '2030-01-01T00:00:00.000Z',
      nextRunAt: '2029-12-30T00:00:00.000Z',
    });

    const fetched = await api()
      .get(`/api/cards/${templateCard.id}/recurrence`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(fetched.body.item.id).to.equal(created.body.item.id);
    expect(fetched.body.item.frequency).to.equal('daily');

    const cardResponse = await api()
      .get(`/api/cards/${templateCard.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(cardResponse.body.item.isRecurrenceTemplate).to.equal(true);

    const weekly = await putRule({
      frequency: 'weekly',
      interval: 1,
      weekdays: [3, 1],
      timeOfDay: '09:00',
      timezone: 'Asia/Tokyo',
      targetListId: targetList.id,
    }).expect(200);

    expect(weekly.body.item.weekdays).to.deep.equal([1, 3]);

    const paused = await putRule({ isEnabled: false }).expect(200);

    expect(paused.body.item).to.include({
      isEnabled: false,
      frequency: 'weekly',
      timeOfDay: '09:00',
      startAt: weekly.body.item.startAt,
    });
    expect(paused.body.item.weekdays).to.deep.equal([1, 3]);

    await putRule({ frequency: 'weekly', weekdays: [] }).expect(422);
    await putRule({ targetListId: board.id }).expect(404);
    await putRule({ frequency: 'daily' }, viewerToken).expect(403);

    const deleted = await api()
      .delete(`/api/cards/${templateCard.id}/recurrence`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(deleted.body.item.id).to.equal(created.body.item.id);

    const afterDelete = await api()
      .get(`/api/cards/${templateCard.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(afterDelete.body.item.isRecurrenceTemplate).to.equal(false);

    const deletedAgain = await api()
      .delete(`/api/cards/${templateCard.id}/recurrence`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(deletedAgain.body.item).to.equal(null);
  });

  it('generates one copy per due rule and is idempotent under concurrency', async () => {
    const now = new Date();
    const startAt = new Date(now.getTime() - 10 * DAY_MS).toISOString();

    const created = await putRule({
      frequency: 'daily',
      interval: 1,
      timeOfDay: '00:00',
      timezone: 'UTC',
      targetListId: targetList.id,
      leadDays: 0,
      startAt,
    }).expect(200);

    const ruleId = created.body.item.id;

    await CardRecurrence.qm.updateOne(ruleId, {
      nextRunAt: new Date(now.getTime() - 3 * DAY_MS).toISOString(),
    });

    const beforeCards = await Card.find({ listId: targetList.id });

    const [firstResult, secondResult] = await Promise.all([
      sails.helpers.cardRecurrences.processDue.with({ now }),
      sails.helpers.cardRecurrences.processDue.with({ now }),
    ]);

    expect(firstResult.processed + secondResult.processed).to.equal(1);

    const thirdResult = await sails.helpers.cardRecurrences.processDue.with({ now });
    expect(thirdResult.processed).to.equal(0);

    const afterCards = await Card.find({ listId: targetList.id });
    expect(afterCards).to.have.lengthOf(beforeCards.length + 1);

    const generatedCard = afterCards.find(
      (card) => !beforeCards.some((beforeCard) => beforeCard.id === card.id),
    );

    expect(generatedCard).to.be.an('object');
    expect(generatedCard).to.include({
      boardId: board.id,
      listId: targetList.id,
      type: templateCard.type,
      name: templateCard.name,
      description: templateCard.description,
    });
    expect(generatedCard.dueDate.toISOString()).to.equal(
      new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString(),
    );
    expect(generatedCard.position).to.be.below(existingTargetCard.position);

    const rule = await CardRecurrence.qm.getOneById(ruleId);

    expect(rule.lastGeneratedCardId).to.equal(generatedCard.id);
    expect(new Date(rule.nextRunAt).getTime()).to.be.greaterThan(now.getTime());

    const generatedTaskLists = await TaskList.qm.getByCardId(generatedCard.id);
    expect(generatedTaskLists).to.have.lengthOf(1);
    expect(generatedTaskLists[0]).to.include({
      name: taskList.name,
      showOnFrontOfCard: taskList.showOnFrontOfCard,
      hideCompletedTasks: taskList.hideCompletedTasks,
    });

    const generatedTasks = await Task.qm.getByTaskListIds([generatedTaskLists[0].id]);
    expect(generatedTasks).to.have.lengthOf(1);
    expect(generatedTasks[0]).to.include({
      name: task.name,
      assigneeUserId: member.id,
      isCompleted: false,
    });

    const generatedCardLabels = await CardLabel.qm.getByCardId(generatedCard.id);
    expect(generatedCardLabels.map((cardLabel) => cardLabel.labelId)).to.deep.equal([label.id]);

    const generatedMemberships = await CardMembership.qm.getByCardId(generatedCard.id);
    expect(generatedMemberships.map((membership) => membership.userId)).to.deep.equal([member.id]);

    const generatedFieldGroups = await CustomFieldGroup.qm.getByCardId(generatedCard.id);
    expect(generatedFieldGroups).to.have.lengthOf(1);
    expect(generatedFieldGroups[0]).to.include({ name: customFieldGroup.name });

    const generatedFields = await CustomField.qm.getByCustomFieldGroupIds([
      generatedFieldGroups[0].id,
    ]);
    expect(generatedFields).to.have.lengthOf(1);
    expect(generatedFields[0]).to.include({ name: customField.name });

    const generatedFieldValues = await CustomFieldValue.qm.getByCardId(generatedCard.id);
    expect(generatedFieldValues).to.have.lengthOf(1);
    expect(generatedFieldValues[0]).to.include({
      customFieldId: generatedFields[0].id,
      content: customFieldValue.content,
    });

    const actions = await Action.find({
      cardId: generatedCard.id,
      type: Action.Types.CREATE_CARD,
    });
    expect(actions).to.have.lengthOf(1);

    const unchangedTemplateCard = await Card.qm.getOneById(templateCard.id);
    expect(unchangedTemplateCard).to.include({
      listId: templateList.id,
      name: templateCard.name,
      description: templateCard.description,
    });

    const unchangedTask = await Task.qm.getOneById(task.id);
    expect(unchangedTask.isCompleted).to.equal(true);

    await CardRecurrence.qm.updateOne(ruleId, {
      isEnabled: false,
      nextRunAt: new Date(now.getTime() - DAY_MS).toISOString(),
    });

    const disabledResult = await sails.helpers.cardRecurrences.processDue.with({ now });
    expect(disabledResult.processed).to.equal(0);

    const stillAfterCards = await Card.find({ listId: targetList.id });
    expect(stillAfterCards).to.have.lengthOf(afterCards.length);
  });
});
