import assert from 'node:assert/strict';
import { test } from 'node:test';
import { imageSource, linkTarget } from '../src/urls.js';

test('only web and mail links are kept', () => {
  for (const url of ['/content/a', 'other', '#part', 'https://example.com', 'mailto:a@example.com']) {
    assert.equal(linkTarget(url), url);
  }
  for (const url of ['javascript:alert(1)', 'JavaScript:alert(1)', ' javascript:alert(1)', 'java\tscript:alert(1)', 'data:text/html,x', 'vbscript:x', 'pathname:///x', '%ff', 'Caf%E9', '/docs/%E0%A4%A']) {
    assert.equal(linkTarget(url), undefined, url);
  }
});

test('images are read from beside the content file and stay inside the manifest location', () => {
  const manifest = 'https://cdn.example.com/site/manifest.json';
  const content = 'https://cdn.example.com/site/articles/a.md';
  const source = (url: string) => imageSource(url, content, manifest);

  assert.equal(source('pic.png'), 'https://cdn.example.com/site/articles/pic.png');
  assert.equal(source('../images/pic.png'), 'https://cdn.example.com/site/images/pic.png');
  assert.equal(source('https://other.example.com/pic.png'), 'https://other.example.com/pic.png');
  for (const url of ['../../pic.png', '/pic.png', '..%2F..%2Fpic.png', 'data:image/png;base64,AA', 'a.svg', 'a.SVG?x=1', 'a%2Esvg', 'a.%73vg', 'a%ff.png', 'https://other.example.com/a.svg', '']) {
    assert.equal(source(url), undefined, url);
  }
});
