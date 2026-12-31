import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasTitle } from '../src/title.js';

test('a body has its own title only when a top heading comes first', () => {
  for (const body of ['# A', 'A\n===', '---\n---\n\n# A', '---\na: 1\n---\n# A', '<!-- note -->\n# A']) {
    assert.equal(hasTitle(body), true, body);
  }
  for (const body of ['', 'Text\n\n# Later', '---\na: 1\n---\nIntro.\n\n---\n\n# Later', '    # code', '## Second']) {
    assert.equal(hasTitle(body), false, body);
  }
});
