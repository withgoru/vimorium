import type { Cursor } from './wordMotion.ts';

export interface Register {
  kind: 'character' | 'line';
  text: string;
}

export function comparePosition(a: Cursor, b: Cursor): number {
  return a.row - b.row || a.column - b.column;
}

// Rows are one-based. The start and end columns are zero-based slice offsets.
export function readCharacters(lines: readonly string[], first: number, from: number, last: number, to: number): Register {
  const parts = lines.slice(first - 1, last);
  parts[parts.length - 1] = parts[parts.length - 1].slice(0, to);
  parts[0] = parts[0].slice(from);
  return { kind: 'character', text: parts.join('\n') };
}

export function putAfter(lines: readonly string[], cursor: Cursor, register: Register) {
  const index = cursor.row - 1;
  const parts = register.text.split('\n');
  if (register.kind === 'line') {
    return { lines: [...lines.slice(0, index + 1), ...parts, ...lines.slice(index + 1)],
      cursor: { row: cursor.row + 1, column: Math.max(0, parts[0].search(/\S/)) + 1 } };
  }
  const line = lines[index];
  const offset = Math.min(line.length, cursor.column);
  // A multiline characterwise put leaves the cursor on its first inserted character.
  const column = offset + (parts.length === 1 ? parts[0].length : 1);
  parts[0] = line.slice(0, offset) + parts[0];
  parts[parts.length - 1] += line.slice(offset);
  return { lines: [...lines.slice(0, index), ...parts, ...lines.slice(index + 1)],
    cursor: { row: cursor.row, column: Math.max(1, Math.min(column, parts[0].length)) } };
}
