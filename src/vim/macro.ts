import { editInscription, type Inscription } from './inscription.ts';

export interface Macro {
  phase: 'idle' | 'choose-record' | 'recording' | 'choose-play' | 'playing';
  keys: readonly string[];
  index: number;
  replayChangedText: boolean;
}

export function emptyMacro(): Macro {
  return { phase: 'idle', keys: [], index: 0, replayChangedText: false };
}

// Combat arrows are handled by the scene. Only editor input reaches register a.
export function combatKey(state: Inscription, key: string): Inscription {
  if (key.startsWith('Arrow')) return state;
  const macro = state.macro;
  if (!macro) return editInscription(state, key);
  if (macro.phase === 'playing') return state;
  // Ex input after a replay preserves its result while the player saves the seal.
  if (state.file?.closed || (macro.phase === 'idle' && state.file &&
      (state.file.command !== null || (key === ':' && state.mode === 'NORMAL' && !state.pending)))) {
    return editInscription(state, key);
  }
  const normal = state.mode === 'NORMAL' && !state.pending && state.file?.command == null;
  if (macro.phase === 'choose-record' || macro.phase === 'choose-play') {
    if (key === 'a' && macro.phase === 'choose-record') {
      return { ...state, message: '', macro: { ...emptyMacro(), phase: 'recording' } };
    }
    if (key === 'a' && macro.keys.length) {
      return { ...state, message: '', macro: { ...macro, phase: 'playing', index: 0, replayChangedText: false } };
    }
    const message = key === 'Escape' ? '' : key === 'a' ? '슬롯 a가 비어 있어. qa로 먼저 기록해.' : '이번 연속기는 슬롯 a에 담아라.';
    return { ...state, message, macro: { ...macro, phase: 'idle' } };
  }
  if (normal && key === 'q') {
    const phase = macro.phase === 'recording' ? 'idle' : 'choose-record';
    return { ...state, message: '', macro: { ...macro, phase, replayChangedText: false } };
  }
  if (normal && key === '@') {
    if (macro.phase === 'recording') return { ...state, message: 'q로 기록을 마친 뒤 @a로 재생해.' };
    return { ...state, message: '', macro: { ...macro, phase: 'choose-play', replayChangedText: false } };
  }
  const next = editInscription(state, key);
  if (macro.phase === 'recording') return { ...next, macro: { ...macro, keys: [...macro.keys, key] } };
  return macro.replayChangedText ? { ...next, macro: { ...macro, replayChangedText: false } } : next;
}

export function playMacroStep(state: Inscription): Inscription {
  const macro = state.macro;
  if (macro?.phase !== 'playing') return state;
  const key = macro.keys[macro.index];
  const next = editInscription(state, key);
  const blockedMotion = state.mode === 'NORMAL' && !state.pending && ['h', 'j', 'k', 'l'].includes(key) &&
    next.cursor.row === state.cursor.row && next.cursor.column === state.cursor.column;
  const index = macro.index + 1;
  const ended = blockedMotion || !!next.message || index === macro.keys.length;
  return { ...next, macro: { ...macro, phase: ended ? 'idle' : 'playing', index,
    replayChangedText: macro.replayChangedText || next.lines !== state.lines } };
}
