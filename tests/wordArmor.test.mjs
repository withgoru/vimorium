import assert from 'node:assert/strict';
import test from 'node:test';
import { encounters } from '../src/wordArmor.ts';
import { moveWord } from '../src/vim/wordMotion.ts';

test('each lock is reachable with its hint from the previous lock', () => {
  for (const { inscription, startColumn, steps } of encounters) {
    let column = startColumn;
    for (const step of steps) {
      column = moveWord(inscription, column, step.key);
      assert.equal(column, step.column, inscription + ' / ' + step.key);
    }
  }
});
