import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Text from '../components/Text';
import { tr } from '../i18n';
import type { StackScreenProps } from '@react-navigation/stack';
import type { RootStackParamList } from '../types';
import Screen from '../components/Screen';
import Card from '../components/Card';
import Button from '../components/Button';
import BackLink from '../components/BackLink';
import { colors, fonts, scale } from '../styles/theme';

type Props = StackScreenProps<RootStackParamList, 'Jugadores'>;

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
const MAX_NAME_LENGTH = 14;

/** Rellena nombres vacíos y evita nombres repetidos ("Ana", "Ana 2"). */
export function finalizeNames(names: string[]): string[] {
  const used = new Map<string, number>();
  return names.map((raw, i) => {
    const base = raw.trim() || `Jugador ${i + 1}`;
    const key = base.toLowerCase();
    const count = (used.get(key) ?? 0) + 1;
    used.set(key, count);
    return count > 1 ? `${base} ${count}` : base;
  });
}

export default function PlayersScreen({ navigation }: Props) {
  const [names, setNames] = useState<string[]>(['', '']);

  const setName = (index: number, value: string) =>
    setNames(prev => prev.map((n, i) => (i === index ? value : n)));
  const addPlayer = () =>
    setNames(prev => (prev.length < MAX_PLAYERS ? [...prev, ''] : prev));
  const removePlayer = (index: number) =>
    setNames(prev => prev.filter((_, i) => i !== index));

  const continuar = () =>
    navigation.navigate('Menu', { players: finalizeNames(names) });

  return (
    <Screen>
      <BackLink onPress={() => navigation.goBack()} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Card style={styles.card}>
            <Text style={styles.title}>¿Quiénes juegan?</Text>
            <Text style={styles.subtitle}>
              Juegan por turnos, en el orden de la lista
            </Text>

            <View style={styles.list}>
              {names.map((name, index) => (
                <View key={index} style={styles.row}>
                  <Text style={styles.number}>{index + 1}</Text>
                  <TextInput
                    value={name}
                    onChangeText={value => setName(index, value)}
                    placeholder={tr(`Jugador ${index + 1}`)}
                    placeholderTextColor={colors.lavender}
                    maxLength={MAX_NAME_LENGTH}
                    autoCapitalize="words"
                    autoCorrect={false}
                    returnKeyType="done"
                    style={styles.input}
                    accessibilityLabel={tr(`Nombre del jugador ${index + 1}`)}
                  />
                  {names.length > MIN_PLAYERS && (
                    <Pressable
                      onPress={() => removePlayer(index)}
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel={tr(`Quitar jugador ${index + 1}`)}
                      style={styles.remove}
                    >
                      <Text style={styles.removeText}>✕</Text>
                    </Pressable>
                  )}
                </View>
              ))}
            </View>

            {names.length < MAX_PLAYERS && (
              <Pressable
                onPress={addPlayer}
                accessibilityRole="button"
                style={({ pressed }) => [styles.add, pressed && styles.pressed]}
              >
                <Text style={styles.addText}>+ Agregar jugador</Text>
              </Pressable>
            )}

            <Button
              label="Continuar"
              onPress={continuar}
              style={styles.continue}
            />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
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
    fontSize: scale(15),
    color: colors.green,
    textAlign: 'center',
    marginTop: scale(4),
    marginBottom: scale(22),
  },
  list: {
    width: '100%',
    gap: scale(12),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(10),
  },
  number: {
    flexShrink: 0,
    width: scale(28),
    height: scale(28),
    borderRadius: scale(14),
    overflow: 'hidden',
    backgroundColor: colors.navy,
    color: colors.white,
    textAlign: 'center',
    lineHeight: scale(28),
    fontFamily: fonts.bold,
    fontSize: scale(14),
  },
  input: {
    flex: 1,
    minHeight: scale(52),
    borderRadius: scale(16),
    borderWidth: 2,
    borderColor: colors.lavender,
    backgroundColor: colors.white,
    paddingHorizontal: scale(16),
    fontFamily: fonts.medium,
    fontSize: scale(18),
    color: colors.navy,
  },
  remove: {
    width: scale(28),
    alignItems: 'center',
  },
  removeText: {
    fontFamily: fonts.bold,
    fontSize: scale(18),
    color: colors.wine,
  },
  add: {
    marginTop: scale(16),
    paddingVertical: scale(10),
    paddingHorizontal: scale(20),
    borderRadius: scale(20),
    borderWidth: 1.5,
    borderColor: colors.navyMuted,
  },
  pressed: {
    opacity: 0.8,
  },
  addText: {
    fontFamily: fonts.medium,
    fontSize: scale(15),
    color: colors.navy,
  },
  continue: {
    marginTop: scale(26),
    minWidth: scale(200),
  },
});
