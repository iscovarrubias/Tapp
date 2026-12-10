import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AccessibilityInfo, AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  EMPTY_STATS,
  currentDayStreak,
  dayKey,
  normalizeStats,
  recordGame as applyGame,
  repairStreak,
  type DailyStats,
} from '../utils/streak';
import {
  EMPTY_WALLET,
  EXTRA_TIME_PACK,
  MAX_FREEZES,
  PRICES,
  buyTheme as applyBuyTheme,
  canClaimDaily,
  canUseTheme,
  claimDaily as applyClaimDaily,
  gameCoins,
  isPlus,
  plusFreezeDue,
  registerRewardedAd,
  rewardedAdsLeft,
  mergeProgress,
  shouldShowInterstitial,
  spend,
  type Progress,
  type Wallet,
} from '../utils/economy';
import { themeById, withDarkMode, type AppTheme } from '../styles/themes';
import {
  EMPTY_TOTALS,
  addAnswer,
  normalizeTotals,
  type Totals,
} from '../utils/achievements';
import type { Rama } from '../utils/mathUtils';
import { configureFeedback } from '../feedback/feedback';

const STATS_KEY = 'tapp.stats';
const WALLET_KEY = 'tapp.wallet';
const UPDATED_KEY = 'tapp.updated';
const TOTALS_KEY = 'tapp.totals';

export type ShopItem = 'freeze' | 'repair' | 'extraTime';

type StatsState = {
  stats: DailyStats;
  wallet: Wallet;
  /** Racha diaria vigente (0 si se cortó). */
  dayStreak: number;
  /** true si hoy ya se jugó. */
  playedToday: boolean;
  plus: boolean;
  theme: AppTheme;
  /** Modo accesible activado a mano o porque hay lector de pantalla. */
  accessibleMode: boolean;
  screenReader: boolean;
  setAccessibleMode: (on: boolean) => void;
  /** Protectores que se gastaron al abrir la app (para avisar). */
  usedFreezes: number;
  dailyAvailable: boolean;
  rewardedLeft: number;
  /** Estadísticas por rama, partidas y desafíos (para logros). */
  totals: Totals;
  /** Suma una respuesta a las estadísticas de su rama. */
  recordAnswer: (rama: Rama, ok: boolean) => void;
  /** Registra una partida terminada y devuelve las monedas ganadas. */
  recordGame: (game: {
    score: number;
    bestStreak: number;
    won?: boolean;
    /** Cuenta para la frecuencia de anuncios (partidas sin conexión). */
    countsForAds?: boolean;
    /** Práctica sin reloj: mantiene la racha diaria pero no da monedas. */
    practice?: boolean;
    /** Desafío diario del día indicado (AAAA-MM-DD). */
    challengeDay?: string;
    /** Partida individual con reloj: cuenta para el mejor puntaje. */
    solo?: boolean;
  }) => number;
  /** Cambia un ajuste (sonido, vibración, modo accesible). */
  setSetting: (
    key: 'sound' | 'vibration' | 'accessibleMode' | 'darkMode',
    on: boolean,
  ) => void;
  claimDaily: () => number;
  rewardAd: () => void;
  /** Devuelve un mensaje de error, o null si la compra salió bien. */
  buy: (item: ShopItem) => string | null;
  buyTheme: (id: string) => string | null;
  setTheme: (id: string) => void;
  /** Gasta un uso de tiempo extra. */
  consumeExtraTime: () => boolean;
  wantsInterstitial: () => boolean;
  markInterstitial: () => void;
  activatePlus: (days: number) => void;
  cancelPlus: () => void;
  dismissFreezeNotice: () => void;
  /** Progreso actual y cuándo cambió (para sincronizar con la cuenta). */
  snapshot: () => Progress & { updated: number };
  /** Junta el progreso guardado en la cuenta con el del teléfono. */
  applyRemote: (remote: Progress, updated: number) => void;
};

const StatsContext = createContext<StatsState | null>(null);

export function useStats(): StatsState {
  const value = useContext(StatsContext);
  if (!value) {
    throw new Error('useStats debe usarse dentro de <StatsProvider>');
  }
  return value;
}

