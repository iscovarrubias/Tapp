import React from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Text from './Text';
import { colors, fonts, scale, shadow } from '../styles/theme';
import type { LoseReason } from '../utils/gameReducer';
import Button from './Button';
import { useAppTheme } from '../stats/StatsContext';

type Props =
  | {
      kind: 'ready';
      player: string;
      isFirstTurn: boolean;
      onStart: () => void;
      onExit: () => void;
    }
  | {
      kind: 'done';
      player: string;
      score: number;
      reason: LoseReason | null;
      nextPlayer: string | null;
      onContinue: () => void;
      onExit: () => void;
    };

/** Avisos entre turnos del modo multijugador en el mismo dispositivo. */
export default function TurnModal(props: Props) {
  const theme = useAppTheme();
  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={props.onExit}
    >
      <View style={styles.overlay}>
        <View style={[styles.content, { backgroundColor: theme.card }]}>
          {props.kind === 'ready' ? (
            <>
              <Text style={styles.label}>
                {props.isFirstTurn ? 'Empieza' : 'Pásale el teléfono a'}
              </Text>
              <Text
                style={styles.player}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {props.player}
              </Text>
              <Text style={styles.hint}>
                El reloj empieza cuando toques el botón
              </Text>
              <Button
                label="¡Estoy listo!"
                onPress={props.onStart}
                style={styles.button}
              />
            </>
          ) : (
            <>
              <Text style={styles.label}>
                {props.reason === 'time'
                  ? 'Se acabó el tiempo'
                  : 'Ya no quedan intentos'}
              </Text>
              <Text
                style={styles.player}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {props.player}
              </Text>
              <Text style={styles.score}>{props.score}</Text>
              <Text style={styles.hint}>
                {props.score === 1 ? 'punto' : 'puntos'}
              </Text>
              <Button
                label={
                  props.nextPlayer
                    ? `Turno de ${props.nextPlayer}`
                    : 'Ver resultados'
                }
                onPress={props.onContinue}
                style={styles.button}
              />
            </>
          )}
          <Button
            label="Salir"
            onPress={props.onExit}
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
    fontSize: scale(17),
    color: colors.navyMuted,
    textAlign: 'center',
  },
  player: {
    fontFamily: fonts.bold,
    fontSize: scale(38),
    color: colors.navy,
    textAlign: 'center',
    marginVertical: scale(6),
  },
  score: {
    fontFamily: fonts.bold,
    fontSize: scale(64),
    lineHeight: scale(76),
    color: colors.green,
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: scale(15),
    color: colors.navyMuted,
    textAlign: 'center',
    marginBottom: scale(18),
  },
  button: {
    alignSelf: 'stretch',
    marginTop: scale(10),
  },
});
