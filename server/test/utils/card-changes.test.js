const { expect } = require('chai');
const getCardChanges = require('../../utils/card-changes');

describe('card changes', () => {
  it('keeps complete text on edits and removals', () => {
    const description = 'Line 1\nLine 2'.repeat(1000);
    const changes = getCardChanges(
      { name: 'a', description, isDueCompleted: false },
      { name: 'b', description: null, isDueCompleted: true },
    );
    expect(changes).to.deep.equal({
      name: { before: 'a', after: 'b' },
      description: { before: description, after: null },
      isDueCompleted: { before: false, after: true },
    });
  });

  it('ignores moves and equivalent dates', () => {
    expect(
      getCardChanges(
        { listId: '1', dueDate: new Date(0) },
        { listId: '2', dueDate: new Date(0).toISOString() },
      ),
    ).to.deep.equal({});
  });
});
