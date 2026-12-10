import test from 'node:test';
import assert from 'node:assert/strict';
import { copyEncounters, restored } from '../src/repairEncounters.ts';
import { editInscription, openInscription } from '../src/vim/inscription.ts';

const play = (state, keys) => [...keys].reduce(editInscription, state);

for (const encounter of copyEncounters) {
  test(encounter.prompt, () => {
    let state = encounter.start;
    for (const key of encounter.guide) {
      assert.equal(restored(encounter, state), false);
      state = editInscription(state, key);
    }
    assert.equal(restored(encounter, state), true);
    const undone = editInscription(state, 'u');
    assert.deepEqual(undone.lines, encounter.start.lines);
    assert.ok(restored(encounter, editInscription(undone, encounter.guide.at(-1))));
  });
}

test('a visual yank preserves the source and returns to the start of the inclusive selection', () => {
  const initial = openInscription(['sun ray'], 3);
  const result = play(initial, 'v0y');
  assert.deepEqual(result.register, { kind: 'character', text: 'sun' });
  assert.deepEqual(result.lines, initial.lines);
  assert.deepEqual(result.history, []);
  assert.equal(result.mode, 'NORMAL');
  assert.equal(result.anchor, null);
  assert.deepEqual(result.cursor, { row: 1, column: 1 });
  assert.deepEqual(play(result, 'p').lines, ['ssunun ray']);
});

test('a characterwise selection can span lines and put into the middle of a line', () => {
  const result = play(openInscription(['abc', 'def'], 2), 'vjy$p');
  assert.deepEqual(result.register, { kind: 'character', text: 'bc\nde' });
  assert.deepEqual(result.lines, ['abcbc', 'de', 'def']);
});

test('Escape cancels selection or a pending yank and preserves a linewise register', () => {
  const before = play(openInscription(['  SUN', '']), 'yy');
  const state = play(before, ['v', 'e', 'Escape', 'y', 'Escape', 'j', 'p']);
  assert.deepEqual(state.register, { kind: 'line', text: '  SUN' });
  assert.deepEqual(state.lines, ['  SUN', '', '  SUN']);
  assert.deepEqual(state.cursor, { row: 3, column: 3 });
  assert.deepEqual(play(openInscription(['']), 'yyp').lines, ['', '']);
});

test('the next delete replaces the unnamed register before a put', () => {
  const start = openInscription(['sun ray']);
  assert.deepEqual(play(start, 'p'), start);
  const state = play(start, 'veywxp');
  assert.deepEqual(state.register, { kind: 'character', text: 'r' });
  assert.deepEqual(state.lines, ['sun ary']);
});
