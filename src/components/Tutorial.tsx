import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Text from './Text';
import Button from './Button';
import { tr } from '../i18n';
import { colors, fonts, scale, shadow } from '../styles/theme';
import { useAppTheme } from '../stats/StatsContext';

const STEPS = [
  {
    mark: 'π',
    title: 'Bienvenido a Πrfect',
    text: 'Resuelve ejercicios de matemáticas antes de que se acabe el tiempo. Elige las ramas y la dificultad que quieras.',
  },
  {
    mark: '3',
    title: 'Tres intentos',
    text: 'Cada error o ejercicio saltado gasta un intento. Al tercero termina la partida. Si fallas, te mostramos cómo se resuelve.',
  },
  {
    mark: '7',
    title: 'Tu racha',
    text: 'Juega al menos una partida al día para mantener tu racha y subir de rango: de Novato a Leyenda.',
  },
  {
    mark: '+',
    title: 'Monedas y desafíos',
    text: 'Gana monedas para la tienda, consigue logros y compite cada día en el desafío diario.',
  },
];

type Props = { visible: boolean; onClose: () => void };

/** Tutorial corto que aparece la primera vez que se abre la app. */
export default function Tutorial({ visible, onClose }: Props) {
  const theme = useAppTheme();
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;
  const current = STEPS[step];

  const close = () => {
    setStep(0);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={close}
    >
      <View style={styles.overlay}>
        <View
          style={[styles.content, { backgroundColor: theme.card }]}
          accessibilityViewIsModal
        >
          <View style={styles.circle}>
            <Text style={styles.mark}>{current.mark}</Text>
          </View>
          <Text style={styles.title} accessibilityRole="header">
            {current.title}
          </Text>
          <Text style={styles.text}>{current.text}</Text>

          <View
            style={styles.dots}
            accessible
            accessibilityLabel={tr(`Paso ${step + 1} de ${STEPS.length}`)}
          >
            {STEPS.map((_, i) => (
              <View key={i} style={[styles.dot, i === step && styles.dotOn]} />
            ))}
          </View>

          <Button
            label={last ? '¡A jugar!' : 'Siguiente'}
            onPress={() => (last ? close() : setStep(step + 1))}
            style={styles.button}
          />
          {!last && (
            <Pressable
              onPress={close}
              accessibilityRole="button"
              hitSlop={8}
              style={styles.skip}
            >
              <Text style={styles.skipText}>Saltar tutorial</Text>
            </Pressable>
          )}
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
    borderRadius: scale(32),
    paddingHorizontal: scale(26),
    paddingVertical: scale(30),
    alignItems: 'center',
    ...shadow,
  },
  circle: {
    width: scale(76),
    height: scale(76),
    borderRadius: scale(38),
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: scale(18),
  },
  mark: {
    fontFamily: fonts.bold,
    fontSize: scale(36),
    color: colors.cream,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: scale(24),
    color: colors.navy,
    textAlign: 'center',
  },
  text: {
    fontFamily: fonts.regular,
    fontSize: scale(16),
    lineHeight: scale(24),
    color: colors.navyMuted,
    textAlign: 'center',
    marginTop: scale(10),
    minHeight: scale(96),
  },
  dots: {
    flexDirection: 'row',
    gap: scale(8),
    marginVertical: scale(18),
  },
  dot: {
    width: scale(8),
    height: scale(8),
    borderRadius: scale(4),
    backgroundColor: colors.lavenderSoft,
  },
  dotOn: {
    width: scale(22),
    backgroundColor: colors.navy,
  },
  button: {
    alignSelf: 'stretch',
  },
  skip: {
    marginTop: scale(14),
    paddingVertical: scale(4),
  },
  skipText: {
    fontFamily: fonts.medium,
    fontSize: scale(15),
    color: colors.navyMuted,
    textDecorationLine: 'underline',
  },
});
