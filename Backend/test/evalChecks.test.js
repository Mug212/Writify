import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkSummary } from '../evals/checks.js';

const item = { text: 'The report is due on 14 March, says Priya from design.', mustInclude: ['14 March'] };

test('accepts a faithful summary', () => {
  assert.deepEqual(checkSummary(item, 'Report due 14 March.'), []);
});

test('flags empty, missing, invented and overlong output', () => {
  assert.deepEqual(checkSummary(item, ' '), ['empty summary']);
  assert.deepEqual(checkSummary(item, 'Report due 15 March.'), [
    'missing "14 March"',
    'number not in the original: 15',
  ]);
  assert.deepEqual(checkSummary(item, `${item.text} Really.`), ['not shorter than the original']);
});
