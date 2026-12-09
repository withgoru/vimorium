import { moveCursor, type Cursor } from './wordMotion.ts';

import { readCharacters, type Register } from './register.ts';

export type PendingOperator = 'd' | 'c' | 'di' | 'ci' | 'y' | 'yi';

interface Cut {
  register: Register;
  lines: string[];
  // Insertion point, also used to place the Normal cursor after a deletion.
  cursor: Cursor;
}

function insideQuotes(line: string, at: number): [number, number] | undefined {
  let opening = -1;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '\\') { i++; continue; }
    if (line[i] !== '"') continue;
    if (opening < 0) opening = i;
    else {
      if (i >= at) return [opening + 1, i];
      opening = -1;
    }
  }
}

function insideWord(line: string, at: number): [number, number] | undefined {
  for (const word of line.matchAll(/\w+|\s+|[^\w\s]+/g)) {
    const end = word.index + word[0].length;
    if (at < end) return [word.index, end];
  }
}

export function cutTarget(lines: readonly string[], cursor: Cursor, pending: PendingOperator, key: string): Cut | undefined {
  const { row, column } = cursor;
  const at = column - 1;
  const line = lines[row - 1];
  const change = pending[0] === 'c';
  let first = row, last = row, from = at, to = at;
  if (pending.length === 2) {
    const range = key === 'w' ? insideWord(line, at) : key === '"' ? insideQuotes(line, at) : undefined;
    if (!range) return;
    [from, to] = range;
  } else if (key === pending || key === 'j' || key === 'k') {
    if (key === 'j') last++;
    if (key === 'k') first--;
    if (first < 1 || last > lines.length) return;
    const kept = [...lines.slice(0, first - 1), ...(change ? [''] : []), ...lines.slice(last)];
    if (!kept.length) kept.push('');
    const dest = Math.min(first, kept.length);
    return { register: { kind: 'line', text: lines.slice(first - 1, last).join('\n') }, lines: kept, cursor: { row: dest, column: Math.max(0, kept[dest - 1].search(/\S/)) + 1 } };
  } else if (key === 'w') {
    // cw on a word changes its remaining characters, preserving following spaces.
    const word = insideWord(line, at);
    to = word ? word[1] : at;
    if (!change) {
      while (to < line.length && /\s/.test(line[to])) to++;
    }
  } else if (key === 'e') {
    const end = moveCursor(lines, cursor, 'e');
    last = end.row;
    to = Math.min(lines[last - 1].length, end.column);
  } else if (key === 'b') {
    const start = moveCursor(lines, cursor, 'b');
    first = start.row;
    from = start.column - 1;
  } else if (key === '$') to = line.length;
  else if (key === '0') from = 0;
  else if (key === 'h') from = Math.max(0, at - 1);
  else if (key === 'l') to = Math.min(line.length, at + 1);
  else return;

  const joined = lines[first - 1].slice(0, from) + lines[last - 1].slice(to);
  return { register: readCharacters(lines, first, from, last, to), lines: [...lines.slice(0, first - 1), joined, ...lines.slice(last)],
    cursor: { row: first, column: from + 1 } };
}
