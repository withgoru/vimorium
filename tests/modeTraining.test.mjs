import assert from 'node:assert/strict';
import test from 'node:test';
import { freshSlate, pressKey } from '../src/vim/slate.ts';
import { lessons, metGoal } from '../src/modeLessons.ts';

const apply = (keys, start = freshSlate()) => keys.reduce(pressKey, start);

test('the same w moves, inserts, extends a selection, or fills the command line', () => {
  assert.equal(apply(['w']).column, 5);
  const inserted = apply(['i','w','Escape']);
  assert.deepEqual([inserted.text, inserted.mode, inserted.column], ['wred gem','NORMAL',1]);
  assert.equal(apply(['i','v','Escape']).text, 'vred gem');
  const visual = apply(['v','w']);
  assert.deepEqual([visual.anchor,visual.column,visual.text], [1,5,'red gem']);
  assert.equal(pressKey(visual,'Escape').anchor, null);
  assert.equal(apply([':','w']).command, 'w');
});

test('Esc cancels a pending write and q refuses unsaved changes', () => {
  const edited = apply(['i','w','Escape']);
  const cancelled = apply([':','w','Escape'], edited);
  assert.equal(cancelled.saved,'red gem');
  assert.equal(cancelled.mode,'NORMAL');
  assert.equal(apply([':','q','Enter'],cancelled).closed,false);
  const saved = apply([':','w','Enter'], cancelled);
  assert.deepEqual([saved.saved,saved.closed], ['wred gem',false]);
  assert.equal(apply([':','q','Enter'],saved).closed,true);
  const left = apply([':','w','q','Enter'],edited);
  assert.deepEqual([left.saved,left.closed], ['wred gem',true]);
});

test('all slates are solvable from the first letter of red gem', () => {
  const solutions = { aim: ['w'], inscribe: ['i','w','Escape'], select: ['v','w','Escape'],
    write: [':','w','Enter'], cancel: [':','w','Escape'], quit: [':','q','Enter'],
    writeQuit: ['i','w','Escape',':','w','q','Enter'] };
  for (const lesson of lessons) {
    let slate = freshSlate();
    const keys = lesson.guide ?? solutions[lesson.goal];
    for (const [i,key] of keys.entries()) {
      const next = pressKey(slate,key);
      assert.equal(metGoal(lesson.goal,slate,next,key),i === keys.length-1,lesson.goal);
      slate=next;
    }
  }
});
