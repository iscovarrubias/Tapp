import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/Text';
import type { StackScreenProps } from '@react-navigation/stack';
import type { RootStackParamList } from '../types';
import Screen from '../components/Screen';
import Card from '../components/Card';
import BackLink from '../components/BackLink';
import ModeIcon, { ModeIconKind } from '../components/ModeIcon';
import { useOnline } from '../online/OnlineContext';
import { colors, fonts, scale, shadow } from '../styles/theme';

type Props = StackScreenProps<RootStackParamList, 'Multijugador'>;

type Mode = {
  icon: ModeIconKind;
  /** Color propio de cada modo, para distinguirlos de un vistazo. */
  color: string;
  title: string;
  description: string;
  onPress?: () => void;
};

export default function MultiplayerScreen({ navigation }: Props) {
  const { user } = useOnline();
  const modes: Mode[] = [
    {
      icon: 'telefono',
      color: MODE_COLORS.telefono,
      title: 'En este teléfono',
      description:
        'Por turnos: cada jugador escribe su nombre y juega su ronda.',
      onPress: () => navigation.navigate('Jugadores'),
    },
    {
      icon: 'wifi',
      color: MODE_COLORS.wifi,
      title: 'Wi-Fi local',
      description:
        'Teléfonos en la misma red, sin internet, con el servidor en una PC.',
      onPress: () => navigation.navigate('Local'),
    },
    {
      icon: 'online',
      color: MODE_COLORS.online,
      title: 'Online',
      description: 'Crea una sala o únete con un código, usando tu cuenta.',
      onPress: () => navigation.navigate(user ? 'Online' : 'Cuenta'),
    },
  ];

  return (
    <Screen>
      <BackLink onPress={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.card}>
          <Text style={styles.title}>Multijugador</Text>
          <Text style={styles.subtitle}>Elige cómo quieren jugar</Text>

          <View style={styles.list}>
            {modes.map(mode => {
              const available = !!mode.onPress;
              return (
                <Pressable
                  key={mode.title}
                  onPress={mode.onPress}
                  disabled={!available}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !available }}
                  style={({ pressed }) => [
                    styles.mode,
                    available ? styles.modeAvailable : styles.modeSoon,
                    available && { backgroundColor: mode.color },
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.icon}>
                    <ModeIcon
                      kind={mode.icon}
                      color={available ? colors.white : colors.navyMuted}
                    />
                  </View>
                  <View style={styles.modeBody}>
                    <Text
                      style={[
                        styles.modeTitle,
                        available && styles.modeTitleAvailable,
                      ]}
                    >
                      {mode.title}
                    </Text>
                    <Text
                      style={[
                        styles.modeText,
                        available && styles.modeTextAvailable,
                      ]}
                    >
                      {mode.description}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Card>
      </ScrollView>
    </Screen>
  );
}

/** Verde, terracota y azul de la paleta: un color por modo. */
const MODE_COLORS = {
  telefono: colors.green,
  wifi: '#A7553F',
  online: colors.navy,
} as const;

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
  },
  subtitle: {
    fontFamily: fonts.medium,
    fontSize: scale(16),
    color: colors.green,
    marginTop: scale(4),
    marginBottom: scale(24),
  },
  list: {
    width: '100%',
    gap: scale(14),
  },
  mode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(14),
    borderRadius: scale(22),
    borderWidth: 2,
    paddingHorizontal: scale(16),
    paddingVertical: scale(16),
  },
  icon: {
    width: scale(52),
    height: scale(52),
    borderRadius: scale(26),
    backgroundColor: colors.whiteSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeBody: {
    flex: 1,
  },
  modeAvailable: {
    backgroundColor: colors.green,
    borderColor: colors.lavender,
    ...shadow,
  },
  modeSoon: {
    backgroundColor: colors.lavenderSoft,
    borderColor: colors.lavenderSoft,
  },
  pressed: {
    opacity: 0.85,
  },
  modeTitle: {
    fontFamily: fonts.semibold,
    fontSize: scale(19),
    color: colors.navy,
  },
  modeTitleAvailable: {
    color: colors.white,
  },
  modeText: {
    marginTop: scale(4),
    fontFamily: fonts.regular,
    fontSize: scale(14),
    lineHeight: scale(19),
    color: colors.navyMuted,
  },
  modeTextAvailable: {
    color: colors.white,
  },
});
