import {
  ACHIEVEMENTS,
  EMPTY_TOTALS,
  addAnswer,
  challengeSeed,
  mergeTotals,
  newlyUnlocked,
  normalizeTotals,
} from '../src/utils/achievements';
import { createGame, gameReducer } from '../src/utils/gameReducer';
import {
  RAMAS,
  exactTrigValue,
  generateExercise,
  type Exercise,
} from '../src/utils/mathUtils';
import { EMPTY_STATS } from '../src/utils/streak';
import { setLanguage, tr } from '../src/i18n';

const fixed: Exercise = {
  rama: 'Aritmética',
  caption: '',
  prompt: '1 + 1',
  answerText: '2',
  keyboard: 'numeric',
  check: v => v === '2',
  explanation: 'Suma 1 y 1: da 2',
};

describe('modo práctica', () => {
  it('no tiene reloj y los errores no terminan la partida', () => {
    let s = createGame(fixed, 10, 0, false, true);
    s = gameReducer(s, { type: 'tick' });
    expect(s.timeLeft).toBe(10);
    for (let i = 0; i < 5; i++) {
      s = gameReducer(s, { type: 'skip' });
      expect(s.loseReason).toBeNull();
      s = gameReducer(s, { type: 'next', exercise: fixed });
      expect(s.phase).toBe('playing');
    }
    s = gameReducer(s, { type: 'finish' });
    expect(s.phase).toBe('over');
  });

  it('avisa cuando el micrófono no entendió', () => {
    const s = gameReducer(createGame(fixed, 10), { type: 'voice', value: '' });
    expect(s.notice).toBe('No se entendió, inténtalo de nuevo');
    expect(s.errors).toBe(0);
  });
});

describe('explicaciones', () => {
  it('todas las ramas traen explicación', () => {
    for (const rama of RAMAS) {
      for (let i = 0; i < 30; i++) {
        const e = generateExercise([rama]);
        expect(e.explanation.length).toBeGreaterThan(5);
        expect(e.explanation).toContain(
          e.answerText.replace('-', '−').replace(/^−?/, ''),
        );
      }
    }
  });

  it('valores exactos de ángulos notables', () => {
    expect(exactTrigValue(Math.sqrt(3) / 2)).toBe('√3/2');
    expect(exactTrigValue(-0.5)).toBe('−1/2');
    expect(exactTrigValue(1)).toBe('1');
  });

  it('se traducen al inglés', () => {
    setLanguage('en');
    expect(tr('Suma 3 y 4: da 7')).toBe('Add 3 and 4: you get 7');
    expect(tr('Es un ángulo notable: sen(30°) = 1/2, que es 0.5')).toBe(
      'It is a special angle: sin(30°) = 1/2, which is 0.5',
    );
    setLanguage('es');
  });
});

describe('logros y estadísticas', () => {
  it('suma respuestas por rama y desbloquea logros', () => {
    let t = EMPTY_TOTALS;
    for (const rama of RAMAS) {
      t = addAnswer(t, rama, true);
    }
    t = { ...t, games: 1 };
    const fresh = newlyUnlocked([], EMPTY_STATS, t).map(a => a.id);
    expect(fresh).toEqual(['primera', 'explorador']);
    expect(ACHIEVEMENTS.length).toBe(12);
  });

  it('junta totales de dos dispositivos sin perder nada', () => {
    const a = { ...addAnswer(EMPTY_TOTALS, 'Álgebra', true), games: 3 };
    const b = {
      ...EMPTY_TOTALS,
      challenges: 2,
      lastChallenge: { day: '2026-12-10', score: 9 },
    };
    const m = mergeTotals(a, b);
    expect(m.games).toBe(3);
    expect(m.challenges).toBe(2);
    expect(m.ramas['Álgebra'].ok).toBe(1);
    expect(m.lastChallenge?.score).toBe(9);
    expect(normalizeTotals(null)).toEqual(EMPTY_TOTALS);
  });

  it('el desafío del día es igual para todos', () => {
    expect(challengeSeed('2026-12-10')).toBe(challengeSeed('2026-12-10'));
    expect(challengeSeed('2026-12-10')).not.toBe(challengeSeed('2026-12-11'));
  });
});
