import { moveCursor, type Cursor, type Motion } from './wordMotion.ts';

import { comparePosition, putRegister, readCharacters, type Register } from './register.ts';
import { findNext } from './search.ts';
import { cutTarget, type PendingOperator } from './operator.ts';

import type { Macro } from './macro.ts';

interface Snapshot {
  lines: readonly string[];
  cursor: Cursor;
}

export interface Change {
  command: string;
  typed?: readonly string[];
}

export interface Inscription extends Snapshot {
  macro?: Macro;
  file?: { saved: readonly string[]; command: string | null; closed: boolean };
  mode: 'NORMAL' | 'INSERT' | 'VISUAL' | 'SEARCH';
  query: string;
  lastSearch: string;
  message: string;
  lastChange: Change | null;
  anchor: Cursor | null;
  register: Register | null;
  pending: PendingOperator | null;
  history: readonly Snapshot[];
  insertion: (Snapshot & Change) | null;
}

export function openInscription(lines: readonly string[], column = 1): Inscription {
  return { lines, cursor: { row: 1, column }, mode: 'NORMAL', query: '', lastSearch: '', message: '', lastChange: null, anchor: null, register: null, pending: null, history: [], insertion: null };
}

const motions = new Set<Motion>(['h', 'j', 'k', 'l', 'w', 'b', 'e', '0', '$']);

export function editInscription(state: Inscription, key: string): Inscription {
  if (state.file?.closed) return state;
  const file = state.file;
  if (file && file.command !== null) {
    let command = file.command;
    if (key === 'Escape') return { ...state, file: { ...file, command: null } };
    if (key === 'Backspace') command = command.slice(0, -1);
    else if (key.length === 1) command += key;
    else if (key === 'Enter') {
      const write = command === 'w' || command === 'wq';
      const saved = write ? state.lines : file.saved;
      const clean = saved.length === state.lines.length && saved.every((line, i) => line === state.lines[i]);
      const closed = clean && (command === 'q' || command === 'wq');
      const message = closed ? '봉인 기록을 닫았다.' : write ? '봉인을 저장했다.' :
        command === 'q' ? '바뀐 문양을 먼저 저장해.' : '사용 가능한 명령은 :w, :q, :wq야.';
      return { ...state, file: { saved, command: null, closed }, message };
    } else return state;
    return { ...state, file: { ...file, command } };
  }
  if (file && key === ':' && state.mode === 'NORMAL' && !state.pending)
    return { ...state, file: { ...file, command: '' }, message: '' };
  if (state.mode === 'NORMAL' && !state.pending && key === '.') {
    const change = state.lastChange;
    if (!change) return state;
    let next = state;
    for (const commandKey of change.command) next = editInscription(next, commandKey);
    if (next.mode === 'INSERT') {
      for (const typedKey of change.typed ?? []) next = editInscription(next, typedKey);
      next = editInscription(next, 'Escape');
    }
    return next;
  }

  const next = applyKey(state.message ? { ...state, message: '' } : state, key);
  if (state.mode === 'INSERT' && next.mode === 'INSERT' && next.lines !== state.lines && next.insertion) {
    return { ...next, insertion: { ...next.insertion, typed: [...(next.insertion.typed ?? []), key] } };
  }
  return next;
}

function search(state: Inscription, term: string): Inscription {
  const match = findNext(state.lines, state.cursor, term);
  return { ...state, mode: 'NORMAL', query: '', lastSearch: term, cursor: match ?? state.cursor,
    message: match ? '' : term ? `문양에서 ${term}을 찾을 수 없어.` : '먼저 /로 찾을 글자를 입력해.' };
}

