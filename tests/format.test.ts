import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { fileUrl, ManifestInvalid, pageBody, parseManifest } from '../src/format.js';

const manifestUrl = 'https://content.example/site/manifest.json';
const page = {
  id: 'a',
  address: '/content/a',
  kind: 'page',
  format: 'markdown',
  file: 'a.md',
  title: 'A',
};

describe('manifest', () => {
  test('accepts a well-formed one', () => {
    assert.equal(parseManifest({ pages: [page] }, manifestUrl).pages.length, 1);
  });

  test('accepts the example in the README', (context) => {
    const warn = context.mock.method(console, 'warn', () => {});
    const [, example] = /```json\r?\n([\s\S]*?)```/.exec(readFileSync('README.md', 'utf8'))!;
    assert.equal(parseManifest(JSON.parse(example!), manifestUrl).pages.length, 2);
    assert.equal(warn.mock.callCount(), 0);
  });

  test('rejects the wrong shape', () => {
    for (const value of [null, {}, { pages: [], data: [] }]) {
      assert.throws(() => parseManifest(value, manifestUrl), ManifestInvalid);
    }
  });

  test('leaves out a bad entry and keeps the rest', (context) => {
    const warn = context.mock.method(console, 'warn', () => {});
    const other = { ...page, id: 'b', address: '/content/b' };
    for (const bad of [
      null,
      { ...other, title: '' },
      { ...other, address: '/content/b/' },
      { ...other, address: '/Content/A' },
      { ...other, file: '../b.md' },
      { ...other, kind: 'article' },
      { ...other, kind: 'article', date: 'soon' },
    ]) {
      assert.deepEqual(parseManifest({ pages: [page, bad] }, manifestUrl).pages, [page]);
    }
    assert.equal(warn.mock.callCount(), 7);
    const data = { good: 'list.json', bad: '../list.json' };
    assert.deepEqual(parseManifest({ pages: [], data }, manifestUrl).data, { good: 'list.json' });
  });

  test('keeps file references inside its own location', () => {
    assert.equal(fileUrl('pages/a.md', manifestUrl), 'https://content.example/site/pages/a.md');
    for (const file of [
      '/a.md',
      '../a.md',
      'https://other.example/a.md',
      '//other.example/a.md',
      '..%2Fa.md',
      '..%5ca.md',
    ]) {
      assert.throws(() => fileUrl(file, manifestUrl), ManifestInvalid);
    }
  });

  test('takes the body from either file format', () => {
    assert.equal(pageBody('Hello', 'markdown'), 'Hello');
    assert.equal(pageBody('{"body":"Hello"}', 'json'), 'Hello');
    assert.throws(() => pageBody('{}', 'json'), ManifestInvalid);
  });
});
