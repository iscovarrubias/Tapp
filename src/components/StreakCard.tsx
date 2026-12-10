import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from './Text';
import { tr } from '../i18n';
import { colors, fonts, scale } from '../styles/theme';
import { useStats } from '../stats/StatsContext';
import Flame from './Flame';
import RankBadge from './RankBadge';

/** Racha diaria y rango, en una sola línea, para la pantalla de inicio. */
export default function StreakCard({ onPress }: { onPress?: () => void }) {
  const { dayStreak, playedToday } = useStats();
  const days = dayStreak === 1 ? '1 día' : `${dayStreak} días`;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessible
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityHint={onPress ? tr('Ver tu progreso') : undefined}
      accessibilityLabel={tr(
        `Racha de ${days}${
          dayStreak > 0 && !playedToday ? ', juega hoy para mantenerla' : ''
        }`,
      )}
    >
      <Flame size={scale(26)} off={dayStreak === 0} />
      <Text style={styles.days}>{days}</Text>
      {dayStreak > 0 && !playedToday && <View style={styles.alert} />}
      <RankBadge days={dayStreak} showDays={false} size="normal" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.75,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(10),
    alignSelf: 'center',
    borderRadius: scale(24),
    backgroundColor: colors.navySoft,
    paddingLeft: scale(14),
    paddingRight: scale(8),
    paddingVertical: scale(8),
    marginBottom: scale(28),
  },
  days: {
    fontFamily: fonts.bold,
    fontSize: scale(18),
    color: colors.navy,
  },
  alert: {
    width: scale(8),
    height: scale(8),
    borderRadius: scale(4),
    backgroundColor: colors.wine,
  },
});