function applyKey(state: Inscription, key: string): Inscription {
  const { lines, cursor, history } = state;
  const { row, column } = cursor;
  const index = row - 1;
  const offset = column - 1;
  const line = lines[index];
  const before = { lines, cursor };
  const replace = (...replacement: string[]) => [...lines.slice(0, index), ...replacement, ...lines.slice(index + 1)];

  if (state.mode === 'SEARCH') {
    if (key === 'Escape' || (key === 'Backspace' && !state.query)) return { ...state, mode: 'NORMAL', query: '' };
    if (key === 'Backspace') return { ...state, query: state.query.slice(0, -1) };
    if (key === 'Enter') return search(state, state.query || state.lastSearch);
    return key.length === 1 ? { ...state, query: state.query + key } : state;
  }

  if (state.mode === 'VISUAL' && state.anchor) {
    if (key === 'Escape' || key === 'v') return { ...state, mode: 'NORMAL', anchor: null };
    if (motions.has(key as Motion)) return { ...state, cursor: moveCursor(lines, cursor, key as Motion) };
    if (key !== 'y') return state;
    const [start, end] = comparePosition(cursor, state.anchor) < 0 ? [cursor, state.anchor] : [state.anchor, cursor];
    const register = readCharacters(lines, start.row, start.column - 1, end.row, end.column);
    return { ...state, register, mode: 'NORMAL', anchor: null, cursor: start };
  }

  if (state.mode === 'NORMAL') {
    if (state.pending) {
      const pending = state.pending;
      if (key === 'i' && (pending === 'd' || pending === 'c' || pending === 'y')) return { ...state, pending: `${pending}i` };
      const normal = { ...state, pending: null };
      const cut = cutTarget(lines, cursor, pending, key);
      if (!cut) return normal;
      if (pending.startsWith('y')) return { ...normal, register: cut.register };
      if (pending.startsWith('c')) return { ...normal, ...cut, mode: 'INSERT', insertion: { ...before, command: pending + key } };
      if (cut.lines.length === lines.length && cut.lines.every((line, i) => line === lines[i])) return normal;
      const end = Math.max(1, cut.lines[cut.cursor.row - 1].length);
      return { ...normal, lastChange: { command: pending + key }, register: cut.register, lines: cut.lines, cursor: { row: cut.cursor.row, column: Math.min(cut.cursor.column, end) },
        history: [...history, before] };
    }
    if (key === '/') return { ...state, mode: 'SEARCH', query: '' };
    if (key === 'n') return search(state, state.lastSearch);
    if (key === 'v') return { ...state, mode: 'VISUAL', anchor: cursor };
    if ((key === 'p' || key === 'P') && state.register && (state.register.text || state.register.kind === 'line')) {
      return { ...state, ...putRegister(lines, cursor, state.register, key), lastChange: { command: key }, history: [...history, before] };
    }
    if (key === 'd' || key === 'c' || key === 'y') return { ...state, pending: key };
    if (motions.has(key as Motion)) return { ...state, cursor: moveCursor(lines, cursor, key as Motion) };
    if (key === 'x' && line.length) {
      return { ...state, lastChange: { command: key }, register: { kind: 'character', text: line[offset] }, lines: replace(line.slice(0, offset) + line.slice(column)),
        cursor: { row, column: Math.max(1, Math.min(column, line.length - 1)) }, history: [...history, before] };
    }
    if (key === 'u' && history.length) return { ...state, ...history[history.length - 1], history: history.slice(0, -1) };
    if (key === 'o' || key === 'O') {
      const below = key === 'o';
      return { ...state, lines: below ? replace(line, '') : replace('', line), cursor: { row: below ? row + 1 : row, column: 1 },
        mode: 'INSERT', insertion: { ...before, command: key } };
    }
    if (key === 'i' || key === 'a' || key === 'I' || key === 'A') {
      let at = column;
      if (key === 'a') at = Math.min(column + 1, line.length + 1);
      if (key === 'A') at = line.length + 1;
      if (key === 'I') at = line.length - line.trimStart().length + 1;
      return { ...state, mode: 'INSERT', insertion: { ...before, command: key }, cursor: { row, column: at } };
    }
    return state;
  }

  if (key === 'Escape') {
    const start = state.insertion!;
    const changed = lines.length !== start.lines.length || lines.some((value, i) => value !== start.lines[i]);
    return { ...state, mode: 'NORMAL', insertion: null, cursor: { row, column: Math.max(1, column - 1) },
      lastChange: changed ? { command: start.command, typed: start.typed ?? [] } : state.lastChange,
      history: changed ? [...history, { lines: start.lines, cursor: start.cursor }] : history };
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
