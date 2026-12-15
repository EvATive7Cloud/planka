const { expect } = require('chai');

describe('Card due date filters', () => {
  let originalSendNativeQuery;
  let nativeQueryCalls;

  beforeEach(() => {
    nativeQueryCalls = [];
    originalSendNativeQuery = sails.sendNativeQuery;

    sails.sendNativeQuery = async (query, values) => {
      nativeQueryCalls.push({ query, values });

      return {
        rows: [
          {
            id: 'card-1',
            list_id: 'list-1',
            board_id: 'board-1',
            type: Card.Types.PROJECT,
            position: null,
            name: 'Due task',
            list_changed_at: new Date('2026-01-01T00:00:00.000Z'),
          },
        ],
      };
    };
  });

  afterEach(() => {
    sails.sendNativeQuery = originalSendNativeQuery;
  });

  it('filters overdue cards by upper bound and incomplete state', async () => {
    await Card.qm.getByEndlessListId('list-1', {
      dueTo: '2026-01-01T12:00:00.000Z',
      dueState: 'incomplete',
    });

    expect(nativeQueryCalls).to.have.length(1);
    expect(nativeQueryCalls[0].query).to.include('card.due_date < $2');
    expect(nativeQueryCalls[0].query).to.include('card.is_due_completed IS NOT TRUE');
    expect(nativeQueryCalls[0].values).to.deep.equal(['list-1', '2026-01-01T12:00:00.000Z']);
  });

  it('filters a due date range', async () => {
    await Card.qm.getByEndlessListId('list-1', {
      dueFrom: '2026-01-01T00:00:00.000Z',
      dueTo: '2026-01-02T00:00:00.000Z',
      dueState: 'incomplete',
    });

    expect(nativeQueryCalls).to.have.length(1);
    expect(nativeQueryCalls[0].query).to.include('card.due_date >= $2');
    expect(nativeQueryCalls[0].query).to.include('card.due_date < $3');
    expect(nativeQueryCalls[0].values).to.deep.equal([
      'list-1',
      '2026-01-01T00:00:00.000Z',
      '2026-01-02T00:00:00.000Z',
    ]);
  });

  it('filters cards without a due date', async () => {
    await Card.qm.getByEndlessListId('list-1', {
      hasDueDate: 'false',
    });

    expect(nativeQueryCalls).to.have.length(1);
    expect(nativeQueryCalls[0].query).to.include('card.due_date IS NULL');
    expect(nativeQueryCalls[0].values).to.deep.equal(['list-1']);
  });

  it('filters cards with a completed due date', async () => {
    await Card.qm.getByEndlessListId('list-1', {
      hasDueDate: 'true',
      dueState: 'completed',
    });

    expect(nativeQueryCalls).to.have.length(1);
    expect(nativeQueryCalls[0].query).to.include('card.due_date IS NOT NULL');
    expect(nativeQueryCalls[0].query).to.include('card.is_due_completed IS TRUE');
    expect(nativeQueryCalls[0].values).to.deep.equal(['list-1']);
  });

  it('combines a due filter with search', async () => {
    await Card.qm.getByEndlessListId('list-1', {
      search: 'task',
      hasDueDate: 'false',
    });

    expect(nativeQueryCalls).to.have.length(1);
    expect(nativeQueryCalls[0].query).to.include('card.name ILIKE ALL');
    expect(nativeQueryCalls[0].query).to.include('card.due_date IS NULL');
    expect(nativeQueryCalls[0].values).to.deep.equal(['list-1', 'task']);
  });
});
