import test from 'node:test';
import assert from 'node:assert/strict';
import { chapterSlates } from '../src/chapterSlates.ts';
import { restored } from '../src/repairEncounters.ts';
import { combatKey, playMacroStep } from '../src/vim/macro.ts';

for (const [chapter, slates] of Object.entries(chapterSlates)) {
  for (const slate of slates) test(`제${chapter}장 석판 · ${slate.prompt}`, () => {
    let state = slate.start;
    for (const key of slate.guide) {
      assert.equal(restored(slate, state), false);
      state = combatKey(state, key);
      while (state.macro?.phase === 'playing') state = playMacroStep(state);
    }
    assert.ok(restored(slate, state));
  });
}
