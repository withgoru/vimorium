import { editInscription, openInscription, type Inscription } from './vim/inscription.ts';

import { emptyMacro } from './vim/macro.ts';

export type RivetArmor = 'cracked' | 'braced';

// The mount is the space immediately before the fang inscription.
export function findFangRivet(lines: readonly string[]) {
  for (const [row, line] of lines.entries()) {
    const column = line.indexOf(' fang');
    if (column >= 0) return { row, column };
  }
}

export interface Repair {
  prompt: string;
  hint: string;
  start: Inscription;
  goal: string[];
  guide: string[];
  openLinePractice?: 'choice' | 'challenge';
  crack?: number;
  delayHint?: boolean;
  rivetArmor?: RivetArmor;
  sweepAfterDelete?: boolean;
  recordSweep?: boolean;
  boss?: '중간보스' | '최종보스';
  techniques?: readonly Technique[];
}

export const repairs: Repair[] = [
  { prompt: '이번에는 orb 아래에 해의 표식 sun을 새겨라',
    hint: '소문자 o는 지금 줄 아래를 열고 대문자 O는 위를 열어. 목표에서 sun과 orb의 위치를 비교해.',
    openLinePractice: 'choice', start: openInscription(['orb']),
    goal: ['orb', 'sun'], guide: ['o', ...'sun', 'Escape'] },
  { prompt: '성문 바로 위에 달의 표식 moon을 새겨라',
    hint: '검 끝은 가운데 gate에 있어. 그 위에 빈 줄을 열려면 대문자 O를 눌러.',
    openLinePractice: 'challenge', start: { ...openInscription(['sky', 'gate', 'root']), cursor: { row: 2, column: 1 } },
    goal: ['sky', 'moon', 'gate', 'root'], guide: ['O', ...'moon', 'Escape'] },
  { prompt: '송곳니 갑옷의 균열 x를 베어라',
    hint: '단어 이동으로 두 번째 단어의 첫 글자를 겨눠. 그 자리의 x만 베어.',
    start: openInscription(['iron xfang']),
    goal: ['iron fang'], guide: ['w', 'x'], crack: 6 },
  { prompt: '마법 갑옷에서도 균열 x를 찾아라',
    hint: '첫 단어가 길어져도 단어 이동은 다음 단어의 첫 글자에 닿아. 그 칸의 x를 베어.',
    start: openInscription(['enchanted xfang']),
    goal: ['enchanted fang'], guide: ['w', 'x'], crack: 11, delayHint: true },
  { prompt: '칼날 끝에 빠진 e를 새겨라',
    hint: 'd를 살리고 커서 뒤에 입력 자세를 열어 e를 덧붙여.',
    start: openInscription(['blad'], 4),
    goal: ['blade'], guide: ['a', 'e', 'Escape'] },
  { prompt: '들여쓰기를 살려 룬 양끝에 괄호를 새겨라',
    hint: 'I는 첫 글자 앞, A는 줄 끝에서 입력을 시작해. 각 괄호를 새긴 뒤 Esc로 돌아와.',
    start: openInscription(['  rune'], 5), goal: ['  [rune]'], guide: ['I', '[', 'Escape', 'A', ']', 'Escape'] },
  { prompt: '방금 잘못 벤 불꽃 문양을 되돌려라',
    hint: '이 문양은 한 글자를 잘못 벤 직후야. 마지막 변경을 한 번 되돌려.',
    start: editInscription(openInscription(['ember'], 2), 'x'),
    goal: ['ember'], guide: ['u'] },
];

