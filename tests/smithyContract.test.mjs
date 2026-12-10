import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { editInscription } from '../src/vim/inscription.ts';
import { newEquipmentFile, readyToDeliver, smithySolutions } from '../src/smithyContract.ts';

const play = (state, keys) => keys.reduce(editInscription, state);
const snapshot = ({ lines, cursor }) => [lines, cursor.row, cursor.column];

for (const solution of smithySolutions) {
  test(solution.name + ' 납품 판정', () => {
    const start = newEquipmentFile();
    const partial = play(start, solution.moves.slice(0, 2).flat());
    assert.equal(readyToDeliver(partial), false);
    const result = play(start, solution.keys);
    assert.ok(readyToDeliver(result));
    assert.equal(readyToDeliver(play(result, ['i'])), false);
    assert.equal(readyToDeliver(play(result, [...'jx'])), false);
    assert.deepEqual(play(result, ['u']).lines, partial.lines);
    assert.deepEqual(play(result, ['u', 'u']).lines, start.lines);
  });
}

// Vim is an optional development tool. The browser build has no Vim dependency.
const noVim = spawnSync('vim', ['--version']).error?.code === 'ENOENT';
for (const solution of smithySolutions) {
  test(solution.name + ' 실제 Vim과 커서·문서·두 번의 undo 비교', { skip: noVim }, () => {
    const folder = mkdtempSync(join(tmpdir(), 'vimorium-vim-'));
    try {
      const start = newEquipmentFile();
      writeFileSync(join(folder, 'equipment.yml'), start.lines.join('\n') + '\n');
      const script = ['set nomore noignorecase', 'call cursor(1, 1)', 'let states = []'];
      const expected = [];
      let state = start;
      for (const keys of [...solution.moves, ['u'], ['u']]) {
        const vimKeys = keys.map(key => key === 'Escape' ? '\\<Esc>' : key === 'Enter' ? '\\<CR>' : key).join('');
        script.push('execute "normal! ' + vimKeys + '"', "call add(states, [getline(1, '$'), line('.'), col('.')])");
        // Each completed interactive command creates its own undo block.
        script.push('let &undolevels = &undolevels');
        state = play(state, keys);
        expected.push(snapshot(state));
      }
      script.push("call writefile([json_encode(states)], 'states.json')", 'qa!');
      writeFileSync(join(folder, 'compare.vim'), script.join('\n'));
      const result = spawnSync('vim', ['-Nu', 'NONE', '-i', 'NONE', '-n', '-es', '-S', 'compare.vim', 'equipment.yml'],
        { cwd: folder, encoding: 'utf8', timeout: 8000 });
      assert.ifError(result.error);
      assert.equal(result.status, 0, result.stderr);
      assert.deepEqual(JSON.parse(readFileSync(join(folder, 'states.json'), 'utf8')), expected);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
}
