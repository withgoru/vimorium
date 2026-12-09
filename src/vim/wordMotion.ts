export type WordMotion = 'w' | 'b' | 'e';

/**
 * Return the one-based character column for a Normal-mode motion in a
 * single-line ASCII inscription. An empty line has one cursor position.
 */
export function moveWord(line: string, column: number, motion: WordMotion): number {
  const lastColumn = Math.max(1, line.length);
  let previousStart = 1;

  // Vim's lowercase word motions treat consecutive punctuation as its own word.
  for (const word of line.matchAll(/[A-Za-z0-9_]+|[^A-Za-z0-9_ \t]+/g)) {
    const start = word.index + 1;
    if (motion === 'b') {
      if (start >= column) break;
      previousStart = start;
    } else {
      const target = motion === 'w' ? start : start + word[0].length - 1;
      if (target > column) return target;
    }
  }

  return motion === 'b' ? previousStart : lastColumn;
}
