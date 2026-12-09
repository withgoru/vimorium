import { moveCursor, type Cursor, type Motion } from './wordMotion.ts';

import { cutTarget, type PendingOperator } from './operator.ts';

interface Snapshot {
  lines: readonly string[];
  cursor: Cursor;
}

export interface Inscription extends Snapshot {
  mode: 'NORMAL' | 'INSERT';
  pending: PendingOperator | null;
  history: readonly Snapshot[];
  insertion: Snapshot | null;
}

export function openInscription(lines: readonly string[], column = 1): Inscription {
  return { lines, cursor: { row: 1, column }, mode: 'NORMAL', pending: null, history: [], insertion: null };
}

const motions = new Set<Motion>(['h', 'j', 'k', 'l', 'w', 'b', 'e', '0', '$']);

export function editInscription(state: Inscription, key: string): Inscription {
  const { lines, cursor, history } = state;
  const { row, column } = cursor;
  const index = row - 1;
  const offset = column - 1;
  const line = lines[index];
  const before = { lines, cursor };
  const replace = (...replacement: string[]) => [...lines.slice(0, index), ...replacement, ...lines.slice(index + 1)];

  if (state.mode === 'NORMAL') {
    if (state.pending) {
      const pending = state.pending;
      if (key === 'i' && (pending === 'd' || pending === 'c')) return { ...state, pending: pending === 'd' ? 'di' : 'ci' };
      const normal = { ...state, pending: null };
      const cut = cutTarget(lines, cursor, pending, key);
      if (!cut) return normal;
      if (pending.startsWith('c')) return { ...normal, ...cut, mode: 'INSERT', insertion: before };
      if (cut.lines.length === lines.length && cut.lines.every((line, i) => line === lines[i])) return normal;
      const end = Math.max(1, cut.lines[cut.cursor.row - 1].length);
      return { ...normal, lines: cut.lines, cursor: { row: cut.cursor.row, column: Math.min(cut.cursor.column, end) },
        history: [...history, before] };
    }
    if (key === 'd' || key === 'c') return { ...state, pending: key };
    if (motions.has(key as Motion)) return { ...state, cursor: moveCursor(lines, cursor, key as Motion) };
    if (key === 'x' && line.length) {
      return { ...state, lines: replace(line.slice(0, offset) + line.slice(column)),
        cursor: { row, column: Math.max(1, Math.min(column, line.length - 1)) }, history: [...history, before] };
    }
    if (key === 'u' && history.length) return { ...state, ...history[history.length - 1], history: history.slice(0, -1) };
    if (key === 'o') return { ...state, lines: replace(line, ''), cursor: { row: row + 1, column: 1 },
      mode: 'INSERT', insertion: before };
    if (key === 'a' || key === 'i') return { ...state, mode: 'INSERT', insertion: before,
      cursor: { row, column: key === 'a' && line.length ? column + 1 : column } };
    return state;
  }

  if (key === 'Escape') {
    const start = state.insertion!;
    const changed = lines.length !== start.lines.length || lines.some((value, i) => value !== start.lines[i]);
    return { ...state, mode: 'NORMAL', insertion: null, cursor: { row, column: Math.max(1, column - 1) },
      history: changed ? [...history, start] : history };
  }
  if (key === 'Enter') return { ...state, lines: replace(line.slice(0, offset), line.slice(offset)),
    cursor: { row: row + 1, column: 1 } };
  if (key === 'Backspace') {
    if (offset > 0) return { ...state, lines: replace(line.slice(0, offset - 1) + line.slice(offset)),
      cursor: { row, column: column - 1 } };
    if (index === 0) return state;
    const previous = lines[index - 1];
    return { ...state, lines: [...lines.slice(0, index - 1), previous + line, ...lines.slice(index + 1)],
      cursor: { row: row - 1, column: previous.length + 1 } };
  }
  if (key.length !== 1) return state;
  return { ...state, lines: replace(line.slice(0, offset) + key + line.slice(offset)), cursor: { row, column: column + 1 } };
}
