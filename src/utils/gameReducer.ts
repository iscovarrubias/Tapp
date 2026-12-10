import type { Exercise } from './mathUtils';
import { applyKey } from './keyboardInput';

export const MAX_ERRORS = 3;
/** Cuánto se muestra el aviso de acierto o error antes de seguir (ms). */
export const FEEDBACK_DELAY = {
  correct: 700,
  wrong: 1400,
  explain: 3600,
} as const;

export type FeedbackKind = 'correct' | 'wrong' | 'skipped' | 'timeout';
export type LoseReason = 'time' | 'errors';

export type GameState = {
  exercise: Exercise;
  input: string;
  score: number;
  best: number;
  /** Mejor puntaje al empezar la partida (para detectar un récord nuevo). */
  previousBest: number;
  errors: number;
  /** Respuestas correctas seguidas en esta partida. */
  streak: number;
  /** La racha más larga de esta partida. */
  bestStreak: number;
  timeLimit: number;
  timeLeft: number;
  /**
   * ready: esperando a que el jugador empiece (modo por turnos).
   * playing: se puede responder. feedback: se muestra el resultado. over: fin.
   */
  phase: 'ready' | 'playing' | 'feedback' | 'over';
  feedback: FeedbackKind | null;
  /** Aviso suave (p. ej. "Escribe una respuesta"); no cuenta como error. */
  notice: string | null;
  loseReason: LoseReason | null;
  /** Modo práctica: sin reloj y los errores no terminan la partida. */
  practice: boolean;
};

export type GameAction =
  | { type: 'key'; key: string }
  | { type: 'submit' }
  | { type: 'start' }
  | { type: 'skip' }
  | { type: 'tick' }
  | { type: 'addTime'; seconds: number }
  | { type: 'finish' }
  | { type: 'voice'; value: string }
  | { type: 'next'; exercise: Exercise }
  | { type: 'restart'; exercise: Exercise; waitForStart?: boolean };

export function createGame(
  exercise: Exercise,
  timeLimit: number,
  best = 0,
  waitForStart = false,
  practice = false,
): GameState {
  return {
    exercise,
    input: '',
    score: 0,
    best,
    previousBest: best,
    errors: 0,
    streak: 0,
    bestStreak: 0,
    timeLimit,
    timeLeft: timeLimit,
    phase: waitForStart ? 'ready' : 'playing',
    feedback: null,
    notice: null,
    loseReason: null,
    practice,
  };
}

function correct(state: GameState): GameState {
  const score = state.score + 1;
  const streak = state.streak + 1;
  return {
    ...state,
    score,
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    best: Math.max(state.best, score),
    phase: 'feedback',
    feedback: 'correct',
    notice: null,
  };
}

function fail(state: GameState, feedback: FeedbackKind): GameState {
  const errors = feedback === 'timeout' ? state.errors : state.errors + 1;
  let loseReason: LoseReason | null = null;
  if (state.practice) {
    loseReason = null;
  } else if (feedback === 'timeout') {
    loseReason = 'time';
  } else if (errors >= MAX_ERRORS) {
    loseReason = 'errors';
  }
  return {
    ...state,
    errors,
    streak: 0,
    phase: 'feedback',
    feedback,
    notice: null,
    loseReason,
  };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'key': {
      if (state.phase !== 'playing') {
        return state;
      }
      const input = applyKey(state.input, action.key, state.exercise.keyboard);
      const next = { ...state, input, notice: null };
      // Si la respuesta ya es correcta, se acepta sin pulsar "Verificar"
      return input !== '' && state.exercise.check(input) ? correct(next) : next;
    }

    case 'submit': {
      if (state.phase !== 'playing') {
        return state;
      }
      if (state.input.trim() === '' || state.input === '-') {
        return { ...state, notice: 'Escribe una respuesta' };
      }
      return state.exercise.check(state.input)
        ? correct(state)
        : fail(state, 'wrong');
    }

    case 'start':
      return state.phase === 'ready' ? { ...state, phase: 'playing' } : state;

    case 'skip':
      return state.phase === 'playing' ? fail(state, 'skipped') : state;

    case 'tick': {
      if (state.phase !== 'playing' || state.practice) {
        return state;
      }
      const timeLeft = state.timeLeft - 1;
      return timeLeft <= 0
        ? fail({ ...state, timeLeft: 0 }, 'timeout')
        : { ...state, timeLeft };
    }

    case 'voice': {
      // Respuesta dicha con el micrófono: se escribe y se verifica
      if (state.phase !== 'playing') {
        return state;
      }
      const next = { ...state, input: action.value, notice: null };
      if (!action.value) {
        return { ...next, notice: 'No se entendió, inténtalo de nuevo' };
      }
      return state.exercise.check(action.value)
        ? correct(next)
        : fail(next, 'wrong');
    }

    case 'finish':
      // Termina la práctica cuando el jugador quiere
      return state.phase === 'over' ? state : { ...state, phase: 'over' };

    case 'addTime':
      return state.phase === 'playing'
        ? { ...state, timeLeft: state.timeLeft + action.seconds }
        : state;

    case 'next': {
      if (state.phase !== 'feedback') {
        return state;
      }
      if (state.loseReason) {
        return { ...state, phase: 'over' };
      }
      return {
        ...state,
        exercise: action.exercise,
        input: '',
        timeLeft: state.timeLimit,
        phase: 'playing',
        feedback: null,
        notice: null,
      };
    }

    case 'restart':
      return createGame(
        action.exercise,
        state.timeLimit,
        state.best,
        action.waitForStart,
        state.practice,
      );
  }
}
