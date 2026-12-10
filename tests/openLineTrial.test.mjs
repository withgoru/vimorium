import assert from 'node:assert/strict';
import test from 'node:test';
import { followupRepairs } from '../src/openLineTrial.ts';
import { editInscription } from '../src/vim/inscription.ts';
import { restored } from '../src/repairEncounters.ts';

for (const repair of followupRepairs) test('다음 날 · ' + repair.prompt, () => {
  const opposite = repair.guide[0] === 'o' ? 'O' : 'o';
  let state = [opposite, ...repair.guide.slice(1)].reduce(editInscription, repair.start);
  assert.equal(restored(repair, state), false);
  state = editInscription(state, 'u');
  assert.deepEqual(state.lines, repair.start.lines);
  assert.deepEqual(state.cursor, repair.start.cursor);
  assert.ok(restored(repair, repair.guide.reduce(editInscription, state)));
});
