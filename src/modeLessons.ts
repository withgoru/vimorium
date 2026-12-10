import type { Slate } from './vim/slate';

interface Lesson {
  goal: 'aim' | 'inscribe' | 'select' | 'write' | 'cancel' | 'quit' | 'writeQuit';
  prompt: string;
  guide?: string[];
}

export const lessonHelp: Record<Lesson['goal'], { hint: string; answer: string[] }> = {
  aim: { hint: '일반 자세에서 단어 이동을 쓰면 공백을 건너 다음 단어의 첫 글자에 닿아.', answer: ['w'] },
  inscribe: { hint: '첫 글자 앞에 입력 자세를 열어 봐. 글자를 새긴 뒤에는 일반 자세로 돌아와야 해.', answer: ['i', 'w', 'Escape'] },
  select: { hint: 'r에서 선택 자세를 열고 다음 단어까지 움직여 봐. g까지 밑줄이 생기면 선택을 풀어.', answer: ['v', 'w', 'Escape'] },
  write: { hint: '명령줄에 쓰기 명령을 적어. Enter로 실행하면 보관함에 문양이 남아.', answer: [':', 'w', 'Enter'] },
  cancel: { hint: '명령줄에 쓰기 명령을 적고 Esc로 주문을 거둬.', answer: [':', 'w', 'Escape'] },
  quit: { hint: '명령줄에서 종료 주문을 입력하고 실행해.', answer: [':', 'q', 'Enter'] },
  writeQuit: { hint: '먼저 맨 앞에 w를 새기고 입력 자세를 풀어. 명령줄에서 쓰기와 종료 주문을 이어서 실행해.', answer: ['i', 'w', 'Escape', ':', 'w', 'q', 'Enter'] },
};

const aim = '문양을 유지한 채 gem의 첫 글자를 겨눠라.';
const inscribe = '맨 앞에 w를 새기고 기본 자세로 돌아와라.';
const select = 'r부터 g까지 표시한 뒤 선택을 풀어라.';
const write = '문양을 보관함에 저장하고 석판은 열어 둬라.';

export const lessons: Lesson[] = [
  { goal: 'aim', prompt: aim, guide: lessonHelp.aim.answer },
  { goal: 'inscribe', prompt: inscribe, guide: lessonHelp.inscribe.answer },
  { goal: 'select', prompt: select, guide: lessonHelp.select.answer },
  { goal: 'write', prompt: write, guide: lessonHelp.write.answer },
  { goal: 'cancel', prompt: '저장 주문을 적되 실행하기 전에 취소해라.', guide: lessonHelp.cancel.answer },
  { goal: 'quit', prompt: '연습 석판을 닫고 다음 방으로 들어가라.', guide: lessonHelp.quit.answer },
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
