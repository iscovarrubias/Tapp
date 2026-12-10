import React from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Text from './Text';
import { colors, fonts, scale, shadow } from '../styles/theme';
import type { LoseReason } from '../utils/gameReducer';
import Button from './Button';
import { CoinAmount } from './Coin';
import { useAppTheme } from '../stats/StatsContext';
import Badge from './Badge';
import type { Achievement } from '../utils/achievements';

type Props = {
  visible: boolean;
  reason: LoseReason | null;
  score: number;
  best: number;
  /** Monedas ganadas en la partida. */
  coins: number;
  /** Mejor racha de respuestas correctas de esta partida. */
  bestStreak: number;
  /** true si esa racha es la mejor que se ha tenido. */
  recordStreak: boolean;
  isRecord: boolean;
  /** Práctica sin reloj o desafío diario (cambian textos y botones). */
  mode?: 'practica' | 'desafio';
  /** Logros ganados en esta partida. */
  achievements?: Achievement[];
  onRestart: () => void;
  onMenu: () => void;
};

export default function GameOverModal({
  visible,
  reason,
  score,
  best,
  coins,
  bestStreak,
  recordStreak,
  isRecord,
  mode,
  achievements = [],
  onRestart,
  onMenu,
}: Props) {
  const theme = useAppTheme();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onMenu}
    >
      <View style={styles.overlay}>
        <View style={[styles.content, { backgroundColor: theme.card }]}>
          <Text style={styles.title}>
            {mode === 'practica'
              ? 'Práctica terminada'
              : reason === 'time'
              ? 'Ups, se acabó el tiempo'
              : 'Ya no te quedan intentos'}
          </Text>

          <Text style={styles.label}>
            {mode === 'practica' ? 'Respuestas correctas' : 'Puntaje final'}
          </Text>
          <Text style={styles.score}>{score}</Text>
          {mode === 'desafio' ? (
            <Text style={styles.best}>Tu puntaje ya está en el desafío</Text>
          ) : mode !== 'practica' ? (
            <Text style={styles.best}>
              {isRecord
                ? '¡Nuevo récord!'
                : best > 0
                ? `Mejor puntaje: ${best}`
                : '¡Sigue practicando!'}
            </Text>
          ) : null}
          {bestStreak >= 2 && (
            <Text style={styles.streak}>
              {recordStreak
                ? `¡Nueva mejor racha: ${bestStreak} seguidas!`
                : `Racha máxima: ${bestStreak} seguidas`}
            </Text>
          )}

          {coins > 0 && (
            <View style={styles.coins}>
              <CoinAmount amount={coins} />
              <Text style={styles.coinsText}>
                {coins === 1 ? 'moneda ganada' : 'monedas ganadas'}
              </Text>
            </View>
          )}

          {achievements.map(a => (
            <View key={a.id} style={styles.achievement} accessible>
              <Badge mark={a.mark} unlocked size={scale(40)} />
              <View style={styles.achievementText}>
                <Text style={styles.achievementLabel}>Logro desbloqueado</Text>
                <Text style={styles.achievementTitle}>{a.title}</Text>
              </View>
            </View>
          ))}

          <View style={styles.buttons}>
            <Button
              label={
                mode === 'desafio'
                  ? 'Ver ranking'
                  : mode === 'practica'
                  ? 'Seguir practicando'
                  : 'Volver a intentarlo'
              }
              onPress={onRestart}
              style={styles.button}
            />
            <Button
              label={mode === 'desafio' ? 'Volver al inicio' : 'Volver al menú'}
              onPress={onMenu}
              color={colors.lavender}
              style={styles.button}
            />
          </View>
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
  title: {
    fontFamily: fonts.bold,
    fontSize: scale(24),
    color: colors.navy,
    textAlign: 'center',
    marginBottom: scale(18),
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: scale(16),
    color: colors.navyMuted,
  },
  score: {
    fontFamily: fonts.bold,
    fontSize: scale(64),
    lineHeight: scale(76),
    color: colors.navy,
  },
  best: {
    fontFamily: fonts.semibold,
    fontSize: scale(16),
    color: colors.green,
  },
  streak: {
    fontFamily: fonts.medium,
    fontSize: scale(15),
    color: colors.navyMuted,
    marginTop: scale(6),
  },
  button: {
    alignSelf: 'stretch',
    marginTop: scale(10),
  },
  coins: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(8),
    marginTop: scale(12),
  },
  coinsText: {
    fontFamily: fonts.medium,
    fontSize: scale(15),
    color: colors.navyMuted,
  },
  achievement: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: scale(12),
    marginTop: scale(12),
    padding: scale(10),
    borderRadius: scale(16),
    backgroundColor: colors.navySoft,
  },
  achievementText: {
    flex: 1,
  },
  achievementLabel: {
    fontFamily: fonts.medium,
    fontSize: scale(13),
    color: colors.navyMuted,
  },
  achievementTitle: {
    fontFamily: fonts.semibold,
    fontSize: scale(17),
    color: colors.navy,
  },
  buttons: {
    alignSelf: 'stretch',
    marginTop: scale(12),
  },
});
