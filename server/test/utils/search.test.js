const { expect } = require('chai');

const {
  escapeLike,
  buildSnippet,
  buildSearchMatches,
  buildSearchQuery,
} = require('../../utils/search');

describe('search utils', () => {
  it('escapes LIKE wildcards', () => {
    expect(escapeLike('100%_a\\b')).to.equal('100\\%\\_a\\\\b');
  });

  it('builds a highlighted snippet around a Chinese substring', () => {
    const text = `${'前面的内容'.repeat(30)}需要搜索的中文关键词${'后面的内容'.repeat(30)}`;
    const { snippet, highlights } = buildSnippet(text, '中文关键词', 40);

    expect(snippet).to.include('中文关键词');
    expect(snippet.startsWith('…')).to.equal(true);
    expect(snippet.endsWith('…')).to.equal(true);
    expect(snippet.slice(highlights[0].start, highlights[0].end)).to.equal('中文关键词');
  });

  it('collects matches by field in priority order and ignores case', () => {
    const matches = buildSearchMatches(
      {
        name: 'Fix BUG in login',
        description: 'A bug in the login form',
        tasks: ['Other task', 'Check bug report'],
        comments: ['Please fix the bug'],
        attachments: ['bug-screenshot.png'],
      },
      'bug',
    );

    expect(matches.map(({ field }) => field)).to.deep.equal([
      'name',
      'description',
      'task',
      'comment',
      'attachment',
    ]);

    matches.forEach(({ snippet, highlights }) => {
      expect(highlights.length).to.be.greaterThan(0);
      expect(snippet.slice(highlights[0].start, highlights[0].end).toLowerCase()).to.equal('bug');
    });
  });

  it('builds a parameterized query with permissions and filters', () => {
    const { query, values } = buildSearchQuery({
      query: '100%',
      userId: '7',
      isAdmin: false,
      projectId: '11',
      boardIds: ['21', '22'],
      listIds: ['31'],
      labelIds: ['41', '42'],
      dueFrom: '2026-01-01T00:00:00.000Z',
      dueTo: '2026-12-31T23:59:59.999Z',
      isDueCompleted: true,
      includeClosed: true,
      limit: 10,
      offset: 5,
    });

    expect(query).to.include('project_manager');
    expect(query).to.include('board_membership');
    expect(query).to.include('card.name ILIKE');
    expect(query).to.include('comment c');
    expect(query).to.include('attachment a');
    expect(query).to.include('task t');
    expect(query).to.include("list.type <> 'trash'");
    expect(query).to.include('project.id = $4');
    expect(query).to.include('card.board_id IN ($5, $6)');
    expect(query).to.include('card.list_id IN ($7)');
    expect(query).to.include('cl.label_id IN ($8, $9)');
    expect(query).to.include('card.due_date >= $10');
    expect(query).to.include('card.due_date <= $11');
    expect(query).to.include('card.is_due_completed = $12');
    expect(query).to.include('LIMIT $13 OFFSET $14');
    expect(query).to.include('ORDER BY relevance DESC, card.updated_at DESC, card.id DESC');

    expect(values).to.deep.equal([
      '%100\\%%',
      '7',
      false,
      '11',
      '21',
      '22',
      '31',
      '41',
      '42',
      '2026-01-01T00:00:00.000Z',
      '2026-12-31T23:59:59.999Z',
      true,
      10,
      5,
    ]);
  });

  it('excludes closed lists by default', () => {
    const { query, values } = buildSearchQuery({
      query: 'test',
      userId: '7',
    });

    expect(query).to.include("list.type = 'active'");
    expect(query).to.include('LIMIT $4 OFFSET $5');
    expect(values).to.deep.equal(['%test%', '7', false, 20, 0]);
  });
});