/** Tema elegido en la tienda (fondo y tarjetas). */
export function useAppTheme(): AppTheme {
  return useContext(StatsContext)?.theme ?? themeById(null);
}

export function StatsProvider({ children }: { children: React.ReactNode }) {
  const [stats, setStatsState] = useState<DailyStats>(EMPTY_STATS);
  const [wallet, setWalletState] = useState<Wallet>(EMPTY_WALLET);
  const [totals, setTotalsState] = useState<Totals>(EMPTY_TOTALS);
  const [today, setToday] = useState(dayKey);
  const [usedFreezes, setUsedFreezes] = useState(0);
  const [screenReader, setScreenReader] = useState(false);

  // Con TalkBack o VoiceOver activo, el modo accesible se activa solo
  useEffect(() => {
    // En la web no se puede saber si hay lector de pantalla
    if (Platform.OS === 'web') {
      return;
    }
    AccessibilityInfo.isScreenReaderEnabled()
      .then(setScreenReader)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(
      'screenReaderChanged',
      setScreenReader,
    );
    return () => sub?.remove();
  }, []);
  const statsRef = useRef(stats);
  const walletRef = useRef(wallet);
  const totalsRef = useRef(totals);
  const updatedRef = useRef(0);

  // Guardan en memoria y en el dispositivo
  // Solo los cambios hechos por el jugador cuentan como "más nuevos" al
  // juntar el progreso con la cuenta; las revisiones automáticas no.
  const touch = useCallback((at = Date.now()) => {
    updatedRef.current = at;
    AsyncStorage.setItem(UPDATED_KEY, String(updatedRef.current)).catch(
      () => {},
    );
  }, []);
  const saveStats = useCallback(
    (next: DailyStats, mark = true) => {
      statsRef.current = next;
      setStatsState(next);
      if (mark) {
        touch();
      }
      AsyncStorage.setItem(STATS_KEY, JSON.stringify(next)).catch(() => {});
    },
    [touch],
  );
  const saveWallet = useCallback(
    (next: Wallet, mark = true) => {
      walletRef.current = next;
      setWalletState(next);
      if (mark) {
        touch();
      }
      AsyncStorage.setItem(WALLET_KEY, JSON.stringify(next)).catch(() => {});
    },
    [touch],
  );

  const saveTotals = useCallback(
    (next: Totals, mark = true) => {
      totalsRef.current = next;
      setTotalsState(next);
      if (mark) {
        touch();
      }
      AsyncStorage.setItem(TOTALS_KEY, JSON.stringify(next)).catch(() => {});
    },
    [touch],
  );

  // Revisa la racha (protectores, racha perdida) y el regalo semanal de Plus
  const review = useCallback(() => {
    const now = dayKey();
    setToday(now);
    let w = walletRef.current;
    let s = statsRef.current;
    if (plusFreezeDue(w, now)) {
      s = { ...s, freezes: Math.min(MAX_FREEZES, s.freezes + 1) };
      w = { ...w, lastPlusGrant: now };
      saveWallet(w, false);
    }
    const result = normalizeStats(s, now);
    if (result.stats !== statsRef.current) {
      saveStats(result.stats, false);
    }
    if (result.usedFreezes > 0) {
      setUsedFreezes(result.usedFreezes);
    }
  }, [saveStats, saveWallet]);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(STATS_KEY),
      AsyncStorage.getItem(WALLET_KEY),
      AsyncStorage.getItem(UPDATED_KEY),
      AsyncStorage.getItem(TOTALS_KEY),
    ])
      .then(([rawStats, rawWallet, rawUpdated, rawTotals]) => {
        if (rawTotals) {
          totalsRef.current = normalizeTotals(JSON.parse(rawTotals));
          setTotalsState(totalsRef.current);
        }
        // Datos de antes de la sincronización: cuentan como algo guardado,
        // para no perderlos frente a un dispositivo recién instalado.
        updatedRef.current =
          Number(rawUpdated) || (rawStats || rawWallet ? 1 : 0);
        if (rawStats) {
          statsRef.current = { ...EMPTY_STATS, ...JSON.parse(rawStats) };
          setStatsState(statsRef.current);
        }
        if (rawWallet) {
          walletRef.current = { ...EMPTY_WALLET, ...JSON.parse(rawWallet) };
          setWalletState(walletRef.current);
        }
      })
      .catch(() => {})
      .finally(review);
  }, [review]);

  // Si la app queda abierta y cambia el día, se vuelve a revisar la racha
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') {
        review();
      }
    });
    return () => sub.remove();
  }, [review]);

  const recordGame = useCallback<StatsState['recordGame']>(
    ({
      score,
      bestStreak,
      won,
      countsForAds = true,
      practice = false,
      solo = false,
      challengeDay,
    }) => {
      const now = dayKey();
      saveStats(applyGame(statsRef.current, { score, bestStreak }, now));
      const t = totalsRef.current;
      const firstChallenge =
        !!challengeDay && t.lastChallenge?.day !== challengeDay;
      saveTotals({
        ...t,
        games: t.games + (practice ? 0 : 1),
        bestScore: solo ? Math.max(t.bestScore, score) : t.bestScore,
        challenges: t.challenges + (firstChallenge ? 1 : 0),
        lastChallenge: firstChallenge
          ? { day: challengeDay, score }
          : t.lastChallenge,
      });
      const w = walletRef.current;
      const earned = practice ? 0 : gameCoins({ score, won }, isPlus(w));
      saveWallet({
        ...w,
        coins: w.coins + earned,
        gamesSinceAd: w.gamesSinceAd + (countsForAds ? 1 : 0),
      });
      setToday(now);
      return earned;
    },
    [saveStats, saveWallet, saveTotals],
  );
  const recordAnswer = useCallback(
    (rama: Rama, ok: boolean) =>
      saveTotals(addAnswer(totalsRef.current, rama, ok)),
    [saveTotals],
  );

  const claimDaily = useCallback(() => {
    const now = dayKey();
    const w = walletRef.current;
    const streak = currentDayStreak(statsRef.current, now);
    const result = applyClaimDaily(w, now, streak, isPlus(w));
    if (result.amount > 0) {
      saveWallet(result.wallet);
    }
    return result.amount;
  }, [saveWallet]);

  const rewardAd = useCallback(() => {
    saveWallet(registerRewardedAd(walletRef.current, dayKey()));
  }, [saveWallet]);

  const buy = useCallback(
    (item: ShopItem): string | null => {
      const w = walletRef.current;
      const s = statsRef.current;
      if (item === 'freeze' && s.freezes >= MAX_FREEZES) {
        return `Ya tienes ${MAX_FREEZES} protectores`;
      }
      if (item === 'repair' && !repairStreak(s)) {
        return 'No hay ninguna racha que recuperar';
      }
      const cost =
        item === 'freeze'
          ? PRICES.freeze
          : item === 'repair'
          ? PRICES.repair
          : PRICES.extraTimePack;
      const paid = spend(w, cost);
      if (!paid) {
        return 'No te alcanzan las monedas';
      }
      if (item === 'freeze') {
        saveStats({ ...s, freezes: s.freezes + 1 });
        saveWallet(paid);
      } else if (item === 'repair') {
        saveStats(repairStreak(s)!);
        saveWallet(paid);
      } else {
        saveWallet({ ...paid, extraTime: paid.extraTime + EXTRA_TIME_PACK });
      }
      return null;
    },
    [saveStats, saveWallet],
  );

  const buyTheme = useCallback(
    (id: string) => {
      const next = applyBuyTheme(walletRef.current, id);
      if (!next) {
        return 'No te alcanzan las monedas';
      }
      saveWallet({ ...next, theme: id });
      return null;
    },
    [saveWallet],
  );

  const setTheme = useCallback(
    (id: string) => {
      const w = walletRef.current;
      if (canUseTheme(w, id, isPlus(w))) {
        saveWallet({ ...w, theme: id });
      }
    },
    [saveWallet],
  );

  const consumeExtraTime = useCallback(() => {
    const w = walletRef.current;
    if (w.extraTime <= 0) {
      return false;
    }
    saveWallet({ ...w, extraTime: w.extraTime - 1 });
    return true;
  }, [saveWallet]);

  const wantsInterstitial = useCallback(
    () => shouldShowInterstitial(walletRef.current),
    [],
  );
  const markInterstitial = useCallback(() => {
    saveWallet({ ...walletRef.current, gamesSinceAd: 0, lastAdAt: Date.now() });
  }, [saveWallet]);

  const activatePlus = useCallback(
    (days: number) => {
      const w = walletRef.current;
      const from = Math.max(
        Date.now(),
        w.plusUntil ? new Date(w.plusUntil).getTime() : 0,
      );
      saveWallet({
        ...w,
        plusUntil: new Date(from + days * 86400000).toISOString(),
      });
      review();
    },
    [saveWallet, review],
  );

  const cancelPlus = useCallback(() => {
    const w = walletRef.current;
    const theme = w.ownedThemes.includes(w.theme) ? w.theme : 'clasico';
    saveWallet({ ...w, plusUntil: null, theme });
  }, [saveWallet]);

  const dismissFreezeNotice = useCallback(() => setUsedFreezes(0), []);
  const snapshot = useCallback(
    () => ({
      stats: statsRef.current,
      wallet: walletRef.current,
      totals: totalsRef.current,
      updated: updatedRef.current,
    }),
    [],
  );
  const applyRemote = useCallback(
    (remote: Progress, updated: number) => {
      const merged = mergeProgress(
        {
          stats: statsRef.current,
          wallet: walletRef.current,
          totals: totalsRef.current,
        },
        updatedRef.current,
        {
          stats: { ...EMPTY_STATS, ...remote.stats },
          wallet: { ...EMPTY_WALLET, ...remote.wallet },
          totals: normalizeTotals(remote.totals),
        },
        updated,
      );
      saveStats(merged.stats, false);
      saveWallet(merged.wallet, false);
      saveTotals(normalizeTotals(merged.totals), false);
      touch(Math.max(updatedRef.current, updated));
      review();
    },
    [saveStats, saveWallet, saveTotals, review, touch],
  );
  const setSetting = useCallback<StatsState['setSetting']>(
    (key, on) => saveWallet({ ...walletRef.current, [key]: on }),
    [saveWallet],
  );
  const setAccessibleMode = useCallback(
    (on: boolean) => setSetting('accessibleMode', on),
    [setSetting],
  );

  // Sonido y vibración según los ajustes
  useEffect(() => {
    configureFeedback({ sound: wallet.sound, vibration: wallet.vibration });
  }, [wallet.sound, wallet.vibration]);

  const plus = isPlus(wallet);
  const value = useMemo<StatsState>(
    () => ({
      stats,
      wallet,
      dayStreak: currentDayStreak(stats, today),
      playedToday: stats.lastPlayed === today,
      plus,
      theme: withDarkMode(
        themeById(
          canUseTheme(wallet, wallet.theme, plus) ? wallet.theme : null,
        ),
        wallet.darkMode,
      ),
      usedFreezes,
      accessibleMode: wallet.accessibleMode || screenReader,
      screenReader,
      setAccessibleMode,
      dailyAvailable: canClaimDaily(wallet, today),
      rewardedLeft: rewardedAdsLeft(wallet, today),
      totals,
      recordAnswer,
      setSetting,
      recordGame,
      claimDaily,
      rewardAd,
      buy,
      buyTheme,
      setTheme,
      consumeExtraTime,
      wantsInterstitial,
      markInterstitial,
      activatePlus,
      cancelPlus,
      dismissFreezeNotice,
      snapshot,
      applyRemote,
    }),
    [
      stats,
      wallet,
      today,
      plus,
      usedFreezes,
      screenReader,
      setAccessibleMode,
      totals,
      recordAnswer,
      setSetting,
      recordGame,
      claimDaily,
      rewardAd,
      buy,
      buyTheme,
      setTheme,
      consumeExtraTime,
      wantsInterstitial,
      markInterstitial,
      activatePlus,
      cancelPlus,
      dismissFreezeNotice,
      snapshot,
      applyRemote,
    ],
  );

  return (
    <StatsContext.Provider value={value}>{children}</StatsContext.Provider>
  );
}
