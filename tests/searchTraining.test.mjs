import test from 'node:test';
import assert from 'node:assert/strict';
import { searchEncounters, restored } from '../src/repairEncounters.ts';
import { editInscription, openInscription } from '../src/vim/inscription.ts';

const play = (state, keys) => [...keys].reduce(editInscription, state);

for (const encounter of searchEncounters) {
  test(encounter.prompt, () => {
    let state = encounter.start;
    for (const key of encounter.guide) {
      assert.equal(restored(encounter, state), false);
      state = editInscription(state, key);
    }
    assert.ok(restored(encounter, state));
    const undone = play(state, 'u');
    assert.ok(!restored(encounter, undone));
    assert.ok(restored(encounter, play(undone, '.')));
  });
}

test('search starts after the cursor, crosses lines and wraps to the first match', () => {
  const start = openInscription(['rust rust', 'no curse', 'old rust']);
  const found = play(start, ['/', ...'rust', 'Enter']);
  assert.deepEqual(found.cursor, { row: 1, column: 6 });
  assert.deepEqual(play(found, 'n').cursor, { row: 3, column: 5 });
  assert.deepEqual(play(found, 'nn').cursor, start.cursor);
  assert.deepEqual(found.lines, start.lines);
});

test('cancel, correction, no match and empty Enter preserve a usable search state', () => {
  const start = openInscription(['a rune', 'b rune']);
  const found = play(start, ['/', ...'rux', 'Backspace', 'n', 'e', 'Enter']);
  const cancelled = play(found, ['/', 'x', 'Escape']);
  assert.deepEqual(cancelled, found);
  assert.deepEqual(play(cancelled, ['/', 'Enter']).cursor, {row: 2, column: 3});
  const missing = play(found, ['/', 'z', 'Enter']);
  assert.deepEqual(missing.cursor, found.cursor);
  assert.equal(missing.mode, 'NORMAL');
  assert.ok(missing.message.includes('z'));
  assert.deepEqual(missing.lines, start.lines);
});

test('dot reapplies a change to the word at the new cursor and groups it into one undo', () => {
  const start = openInscription(['a rust', 'longer shield']);
  const changed = play(start, ['w', ...'ciwiron', 'Escape']);
  const moved = play(changed, 'j0');
  const repeated = play(moved, '.');
  assert.deepEqual(repeated.lines, ['a iron', 'iron shield']);
  assert.deepEqual(play(repeated, 'u').lines, changed.lines);
});

test('repeat ignores searches and yanks, and a failed text object does not insert anything', () => {
  const start = openInscription(['seal "off"', 'safe']);
  const changed = play(start, ['c','i','"','o','n','Escape']);
  const moved = play(changed, ['/', ...'safe', 'Enter', 'y', 'y']);
  assert.deepEqual(play(moved, '.').lines, ['seal "on"', 'safe']);
  assert.deepEqual(play(moved, '.').lastChange, changed.lastChange);
  assert.deepEqual(play(start, '.'), start);
});
