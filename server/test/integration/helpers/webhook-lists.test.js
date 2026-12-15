const { expect } = require('chai');

describe('webhook list scope', () => {
  const sent = [];
  let fetch;
  before(() => {
    fetch = global.fetch;
    global.fetch = async (url) => {
      sent.push(url);
      return { ok: true };
    };
  });
  after(() => {
    global.fetch = fetch;
  });

  const send = (data, prevData) => {
    sent.length = 0;
    sails.helpers.utils.sendWebhooks.with({
      webhooks: [
        { url: 'all', listIds: null },
        { url: 'empty', listIds: [] },
        { url: 'match', listIds: ['10', '20'] },
        { url: 'other', listIds: ['30'] },
        { url: 'wrong-board', boardId: '99', listIds: ['10'] },
      ],
      event: Webhook.Events.CARD_UPDATE,
      buildData: () => data,
      buildPrevData: () => prevData,
      user: { id: '5' },
    });
    return sent;
  };

  it('matches either side of a move once', () => {
    const a = { item: { listId: '10' } };
    const b = { item: { listId: '11' } };
    [send(a, b).slice(), send(b, a).slice(), send(a, a)].forEach((result) => {
      expect(result).to.deep.equal(['all', 'empty', 'match']);
    });
  });

  it('uses included cards and ignores unrelated events', () => {
    expect(send({ included: { cards: [{ listId: '20' }] } })).to.deep.equal([
      'all',
      'empty',
      'match',
    ]);
    expect(send({ item: { id: '10' } })).to.deep.equal(['all', 'empty']);
  });
});
