/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const { expect } = require('chai');
const request = require('supertest');
const bcrypt = require('bcrypt');

describe('Project-level labels and label groups', () => {
  const suffix = Date.now().toString(36);
  const userIds = [];
  const cleanup = {
    cardLabels: [],
    actions: [],
    labels: [],
    labelGroups: [],
    cards: [],
    lists: [],
    boards: [],
    boardMemberships: [],
    projectManagers: [],
    projects: [],
  };

  let counter = 0;
  let idCounter = 0;

  // The in-memory test datastore does not generate the string ids the models expect
  const nextId = () => {
    idCounter += 1;
    return `${Date.now()}${idCounter}`;
  };

  const createUser = async (role) => {
    counter += 1;

    const user = await User.qm.createOne({
      id: nextId(),
      email: `labels-${suffix}-${counter}@test.test`,
      password: await bcrypt.hash('password', 4),
      name: `Labels Test ${counter}`,
      role,
    });

    userIds.push(user.id);
    return user;
  };

  const createToken = async (user) => {
    const { token } = sails.helpers.utils.createJwtToken(user.id, new Date(), 60 * 60);

    await Session.qm.createOne({
      id: nextId(),
      accessToken: token,
      userId: user.id,
      remoteAddress: '127.0.0.1',
    });

    return token;
  };

  const as = (token) => ({
    get: (url) => request(sails.hooks.http.app).get(url).set('Authorization', `Bearer ${token}`),
    post: (url, data) =>
      request(sails.hooks.http.app).post(url).set('Authorization', `Bearer ${token}`).send(data),
    patch: (url, data) =>
      request(sails.hooks.http.app).patch(url).set('Authorization', `Bearer ${token}`).send(data),
    delete: (url) =>
      request(sails.hooks.http.app).delete(url).set('Authorization', `Bearer ${token}`),
  });

  let manager;
  let editor;
  let outsider;
  let managerApi;
  let editorApi;
  let outsiderApi;
  let project;
  let board1;
  let board2;
  let list1;
  let list2;
  let card1;
  let card2;
  let exclusiveGroup;
  let projectLabelA;
  let projectLabelB;
  let boardGroup;
  let boardLabel;

  const createBoard = async (name) => {
    const board = await Board.create({
      id: nextId(),
      projectId: project.id,
      position: 1,
      name,
    }).fetch();

    cleanup.boards.push(board.id);

    const membership = await BoardMembership.create({
      id: nextId(),
      projectId: project.id,
      boardId: board.id,
      userId: editor.id,
      role: BoardMembership.Roles.EDITOR,
    }).fetch();

    cleanup.boardMemberships.push(membership.id);

    const list = await List.create({
      id: nextId(),
      boardId: board.id,
      type: List.Types.ACTIVE,
      position: 1,
      name: 'List',
    }).fetch();

    cleanup.lists.push(list.id);

    return { board, list };
  };

  const createCard = async (board, list, name) => {
    const card = await Card.create({
      id: nextId(),
      boardId: board.id,
      listId: list.id,
      creatorUserId: manager.id,
      type: Card.Types.PROJECT,
      position: 1,
      name,
    }).fetch();

    cleanup.cards.push(card.id);
    return card;
  };

  const createLabel = async (values) => {
    const label = await Label.create({
      id: nextId(),
      position: 65536,
      color: 'berry-red',
      ...values,
    }).fetch();

    cleanup.labels.push(label.id);
    return label;
  };

  const createCardLabel = async (card, label) => {
    const cardLabel = await CardLabel.create({
      id: nextId(),
      cardId: card.id,
      labelId: label.id,
    }).fetch();

    cleanup.cardLabels.push(cardLabel.id);
    return cardLabel;
  };

  const originalCreateOneByModel = new Map();

  // sails-disk generates integer ids when a record is created without one, and
  // such ids cannot be looked up again through Waterline. Inject the same kind
  // of string id the PostgreSQL default produces so the API endpoints can be
  // exercised end to end.
  const wrapCreateOne = (Model) => {
    if (originalCreateOneByModel.has(Model)) {
      return;
    }

    const originalCreateOne = Model.qm.createOne.bind(Model.qm);
    originalCreateOneByModel.set(Model, originalCreateOne);

    // eslint-disable-next-line no-param-reassign
    Model.qm.createOne = (values) => originalCreateOne({ id: nextId(), ...values });
  };

  before(async () => {
    wrapCreateOne(LabelGroup);
    wrapCreateOne(Label);
    wrapCreateOne(CardLabel);

    manager = await createUser(User.Roles.BOARD_USER);
    editor = await createUser(User.Roles.BOARD_USER);
    outsider = await createUser(User.Roles.BOARD_USER);

    managerApi = as(await createToken(manager));
    editorApi = as(await createToken(editor));
    outsiderApi = as(await createToken(outsider));

    project = await Project.create({
      id: nextId(),
      name: `Labels Project ${suffix}`,
    }).fetch();

    cleanup.projects.push(project.id);

    const projectManager = await ProjectManager.create({
      id: nextId(),
      projectId: project.id,
      userId: manager.id,
    }).fetch();

    cleanup.projectManagers.push(projectManager.id);

    ({ board: board1, list: list1 } = await createBoard('Board 1'));
    ({ board: board2, list: list2 } = await createBoard('Board 2'));

    card1 = await createCard(board1, list1, 'Card 1');
    card2 = await createCard(board2, list2, 'Card 2');
  });

  after(async () => {
    originalCreateOneByModel.forEach((originalCreateOne, Model) => {
      // eslint-disable-next-line no-param-reassign
      Model.qm.createOne = originalCreateOne;
    });

    await Action.destroy({ cardId: cleanup.cards });
    await CardLabel.destroy({ cardId: cleanup.cards });
    await CardLabel.destroy({ id: cleanup.cardLabels });
    await Label.destroy({ id: cleanup.labels });
    await LabelGroup.destroy({ id: cleanup.labelGroups });
    await Card.destroy({ id: cleanup.cards });
    await List.destroy({ id: cleanup.lists });
    await BoardMembership.destroy({ id: cleanup.boardMemberships });
    await Board.destroy({ id: cleanup.boards });
    await ProjectManager.destroy({ id: cleanup.projectManagers });
    await Project.destroy({ id: cleanup.projects });
    await Session.destroy({ userId: userIds });
    await User.destroy({ id: userIds });
  });

  it('creates project label groups and project-level labels for project managers only', async () => {
    const groupResponse = await managerApi
      .post(`/api/projects/${project.id}/label-groups`, {
        name: 'Priority',
        isExclusive: true,
      })
      .expect(200);

    exclusiveGroup = groupResponse.body.item;
    cleanup.labelGroups.push(exclusiveGroup.id);

    expect(exclusiveGroup).to.include({
      projectId: project.id,
      name: 'Priority',
      isExclusive: true,
    });
    expect(exclusiveGroup.boardId).to.equal(null);

    const labelAResponse = await managerApi
      .post(`/api/projects/${project.id}/labels`, {
        name: 'High',
        color: 'berry-red',
        groupId: exclusiveGroup.id,
      })
      .expect(200);

    projectLabelA = labelAResponse.body.item;
    cleanup.labels.push(projectLabelA.id);

    expect(projectLabelA).to.include({
      projectId: project.id,
      groupId: exclusiveGroup.id,
      name: 'High',
      color: 'berry-red',
    });
    expect(projectLabelA.boardId).to.equal(null);

    const labelBResponse = await managerApi
      .post(`/api/projects/${project.id}/labels`, {
        name: 'Low',
        color: 'egg-yellow',
        groupId: exclusiveGroup.id,
      })
      .expect(200);

    projectLabelB = labelBResponse.body.item;
    cleanup.labels.push(projectLabelB.id);

    await editorApi
      .post(`/api/projects/${project.id}/label-groups`, {
        name: 'Not allowed',
      })
      .expect(404);

    await editorApi
      .post(`/api/projects/${project.id}/labels`, {
        name: 'Not allowed',
        color: 'berry-red',
      })
      .expect(404);

    await outsiderApi.get(`/api/projects/${project.id}/labels`).expect(404);

    const listResponse = await managerApi.get(`/api/projects/${project.id}/labels`).expect(200);

    expect(listResponse.body.items.map(({ id }) => id)).to.have.members([
      projectLabelA.id,
      projectLabelB.id,
    ]);
    expect(listResponse.body.included.labelGroups.map(({ id }) => id)).to.include(
      exclusiveGroup.id,
    );
  });

  it('keeps board label CRUD and board label groups working', async () => {
    const boardGroupResponse = await editorApi
      .post(`/api/boards/${board1.id}/label-groups`, {
        name: 'Status',
        isExclusive: false,
      })
      .expect(200);

    boardGroup = boardGroupResponse.body.item;
    cleanup.labelGroups.push(boardGroup.id);

    expect(boardGroup).to.include({
      boardId: board1.id,
      name: 'Status',
      isExclusive: false,
    });

    const labelResponse = await editorApi
      .post(`/api/boards/${board1.id}/labels`, {
        position: 65536,
        name: 'Bug',
        color: 'berry-red',
        groupId: boardGroup.id,
      })
      .expect(200);

    boardLabel = labelResponse.body.item;
    cleanup.labels.push(boardLabel.id);

    expect(boardLabel).to.include({
      boardId: board1.id,
      groupId: boardGroup.id,
      name: 'Bug',
    });

    const updateResponse = await editorApi
      .patch(`/api/labels/${boardLabel.id}`, { name: 'Defect' })
      .expect(200);

    expect(updateResponse.body.item.name).to.equal('Defect');

    await editorApi.patch(`/api/labels/${boardLabel.id}`, { name: 'Bug' }).expect(200);

    const groupUpdateResponse = await editorApi
      .patch(`/api/label-groups/${boardGroup.id}`, { isExclusive: true })
      .expect(200);

    expect(groupUpdateResponse.body.item.isExclusive).to.equal(true);

    await editorApi.patch(`/api/label-groups/${boardGroup.id}`, { isExclusive: false }).expect(200);

    await outsiderApi
      .post(`/api/boards/${board1.id}/label-groups`, {
        name: 'Not allowed',
      })
      .expect(404);
  });

  it('lists board labels together with project labels and groups', async () => {
    const labelsResponse = await editorApi.get(`/api/boards/${board1.id}/labels`).expect(200);

    expect(labelsResponse.body.items.map(({ id }) => id)).to.have.members([
      boardLabel.id,
      projectLabelA.id,
      projectLabelB.id,
    ]);
    expect(labelsResponse.body.included.labelGroups.map(({ id }) => id)).to.have.members([
      exclusiveGroup.id,
      boardGroup.id,
    ]);

    const boardResponse = await editorApi.get(`/api/boards/${board1.id}`).expect(200);

    expect(boardResponse.body.included.labels.map(({ id }) => id)).to.have.members([
      boardLabel.id,
      projectLabelA.id,
      projectLabelB.id,
    ]);
    expect(boardResponse.body.included.labelGroups.map(({ id }) => id)).to.have.members([
      exclusiveGroup.id,
      boardGroup.id,
    ]);

    await outsiderApi.get(`/api/boards/${board1.id}/labels`).expect(404);
  });

  it('allows project labels on cards of any board and keeps old card label API compatible', async () => {
    await editorApi
      .post(`/api/cards/${card1.id}/card-labels`, { labelId: projectLabelA.id })
      .expect(200);

    const deleteResponse = await editorApi
      .delete(`/api/cards/${card1.id}/card-labels/labelId:${projectLabelA.id}`)
      .expect(200);

    expect(deleteResponse.body.item).to.include({
      cardId: card1.id,
      labelId: projectLabelA.id,
    });

    const boardLabelResponse = await editorApi
      .post(`/api/cards/${card2.id}/card-labels`, { labelId: boardLabel.id })
      .expect(404);

    expect(boardLabelResponse.body).to.include({
      message: 'Label not found',
    });
  });

  it('removes labels of the same exclusive group when assigning another one', async () => {
    const firstResponse = await editorApi
      .post(`/api/cards/${card1.id}/card-labels`, { labelId: projectLabelA.id })
      .expect(200);

    expect(firstResponse.body.item.labelId).to.equal(projectLabelA.id);

    const secondResponse = await editorApi
      .post(`/api/cards/${card1.id}/card-labels`, { labelId: projectLabelB.id })
      .expect(200);

    expect(secondResponse.body.item.labelId).to.equal(projectLabelB.id);
    expect(secondResponse.body.included.removedCardLabels).to.have.lengthOf(1);
    expect(secondResponse.body.included.removedCardLabels[0]).to.include({
      cardId: card1.id,
      labelId: projectLabelA.id,
    });

    const cardLabels = await CardLabel.qm.getByCardId(card1.id);

    expect(cardLabels.map(({ labelId }) => labelId)).to.deep.equal([projectLabelB.id]);

    const actions = await Action.find({
      cardId: card1.id,
    }).sort('id ASC');

    expect(actions.map(({ type }) => type)).to.include.members([
      Action.Types.ADD_LABEL_TO_CARD,
      Action.Types.REMOVE_LABEL_FROM_CARD,
    ]);
    expect(
      actions.some(
        ({ type, data }) =>
          type === Action.Types.REMOVE_LABEL_FROM_CARD && data.label.id === projectLabelA.id,
      ),
    ).to.equal(true);
    expect(
      actions.some(
        ({ type, data }) =>
          type === Action.Types.ADD_LABEL_TO_CARD && data.label.id === projectLabelB.id,
      ),
    ).to.equal(true);

    // Non-exclusive groups allow multiple labels at once
    const otherBoardLabel = await createLabel({
      boardId: board1.id,
      name: 'Other',
      color: 'egg-yellow',
      groupId: boardGroup.id,
    });

    await editorApi
      .post(`/api/cards/${card1.id}/card-labels`, { labelId: otherBoardLabel.id })
      .expect(200);

    const anotherBoardLabel = await createLabel({
      boardId: board1.id,
      name: 'Another',
      color: 'berry-red',
      groupId: boardGroup.id,
    });

    await editorApi
      .post(`/api/cards/${card1.id}/card-labels`, { labelId: anotherBoardLabel.id })
      .expect(200);

    const updatedCardLabels = await CardLabel.qm.getByCardId(card1.id);

    expect(updatedCardLabels.map(({ labelId }) => labelId)).to.have.members([
      projectLabelB.id,
      otherBoardLabel.id,
      anotherBoardLabel.id,
    ]);
  });

  it('promotes a board label and merges same-name same-color labels of the project', async () => {
    const board2Label = await createLabel({
      boardId: board2.id,
      name: 'Bug',
      color: 'berry-red',
    });

    const board2CardLabel = await createCardLabel(card2, board2Label);
    const board1CardLabel = await createCardLabel(card1, boardLabel);

    await editorApi.post(`/api/labels/${boardLabel.id}/promote`).expect(403);

    const promoteResponse = await managerApi
      .post(`/api/labels/${boardLabel.id}/promote`)
      .expect(200);

    const promotedLabel = promoteResponse.body.item;

    expect(promotedLabel.id).to.equal(boardLabel.id);
    expect(promotedLabel).to.include({
      projectId: project.id,
      name: 'Bug',
      color: 'berry-red',
    });
    expect(promotedLabel.boardId).to.equal(null);

    expect(await Label.qm.getOneById(board2Label.id)).to.equal(undefined);

    const migratedCardLabel = await CardLabel.qm.getOneByCardIdAndLabelId(
      card2.id,
      promotedLabel.id,
    );

    expect(migratedCardLabel).to.not.equal(undefined);

    const remainingCardLabel = await CardLabel.qm.getOneById(board2CardLabel.id);

    expect(remainingCardLabel).to.include({
      labelId: promotedLabel.id,
    });

    const stillThereCardLabel = await CardLabel.qm.getOneById(board1CardLabel.id);

    expect(stillThereCardLabel).to.include({
      labelId: promotedLabel.id,
    });

    await managerApi.post(`/api/labels/${promotedLabel.id}/promote`).expect(422);

    // Promoting into an existing project-level label merges instead of duplicating it
    const existingProjectLabelResponse = await managerApi
      .post(`/api/projects/${project.id}/labels`, {
        name: 'Duplicate',
        color: 'egg-yellow',
      })
      .expect(200);

    const existingProjectLabel = existingProjectLabelResponse.body.item;
    cleanup.labels.push(existingProjectLabel.id);

    const board2Duplicate = await createLabel({
      boardId: board2.id,
      name: 'Duplicate',
      color: 'egg-yellow',
    });

    const duplicateCardLabel = await createCardLabel(card2, board2Duplicate);

    const mergeResponse = await managerApi
      .post(`/api/labels/${board2Duplicate.id}/promote`)
      .expect(200);

    expect(mergeResponse.body.item.id).to.equal(existingProjectLabel.id);
    expect(await Label.qm.getOneById(board2Duplicate.id)).to.equal(undefined);

    const mergedCardLabel = await CardLabel.qm.getOneById(duplicateCardLabel.id);

    expect(mergedCardLabel).to.include({
      labelId: existingProjectLabel.id,
    });
  });

  it('updates and deletes project label groups and project-level labels', async () => {
    await editorApi
      .patch(`/api/label-groups/${exclusiveGroup.id}`, { isExclusive: false })
      .expect(404);

    const updatedGroupResponse = await managerApi
      .patch(`/api/label-groups/${exclusiveGroup.id}`, {
        name: 'Priority 2',
        isExclusive: false,
      })
      .expect(200);

    expect(updatedGroupResponse.body.item).to.include({
      name: 'Priority 2',
      isExclusive: false,
    });

    await editorApi.patch(`/api/labels/${projectLabelB.id}`, { name: 'Not allowed' }).expect(404);

    const updatedLabelResponse = await managerApi
      .patch(`/api/labels/${projectLabelB.id}`, { name: 'Lowest' })
      .expect(200);

    expect(updatedLabelResponse.body.item.name).to.equal('Lowest');

    await editorApi.delete(`/api/labels/${projectLabelB.id}`).expect(404);

    const deleteLabelResponse = await managerApi
      .delete(`/api/labels/${projectLabelB.id}`)
      .expect(200);

    expect(deleteLabelResponse.body.item.id).to.equal(projectLabelB.id);
    expect(await Label.qm.getOneById(projectLabelB.id)).to.equal(undefined);
    expect(await CardLabel.qm.getByLabelId(projectLabelB.id)).to.deep.equal([]);

    const deleteGroupResponse = await managerApi
      .delete(`/api/label-groups/${exclusiveGroup.id}`)
      .expect(200);

    expect(deleteGroupResponse.body.item.id).to.equal(exclusiveGroup.id);

    const updatedLabelA = await Label.qm.getOneById(projectLabelA.id);

    expect(updatedLabelA.groupId).to.equal(null);

    await editorApi.delete(`/api/label-groups/${boardGroup.id}`).expect(200);

    expect((await Label.qm.getOneById(boardLabel.id)).groupId).to.equal(null);
  });
});