export const rangeEncounters: Repair[] = [
  { prompt: '금이 간 방패의 녹과 리벳을 함께 떼어라', rivetArmor: 'cracked',
    hint: '삭제 연산자를 누르고 휘두르기를 아래로 피해. 다음 단어의 시작까지 베면 공백도 사라져.',
    start: openInscription(['rust fang']),
    goal: ['fang'], guide: ['d', 'w'], sweepAfterDelete: true },
  { prompt: '보강한 방패의 녹만 베고 리벳을 남겨라', rivetArmor: 'braced',
    hint: '현재 단어의 마지막 글자까지 범위를 정하면 다음 공백이 남아.',
    start: openInscription(['rust fang']),
    goal: [' fang'], guide: ['d', 'e'] },
  { prompt: '양옆의 공백을 살려 녹슨 단어만 베어라',
    hint: '커서가 rust 중간에 있어도 단어 안쪽 전체를 대상으로 고를 수 있어.',
    start: openInscription(['iron rust fang'], 7),
    goal: ['iron  fang'], guide: ['d', 'i', 'w'] },
  { prompt: '따옴표 속 봉인을 on으로 바꿔라',
    hint: '교체할 범위를 따옴표 안쪽으로 좁혀. 입력 자세에서 on을 새기고 일반 자세로 돌아와.',
    start: openInscription(['seal "off"'], 8),
    goal: ['seal "on"'], guide: ['c', 'i', '"', 'o', 'n', 'Escape'] },
  { prompt: '저주받은 줄을 통째로 베어라',
    hint: '아래 줄로 내려가 삭제 연산자를 두 번 누르면 한 줄 전체를 벨 수 있어.',
    start: openInscription(['iron', 'curse', 'fang']),
    goal: ['iron', 'fang'], guide: ['j', 'd', 'd'] },
];

export const copyEncounters: Repair[] = [
  { prompt: 'sun을 복사해 아래 룬의 콜론 뒤에 붙여라',
    hint: '선택 자세에서 첫 단어 끝까지 범위를 넓혀 복사해. 아래 줄 끝에서 붙여.',
    start: openInscription(['sun ray', 'rune:']),
    goal: ['sun ray', 'rune:sun'], guide: ['v', 'e', 'y', 'j', '$', 'p'] },
  { prompt: 'SUN 한 줄을 복사해 방패 아래에 붙여라',
    hint: '복사 연산자를 두 번 누르면 한 줄이 담겨. 방패 줄로 내려가 붙이면 그 아래 새 줄이 생겨.',
    start: openInscription(['SUN', 'SHIELD']),
    goal: ['SUN', 'SHIELD', 'SUN'], guide: ['y', 'y', 'j', 'p'] },
  { prompt: 'MOON을 복사해 방패 바로 위에 걸어라',
    hint: '줄을 복사하고 방패로 내려가. 대문자 P(Shift+p)는 현재 줄 위에 붙여.',
    start: openInscription(['MOON', 'WALL', 'SHIELD']), goal: ['MOON', 'WALL', 'MOON', 'SHIELD'],
    guide: ['y', 'y', 'j', 'j', 'P'] },
];

export const searchEncounters: Repair[] = [
  { prompt: '두 갑옷의 x를 같은 베기로 없애라',
    hint: '첫 x를 벤 뒤 다음 단어로 이동해. 점 키는 방금 했던 삭제를 새 위치에서 반복해.',
    start: openInscription(['xred xblue']),
    goal: ['red blue'], guide: ['x', 'w', '.'] },
  { prompt: '두 줄에 새겨진 rust를 찾아 iron으로 바꿔라',
    hint: '검색란에서 rust를 찾고 첫 단어의 안쪽을 iron으로 교체해. 다음 일치로 이동한 뒤 같은 변경을 반복해.',
    start: openInscription(['seal rust fang', 'old rust gate']),
    goal: ['seal iron fang', 'old iron gate'],
    guide: ['/', 'r', 'u', 's', 't', 'Enter', 'c', 'i', 'w', 'i', 'r', 'o', 'n', 'Escape', 'n', '.'] },
];

export const macroGuardian: Repair = {
  boss: '중간보스', recordSweep: true,
  prompt: '첫 갑옷을 베는 연속기를 기록해 마지막 갑옷을 깨라',
  hint: '슬롯 a에 첫 균열을 베고 둘째 줄 첫 칸에 서는 과정까지 기록해. 휘두르기는 아래로 피하고, 기록을 닫은 뒤 둘째 줄에서 재생해.',
  start: { ...openInscription(['iron xfang', 'old xgate']), macro: emptyMacro() },
  goal: ['iron fang', 'old gate'], guide: [...'qawxj0q@a'],
};

