import { rankColors } from '../styles/theme';

/**
 * Racha diaria (días seguidos jugando) y rangos que se ganan con ella.
 */

export type DailyStats = {
  /** Días seguidos jugando hasta `lastPlayed`. */
  dayStreak: number;
  /** Último día en que se jugó, en formato AAAA-MM-DD (hora local). */
  lastPlayed: string | null;
  /** La racha diaria más larga que se ha tenido. */
  longestDayStreak: number;
  /** Mejor racha de respuestas correctas seguidas en una partida. */
  bestAnswerStreak: number;
  /** Protectores de racha: cada uno cubre un día sin jugar. */
  freezes: number;
  /** Racha que se perdió hace poco (se puede recuperar en la tienda). */
  lostStreak: { days: number; on: string } | null;
};

export const EMPTY_STATS: DailyStats = {
  dayStreak: 0,
  lastPlayed: null,
  longestDayStreak: 0,
  bestAnswerStreak: 0,
  freezes: 0,
  lostStreak: null,
};

/** Días que hay para recuperar una racha perdida. */
export const REPAIR_WINDOW_DAYS = 3;

/** Suma (o resta) días a una fecha AAAA-MM-DD. */
export function addDays(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + days));
}

/**
 * Revisa la racha al abrir la app: si faltaron días y hay protectores
 * suficientes, los gasta y la racha sigue; si no, la racha se pierde (y
 * queda guardada unos días por si se quiere recuperar).
 */
export function normalizeStats(
  stats: DailyStats,
  today = dayKey(),
): { stats: DailyStats; usedFreezes: number } {
  let next = stats;
  if (
    next.lostStreak &&
    daysBetween(next.lostStreak.on, today) > REPAIR_WINDOW_DAYS
  ) {
    next = { ...next, lostStreak: null };
  }
  if (!next.lastPlayed || next.dayStreak === 0) {
    return { stats: next, usedFreezes: 0 };
  }
  const missed = daysBetween(next.lastPlayed, today) - 1;
  if (missed <= 0) {
    return { stats: next, usedFreezes: 0 };
  }
  if (next.freezes >= missed) {
    return {
      stats: {
        ...next,
        freezes: next.freezes - missed,
        lastPlayed: addDays(today, -1),
      },
      usedFreezes: missed,
    };
  }
  return {
    stats: {
      ...next,
      dayStreak: 0,
      lostStreak: { days: next.dayStreak, on: today },
    },
    usedFreezes: 0,
  };
}

/** Recupera la racha perdida (se compra en la tienda). */
export function repairStreak(
  stats: DailyStats,
  today = dayKey(),
): DailyStats | null {
  const lost = stats.lostStreak;
  if (!lost || daysBetween(lost.on, today) > REPAIR_WINDOW_DAYS) {
    return null;
  }
  const playedToday = stats.lastPlayed === today && stats.dayStreak > 0;
  const dayStreak = lost.days + (playedToday ? stats.dayStreak : 0);
  return {
    ...stats,
    dayStreak,
    lastPlayed: playedToday ? today : addDays(today, -1),
    longestDayStreak: Math.max(stats.longestDayStreak, dayStreak),
    lostStreak: null,
  };
}

/** Día local en formato AAAA-MM-DD. */
export function dayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Días completos entre dos fechas AAAA-MM-DD (b - a). */
export function daysBetween(a: string, b: string): number {
  const toUtc = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(b) - toUtc(a)) / 86400000);
}

/** Racha diaria vigente: si pasó más de un día sin jugar, vuelve a 0. */
export function currentDayStreak(stats: DailyStats, today = dayKey()): number {
  if (!stats.lastPlayed) {
    return 0;
  }
  const gap = daysBetween(stats.lastPlayed, today);
  return gap <= 1 && gap >= 0 ? stats.dayStreak : 0;
}

/** true si todavía no se ha jugado hoy (la racha está en riesgo). */
export function pendingToday(stats: DailyStats, today = dayKey()): boolean {
  return stats.lastPlayed !== today;
}

/**
 * Registra una partida terminada. La racha diaria solo avanza si se
 * respondió bien al menos una vez.
 */
export function recordGame(
  stats: DailyStats,
  { score, bestStreak }: { score: number; bestStreak: number },
  today = dayKey(),
): DailyStats {
  const bestAnswerStreak = Math.max(stats.bestAnswerStreak, bestStreak);
  if (score < 1 || stats.lastPlayed === today) {
    return { ...stats, bestAnswerStreak };
  }
  const continues =
    stats.lastPlayed !== null && daysBetween(stats.lastPlayed, today) === 1;
  const dayStreak = continues ? stats.dayStreak + 1 : 1;
  return {
    ...stats,
    dayStreak,
    lastPlayed: today,
    longestDayStreak: Math.max(stats.longestDayStreak, dayStreak),
    bestAnswerStreak,
  };
}

export type Rank = {
  name: string;
  /** Días de racha desde los que se tiene este rango. */
  min: number;
  color: string;
};

export const RANKS: readonly Rank[] = [
  { name: 'Novato', min: 0, color: rankColors.novato },
  { name: 'Bronce', min: 1, color: rankColors.bronce },
  { name: 'Plata', min: 3, color: rankColors.plata },
  { name: 'Oro', min: 7, color: rankColors.oro },
  { name: 'Diamante', min: 14, color: rankColors.diamante },
  { name: 'Leyenda', min: 30, color: rankColors.leyenda },
];

export function rankFor(days: number): Rank {
  let rank = RANKS[0];
  for (const r of RANKS) {
    if (days >= r.min) {
      rank = r;
    }
  }
  return rank;
}

/** Siguiente rango y cuántos días faltan (null si ya es el máximo). */
export function nextRank(days: number): { rank: Rank; missing: number } | null {
  const next = RANKS.find(r => r.min > days);
  return next ? { rank: next, missing: next.min - days } : null;
}
