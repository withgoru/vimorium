import test from 'node:test';
import assert from 'node:assert/strict';
import { finalSeals, techniqueUsed, restored } from '../src/repairEncounters.ts';
import { combatKey, playMacroStep } from '../src/vim/macro.ts';

for (const seal of finalSeals) test(seal.prompt, () => {
  let state = seal.start;
  const used = new Set();
  for (const key of seal.guide) {
    assert.equal(restored(seal, state, used), false);
    const next = combatKey(state, key);
    const skill = techniqueUsed(state, key, next);
    if (skill) used.add(skill);
    state = next;
    while (state.macro?.phase === 'playing') state = playMacroStep(state);
  }
  assert.deepEqual(state.lines, seal.goal);
  assert.ok(restored(seal, state, used));
  assert.equal(restored(seal, { ...seal.start, lines: seal.goal }), false);
});
