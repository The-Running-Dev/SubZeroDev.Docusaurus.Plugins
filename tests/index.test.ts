import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { greeting } from '../src/greeting.js';

describe('Application', () => {
  test('welcomes the named project', () => {
    assert.equal(greeting('Example.Project'), 'Welcome to Example.Project');
  });
});
