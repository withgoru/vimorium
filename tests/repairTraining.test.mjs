import test from 'node:test';
import assert from 'node:assert/strict';
import { editInscription, openInscription } from '../src/vim/inscription.ts';
import { repairs, restored } from '../src/repairEncounters.ts';

const play = (state, keys) => [...keys].reduce(editInscription, state);

for (const repair of repairs) {
  test(repair.prompt, () => {
    let state = repair.start;
    for (const key of repair.guide) {
      assert.equal(restored(repair, state), false);
      state = editInscription(state, key);
    }
    assert.equal(restored(repair, state), true);
  });
}

test('a different motion or editing route can restore the same inscription', () => {
  const [sun, , iron, enchanted] = repairs;
  assert.ok(restored(iron, play(iron.start, 'lllllx')));
  assert.ok(restored(enchanted, play(enchanted.start, '$bx')));
  assert.ok(restored(sun, play(sun.start, ['$', 'a', 'Enter', ...'sun', 'Escape'])));
  assert.equal(restored(iron, play(iron.start, 'x')), false);
});

test('undo restores each change and cursor, grouping an entire insert session', () => {
  const initial = openInscription(['seal'], 2);
  let state = play(initial, ['x', 'o', 's', 'u', 'm', 'Backspace', 'n', 'Escape']);
  assert.deepEqual(state.lines, ['sal', 'sun']);
  state = editInscription(state, 'u');
  assert.deepEqual(state.lines, ['sal']);
  assert.deepEqual(state.cursor, { row: 1, column: 2 });
  state = play(state, ['a', 'Escape', 'u']);
  assert.deepEqual(state, { ...initial, lastChange: { command: 'o', typed: ['s', 'u', 'm', 'Backspace', 'n'] }, register: { kind: 'character', text: 'e' } });
});

test('removing the last character leaves a valid cursor for the next repair', () => {
  const initial = openInscription(['x']);
  const empty = play(initial, 'xx');
  assert.deepEqual(empty.lines, ['']);
  assert.deepEqual(empty.cursor, initial.cursor);
  assert.deepEqual(play(empty, ['a', 'x', 'Escape', 'u', 'u']), { ...initial, lastChange: { command: 'a', typed: ['x'] }, register: { kind: 'character', text: 'x' } });
});


for (const repair of repairs.filter(repair => repair.openLinePractice)) {
  test(`${repair.openLinePractice}: recover from opening the opposite side`, () => {
    const wrong = repair.guide[0] === 'o' ? 'O' : 'o';
    const state = play(repair.start, [wrong, ...repair.guide.slice(1)]);
    assert.notDeepEqual(state.lines, repair.start.lines);
    assert.equal(restored(repair, state), false);
    const undone = editInscription(state, 'u');
    assert.deepEqual(undone.lines, repair.start.lines);
    assert.deepEqual(undone.cursor, repair.start.cursor);
    assert.ok(restored(repair, play(undone, repair.guide)));
  });
}
