import type { WordMotion } from './vim/wordMotion';

const targets = [
  { key: 'w', hint: '다음 단어의 첫 글자' },
  { key: 'b', hint: '앞 단어의 첫 글자' },
  { key: 'e', hint: '현재 단어의 끝 글자' },
] as const satisfies ReadonlyArray<{ key: WordMotion; hint: string }>;

export const encounters = [
  { inscription: 'iron fang', startColumn: 1, locks: [6, 1, 4] },
  { inscription: 'enchanted fang', startColumn: 1, locks: [11, 1, 9] },
].map(({ inscription, startColumn, locks }) => ({
  inscription,
  startColumn,
  steps: targets.map((target, index) => ({ ...target, column: locks[index] })),
}));

export type CombatPhase = 'aim' | 'strike' | 'advance' | 'complete';
export type SweepState = 'idle' | 'warning' | 'dodged' | 'hit';
