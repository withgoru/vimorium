import { editInscription, openInscription, type Inscription } from './vim/inscription.ts';

export interface Repair {
  prompt: string;
  start: Inscription;
  goal: string[];
  guide: string[];
  crack?: number;
  delayHint?: boolean;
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

export function restored(repair: Repair, state: Inscription): boolean {
  return state.mode === 'NORMAL' && repair.goal.length === state.lines.length &&
    repair.goal.every((line, index) => line === state.lines[index]);
}
