import test from 'node:test';
import assert from 'node:assert/strict';
import { editInscription, openInscription } from '../src/vim/inscription.ts';
import { rangeEncounters, restored, findFangRivet } from '../src/repairEncounters.ts';

const play = (state, keys) => [...keys].reduce(editInscription, state);

for (const encounter of rangeEncounters) {
  test(encounter.prompt, () => {
    let state = encounter.start;
    for (const key of encounter.guide) {
      assert.equal(restored(encounter, state), false);
      state = editInscription(state, key);
    }
    assert.equal(restored(encounter, state), true);
    assert.deepEqual(editInscription(state, 'u').lines, encounter.start.lines);
  });
}

test('word motions cut from the cursor while iw encloses the word', () => {
  const start = openInscription(['rust fang'], 2);
  for (const [keys, result] of [['dw', 'rfang'], ['de', 'r fang'], ['diw', ' fang']]) {
    assert.deepEqual(play(start, keys).lines, [result]);
  }
  assert.deepEqual(play(start, ['c', 'w', 'X', 'Escape']).lines, ['rX fang']);
  assert.deepEqual(play(start, ['c', 'i', 'w', 'X', 'Escape']).lines, ['X fang']);
});

test('pending operators are cancellable and only valid targets modify the buffer', () => {
  const start = openInscription(['rust fang']);
  for (const keys of [['d','Escape'], ['c','i','Escape'], ['d','z'], ['c','i','"']]) {
    assert.deepEqual(play(start, keys), start);
  }
});

test('quote objects preserve delimiters, including an empty pair and escaped quotes', () => {
  const empty = openInscription(['seal ""'], 6);
  assert.deepEqual(play(empty, ['c','i','"','x','Escape']).lines, ['seal "x"']);
  const quoted = openInscription([String.raw`"a" "b\"c" end`], 6);
  assert.deepEqual(play(quoted, ['d','i','"']).lines, ['"a" "" end']);
});

test('linewise deletion retains a valid buffer and is reversible at EOF', () => {
  const start = openInscription(['iron', 'curse']);
  const bottom = play(start, 'jdd');
  assert.deepEqual(bottom.lines, ['iron']);
  assert.deepEqual(bottom.cursor, { row: 1, column: 1 });
  const empty = play(bottom, 'dd');
  assert.deepEqual(empty.lines, ['']);
  assert.deepEqual(play(empty, 'uu').lines, start.lines);
});

test('the fang rivet follows the buffer through a cut, undo and retry', () => {
  const [cracked, braced] = rangeEncounters;
  for (const encounter of [cracked, braced]) {
    const start = encounter.start;
    assert.deepEqual(findFangRivet(start.lines), { row: 0, column: 4 });
    for (const [keys, attached] of [['dw', false], ['de', true]]) {
      const cut = play(start, keys);
      assert.equal(!!findFangRivet(cut.lines), attached);
      assert.equal(restored(encounter, cut), attached === (encounter.rivetArmor === 'braced'));
      const undone = editInscription(cut, 'u');
      assert.deepEqual(findFangRivet(undone.lines), findFangRivet(start.lines));
      assert.ok(restored(encounter, play(undone, encounter.guide)));
    }
  }
  assert.equal(findFangRivet(['fang ', 'iron gate']), undefined);
  assert.deepEqual(findFangRivet(['', '  fang']), { row: 1, column: 1 });
});
