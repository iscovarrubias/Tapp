import { EMPTY_WALLET, mergeProgress } from '../src/utils/economy';
import { EMPTY_STATS } from '../src/utils/streak';

describe('mergeProgress', () => {
  const local = {
    stats: {
      ...EMPTY_STATS,
      dayStreak: 3,
      lastPlayed: '2026-12-09',
      longestDayStreak: 8,
      bestAnswerStreak: 4,
    },
    wallet: {
      ...EMPTY_WALLET,
      coins: 50,
      ownedThemes: ['bosque'],
      plusUntil: '2026-12-20T00:00:00.000Z',
    },
  };
  const remote = {
    stats: {
      ...EMPTY_STATS,
      dayStreak: 5,
      lastPlayed: '2026-12-10',
      longestDayStreak: 6,
      bestAnswerStreak: 9,
    },
    wallet: {
      ...EMPTY_WALLET,
      coins: 120,
      ownedThemes: ['noche'],
      plusUntil: '2027-01-05T00:00:00.000Z',
    },
  };

  it('toma la racha de quien jugó más tarde y los máximos de ambos', () => {
    const m = mergeProgress(local, 100, remote, 50);
    expect(m.stats.dayStreak).toBe(5);
    expect(m.stats.lastPlayed).toBe('2026-12-10');
    expect(m.stats.longestDayStreak).toBe(8);
    expect(m.stats.bestAnswerStreak).toBe(9);
  });

  it('usa las monedas de la billetera más nueva y une los temas', () => {
    expect(mergeProgress(local, 100, remote, 50).wallet.coins).toBe(50);
    const m = mergeProgress(local, 50, remote, 100);
    expect(m.wallet.coins).toBe(120);
    expect(m.wallet.ownedThemes.sort()).toEqual(['bosque', 'noche']);
    expect(m.wallet.plusUntil).toBe('2027-01-05T00:00:00.000Z');
  });

  it('no pierde nada al mezclar con un progreso vacío', () => {
    const empty = { stats: EMPTY_STATS, wallet: EMPTY_WALLET };
    const m = mergeProgress(local, 100, empty, 0);
    expect(m.stats).toEqual(local.stats);
    expect(m.wallet.coins).toBe(50);
  });
});
