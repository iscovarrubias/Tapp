import React from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Text from './Text';
import { colors, fonts, scale, shadow } from '../styles/theme';
import type { RoomPlayer } from '../online/types';
import Button from './Button';
import { useAppTheme } from '../stats/StatsContext';
import RankBadge from './RankBadge';

type Props = {
  score: number;
  players: RoomPlayer[];
  onExit: () => void;
};

/** Modo online: terminaste tu partida y esperas a que terminen los demás. */
export default function WaitingModal({ score, players, onExit }: Props) {
  const theme = useAppTheme();
  const sorted = [...players].sort((a, b) => b.score - a.score);
  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onExit}
    >
      <View style={styles.overlay}>
        <View style={[styles.content, { backgroundColor: theme.card }]}>
          <Text style={styles.label}>Tu puntaje</Text>
          <Text style={styles.score}>{score}</Text>
          <Text style={styles.title}>Esperando a los demás…</Text>

          <View style={styles.list}>
            {sorted.map(p => (
              <View key={p.id} style={styles.row}>
                <Text style={styles.name} numberOfLines={1}>
                  {p.usuario}
                </Text>
                <RankBadge days={p.racha ?? 0} showDays={false} />
                <Text style={styles.state}>
                  {p.left ? 'salió' : p.done ? 'terminó' : 'jugando'}
                </Text>
                <Text style={styles.points}>{p.score}</Text>
              </View>
            ))}
          </View>

          <Button
            label="Salir"
            onPress={onExit}
            color={colors.lavender}
            style={styles.button}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.overlay,
    padding: scale(24),
  },
  content: {
    width: '100%',
    maxWidth: scale(420),
    backgroundColor: colors.cream,
    borderRadius: scale(32),
    paddingHorizontal: scale(24),
    paddingVertical: scale(28),
    alignItems: 'center',
    ...shadow,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: scale(16),
    color: colors.navyMuted,
  },
  score: {
    fontFamily: fonts.bold,
    fontSize: scale(56),
    lineHeight: scale(66),
    color: colors.green,
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: scale(18),
    color: colors.navy,
    marginBottom: scale(14),
  },
  list: {
    alignSelf: 'stretch',
    gap: scale(8),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(10),
    paddingHorizontal: scale(14),
    minHeight: scale(42),
    borderRadius: scale(14),
    backgroundColor: colors.lavenderSoft,
  },
  name: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: scale(15),
    color: colors.navy,
  },
  state: {
    fontFamily: fonts.regular,
    fontSize: scale(13),
    color: colors.navyMuted,
  },
  points: {
    minWidth: scale(28),
    textAlign: 'right',
    fontFamily: fonts.bold,
    fontSize: scale(17),
    color: colors.navy,
  },
  button: {
    alignSelf: 'stretch',
    marginTop: scale(18),
  },
});
