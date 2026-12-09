export type WordMotion = 'w' | 'b' | 'e';
export type Motion = WordMotion | 'h' | 'j' | 'k' | 'l' | '0' | '$';

export interface Cursor {
  row: number;
  column: number;
  // Vim remembers the desired screen column across short lines; $ sticks to EOL.
  desired?: number;
}

function screenColumn(line: string, column: number): number {
  let screen = 0;
  for (let i = 0; i < column && i < line.length; i++) {
    screen += line[i] === '\t' ? 8 - screen % 8 : 1;
  }
  return Math.max(1, screen);
}

function characterColumn(line: string, desired: number): number {
  let screen = 1;
  for (let i = 0; i < line.length; i++) {
    screen += line[i] === '\t' ? 8 - (screen - 1) % 8 : 1;
    if (screen > desired) return i + 1;
  }
  return Math.max(1, line.length);
}

// Normal-mode small words on the ASCII inscriptions used in training.
function wordDestination(lines: readonly string[], cursor: Cursor, key: WordMotion): Cursor {
  let previous = { row: 1, column: 1 };
  for (let index = 0; index < lines.length; index++) {
    const row = index + 1;
    // w and b also stop on an empty line; e searches for a word end.
    const pattern = key === 'e' ? /[A-Za-z0-9_]+|[^A-Za-z0-9_ \t]+/g : /^$|[A-Za-z0-9_]+|[^A-Za-z0-9_ \t]+/g;
    for (const word of lines[index].matchAll(pattern)) {
      const column = word.index + (key === 'e' ? word[0].length : 1);
      const distance = row === cursor.row ? column - cursor.column : row - cursor.row;
      if (key === 'b') {
        if (distance >= 0) return previous;
        previous = { row, column };
      } else if (distance > 0) {
        return { row, column };
      }
    }
  }
  return key === 'b' ? previous : { row: lines.length, column: Math.max(1, lines[lines.length - 1].length) };
}

export function moveCursor(lines: readonly string[], cursor: Cursor, key: Motion): Cursor {
  const { row, column } = cursor;
  const line = lines[row - 1];
  const end = Math.max(1, line.length);
  switch (key) {
    case 'h': return column === 1 ? cursor : { row, column: column - 1 };
    case 'l': return column === end ? cursor : { row, column: column + 1 };
    case '0': return { row, column: 1 };
    case '$': return { row, column: end, desired: Infinity };
    case 'j':
    case 'k': {
      const nextRow = row + (key === 'j' ? 1 : -1);
      if (nextRow < 1 || nextRow > lines.length) return cursor;
      const desired = cursor.desired ?? screenColumn(line, column);
      return { row: nextRow, column: characterColumn(lines[nextRow - 1], desired), desired };
    }
    default: return wordDestination(lines, cursor, key);
  }
}

export function moveWord(line: string, column: number, key: WordMotion): number {
  return moveCursor([line], { row: 1, column }, key).column;
}
