import { comparePosition } from './register.ts';
import type { Cursor } from './wordMotion.ts';

// Chapter inscriptions use literal, case-sensitive search terms.
export function findNext(lines: readonly string[], cursor: Cursor, term: string): Cursor | undefined {
  if (!term) return;
  let first: Cursor | undefined;
  for (let row = 1; row <= lines.length; row++) {
    const line = lines[row - 1];
    for (let at = line.indexOf(term); at >= 0; at = line.indexOf(term, at + 1)) {
      const match = { row, column: at + 1 };
      first ??= match;
      if (comparePosition(match, cursor) > 0) return match;
    }
  }
  return first;
}
