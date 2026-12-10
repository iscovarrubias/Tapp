import React, { useState } from 'react';
import { useOnline } from '../online/OnlineContext';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/Text';
import { tr } from '../i18n';
import type { StackScreenProps } from '@react-navigation/stack';
import type { RootStackParamList } from '../types';
import Screen from '../components/Screen';
import Card from '../components/Card';
import Button from '../components/Button';
import BackLink from '../components/BackLink';
import {
  colors,
  difficultyColors,
  fonts,
  scale,
  shadow,
} from '../styles/theme';

type Props = StackScreenProps<RootStackParamList, 'Difficulty'>;

const LEVELS = [
  { label: 'Súper Fácil', time: 30 },
  { label: 'Fácil', time: 25 },
  { label: 'Medio', time: 20 },
  { label: 'Medio Difícil', time: 15 },
  { label: 'Difícil', time: 10 },
  { label: 'Súper Difícil', time: 5 },
].map((level, i) => ({ ...level, color: difficultyColors[i] }));

export default function DifficultyScreen({ navigation, route }: Props) {
  const { ramas, players, online } = route.params;
  const { createRoom } = useOnline();
  const [selected, setSelected] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const empezar = async () => {
    if (selected === null) {
      return;
    }
    const level = LEVELS[selected];
    if (online) {
      // En el modo online se crea una sala y se espera a los demás
      setBusy(true);
      setError(null);
      try {
        await createRoom({ ramas, timeLimit: level.time, nivel: level.label });
        navigation.navigate('Sala');
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
      return;
    }
    navigation.navigate('Juego', {
      ramas,
      timeLimit: level.time,
      nivel: level.label,
      players,
    });
  };

  return (
    <Screen>
      <BackLink onPress={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.card}>
          <Text style={styles.title}>Elige la dificultad</Text>
          <Text style={styles.subtitle}>
            {ramas.length > 1 ? `Modo mixto, ${ramas.length} ramas` : ramas[0]}
          </Text>

          <View style={styles.list}>
            {LEVELS.map((level, index) => {
              const isSelected = selected === index;
              return (
                <Pressable
                  key={level.label}
                  onPress={() => setSelected(index)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  style={({ pressed }) => [
                    styles.level,
                    { backgroundColor: level.color },
                    isSelected && styles.levelSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.levelText}>{level.label}</Text>
                  <Text style={styles.levelTime}>
                    {isSelected ? '✓  ' : ''}
                    {level.time} s
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.hint}>Tiempo para resolver cada ejercicio</Text>

          {error && <Text style={styles.error}>{error}</Text>}

          <Button
            label={online ? 'Crear sala' : '¡A calcular!'}
            onPress={empezar}
            disabled={selected === null || busy}
            color={colors.lavender}
            textColor={colors.navy}
            textStyle={styles.startText}
            style={styles.start}
          />
          {!online && !(players && players.length > 1) && (
            <Pressable
              onPress={() =>
                navigation.navigate('Juego', {
                  ramas,
                  timeLimit: 0,
                  nivel: 'Práctica',
                  mode: 'practica',
                })
              }
              accessibilityRole="button"
              accessibilityHint={tr(
                'Sin límite de tiempo y sin perder por errores',
              )}
              hitSlop={8}
              style={styles.practice}
            >
              <Text style={styles.practiceText}>Practicar sin reloj</Text>
            </Pressable>
          )}
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  practice: {
    marginTop: scale(16),
    paddingVertical: scale(4),
  },
  practiceText: {
    fontFamily: fonts.semibold,
    fontSize: scale(16),
    color: colors.navy,
    textDecorationLine: 'underline',
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: scale(20),
  },
  card: {
    justifyContent: 'center',
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: scale(34),
    lineHeight: scale(42),
    color: colors.navy,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: fonts.medium,
    fontSize: scale(16),
    color: colors.green,
    marginTop: scale(4),
    marginBottom: scale(20),
  },
  list: {
    width: '100%',
    gap: scale(10),
  },
  level: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: scale(52),
    paddingHorizontal: scale(22),
    borderRadius: scale(22),
    borderWidth: 2,
    borderColor: colors.lavender,
    ...shadow,
  },
  levelSelected: {
    borderWidth: 3,
    borderColor: colors.navy,
  },
  pressed: {
    opacity: 0.85,
  },
  levelText: {
    fontFamily: fonts.semibold,
    fontSize: scale(18),
    color: colors.white,
  },
  levelTime: {
    fontFamily: fonts.medium,
    fontSize: scale(15),
    color: colors.white,
  },
  hint: {
    marginTop: scale(14),
    fontFamily: fonts.regular,
    fontSize: scale(14),
    color: colors.navyMuted,
  },
  start: {
    marginTop: scale(22),
    minWidth: scale(200),
  },
  error: {
    marginTop: scale(12),
    fontFamily: fonts.medium,
    fontSize: scale(14),
    color: colors.wine,
    textAlign: 'center',
  },
  startText: {
    fontFamily: fonts.bold,
  },
});
