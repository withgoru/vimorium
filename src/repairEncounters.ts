import { editInscription, openInscription, type Inscription } from './vim/inscription.ts';

export interface Repair {
  prompt: string;
  start: Inscription;
  goal: string[];
  guide: string[];
  crack?: number;
  delayHint?: boolean;
  sweepAfterDelete?: boolean;
}

export const repairs: Repair[] = [
  { prompt: '송곳니 갑옷의 균열 x를 베어라', start: openInscription(['iron xfang']),
    goal: ['iron fang'], guide: ['w', 'x'], crack: 6 },
  { prompt: '마법 갑옷에서도 균열 x를 찾아라', start: openInscription(['enchanted xfang']),
    goal: ['enchanted fang'], guide: ['w', 'x'], crack: 11, delayHint: true },
  { prompt: '칼날 끝에 빠진 e를 새겨라', start: openInscription(['blad'], 4),
    goal: ['blade'], guide: ['a', 'e', 'Escape'] },
  { prompt: '봉인 아래에 sun을 한 줄로 새겨라', start: openInscription(['seal']),
    goal: ['seal', 'sun'], guide: ['o', 's', 'u', 'n', 'Escape'] },
  { prompt: '방금 잘못 벤 불꽃 문양을 되돌려라', start: editInscription(openInscription(['ember'], 2), 'x'),
    goal: ['ember'], guide: ['u'] },
];

export const rangeEncounters: Repair[] = [
  { prompt: '녹과 뒤 공백을 함께 베어라', start: openInscription(['rust fang']),
    goal: ['fang'], guide: ['d', 'w'], sweepAfterDelete: true },
  { prompt: '이번에는 녹만 베고 공백은 남겨라', start: openInscription(['rust fang']),
    goal: [' fang'], guide: ['d', 'e'] },
  { prompt: '양옆의 공백을 살려 녹슨 단어만 베어라', start: openInscription(['iron rust fang'], 7),
    goal: ['iron  fang'], guide: ['d', 'i', 'w'] },
  { prompt: '따옴표 속 봉인을 on으로 바꿔라', start: openInscription(['seal "off"'], 8),
    goal: ['seal "on"'], guide: ['c', 'i', '"', 'o', 'n', 'Escape'] },
  { prompt: '저주받은 줄을 통째로 베어라', start: openInscription(['iron', 'curse', 'fang']),
    goal: ['iron', 'fang'], guide: ['j', 'd', 'd'] },
];

export function restored(repair: Repair, state: Inscription): boolean {
  return state.mode === 'NORMAL' && !state.pending && repair.goal.length === state.lines.length &&
    repair.goal.every((line, index) => line === state.lines[index]);
}
