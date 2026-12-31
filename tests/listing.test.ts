import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { PageEntry } from '../src/format.js';
import { articles, articleTags, docs, listAddress, routerPath } from '../src/listing.js';

const entry = (id: string, more: Partial<PageEntry>): PageEntry => ({
  id,
  address: `/content/${id}`,
  kind: 'article',
  format: 'markdown',
  file: `${id}.md`,
  title: id,
  ...more,
});

const pages = [
  entry('old', { date: '2026-01-01', tags: ['News', 'news'] }),
  entry('new', { date: '2026-02-01', tags: ['news', 'a/b'] }),
  entry('late', { kind: 'doc' }),
  entry('second', { kind: 'doc', sidebarPosition: 2 }),
  entry('first', { kind: 'doc', sidebarPosition: 1 }),
];
const ids = (entries: PageEntry[]) => entries.map((each) => each.id);

describe('lists', () => {
  test('put the newest article first and count each tag once per article', () => {
    assert.deepEqual(ids(articles(pages)), ['new', 'old']);
    assert.deepEqual(ids(articles(pages, 'NEWS')), ['new', 'old']);
    assert.deepEqual(
      articleTags(pages).map((tag) => [tag.key, tag.label, tag.count]),
      [
        ['news', 'News', 2],
        ['a/b', 'a/b', 1],
      ]
    );
  });

  test('link a tag or address in a form the router can follow', () => {
    const percent = [entry('a', { tags: ['100%'] })];
    assert.equal(articleTags(percent)[0]!.key, '100-');
    assert.deepEqual(ids(articles(percent, '100%')), ['a']);
    assert.equal(routerPath('/content/docs/a%20b'), '/content/docs/a b');
    assert.equal(routerPath('/content/docs/100%25'), '/content/docs/100%25');
  });

  test('order documentation by position, without one last', () => {
    assert.deepEqual(ids(docs(pages)), ['first', 'second', 'late']);
  });

  test('are read from the addresses below the list root', () => {
    assert.deepEqual(listAddress('/content/', '/content'), { view: 'list' });
    assert.deepEqual(listAddress('/content/tags', '/content'), { view: 'tags' });
    assert.deepEqual(listAddress('/content/tags/A%2FB', '/content'), { view: 'tag', tag: 'a/b' });
    assert.equal(listAddress('/content/other', '/content'), undefined);
    assert.equal(listAddress('/content/tags/a/b', '/content'), undefined);
  });
});
