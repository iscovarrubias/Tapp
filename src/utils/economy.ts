/**
 * Monedas Πrfect, tienda, Πrfect Plus y frecuencia de anuncios.
 * Todo es lógica pura (sin React) para poder probarlo.
 */
import { THEMES } from '../styles/themes';
import { daysBetween } from './streak';
import { mergeTotals, normalizeTotals } from './achievements';

export const PRICES = {
  freeze: 120,
  repair: 250,
  extraTimePack: 80,
} as const;

/** Protectores de racha que se pueden tener a la vez. */
export const MAX_FREEZES = 2;
/** Usos de tiempo extra que trae cada paquete. */
export const EXTRA_TIME_PACK = 5;
/** Segundos que suma cada uso de tiempo extra. */
export const EXTRA_SECONDS = 10;
/** Monedas por ver un anuncio opcional y cuántos se pueden ver al día. */
export const REWARDED_AD_COINS = 20;
export const MAX_REWARDED_ADS_PER_DAY = 3;
/** Un anuncio entre partidas como mucho cada 4 partidas y 3 minutos. */
export const INTERSTITIAL_EVERY = 4;
export const INTERSTITIAL_MIN_GAP_MS = 3 * 60 * 1000;
/** Monedas extra por ganar una partida multijugador. */
export const WIN_BONUS = 10;

export type Wallet = {
  coins: number;
  ownedThemes: string[];
  theme: string;
  /** Usos de tiempo extra comprados. */
  extraTime: number;
  /** Fecha (ISO) hasta la que está activo Πrfect Plus. */
  plusUntil: string | null;
  /** Último día (AAAA-MM-DD) en que se reclamó la recompensa diaria. */
  lastDailyReward: string | null;
  rewardedAds: { day: string; count: number };
  /** Partidas terminadas desde el último anuncio entre partidas. */
  gamesSinceAd: number;
  lastAdAt: number;
  /** Último día en que Plus regaló el protector de racha semanal. */
  lastPlusGrant: string | null;
  /** Modo accesible: más tiempo y ejercicios leídos en voz alta. */
  accessibleMode: boolean;
  /** Sonidos suaves y vibración al responder. */
  sound: boolean;
  vibration: boolean;
  /** Modo oscuro: tarjetas oscuras con texto claro, sobre cualquier tema. */
  darkMode: boolean;
};

export const EMPTY_WALLET: Wallet = {
  coins: 0,
  ownedThemes: ['clasico'],
  theme: 'clasico',
  extraTime: 0,
  plusUntil: null,
  lastDailyReward: null,
  rewardedAds: { day: '', count: 0 },
  gamesSinceAd: 0,
  lastAdAt: 0,
  lastPlusGrant: null,
  accessibleMode: false,
  sound: true,
  vibration: true,
  darkMode: false,
};

export function isPlus(wallet: Wallet, now = Date.now()): boolean {
  return !!wallet.plusUntil && new Date(wallet.plusUntil).getTime() > now;
}

/** Monedas que da la recompensa diaria: más racha, más monedas. */
export function dailyRewardAmount(dayStreak: number): number {
  return 10 + 2 * Math.min(dayStreak, 10);
}

export function canClaimDaily(wallet: Wallet, today: string): boolean {
  return wallet.lastDailyReward !== today;
}

export function claimDaily(
  wallet: Wallet,
  today: string,
  dayStreak: number,
  plus: boolean,
): { wallet: Wallet; amount: number } {
  if (!canClaimDaily(wallet, today)) {
    return { wallet, amount: 0 };
  }
  const amount = dailyRewardAmount(dayStreak) * (plus ? 2 : 1);
  return {
    wallet: { ...wallet, coins: wallet.coins + amount, lastDailyReward: today },
    amount,
  };
}

/** Monedas por terminar una partida: una por acierto (el doble con Plus). */
export function gameCoins(
  { score, won = false }: { score: number; won?: boolean },
  plus: boolean,
): number {
  return (Math.max(0, score) + (won ? WIN_BONUS : 0)) * (plus ? 2 : 1);
}

