import {
  EMPTY_STATS,
  currentDayStreak,
  daysBetween,
  nextRank,
  rankFor,
  recordGame,
} from '../src/utils/streak';
import { createGame, gameReducer } from '../src/utils/gameReducer';
import type { Exercise } from '../src/utils/mathUtils';

describe('racha diaria', () => {
  it('cuenta días entre fechas, también al cambiar de mes y año', () => {
    expect(daysBetween('2026-01-31', '2026-02-01')).toBe(1);
    expect(daysBetween('2025-12-31', '2026-01-01')).toBe(1);
    expect(daysBetween('2026-03-01', '2026-03-01')).toBe(0);
  });

  it('sube un día por día jugado y se corta si se salta un día', () => {
    let s = recordGame(EMPTY_STATS, { score: 3, bestStreak: 2 }, '2026-05-01');
    expect(s.dayStreak).toBe(1);
    // Otra partida el mismo día no suma
    s = recordGame(s, { score: 5, bestStreak: 4 }, '2026-05-01');
    expect(s.dayStreak).toBe(1);
    expect(s.bestAnswerStreak).toBe(4);
    s = recordGame(s, { score: 1, bestStreak: 1 }, '2026-05-02');
    expect(s.dayStreak).toBe(2);
    expect(currentDayStreak(s, '2026-05-03')).toBe(2);
    expect(currentDayStreak(s, '2026-05-04')).toBe(0);
    s = recordGame(s, { score: 1, bestStreak: 1 }, '2026-05-05');
    expect(s.dayStreak).toBe(1);
    expect(s.longestDayStreak).toBe(2);
  });

  it('no cuenta partidas sin ningún acierto', () => {
    const s = recordGame(
      EMPTY_STATS,
      { score: 0, bestStreak: 0 },
      '2026-05-01',
    );
    expect(s.dayStreak).toBe(0);
    expect(s.lastPlayed).toBeNull();
  });

  it('asigna rangos según los días de racha', () => {
    expect(rankFor(0).name).toBe('Novato');
    expect(rankFor(2).name).toBe('Bronce');
    expect(rankFor(3).name).toBe('Plata');
    expect(rankFor(7).name).toBe('Oro');
    expect(rankFor(14).name).toBe('Diamante');
    expect(rankFor(100).name).toBe('Leyenda');
    expect(nextRank(5)).toEqual({ rank: rankFor(7), missing: 2 });
    expect(nextRank(30)).toBeNull();
  });
});

describe('racha de respuestas en la partida', () => {
  const exercise: Exercise = {
    rama: 'Aritmética',
    caption: '',
    prompt: '1 + 1',
    answerText: '2',
    keyboard: 'numeric',
    check: v => v === '2',
    explanation: '',
  };

  it('sube con cada acierto y vuelve a 0 con un error', () => {
    let s = createGame(exercise, 10);
    for (let i = 0; i < 3; i++) {
      s = gameReducer(s, { type: 'key', key: '2' });
      s = gameReducer(s, { type: 'next', exercise });
    }
    expect(s.streak).toBe(3);
    s = gameReducer(s, { type: 'skip' });
    expect(s.streak).toBe(0);
    expect(s.bestStreak).toBe(3);
  });
});
