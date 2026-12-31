import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { addressKey, isBelow, redirectedPath, siteRelative } from '../src/address.js';

describe('addresses', () => {
  test('are compared decoded, without case or trailing slash', () => {
    assert.equal(addressKey('/Content/Caf%C3%A9/'), addressKey('/content/café'));
  });

  test('cover only what is below them', () => {
    assert.equal(isBelow('/content/a', '/content'), true);
    assert.equal(isBelow('/contents/a', '/content'), false);
  });

  test('lose the base URL', () => {
    assert.equal(siteRelative('/site/content/a', '/site/'), '/content/a');
    assert.equal(siteRelative('/elsewhere', '/site/'), undefined);
  });

  test('come back from a redirect only when below a runtime address', () => {
    const from = (search: string) => redirectedPath(search, '/', ['/content']);
    assert.equal(from('?path=/content/a'), '/content/a');
    assert.equal(from('?path=%2Fcontent%2Fa'), '/content/a');
    assert.equal(from('?path=/elsewhere'), undefined);
    assert.equal(from('?path=//example.com/content/a'), undefined);
    assert.equal(from('?path=/content/../admin'), undefined);
    assert.equal(from('?path=https://example.com/content/a'), undefined);
    assert.equal(from('?other=1'), undefined);
    assert.equal(from('?path=/content/100%25'), '/content/100%25');
    assert.equal(from('?path=/content/%2541'), '/content/%2541');
    assert.equal(from('?path=/content/%'), undefined);
  });
});
