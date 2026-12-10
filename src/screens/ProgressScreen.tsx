import React from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import Text from '../components/Text';
import Screen from '../components/Screen';
import Card from '../components/Card';
import BackLink from '../components/BackLink';
import Badge from '../components/Badge';
import RankBadge from '../components/RankBadge';
import { tr } from '../i18n';
import { useStats } from '../stats/StatsContext';
import { ACHIEVEMENTS, accuracy } from '../utils/achievements';
import { RAMAS } from '../utils/mathUtils';
import { nextRank } from '../utils/streak';
import type { RootStackParamList } from '../types';
import { colors, fonts, isWideLayout, scale } from '../styles/theme';

type Props = StackScreenProps<RootStackParamList, 'Progreso'>;

const days = (n: number) => (n === 1 ? '1 día' : `${n} días`);

export default function ProgressScreen({ navigation }: Props) {
  const { stats, totals, dayStreak } = useStats();
  const { width, height } = useWindowDimensions();
  const wide = isWideLayout(width, height);
  const next = nextRank(dayStreak);
  const unlocked = ACHIEVEMENTS.filter(a => a.done(stats, totals));

  return (
    <Screen>
      <BackLink onPress={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.card}>
          <Text style={styles.title}>Tu progreso</Text>
          <RankBadge days={dayStreak} size="normal" style={styles.rank} />
          {next && (
            <Text style={styles.next}>
              {next.missing === 1
                ? `Falta 1 día para ${next.rank.name}`
                : `Faltan ${next.missing} días para ${next.rank.name}`}
            </Text>
          )}

          <View style={styles.tiles}>
            <Tile wide={wide} label="Racha actual" value={days(dayStreak)} />
            <Tile
              wide={wide}
              label="Racha más larga"
              value={days(stats.longestDayStreak)}
            />
            <Tile
              wide={wide}
              label="Mejor puntaje"
              value={String(totals.bestScore)}
            />
            <Tile
              wide={wide}
              label="Mejor seguidas"
              value={String(stats.bestAnswerStreak)}
            />
          </View>

          <Text style={styles.section}>Por rama</Text>
          <View style={styles.ramas}>
            {RAMAS.map(rama => {
              const t = totals.ramas[rama];
              const pct = accuracy(t);
              return (
                <View
                  key={rama}
                  style={styles.rama}
                  accessible
                  accessibilityLabel={
                    pct === null
                      ? tr(`${rama}: sin jugar`)
                      : tr(
                          `${rama}: ${t.ok} correctas de ${t.total}, ${pct} por ciento`,
                        )
                  }
                >
                  <View style={styles.ramaHead}>
                    <Text style={styles.ramaName}>{rama}</Text>
                    <Text style={styles.ramaValue}>
                      {pct === null
                        ? 'Sin jugar'
                        : `${t.ok} de ${t.total} (${pct} %)`}
                    </Text>
                  </View>
                  <View style={styles.track}>
                    <View
                      style={[
                        styles.fill,
                        {
                          width: `${pct ?? 0}%`,
                          backgroundColor:
                            (pct ?? 0) >= 70
                              ? colors.green
                              : (pct ?? 0) >= 40
                              ? colors.lavender
                              : colors.wine,
                        },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>

          <Text style={styles.section}>
            {`Logros: ${unlocked.length} de ${ACHIEVEMENTS.length}`}
          </Text>
          <View style={styles.grid}>
            {ACHIEVEMENTS.map(a => {
              const done = unlocked.includes(a);
              return (
                <View
                  key={a.id}
                  style={[styles.achievement, wide && styles.achievementWide]}
                  accessible
                  accessibilityLabel={tr(
                    `${a.title}: ${a.description}. ${
                      done ? 'Conseguido' : 'Pendiente'
                    }`,
                  )}
                >
                  <Badge mark={a.mark} unlocked={done} size={scale(48)} />
                  <View style={styles.achievementText}>
                    <Text style={[styles.aTitle, !done && styles.locked]}>
                      {a.title}
                    </Text>
                    <Text style={styles.aDesc}>{a.description}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </Card>
      </ScrollView>
    </Screen>
  );
}

function Tile({
  label,
  value,
  wide,
}: {
  label: string;
  value: string;
  wide: boolean;
}) {
  return (
    <View style={[styles.tile, wide && styles.tileWide]} accessible>
      <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.tileLabel} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingBottom: scale(20),
  },
  card: {
    alignItems: 'center',
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: scale(32),
    lineHeight: scale(40),
    color: colors.navy,
    textAlign: 'center',
  },
  rank: {
    marginTop: scale(12),
  },
  next: {
    fontFamily: fonts.medium,
    fontSize: scale(14),
    color: colors.navyMuted,
    marginTop: scale(8),
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: scale(10),
    alignSelf: 'stretch',
    marginTop: scale(20),
  },
  tile: {
    flexGrow: 1,
    flexBasis: '40%',
    maxWidth: scale(220),
    alignItems: 'center',
    paddingVertical: scale(12),
    paddingHorizontal: scale(8),
    borderRadius: scale(18),
    backgroundColor: colors.navySoft,
  },
  tileWide: {
    flexBasis: '22%',
  },
  tileValue: {
    fontFamily: fonts.bold,
    fontSize: scale(24),
    color: colors.navy,
  },
  tileLabel: {
    fontFamily: fonts.medium,
    fontSize: scale(13),
    color: colors.navyMuted,
    textAlign: 'center',
  },
  section: {
    alignSelf: 'flex-start',
    fontFamily: fonts.bold,
    fontSize: scale(20),
    color: colors.navy,
    marginTop: scale(28),
    marginBottom: scale(12),
  },
  ramas: {
    alignSelf: 'stretch',
    gap: scale(14),
  },
  rama: {
    gap: scale(6),
  },
  ramaHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: scale(8),
  },
  ramaName: {
    fontFamily: fonts.semibold,
    fontSize: scale(16),
    color: colors.navy,
  },
  ramaValue: {
    fontFamily: fonts.regular,
    fontSize: scale(14),
    color: colors.navyMuted,
  },
  track: {
    height: scale(10),
    borderRadius: scale(5),
    backgroundColor: colors.lavenderSoft,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: scale(5),
  },
  grid: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: scale(10),
  },
  achievement: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(12),
    padding: scale(10),
    borderRadius: scale(16),
    backgroundColor: colors.navySoft,
  },
  achievementWide: {
    width: '48.5%',
  },
  achievementText: {
    flex: 1,
  },
  aTitle: {
    fontFamily: fonts.semibold,
    fontSize: scale(16),
    color: colors.navy,
  },
  locked: {
    color: colors.navyMuted,
  },
  aDesc: {
    fontFamily: fonts.regular,
    fontSize: scale(13),
    color: colors.navyMuted,
  },
});
