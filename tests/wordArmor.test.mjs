import assert from 'node:assert/strict';
import test from 'node:test';
import { encounters } from '../src/wordArmor.ts';
import { moveCursor } from '../src/vim/wordMotion.ts';

test('each lock is reachable with its hint from the previous lock', () => {
  for (const { lines, start, steps } of encounters) {
    let cursor = start;
    for (const step of steps) {
      cursor = moveCursor(lines, cursor, step.key);
      assert.deepEqual([cursor.row, cursor.column], [step.row, step.column], lines.join(' / ') + ' / ' + step.key);
    }
  }
});