export function rewardedAdsLeft(wallet: Wallet, today: string): number {
  const used = wallet.rewardedAds.day === today ? wallet.rewardedAds.count : 0;
  return Math.max(0, MAX_REWARDED_ADS_PER_DAY - used);
}

export function registerRewardedAd(wallet: Wallet, today: string): Wallet {
  if (rewardedAdsLeft(wallet, today) === 0) {
    return wallet;
  }
  const count = wallet.rewardedAds.day === today ? wallet.rewardedAds.count : 0;
  return {
    ...wallet,
    coins: wallet.coins + REWARDED_AD_COINS,
    rewardedAds: { day: today, count: count + 1 },
  };
}

/** Descuenta monedas; null si no alcanzan. */
export function spend(wallet: Wallet, cost: number): Wallet | null {
  return wallet.coins >= cost
    ? { ...wallet, coins: wallet.coins - cost }
    : null;
}

export function buyTheme(wallet: Wallet, themeId: string): Wallet | null {
  const theme = THEMES.find(t => t.id === themeId);
  if (!theme || wallet.ownedThemes.includes(themeId)) {
    return null;
  }
  const paid = spend(wallet, theme.price);
  return paid && { ...paid, ownedThemes: [...paid.ownedThemes, themeId] };
}

/** Con Plus se pueden usar todos los temas. */
export function canUseTheme(wallet: Wallet, themeId: string, plus: boolean) {
  return plus || wallet.ownedThemes.includes(themeId);
}

/** ¿Toca un anuncio entre partidas? Nunca con Plus. */
export function shouldShowInterstitial(wallet: Wallet, now = Date.now()) {
  return (
    !isPlus(wallet, now) &&
    wallet.gamesSinceAd >= INTERSTITIAL_EVERY &&
    now - wallet.lastAdAt >= INTERSTITIAL_MIN_GAP_MS
  );
}

/** Plus regala un protector de racha cada 7 días (sin pasar del máximo). */
export function plusFreezeDue(wallet: Wallet, today: string, now = Date.now()) {
  return (
    isPlus(wallet, now) &&
    (!wallet.lastPlusGrant || daysBetween(wallet.lastPlusGrant, today) >= 7)
  );
}

export type Progress = {
  stats: import('./streak').DailyStats;
  wallet: Wallet;
  totals?: import('./achievements').Totals;
};

/**
 * Junta el progreso del teléfono con el guardado en la cuenta (otro
 * dispositivo). La racha viene del que jugó más recientemente; las monedas,
 * del que se modificó último; los temas comprados se suman y Plus dura hasta
 * la fecha más lejana.
 */
export function mergeProgress(
  local: Progress,
  localUpdated: number,
  remote: Progress,
  remoteUpdated: number,
): Progress {
  const ls = local.stats;
  const rs = remote.stats;
  const remotePlayedLater =
    (rs.lastPlayed ?? '') > (ls.lastPlayed ?? '') ||
    (rs.lastPlayed === ls.lastPlayed && rs.dayStreak > ls.dayStreak);
  const baseStats = remotePlayedLater ? rs : ls;
  const stats = {
    ...baseStats,
    bestAnswerStreak: Math.max(ls.bestAnswerStreak, rs.bestAnswerStreak),
    longestDayStreak: Math.max(ls.longestDayStreak, rs.longestDayStreak),
  };
  // En empate gana la cuenta: así un dispositivo nuevo recibe lo guardado
  const newer = remoteUpdated >= localUpdated ? remote.wallet : local.wallet;
  const plusDates = [local.wallet.plusUntil, remote.wallet.plusUntil]
    .filter((d): d is string => !!d)
    .sort();
  const wallet = {
    ...newer,
    ownedThemes: Array.from(
      new Set([...local.wallet.ownedThemes, ...remote.wallet.ownedThemes]),
    ),
    plusUntil: plusDates.length ? plusDates[plusDates.length - 1] : null,
  };
  const totals = mergeTotals(
    normalizeTotals(local.totals),
    normalizeTotals(remote.totals),
  );
  return { stats, wallet, totals };
}
