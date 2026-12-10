/**
 * Estadísticas personales (por rama) y logros.
 *
 * Los logros no se guardan aparte: se calculan a partir de la racha y de
 * estos totales, así nunca quedan desincronizados.
 */
import { RAMAS, type Rama } from './mathUtils';
import type { DailyStats } from './streak';

export type RamaTotals = { ok: number; total: number };

export type Totals = {
  /** Partidas terminadas (sin contar práctica). */
  games: number;
  /** Desafíos diarios jugados. */
  challenges: number;
  /** Mejor puntaje en una partida individual. */
  bestScore: number;
  ramas: Record<Rama, RamaTotals>;
  /** Último desafío diario jugado (solo cuenta el primer intento). */
  lastChallenge: { day: string; score: number } | null;
};

export const EMPTY_TOTALS: Totals = {
  games: 0,
  challenges: 0,
  bestScore: 0,
  ramas: Object.fromEntries(RAMAS.map(r => [r, { ok: 0, total: 0 }])) as Record<
    Rama,
    RamaTotals
  >,
  lastChallenge: null,
};

/** Completa un objeto guardado (o de otra versión) con los campos que falten. */
export function normalizeTotals(raw: Partial<Totals> | null | undefined) {
  const ramas = { ...EMPTY_TOTALS.ramas };
  for (const r of RAMAS) {
    const saved = raw?.ramas?.[r];
    if (saved) {
      ramas[r] = { ok: Number(saved.ok) || 0, total: Number(saved.total) || 0 };
    }
  }
  return {
    games: Number(raw?.games) || 0,
    challenges: Number(raw?.challenges) || 0,
    bestScore: Number(raw?.bestScore) || 0,
    ramas,
    lastChallenge: raw?.lastChallenge?.day ? raw.lastChallenge : null,
  };
}

export function addAnswer(totals: Totals, rama: Rama, ok: boolean): Totals {
  const prev = totals.ramas[rama] ?? { ok: 0, total: 0 };
  return {
    ...totals,
    ramas: {
      ...totals.ramas,
      [rama]: { ok: prev.ok + (ok ? 1 : 0), total: prev.total + 1 },
    },
  };
}

/** Junta los totales de dos dispositivos: se queda con lo mayor de cada uno. */
export function mergeTotals(a: Totals, b: Totals): Totals {
  const ramas = { ...a.ramas };
  for (const r of RAMAS) {
    const x = a.ramas[r];
    const y = b.ramas[r];
    ramas[r] = y.total > x.total ? y : x;
  }
  return {
    games: Math.max(a.games, b.games),
    challenges: Math.max(a.challenges, b.challenges),
    bestScore: Math.max(a.bestScore, b.bestScore),
    ramas,
    lastChallenge:
      (b.lastChallenge?.day ?? '') > (a.lastChallenge?.day ?? '')
        ? b.lastChallenge
        : a.lastChallenge,
  };
}

export const totalCorrect = (t: Totals) =>
  RAMAS.reduce((sum, r) => sum + t.ramas[r].ok, 0);

/** Porcentaje de aciertos (0 a 100), o null si aún no hay respuestas. */
export const accuracy = ({ ok, total }: RamaTotals) =>
  total > 0 ? Math.round((ok / total) * 100) : null;

export type Achievement = {
  id: string;
  /** Texto corto que se dibuja dentro de la insignia. */
  mark: string;
  title: string;
  description: string;
  done: (stats: DailyStats, totals: Totals) => boolean;
};

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'primera',
    mark: '1',
    title: 'Primer paso',
    description: 'Termina tu primera partida',
    done: (_, t) => t.games >= 1,
  },
  {
    id: 'racha3',
    mark: '3',
    title: 'Constancia',
    description: 'Juega 3 días seguidos',
    done: s => s.longestDayStreak >= 3,
  },
  {
    id: 'racha7',
    mark: '7',
    title: 'Una semana',
    description: 'Juega 7 días seguidos',
    done: s => s.longestDayStreak >= 7,
  },
  {
    id: 'racha30',
    mark: '30',
    title: 'Imparable',
    description: 'Juega 30 días seguidos',
    done: s => s.longestDayStreak >= 30,
  },
  {
    id: 'seguidas10',
    mark: '10',
    title: 'En llamas',
    description: 'Responde 10 bien seguidas',
    done: s => s.bestAnswerStreak >= 10,
  },
  {
    id: 'seguidas25',
    mark: '25',
    title: 'Mente rápida',
    description: 'Responde 25 bien seguidas',
    done: s => s.bestAnswerStreak >= 25,
  },
  {
    id: 'correctas100',
    mark: '100',
    title: 'Cien aciertos',
    description: 'Suma 100 respuestas correctas',
    done: (_, t) => totalCorrect(t) >= 100,
  },
  {
    id: 'correctas1000',
    mark: '1k',
    title: 'Mil aciertos',
    description: 'Suma 1000 respuestas correctas',
    done: (_, t) => totalCorrect(t) >= 1000,
  },
  {
    id: 'explorador',
    mark: '5',
    title: 'Explorador',
    description: 'Acierta en las 5 ramas',
    done: (_, t) => RAMAS.every(r => t.ramas[r].ok > 0),
  },
  {
    id: 'maestro',
    mark: 'M',
    title: 'Maestría',
    description: '50 aciertos en una rama con 90 % o más',
    done: (_, t) =>
      RAMAS.some(r => t.ramas[r].ok >= 50 && (accuracy(t.ramas[r]) ?? 0) >= 90),
  },
  {
    id: 'desafio',
    mark: 'D',
    title: 'Retador',
    description: 'Juega un desafío diario',
    done: (_, t) => t.challenges >= 1,
  },
  {
    id: 'desafio7',
    mark: '7D',
    title: 'Retador fiel',
    description: 'Juega 7 desafíos diarios',
    done: (_, t) => t.challenges >= 7,
  },
];

export function unlockedIds(stats: DailyStats, totals: Totals): string[] {
  return ACHIEVEMENTS.filter(a => a.done(stats, totals)).map(a => a.id);
}

/** Logros que se ganaron entre dos momentos. */
export function newlyUnlocked(
  before: string[],
  stats: DailyStats,
  totals: Totals,
): Achievement[] {
  return ACHIEVEMENTS.filter(
    a => !before.includes(a.id) && a.done(stats, totals),
  );
}

/** Semilla del desafío del día: la misma para todos los jugadores. */
export function challengeSeed(day: string): number {
  let h = 2166136261;
  for (const ch of `pirfect-${day}`) {
    // eslint-disable-next-line no-bitwise
    h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  }
  return h;
}
