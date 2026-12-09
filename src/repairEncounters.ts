import { editInscription, openInscription, type Inscription } from './vim/inscription.ts';

import { emptyMacro } from './vim/macro.ts';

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

export const copyEncounters: Repair[] = [
  { prompt: 'sun을 복사해 아래 룬의 콜론 뒤에 붙여라', start: openInscription(['sun ray', 'rune:']),
    goal: ['sun ray', 'rune:sun'], guide: ['v', 'e', 'y', 'j', '$', 'p'] },
  { prompt: 'SUN 한 줄을 복사해 방패 아래에 붙여라', start: openInscription(['SUN', 'SHIELD']),
    goal: ['SUN', 'SHIELD', 'SUN'], guide: ['y', 'y', 'j', 'p'] },
];

export const searchEncounters: Repair[] = [
  { prompt: '두 갑옷의 x를 같은 베기로 없애라', start: openInscription(['xred xblue']),
    goal: ['red blue'], guide: ['x', 'w', '.'] },
  { prompt: '두 줄에 새겨진 rust를 찾아 iron으로 바꿔라', start: openInscription(['seal rust fang', 'old rust gate']),
    goal: ['seal iron fang', 'old iron gate'],
    guide: ['/', 'r', 'u', 's', 't', 'Enter', 'c', 'i', 'w', 'i', 'r', 'o', 'n', 'Escape', 'n', '.'] },
];

export const finalBoss: Repair = {
  prompt: '첫 갑옷을 베는 연속기를 기록해 마지막 갑옷을 깨라',
  start: { ...openInscription(['iron xfang', 'old xgate']), macro: emptyMacro() },
  goal: ['iron fang', 'old gate'], guide: [...'qawxj0q@a'],
};

export const editingChapters = {
  2: { encounters: repairs, title: '문양을 고치는 법', arena: '문양 복원 전투', complete: '모든 문양을 복원했다!' },
  3: { encounters: rangeEncounters, title: '범위를 베는 법', arena: '범위 수련 전투', complete: '범위 수련을 마쳤다!' },
  4: { encounters: copyEncounters, title: '기술을 빼앗는 법', arena: '문양 복제 전투', complete: '방패 문양을 복제했다!' },
  5: { encounters: searchEncounters, title: '같은 약점을 꿰뚫는 법', arena: '저주 추적 전투', complete: '두 저주를 풀었다!' },
  6: { encounters: [finalBoss], title: '나만의 연속기를 만드는 법', arena: '마지막 보스전', complete: '마지막 갑옷이 깨졌다. 수련장 밖의 길이 열렸다!' },
} as const;

export function restored(repair: Repair, state: Inscription): boolean {
  if (repair.start.macro && (state.macro?.phase !== 'idle' || !state.macro.replayChangedText)) return false;
  return state.mode === 'NORMAL' && !state.pending && repair.goal.length === state.lines.length &&
    repair.goal.every((line, index) => line === state.lines[index]);
}
