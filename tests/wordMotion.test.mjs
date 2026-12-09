import assert from 'node:assert/strict';
import test from 'node:test';
import { moveWord } from '../src/vim/wordMotion.ts';

for (const [line, expected] of [
  ['iron fang', [6, 1, 4]],
  ['enchanted fang', [11, 1, 9]],
]) {
  test(`w b e on "${line}"`, () => {
    let column = 1;
    const landed = [];
    for (const motion of ['w', 'b', 'e']) {
      column = moveWord(line, column, motion);
      landed.push(column);
    }
    assert.deepEqual(landed, expected);
  });
}

// Columns are character positions, including one position for a tab.
for (const [line, column, expected] of [
  ['ab_2..z', 3, [5, 1, 4]],
  ['ab_2..z', 5, [7, 1, 6]],
  ['ab_2..z', 6, [7, 5, 7]],
  ['\t aa  ', 1, [3, 1, 4]],
  ['\t aa  ', 4, [6, 3, 6]],
  ['  ', 2, [2, 1, 2]],
  ['x', 1, [1, 1, 1]],
  ['', 1, [1, 1, 1]],
]) {
  test(`word boundaries in ${JSON.stringify(line)} at column ${column}`, () => {
    const landed = ['w', 'b', 'e'].map(motion => moveWord(line, column, motion));
    assert.deepEqual(landed, expected);
  });
}
