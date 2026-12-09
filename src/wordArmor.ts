import type { Cursor, Motion } from './vim/wordMotion';

interface Encounter {
  mission: string;
  lines: string[];
  start: Cursor;
  steps: { key: Motion; row: number; column: number }[];
}

export const hints: Record<Motion, string> = {
  w: '다음 단어의 첫 글자', b: '앞 단어의 첫 글자', e: '현재 단어의 끝 글자',
  h: '왼쪽 한 칸', l: '오른쪽 한 칸', j: '아래 줄', k: '위 줄',
  '0': '줄의 첫 글자', '$': '줄의 끝 글자',
};

function wordArmor(line: string, nextWord: number, wordEnd: number): Encounter {
  return {
    mission: '갑옷의 잠금쇠 세 개를 풀어라',
    lines: [line], start: { row: 1, column: 1 },
    steps: [
      { key: 'w', row: 1, column: nextWord },
      { key: 'b', row: 1, column: 1 },
      { key: 'e', row: 1, column: wordEnd },
    ],
  };
}

export const encounters: Encounter[] = [
  wordArmor('iron fang', 6, 4),
  wordArmor('enchanted fang', 11, 9),
  {
    mission: '두 줄의 표적을 한 칸씩 겨눠라',
    lines: ['rune', 'bow'], start: { row: 1, column: 2 },
    steps: [
      { key: 'h', row: 1, column: 1 }, { key: 'j', row: 2, column: 1 },
      { key: 'l', row: 2, column: 2 }, { key: 'k', row: 1, column: 2 },
    ],
  },
  {
    mission: '단어와 줄의 경계를 따라 마지막 갑옷을 열어라',
    lines: ['iron fang', 'ash'], start: { row: 1, column: 1 },
    steps: [
      { key: 'w', row: 1, column: 6 }, { key: 'l', row: 1, column: 7 },
      { key: 'j', row: 2, column: 3 }, { key: '0', row: 2, column: 1 },
      { key: '$', row: 2, column: 3 }, { key: 'k', row: 1, column: 9 },
    ],
  },
];

export type CombatPhase = 'aim' | 'strike' | 'advance' | 'complete';
export type SweepState = 'idle' | 'warning' | 'dodged' | 'hit';
