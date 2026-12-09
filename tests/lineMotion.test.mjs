import assert from 'node:assert/strict';
import test from 'node:test';
import { moveCursor } from '../src/vim/wordMotion.ts';

for (const [keys, expected] of [
  ['lllljk', [[1,2],[1,3],[1,4],[1,5],[2,2],[1,5]]],
  ['$jlk', [[1,7],[2,2],[2,2],[1,7]]],
  ['$jk', [[1,7],[2,2],[1,7]]],
  ['$j0k', [[1,7],[2,2],[2,1],[1,1]]],
  ['hkh', [[1,1],[1,1],[1,1]]],
  ['wwbek', [[1,5],[2,1],[1,5],[1,7],[1,7]]],
]) {
  test('unequal lines: ' + keys, () => {
    let cursor = { row: 1, column: 1 };
    const actual = [...keys].map(key => {
      cursor = moveCursor(['red gem','ox'], cursor, key);
      return [cursor.row, cursor.column];
    });
    assert.deepEqual(actual, expected);
  });
}

test('vertical movement from a tab uses its last screen cell', () => {
  const cursor = moveCursor(['a\tb', '1234567890'], { row: 1, column: 2 }, 'j');
  assert.equal(cursor.column, 8);
});
