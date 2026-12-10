import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/Text';
import type { StackScreenProps } from '@react-navigation/stack';
import type { RootStackParamList } from '../types';
import Screen from '../components/Screen';
import Card from '../components/Card';
import Button from '../components/Button';
import BackLink from '../components/BackLink';
import { colors, fonts, scale } from '../styles/theme';
import { RAMAS, Rama } from '../utils/mathUtils';

type Props = StackScreenProps<RootStackParamList, 'Menu'>;

export default function MenuScreen({ navigation, route }: Props) {
  const players = route.params?.players;
  const online = route.params?.online;
  const [seleccionadas, setSeleccionadas] = useState<Rama[]>([]);
  const todas = seleccionadas.length === RAMAS.length;
  const ninguna = seleccionadas.length === 0;

  const toggleRama = (rama: Rama) =>
    setSeleccionadas(prev =>
      prev.includes(rama) ? prev.filter(r => r !== rama) : [...prev, rama],
    );

  // Se conserva el orden original de las ramas
  const toggleTodas = () => setSeleccionadas(todas ? [] : [...RAMAS]);

  const empezar = () => {
    if (!ninguna) {
      navigation.navigate('Difficulty', {
        ramas: RAMAS.filter(r => seleccionadas.includes(r)),
        players,
        online,
      });
    }
  };

  return (
    <Screen>
      <BackLink onPress={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.card}>
          <Text style={styles.title}>Elige una o varias ramas</Text>

          <View style={styles.list}>
            {RAMAS.map(rama => {
              const selected = seleccionadas.includes(rama);
              return (
                <Pressable
                  key={rama}
                  onPress={() => toggleRama(rama)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                  style={({ pressed }) => [
                    styles.rama,
                    selected && styles.ramaSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    onLight
                    style={[
                      styles.ramaText,
                      selected && styles.ramaTextSelected,
                    ]}
                  >
                    {rama}
                  </Text>
                  <View
                    style={[styles.radio, selected && styles.radioSelected]}
                  >
                    {selected && (
                      <Text onLight style={styles.check}>
                        ✓
                      </Text>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={toggleTodas}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: todas }}
            style={({ pressed }) => [
              styles.toggleAll,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.toggleAllText}>
              {todas ? 'Deseleccionar todas' : 'Seleccionar todas'}
            </Text>
          </Pressable>

          <Button
            label={seleccionadas.length > 1 ? 'Jugar en modo mixto' : 'Jugar'}
            onPress={empezar}
            disabled={ninguna}
            style={styles.play}
          />

          <Text style={styles.counter}>
            {seleccionadas.length} de {RAMAS.length} seleccionadas
          </Text>
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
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
    marginBottom: scale(24),
  },
  list: {
    width: '100%',
    gap: scale(12),
  },
  rama: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: scale(58),
    paddingHorizontal: scale(20),
    borderRadius: scale(14),
    borderWidth: 2,
    borderColor: colors.lavender,
    backgroundColor: colors.lavender,
  },
  ramaSelected: {
    backgroundColor: colors.white,
    borderColor: colors.green,
  },
  pressed: {
    opacity: 0.8,
  },
  ramaText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: scale(18),
    color: colors.navy,
  },
  ramaTextSelected: {
    fontFamily: fonts.semibold,
  },
  radio: {
    width: scale(26),
    height: scale(26),
    borderRadius: scale(13),
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: colors.green,
    backgroundColor: colors.green,
  },
  check: {
    fontFamily: fonts.bold,
    fontSize: scale(14),
    color: colors.white,
  },
  toggleAll: {
    marginTop: scale(18),
    paddingVertical: scale(10),
    paddingHorizontal: scale(20),
    borderRadius: scale(20),
    borderWidth: 1.5,
    borderColor: colors.navyMuted,
  },
  toggleAllText: {
    fontFamily: fonts.medium,
    fontSize: scale(15),
    color: colors.navy,
  },
  play: {
    marginTop: scale(26),
    minWidth: scale(220),
  },
  counter: {
    marginTop: scale(16),
    paddingHorizontal: scale(16),
    paddingVertical: scale(8),
    borderRadius: scale(20),
    overflow: 'hidden',
    backgroundColor: colors.navySoft,
    fontFamily: fonts.medium,
    fontSize: scale(14),
    color: colors.navyMuted,
  },
});