export type Technique = '선택 복사' | '붙여넣기' | '검색' | '다음 일치' | '변경 반복';

export function techniqueUsed(before: Inscription, key: string, after: Inscription): Technique | undefined {
  if (before.mode === 'VISUAL' && key === 'y' && after.register) return '선택 복사';
  if (before.mode === 'SEARCH' && key === 'Enter' && !after.message) return '검색';
  if (before.mode !== 'NORMAL' || before.pending || before.file?.command != null) return;
  if ((key === 'p' || key === 'P') && after.lines !== before.lines) return '붙여넣기';
  if (key === 'n' && after.cursor !== before.cursor && !after.message) return '다음 일치';
  if (key === '.' && after.lines !== before.lines) return '변경 반복';
}

const gateArmor = ['ward:sun', 'iron xfang', 'iron xgate'];
export const finalSeals: Repair[] = [
  { boss: '최종보스', prompt: '봉인 1 · 태양 룬을 결계에 이식해라',
    hint: '아래 gate를 ciw로 ward로 고쳐. 위 줄 첫 단어를 v와 e로 골라 복사한 뒤 아래 콜론 뒤에 붙여.',
    start: openInscription(['sun ray', 'gate:']), goal: ['sun ray', 'ward:sun'],
    techniques: ['선택 복사', '붙여넣기'], guide: [...'jciwward', 'Escape', ...'k0veyj$p'] },
  { boss: '최종보스', prompt: '봉인 2 · 두 겹 갑옷의 녹을 철로 바꿔라',
    hint: '첫 rust를 검색해 ciw로 iron을 새겨. n으로 다음 rust에 가서 점으로 변경을 반복해.',
    start: openInscription(['ward:sun', 'rust xfang', 'rust xgate']), goal: gateArmor,
    techniques: ['검색', '다음 일치', '변경 반복'], guide: [...'/rust', 'Enter', ...'ciwiron', 'Escape', ...'n.'] },
  { boss: '최종보스', recordSweep: true, prompt: '봉인 3 · 균열을 연속기로 베고 성문을 봉인해라',
    hint: 'j로 첫 갑옷에 서. qa로 기록하며 w로 약점을 겨누고 휘두르기를 피해. xj0까지 기록하고 다음 갑옷에서 재생한 뒤 :wq로 봉인을 저장하고 닫아.',
    start: { ...openInscription(gateArmor), macro: emptyMacro(), file: { saved: gateArmor, command: null, closed: false } },
    goal: ['ward:sun', 'iron fang', 'iron gate'], guide: [...'jqawxj0q@a:wq', 'Enter'] },
];

export const editingChapters = {
  2: { encounters: repairs, title: '문양을 고치는 법', arena: '문양 복원 전투', complete: '모든 문양을 복원했다!' },
  3: { encounters: rangeEncounters, title: '범위를 베는 법', arena: '범위 수련 전투', complete: '범위 수련을 마쳤다!' },
  4: { encounters: copyEncounters, title: '기술을 빼앗는 법', arena: '문양 복제 전투', complete: '방패 문양을 복제했다!' },
  5: { encounters: searchEncounters, title: '같은 약점을 꿰뚫는 법', arena: '저주 추적 전투', complete: '두 저주를 풀었다!' },
  6: { encounters: [macroGuardian, ...finalSeals], title: '성문의 세 봉인', arena: '성문 결전', complete: '성문이 열렸다. Vimorium 수련을 마쳤다!' },
} as const;

export function restored(repair: Repair, state: Inscription, used: ReadonlySet<Technique> = new Set()): boolean {
  if (repair.techniques?.some(skill => !used.has(skill))) return false;
  if (repair.start.file && !state.file?.closed) return false;
  if (repair.start.macro && (state.macro?.phase !== 'idle' || !state.macro.replayChangedText)) return false;
  return state.mode === 'NORMAL' && !state.pending && repair.goal.length === state.lines.length &&
    repair.goal.every((line, index) => line === state.lines[index]);
}
