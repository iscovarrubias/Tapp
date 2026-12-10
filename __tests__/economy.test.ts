import {
  EMPTY_WALLET,
  INTERSTITIAL_EVERY,
  MAX_REWARDED_ADS_PER_DAY,
  buyTheme,
  canUseTheme,
  claimDaily,
  gameCoins,
  isPlus,
  plusFreezeDue,
  registerRewardedAd,
  rewardedAdsLeft,
  shouldShowInterstitial,
  spend,
} from '../src/utils/economy';
import {
  EMPTY_STATS,
  normalizeStats,
  repairStreak,
  type DailyStats,
} from '../src/utils/streak';

describe('monedas', () => {
  it('da una moneda por acierto, el doble con Plus', () => {
    expect(gameCoins({ score: 7 }, false)).toBe(7);
    expect(gameCoins({ score: 7 }, true)).toBe(14);
  });

  it('la recompensa diaria se reclama una vez por día', () => {
    const first = claimDaily(EMPTY_WALLET, '2026-05-01', 3, false);
    expect(first.amount).toBe(16);
    expect(claimDaily(first.wallet, '2026-05-01', 3, false).amount).toBe(0);
    expect(claimDaily(first.wallet, '2026-05-02', 3, false).amount).toBe(16);
  });

  it('limita los anuncios con recompensa por día', () => {
    let w = EMPTY_WALLET;
    for (let i = 0; i < MAX_REWARDED_ADS_PER_DAY + 2; i++) {
      w = registerRewardedAd(w, '2026-05-01');
    }
    expect(rewardedAdsLeft(w, '2026-05-01')).toBe(0);
    expect(w.coins).toBe(MAX_REWARDED_ADS_PER_DAY * 20);
    expect(rewardedAdsLeft(w, '2026-05-02')).toBe(MAX_REWARDED_ADS_PER_DAY);
  });

  it('no deja comprar sin monedas suficientes', () => {
    expect(spend(EMPTY_WALLET, 10)).toBeNull();
    expect(buyTheme(EMPTY_WALLET, 'noche')).toBeNull();
    const rich = { ...EMPTY_WALLET, coins: 400 };
    const bought = buyTheme(rich, 'noche')!;
    expect(bought.coins).toBe(100);
    expect(bought.ownedThemes).toContain('noche');
    expect(canUseTheme(EMPTY_WALLET, 'bosque', true)).toBe(true);
  });
});

describe('Plus y anuncios', () => {
  const now = Date.UTC(2026, 4, 1);
  const plus = {
    ...EMPTY_WALLET,
    plusUntil: new Date(now + 86400000).toISOString(),
  };

  it('Plus vence en su fecha', () => {
    expect(isPlus(plus, now)).toBe(true);
    expect(isPlus(plus, now + 2 * 86400000)).toBe(false);
  });

  it('muestra un anuncio cada 4 partidas y nunca con Plus', () => {
    const w = { ...EMPTY_WALLET, gamesSinceAd: INTERSTITIAL_EVERY };
    expect(shouldShowInterstitial({ ...w, gamesSinceAd: 1 }, now)).toBe(false);
    expect(shouldShowInterstitial(w, now)).toBe(true);
    expect(shouldShowInterstitial({ ...w, lastAdAt: now - 1000 }, now)).toBe(
      false,
    );
    expect(shouldShowInterstitial({ ...plus, gamesSinceAd: 9 }, now)).toBe(
      false,
    );
  });

  it('Plus regala un protector por semana', () => {
    expect(plusFreezeDue(plus, '2026-05-01', now)).toBe(true);
    const granted = { ...plus, lastPlusGrant: '2026-05-01' };
    expect(plusFreezeDue(granted, '2026-05-05', now)).toBe(false);
  });
});

describe('protectores y recuperación de racha', () => {
  const base: DailyStats = {
    ...EMPTY_STATS,
    dayStreak: 5,
    lastPlayed: '2026-05-01',
    longestDayStreak: 5,
  };

  it('un protector cubre un día sin jugar', () => {
    const { stats, usedFreezes } = normalizeStats(
      { ...base, freezes: 1 },
      '2026-05-03',
    );
    expect(usedFreezes).toBe(1);
    expect(stats.freezes).toBe(0);
    expect(stats.dayStreak).toBe(5);
    expect(stats.lastPlayed).toBe('2026-05-02');
  });

  it('sin protectores la racha se pierde y se puede recuperar', () => {
    const { stats } = normalizeStats(base, '2026-05-04');
    expect(stats.dayStreak).toBe(0);
    expect(stats.lostStreak).toEqual({ days: 5, on: '2026-05-04' });
    const repaired = repairStreak(stats, '2026-05-05')!;
    expect(repaired.dayStreak).toBe(5);
    expect(repaired.lastPlayed).toBe('2026-05-04');
    expect(repairStreak(stats, '2026-05-09')).toBeNull();
  });
});
