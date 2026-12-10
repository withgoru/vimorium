export const chapters = [1, 2, 3, 4, 5, 6] as const;
export type Chapter = typeof chapters[number];
export interface Progress { cleared: number; checkpoint: number }
export const progressKey = 'vimorium.campaign.v1';

export function readProgress(): Progress {
  try {
    const saved = JSON.parse(localStorage.getItem(progressKey) ?? 'null');
    if (saved && Number.isInteger(saved.cleared) && saved.cleared >= 0 && saved.cleared <= chapters.length &&
        Number.isSafeInteger(saved.checkpoint) && saved.checkpoint >= 0) return saved;
  } catch { /* A private or embedded browser can fall back to session-only progress. */ }
  return { cleared: 0, checkpoint: 0 };
}

export function furthest(progress: Progress): Chapter {
  return chapters[Math.min(progress.cleared, chapters.length - 1)];
}

export function later(a: Progress, b: Progress): Progress {
  if (a.cleared !== b.cleared) return a.cleared > b.cleared ? a : b;
  return a.checkpoint >= b.checkpoint ? a : b;
}
