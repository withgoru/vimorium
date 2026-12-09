import { moveWord } from './wordMotion.ts';

export interface Slate {
  text: string;
  saved: string;
  mode: 'NORMAL' | 'INSERT' | 'VISUAL' | 'COMMAND';
  column: number;
  anchor: number | null;
  command: string;
  closed: boolean;
  message: string;
}

export function freshSlate(): Slate {
  return { text: 'red gem', saved: 'red gem', mode: 'NORMAL', column: 1, anchor: null,
    command: '', closed: false, message: '' };
}

export function pressKey(slate: Slate, key: string): Slate {
  if (slate.closed) return slate;
  const { mode, text, column, command } = slate;
  if (key === 'Escape') {
    return { ...slate, mode: 'NORMAL', command: '', anchor: null,
      column: mode === 'INSERT' ? Math.max(1, column - 1) : column,
      message: mode === 'COMMAND' ? '주문을 취소했다.' : '' };
  }
  if (mode === 'INSERT') {
    const offset = column - 1;
    if (key === 'Backspace' && offset > 0) {
      return { ...slate, text: text.slice(0, offset - 1) + text.slice(offset), column: column - 1 };
    }
    if (key.length !== 1) return slate;
    return { ...slate, text: text.slice(0, offset) + key + text.slice(offset), column: column + 1 };
  }
  if (mode === 'COMMAND') {
    if (key === 'Backspace') return { ...slate, command: command.slice(0, -1) };
    if (key !== 'Enter') return key.length === 1 ? { ...slate, command: command + key } : slate;
    const normal = { ...slate, mode: 'NORMAL' as const, command: '' };
    switch (command) {
      case 'w': return { ...normal, saved: text, message: '석판을 보관함에 저장했다.' };
      case 'q':
        if (text !== slate.saved) return { ...normal, message: '바뀐 문양을 먼저 저장해야 한다.' };
        return { ...normal, closed: true, message: '석판을 닫았다.' };
      case 'wq': return { ...normal, saved: text, closed: true, message: '석판을 저장하고 닫았다.' };
      default: return { ...normal, message: '알 수 없는 주문이다. 다시 입력해 봐.' };
    }
  }
  if (key === 'w') return { ...slate, column: moveWord(text, column, 'w'), message: '' };
  if (mode === 'VISUAL') {
    if (key === 'v') return { ...slate, mode: 'NORMAL', anchor: null };
    return slate;
  }
  if (key === 'i') return { ...slate, mode: 'INSERT', message: '' };
  if (key === 'v') return { ...slate, mode: 'VISUAL', anchor: column, message: '' };
  if (key === ':') return { ...slate, mode: 'COMMAND', command: '', message: '' };
  return slate;
}
