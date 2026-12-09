import type { Slate } from './vim/slate';

interface Lesson {
  goal: 'aim' | 'inscribe' | 'select' | 'write' | 'cancel' | 'quit' | 'writeQuit';
  prompt: string;
  guide?: string[];
}

const aim = '문양을 유지한 채 gem의 첫 글자를 겨눠라.';
const inscribe = '맨 앞에 w를 새기고 기본 자세로 돌아와라.';
const select = 'r부터 g까지 표시한 뒤 선택을 풀어라.';
const write = '문양을 보관함에 저장하고 석판은 열어 둬라.';

export const lessons: Lesson[] = [
  { goal: 'aim', prompt: aim, guide: ['w'] },
  { goal: 'inscribe', prompt: inscribe, guide: ['i', 'w', 'Escape'] },
  { goal: 'select', prompt: select, guide: ['v', 'w', 'Escape'] },
  { goal: 'write', prompt: write, guide: [':', 'w', 'Enter'] },
  { goal: 'cancel', prompt: '저장 주문을 적되 실행하기 전에 취소해라.', guide: [':', 'w', 'Escape'] },
  { goal: 'quit', prompt: '연습 석판을 닫고 다음 방으로 들어가라.', guide: [':', 'q', 'Enter'] },
  { goal: 'select', prompt: select },
  { goal: 'inscribe', prompt: inscribe },
  { goal: 'aim', prompt: aim },
  { goal: 'write', prompt: write },
  { goal: 'writeQuit', prompt: '맨 앞에 w를 새긴 뒤 한 주문으로 저장하고 퇴장해라.' },
];

export function metGoal(goal: Lesson['goal'], before: Slate, after: Slate, key: string): boolean {
  if (after.mode !== 'NORMAL') return false;
  switch (goal) {
    case 'aim': return key === 'w' && after.text === 'red gem' && after.column === 5;
    case 'inscribe': return after.text === 'wred gem' && key === 'Escape' && before.mode === 'INSERT';
    case 'select': return before.mode === 'VISUAL' && before.text === 'red gem' &&
      before.anchor === 1 && before.column === 5 && key === 'Escape';
    case 'cancel': return before.mode === 'COMMAND' && before.command === 'w' && key === 'Escape';
    case 'write': return before.mode === 'COMMAND' && before.command === 'w' && key === 'Enter' && after.text === 'red gem' && !after.closed;
    case 'quit': return before.command === 'q' && after.closed;
    case 'writeQuit': return before.command === 'wq' && after.closed && after.saved === 'wred gem';
  }
}
