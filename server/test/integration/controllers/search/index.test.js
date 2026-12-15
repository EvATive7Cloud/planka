const { expect } = require('chai');
const request = require('supertest');
const bcrypt = require('bcrypt');

describe('GET /api/search', () => {
  const suffix = Date.now().toString(36);
  const userIds = [];
  let idCounter = 0;
  let counter = 0;

  const created = {
    cardLabels: [],
    labels: [],
    tasks: [],
    taskLists: [],
    attachments: [],
    comments: [],
    cards: [],
    lists: [],
    boards: [],
    projects: [],
  };

  let member;
  let stranger;
  let token;
  let project;
  let otherProject;
  let board;
  let otherBoard;
  let activeList;
  let closedList;
  let archiveList;
  let otherList;
  let label;
  let dueCard;
  let titleCard;
  let descriptionCard;
  let commentCard;
  let attachmentCard;
  let taskCard;
  let closedCard;
  let archivedCard;
  let otherProjectCard;

  const nextId = () => {
    idCounter += 1;
    return `${Date.now()}${idCounter}`;
  };

  const createUser = async () => {
    counter += 1;

    const user = await User.qm.createOne({
      id: nextId(),
      email: `search-${suffix}-${counter}@test.test`,
      password: await bcrypt.hash('password', 4),
      name: `Search Test ${counter}`,
      role: User.Roles.BOARD_USER,
    });

    userIds.push(user.id);
    return user;
  };

  const createCard = async (values) => {
    const card = await Card.create({
      id: nextId(),
      boardId: board.id,
      listId: activeList.id,
      creatorUserId: member.id,
      type: Card.Types.PROJECT,
      position: 1,
      ...values,
    }).fetch();

    created.cards.push(card.id);
    return card;
  };

  const search = (query) =>
    request(sails.hooks.http.app)
      .get('/api/search')
      .query(query)
      .set('Authorization', `Bearer ${token}`);

  before(async function beforeSuite() {
    if (sails.config.datastores.default.adapter !== 'sails-postgresql') {
      this.skip();
    }

    member = await createUser();
    stranger = await createUser();

    const { token: issuedToken } = sails.helpers.utils.createJwtToken(
      member.id,
      new Date(),
      60 * 60,
    );

    token = issuedToken;

    await Session.qm.createOne({
      id: nextId(),
      accessToken: token,
      userId: member.id,
      remoteAddress: '127.0.0.1',
    });

    project = await Project.create({
      id: nextId(),
      name: `Search Project ${suffix}`,
    }).fetch();
    created.projects.push(project.id);

    otherProject = await Project.create({
      id: nextId(),
      name: `Other Search Project ${suffix}`,
    }).fetch();
    created.projects.push(otherProject.id);

    board = await Board.create({
      id: nextId(),
      projectId: project.id,
      position: 1,
      name: `Search Board ${suffix}`,
    }).fetch();
    created.boards.push(board.id);

    otherBoard = await Board.create({
      id: nextId(),
      projectId: otherProject.id,
      position: 1,
      name: `Other Search Board ${suffix}`,
    }).fetch();
    created.boards.push(otherBoard.id);

    await BoardMembership.qm.createOne({
      id: nextId(),
      projectId: project.id,
      boardId: board.id,
      userId: member.id,
      role: BoardMembership.Roles.EDITOR,
    });

    activeList = await List.create({
      id: nextId(),
      boardId: board.id,
      type: List.Types.ACTIVE,
      position: 1,
      name: 'Active List',
    }).fetch();
    created.lists.push(activeList.id);

    closedList = await List.create({
      id: nextId(),
      boardId: board.id,
      type: List.Types.CLOSED,
      position: 2,
      name: 'Done List',
    }).fetch();
    created.lists.push(closedList.id);

    archiveList = await List.create({
      id: nextId(),
      boardId: board.id,
      type: List.Types.ARCHIVE,
      position: 3,
    }).fetch();
    created.lists.push(archiveList.id);

    otherList = await List.create({
      id: nextId(),
      boardId: otherBoard.id,
      type: List.Types.ACTIVE,
      position: 1,
      name: 'Other Active List',
    }).fetch();
    created.lists.push(otherList.id);

    label = await Label.create({
      id: nextId(),
      boardId: board.id,
      position: 1,
      name: 'Urgent',
      color: 'berry-red',
    }).fetch();
    created.labels.push(label.id);

    titleCard = await createCard({
      name: `修复登录页面的 Bug 独角兽${suffix}`,
      description: '普通描述',
    });

    descriptionCard = await createCard({
      name: 'Description match card',
      description: `这里描述里包含关键词 独角兽${suffix} 的内容`,
    });

    commentCard = await createCard({
      name: 'Comment match card',
      description: null,
    });

    attachmentCard = await createCard({
      name: 'Attachment match card',
      description: null,
    });

    taskCard = await createCard({
      name: 'Task match card',
      description: null,
    });

    closedCard = await createCard({
      name: `Closed card 独角兽${suffix}`,
      listId: closedList.id,
    });

    archivedCard = await createCard({
      name: `Archived card 独角兽${suffix}`,
      listId: archiveList.id,
      prevListId: activeList.id,
    });

    otherProjectCard = await Card.create({
      id: nextId(),
      boardId: otherBoard.id,
      listId: otherList.id,
      creatorUserId: member.id,
      type: Card.Types.PROJECT,
      position: 1,
      name: `Other project card 独角兽${suffix}`,
    }).fetch();
    created.cards.push(otherProjectCard.id);

    dueCard = await createCard({
      name: 'Due card',
      description: `独角兽${suffix}`,
      dueDate: '2026-06-15T12:00:00.000Z',
      isDueCompleted: true,
    });

    const cardLabel = await CardLabel.qm.createOne({
      id: nextId(),
      cardId: dueCard.id,
      labelId: label.id,
    });
    created.cardLabels.push(cardLabel.id);

    const comment = await Comment.qm.createOne({
      id: nextId(),
      cardId: commentCard.id,
      userId: member.id,
      text: `评论里也提到了独角兽${suffix}`,
    });
    created.comments.push(comment.id);

    const attachment = await Attachment.create({
      id: nextId(),
      cardId: attachmentCard.id,
      creatorUserId: member.id,
      type: Attachment.Types.LINK,
      data: { url: 'https://example.com' },
      name: `独角兽${suffix}.pdf`,
    }).fetch();
    created.attachments.push(attachment.id);

    const taskList = await TaskList.create({
      id: nextId(),
      cardId: taskCard.id,
      position: 1,
      name: 'Checklist',
      showOnFrontOfCard: true,
    }).fetch();
    created.taskLists.push(taskList.id);

    const task = await Task.create({
      id: nextId(),
      taskListId: taskList.id,
      position: 1,
      name: `清单项 独角兽${suffix}`,
      isCompleted: false,
    }).fetch();
    created.tasks.push(task.id);
  });

  after(async () => {
    if (sails.config.datastores.default.adapter !== 'sails-postgresql') {
      return;
    }

    await Task.destroy({ id: created.tasks });
    await TaskList.destroy({ id: created.taskLists });
    await Attachment.destroy({ id: created.attachments });
    await Comment.destroy({ id: created.comments });
    await CardLabel.destroy({ id: created.cardLabels });
    await Label.destroy({ id: created.labels });
    await Card.destroy({ id: created.cards });
    await List.destroy({ id: created.lists });
    await BoardMembership.destroy({ boardId: created.boards });
    await Board.destroy({ id: created.boards });
    await Project.destroy({ id: created.projects });
    await Session.destroy({ userId: userIds });
    await User.destroy({ id: userIds });
  });

  it('matches Chinese substrings in title, description, comment, attachment and checklist item', async () => {
    const response = await search({ q: '独角兽' }).expect(200);

    const ids = response.body.items.map(({ id }) => id);

    expect(ids).to.have.members([
      titleCard.id,
      descriptionCard.id,
      commentCard.id,
      attachmentCard.id,
      taskCard.id,
      dueCard.id,
    ]);

    const descriptionItem = response.body.items.find(({ id }) => id === descriptionCard.id);
    expect(descriptionItem.matches[0].field).to.equal('description');
    expect(descriptionItem.matches[0].snippet).to.include('独角兽');
    expect(descriptionItem.matches[0].highlights.length).to.be.greaterThan(0);

    expect(response.body.items.find(({ id }) => id === commentCard.id).matches[0].field).to.equal(
      'comment',
    );
    expect(
      response.body.items.find(({ id }) => id === attachmentCard.id).matches[0].field,
    ).to.equal('attachment');
    expect(response.body.items.find(({ id }) => id === taskCard.id).matches[0].field).to.equal(
      'task',
    );
  });

  it('returns card path, labels and due date', async () => {
    const response = await search({ q: `独角兽${suffix}`, projectId: project.id }).expect(200);

    const item = response.body.items.find(({ id }) => id === dueCard.id);
    const savedDueCard = await Card.qm.getOneById(dueCard.id);

    expect(item).to.include({
      id: dueCard.id,
      projectId: project.id,
      projectName: project.name,
      boardId: board.id,
      boardName: board.name,
      listId: activeList.id,
      listName: activeList.name,
    });
    expect(item.labels).to.deep.equal([{ id: label.id, name: label.name, color: label.color }]);
    expect(new Date(item.dueDate).toISOString()).to.equal(
      new Date(savedDueCard.dueDate).toISOString(),
    );
    expect(item.isDueCompleted).to.equal(true);
  });

  it('only returns cards on boards the current user can access', async () => {
    const response = await search({ q: `独角兽${suffix}` }).expect(200);

    expect(response.body.items.map(({ id }) => id)).to.not.include(otherProjectCard.id);
    expect(response.body.items.map(({ id }) => id)).to.not.include(closedCard.id);
    expect(response.body.items.map(({ id }) => id)).to.not.include(archivedCard.id);

    const { token: strangerToken } = sails.helpers.utils.createJwtToken(
      stranger.id,
      new Date(),
      60 * 60,
    );

    await Session.qm.createOne({
      id: nextId(),
      accessToken: strangerToken,
      userId: stranger.id,
      remoteAddress: '127.0.0.1',
    });

    const strangerResponse = await request(sails.hooks.http.app)
      .get('/api/search')
      .query({ q: `独角兽${suffix}` })
      .set('Authorization', `Bearer ${strangerToken}`)
      .expect(200);

    expect(strangerResponse.body.items).to.deep.equal([]);
  });

  it('ranks title matches above other fields', async () => {
    const response = await search({ q: `独角兽${suffix}`, limit: 100 }).expect(200);

    expect(response.body.items[0].id).to.equal(titleCard.id);
  });

  it('applies includeClosed, date, completion, label, list and board filters', async () => {
    const withClosed = await search({ q: `独角兽${suffix}`, includeClosed: true }).expect(200);
    expect(withClosed.body.items.map(({ id }) => id)).to.include(closedCard.id);
    expect(withClosed.body.items.map(({ id }) => id)).to.include(archivedCard.id);

    const byList = await search({
      q: `独角兽${suffix}`,
      listIds: closedList.id,
      includeClosed: true,
    }).expect(200);
    expect(byList.body.items.map(({ id }) => id)).to.deep.equal([closedCard.id]);

    const byLabel = await search({ q: `独角兽${suffix}`, labelIds: label.id }).expect(200);
    expect(byLabel.body.items.map(({ id }) => id)).to.deep.equal([dueCard.id]);

    const byDue = await search({
      q: `独角兽${suffix}`,
      dueFrom: '2026-06-01',
      dueTo: '2026-06-30',
      isDueCompleted: true,
    }).expect(200);
    expect(byDue.body.items.map(({ id }) => id)).to.deep.equal([dueCard.id]);

    const byBoard = await search({
      q: `独角兽${suffix}`,
      boardIds: otherBoard.id,
    }).expect(200);
    expect(byBoard.body.items).to.deep.equal([]);
  });

  it('paginates results', async () => {
    const firstPage = await search({ q: `独角兽${suffix}`, limit: 2, offset: 0 }).expect(200);

    expect(firstPage.body.items).to.have.lengthOf(2);
    expect(firstPage.body.hasMore).to.equal(true);

    const secondPage = await search({ q: `独角兽${suffix}`, limit: 2, offset: 2 }).expect(200);

    expect(secondPage.body.items).to.have.lengthOf(2);
    expect(secondPage.body.items[0].id).to.not.equal(firstPage.body.items[0].id);
  });

  it('requires q and authentication', async () => {
    await search({}).expect(400);

    await request(sails.hooks.http.app).get('/api/search').query({ q: 'test' }).expect(401);
  });
});
