import type { Repair } from './repairEncounters.ts';
import { openInscription } from './vim/inscription.ts';

export type OpenLineTrial = 'first-day' | 'next-day';

export const followupRepairs: Repair[] = [
  { prompt: '고사리 fern 바로 아래에 moss를 심어라',
    hint: '검 끝이 놓인 fern 아래에 새 줄을 열고 moss를 새겨.',
    openLinePractice: 'challenge',
    start: { ...openInscription(['oak', 'fern', 'reed', 'ash']), cursor: { row: 2, column: 3 } },
    goal: ['oak', 'fern', 'moss', 'reed', 'ash'], guide: ['o', ...'moss', 'Escape'] },
  { prompt: '종 bell 바로 위에 noon을 새겨라',
    hint: '검 끝이 놓인 bell 위에 빈 줄을 열고 noon을 새겨.',
    openLinePractice: 'challenge',
    start: { ...openInscription(['dawn', 'mist', 'bell', 'dusk']), cursor: { row: 3, column: 2 } },
    goal: ['dawn', 'mist', 'noon', 'bell', 'dusk'], guide: ['O', ...'noon', 'Escape'] },
];
