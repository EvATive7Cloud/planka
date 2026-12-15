const { expect } = require('chai');
const request = require('supertest');
const bcrypt = require('bcrypt');

describe('User appearance preferences', () => {
  const suffix = Date.now().toString(36);
  const userIds = [];
  let counter = 0;
  let idCounter = 0;
  let owner;
  let admin;
  let token;

  // The in-memory test datastore does not generate the string ids the models expect
  const nextId = () => {
    idCounter += 1;
    return `${Date.now()}${idCounter}`;
  };

  const createUser = async (role) => {
    counter += 1;

    const user = await User.qm.createOne({
      id: nextId(),
      email: `appearance-${suffix}-${counter}@test.test`,
      password: await bcrypt.hash('password', 4),
      name: `Appearance Test ${counter}`,
      role,
    });

    userIds.push(user.id);
    return user;
  };

  const patch = (id, data) =>
    request(sails.hooks.http.app)
      .patch(`/api/users/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send(data);

  before(async () => {
    owner = await createUser(User.Roles.BOARD_USER);
    admin = await createUser(User.Roles.ADMIN);

    const { token: issuedToken } = sails.helpers.utils.createJwtToken(
      owner.id,
      new Date(),
      60 * 60,
    );

    token = issuedToken;

    await Session.qm.createOne({
      id: nextId(),
      accessToken: token,
      userId: owner.id,
      remoteAddress: '127.0.0.1',
    });
  });

  after(async () => {
    await Session.destroy({ userId: userIds });
    await User.destroy({ id: userIds });
  });

  it('persists personal appearance settings and keeps them private from other admins', async () => {
    expect(owner).to.include({
      appearance: 'system',
      accentColor: 'indigo',
      density: 'comfortable',
      isSidebarCollapsed: false,
    });

    const data = {
      appearance: 'dark',
      accentColor: 'teal',
      density: 'compact',
      isSidebarCollapsed: true,
    };

    const response = await patch(owner.id, data).expect(200);

    expect(response.body.item).to.include(data);

    const saved = await User.qm.getOneById(owner.id);

    expect(saved).to.include(data);
    expect(sails.helpers.users.presentOne(saved, admin)).to.not.have.any.keys(Object.keys(data));
  });

  it('rejects unsupported preference values', async () => {
    await patch(owner.id, { appearance: 'sepia' }).expect(400);
    await patch(owner.id, { accentColor: 'red' }).expect(400);
    await patch(owner.id, { density: 'tiny' }).expect(400);
  });

  it('does not let another user change them', async () => {
    await patch(admin.id, { appearance: 'dark' }).expect(404);
  });
});
