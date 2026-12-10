import { openInscription, type Inscription } from './vim/inscription.ts';

const original = ['blade:', '  element: rust', '  power: 8', 'shield:', '  element: rust', '  guard: 5'];
const order = ['blade:', '  element: iron', '  power: 8', 'shield:', '  element: iron', '  guard: 5'];

export const newEquipmentFile = () => openInscription(original);

export function readyToDeliver(state: Inscription) {
  return state.mode === 'NORMAL' && !state.pending && state.lines.length === order.length &&
    state.lines.every((line, row) => line === order[row]);
}

const replaceWord = [...'ciwiron', 'Escape'];
export const smithySolutions = [
  { name: '검색과 변경 반복', moves: [[...'/rust', 'Enter'], replaceWord, ['n'], ['.']] },
  { name: '줄 이동과 직접 교체', moves: [[...'j$b'], replaceWord, [...'jjj$b'], replaceWord] },
].map(solution => ({ ...solution, keys: solution.moves.flat() }));
