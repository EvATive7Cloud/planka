const { expect } = require('chai');
const request = require('supertest');
const bcrypt = require('bcrypt');

describe('Saved filters API', () => {
  const suffix = Date.now().toString(36);
  const userIds = [];
  let counter = 0;
  let idCounter = 0;

  // The in-memory test datastore does not generate the string ids the models expect
  const nextId = () => {
    idCounter += 1;
    return `${Date.now()}${idCounter}`;
  };

  const createUser = async () => {
    counter += 1;

    const user = await User.qm.createOne({
      id: nextId(),
      email: `saved-filters-${suffix}-${counter}@test.test`,
      password: await bcrypt.hash('password', 4),
      role: User.Roles.BOARD_USER,
      name: `Saved Filters Test ${counter}`,
    });

    userIds.push(user.id);
    return user;
  };

  const createAccessToken = async (user) => {
    const { token } = sails.helpers.utils.createJwtToken(user.id, new Date(), 60 * 60);

    await Session.qm.createOne({
      id: nextId(),
      accessToken: token,
      userId: user.id,
      remoteAddress: '127.0.0.1',
    });

    return token;
  };

  let owner;
  let member;
  let stranger;
  let ownerToken;
  let memberToken;
  let strangerToken;
  let project;
  let board;

  const listSavedFilters = (boardId, token) => {
    const req = request(sails.hooks.http.app).get(`/api/boards/${boardId}/saved-filters`);

    return token ? req.set('Authorization', `Bearer ${token}`) : req;
  };

  const createSavedFilter = (boardId, data, token) =>
    request(sails.hooks.http.app)
      .post(`/api/boards/${boardId}/saved-filters`)
      .set('Authorization', `Bearer ${token}`)
      .send(data);

  const updateSavedFilter = (id, data, token) =>
    request(sails.hooks.http.app)
      .patch(`/api/saved-filters/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send(data);

  const deleteSavedFilter = (id, token) =>
    request(sails.hooks.http.app)
      .delete(`/api/saved-filters/${id}`)
      .set('Authorization', `Bearer ${token}`);

  before(async () => {
    owner = await createUser();
    member = await createUser();
    stranger = await createUser();

    ownerToken = await createAccessToken(owner);
    memberToken = await createAccessToken(member);
    strangerToken = await createAccessToken(stranger);

    project = await Project.create({ id: nextId(), name: `Saved Filters ${suffix}` }).fetch();

    board = await Board.create({
      id: nextId(),
      projectId: project.id,
      position: 1,
      name: 'Saved Filters Board',
    }).fetch();

    await BoardMembership.create({
      id: nextId(),
      projectId: project.id,
      boardId: board.id,
      userId: owner.id,
      role: BoardMembership.Roles.EDITOR,
    }).fetch();

    await BoardMembership.create({
      id: nextId(),
      projectId: project.id,
      boardId: board.id,
      userId: member.id,
      role: BoardMembership.Roles.VIEWER,
    }).fetch();
  });

  after(async () => {
    await SavedFilter.destroy({ boardId: board.id });
    await BoardMembership.destroy({ boardId: board.id });
    await Board.destroy({ id: board.id });
    await Project.destroy({ id: project.id });
    await Session.destroy({ userId: userIds });
    await User.destroy({ id: userIds });
  });

  it('requires authentication and board access', async () => {
    await listSavedFilters(board.id).expect(401);
    await listSavedFilters(board.id, strangerToken).expect(404);
    await createSavedFilter(board.id, { name: 'Nope', criteria: {} }, strangerToken).expect(404);
  });

  it('starts empty and creates filters in order with criteria', async () => {
    const emptyResponse = await listSavedFilters(board.id, ownerToken).expect(200);

    expect(emptyResponse.body.items).to.deep.equal([]);

    const firstResponse = await createSavedFilter(
      board.id,
      {
        name: '  My overdue cards  ',
        criteria: {
          userIds: [owner.id],
          labelIds: ['123'],
          excludedLabelIds: ['456'],
          listIds: ['789'],
          search: 'bug',
          noMember: true,
          dueFilter: 'overdue',
        },
      },
      ownerToken,
    ).expect(200);

    expect(firstResponse.body.item).to.include({
      userId: owner.id,
      boardId: board.id,
      name: 'My overdue cards',
      position: 65536,
    });

    expect(firstResponse.body.item.criteria).to.deep.equal({
      userIds: [owner.id],
      labelIds: ['123'],
      excludedLabelIds: ['456'],
      listIds: ['789'],
      search: 'bug',
      noMember: true,
      dueFilter: 'overdue',
    });

    const secondResponse = await createSavedFilter(
      board.id,
      { name: 'Due today', criteria: { dueFilter: 'today' } },
      ownerToken,
    ).expect(200);

    expect(secondResponse.body.item.position).to.equal(131072);

    const listResponse = await listSavedFilters(board.id, ownerToken).expect(200);

    expect(listResponse.body.items.map((item) => item.name)).to.deep.equal([
      'My overdue cards',
      'Due today',
    ]);
  });

  it('validates names and criteria', async () => {
    await createSavedFilter(board.id, { name: '   ', criteria: {} }, ownerToken).expect(400);
    await createSavedFilter(
      board.id,
      { name: 'Bad', criteria: { dueFilter: 'soon' } },
      ownerToken,
    ).expect(400);
    await createSavedFilter(
      board.id,
      { name: 'Bad', criteria: { unknown: true } },
      ownerToken,
    ).expect(400);
    await createSavedFilter(board.id, { name: 'Bad', criteria: [] }, ownerToken).expect(400);
  });

  it('keeps saved filters private per user and allows updates', async () => {
    const fixture = await SavedFilter.create({
      id: nextId(),
      userId: owner.id,
      boardId: board.id,
      name: 'Private filter',
      criteria: { labelIds: ['123'] },
      position: 163840,
    }).fetch();

    const memberListResponse = await listSavedFilters(board.id, memberToken).expect(200);

    expect(memberListResponse.body.items).to.deep.equal([]);

    await updateSavedFilter(fixture.id, { name: 'Hijack' }, memberToken).expect(404);

    const updateResponse = await updateSavedFilter(
      fixture.id,
      {
        name: 'Updated filter',
        criteria: { dueFilter: 'thisWeek', noMember: false },
        position: 32768,
      },
      ownerToken,
    ).expect(200);

    expect(updateResponse.body.item).to.include({
      id: fixture.id,
      name: 'Updated filter',
      position: 32768,
    });
    expect(updateResponse.body.item.criteria).to.deep.equal({
      dueFilter: 'thisWeek',
      noMember: false,
    });
  });

  it('deletes only the current user’s filters', async () => {
    const firstFixture = await SavedFilter.create({
      id: nextId(),
      userId: owner.id,
      boardId: board.id,
      name: 'Delete me first',
      criteria: { dueFilter: 'noDueDate' },
      position: 196608,
    }).fetch();

    const secondFixture = await SavedFilter.create({
      id: nextId(),
      userId: owner.id,
      boardId: board.id,
      name: 'Delete me second',
      criteria: { dueFilter: 'dueCompleted' },
      position: 229376,
    }).fetch();

    await deleteSavedFilter(firstFixture.id, memberToken).expect(404);
    await deleteSavedFilter(firstFixture.id, ownerToken).expect(200);

    const listResponse = await listSavedFilters(board.id, ownerToken).expect(200);
    const idsAfterFirstDelete = listResponse.body.items.map((item) => String(item.id));

    expect(idsAfterFirstDelete).to.not.include(firstFixture.id);
    expect(idsAfterFirstDelete).to.include(secondFixture.id);

    await deleteSavedFilter(secondFixture.id, ownerToken).expect(200);

    const finalResponse = await listSavedFilters(board.id, ownerToken).expect(200);

    expect(finalResponse.body.items.map((item) => String(item.id))).to.not.include(
      secondFixture.id,
    );
  });
});
