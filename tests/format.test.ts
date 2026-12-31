import assert from 'node:assert/strict';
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

  test('rejects the wrong shape', () => {
    for (const value of [
      null,
      {},
      { pages: [{ ...page, title: '' }] },
      { pages: [{ ...page, address: '/content/a/' }] },
      { pages: [page, { ...page, id: 'b', address: '/Content/A' }] },
      { pages: [], data: { list: '../list.json' } },
      { pages: [{ ...page, kind: 'article' }] },
      { pages: [{ ...page, kind: 'article', date: 'soon' }] },
    ]) {
      assert.throws(() => parseManifest(value, manifestUrl), ManifestInvalid);
    }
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
