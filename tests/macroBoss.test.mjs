import test from 'node:test';
import assert from 'node:assert/strict';
import { finalBoss, restored } from '../src/repairEncounters.ts';
import { combatKey, playMacroStep } from '../src/vim/macro.ts';

const press = (state, keys) => [...keys].reduce(combatKey, state);
function play(state) {
  while (state.macro.phase === 'playing') state = playMacroStep(state);
  return state;
}

test('the boss records only editor keys, then replays them from the second line', () => {
  let state = press(finalBoss.start, ['q', 'a', 'w', 'ArrowDown', 'x', 'j', '0', 'q']);
  assert.deepEqual(state.macro.keys, [...'wxj0']);
  assert.deepEqual(state.lines, ['iron fang', 'old xgate']);
  assert.deepEqual(state.cursor, { row: 2, column: 1 });
  state = press(state, '@a');
  assert.equal(combatKey(state, 'x'), state);
  state = playMacroStep(state);
  assert.deepEqual(state.cursor, { row: 2, column: 5 });
  state = playMacroStep(state);
  assert.deepEqual(state.lines, finalBoss.goal);
  assert.equal(restored(finalBoss, state), false);
  state = playMacroStep(state); // j at the bottom stops Vim playback before 0.
  assert.equal(restored(finalBoss, state), true);
  assert.deepEqual(state.cursor, { row: 2, column: 5 });
  assert.deepEqual(state.macro.keys, [...'wxj0']);
});

test('empty playback, cancellation, and re-recording leave a usable slot', () => {
  const empty = press(finalBoss.start, '@a');
  assert.equal(empty.macro.phase, 'idle');
  assert.deepEqual(empty.lines, finalBoss.start.lines);
  const saved = press(finalBoss.start, 'qawq');
  assert.deepEqual(press(saved, ['q', 'Escape']).macro.keys, ['w']);
  assert.deepEqual(press(saved, ['@', 'Escape']).lines, saved.lines);
  assert.deepEqual(press(saved, 'qaxq').macro.keys, ['x']);
});

test('recording and replay use the active editor mode for q, @ and Escape', () => {
  let state = press(finalBoss.start, ['q','a','i','q','@','Escape','q']);
  assert.deepEqual(state.macro.keys, ['i','q','@','Escape']);
  state = play(press(state, 'j0@a'));
  assert.deepEqual(state.lines, ['q@iron xfang', 'q@old xgate']);
  assert.equal(state.mode, 'NORMAL');
});

test('manual repair or an unrelated earlier replay does not finish the boss', () => {
  let state = play(press(finalBoss.start, 'qaxq@a'));
  state = press(state, 'uu');
  state = press(state, '0wxj0wx');
  assert.deepEqual(state.lines, finalBoss.goal);
  assert.equal(restored(finalBoss, state), false);
  assert.equal(restored(finalBoss, play(press(state, 'qahlq@a'))), false);
});
