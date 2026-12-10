import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import Text from '../components/Text';
import { tr } from '../i18n';
import type { StackScreenProps } from '@react-navigation/stack';
import type { RootStackParamList } from '../types';
import Screen from '../components/Screen';
import Card from '../components/Card';
import Button from '../components/Button';
import StreakCard from '../components/StreakCard';
import { CoinAmount } from '../components/Coin';
import { useStats } from '../stats/StatsContext';
import Tutorial from '../components/Tutorial';
import { setTutorialSeen, tutorialSeen } from '../onboarding/tutorial';
import { colors, fonts, isWideLayout, scale } from '../styles/theme';
import { dayKey } from '../utils/streak';


const LOGO = require('../../assets/LOGO.png');
/** Logo en color crema, para el modo oscuro. */
const LOGO_LIGHT = require('../../assets/LOGO-claro.png');
type Props = StackScreenProps<RootStackParamList, 'Home'>;

export default function HomeScreen({ navigation }: Props) {
  const { width, height } = useWindowDimensions();
  // En pantallas anchas: logo a la izquierda, racha y botones a la derecha
  const wide = isWideLayout(width, height);
  const { wallet, plus, dailyAvailable, totals, theme } = useStats();
  const [showTutorial, setShowTutorial] = useState(false);
  // La primera vez (o si se pidió en Ajustes) se muestra el tutorial
  useFocusEffect(
    useCallback(() => {
      let active = true;
      tutorialSeen().then(seen => active && setShowTutorial(!seen));
      return () => {
        active = false;
      };
    }, []),
  );
  const challengeDone = totals.lastChallenge?.day === dayKey();

  return (
    <Screen>
      <View style={styles.topBar}>
        {plus ? <Text style={styles.plusBadge}>Πrfect Plus</Text> : <View />}
        <Pressable
          onPress={() => navigation.navigate('Tienda')}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={tr(`Tienda, tienes ${wallet.coins} monedas`)}
          style={({ pressed }) => [styles.shop, pressed && styles.pressed]}
        >
          <CoinAmount amount={wallet.coins} light />
          <Text style={styles.shopText}>Tienda</Text>
          {dailyAvailable && <View style={styles.dot} />}
        </Pressable>
      </View>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Card style={[styles.card, wide && styles.cardWide]}>
          <View style={[styles.content, wide && styles.contentWide]}>
            <View style={[styles.brand, wide && styles.column]}>
              <Image
                source={theme.dark ? LOGO_LIGHT : LOGO}
                style={styles.logo}
                resizeMode="contain"
                accessibilityLabel={tr('Logo de la app')}
              />
              <Text style={styles.tagline}>Juego educativo de matemáticas</Text>
            </View>

            <View style={[styles.actions, wide && styles.columnWide]}>
              <StreakCard onPress={() => navigation.navigate('Progreso')} />
              <Button
                label="Jugar"
                onPress={() => navigation.navigate('Menu')}
                style={styles.play}
              />
              <Button
                label="Desafío diario"
                onPress={() => navigation.navigate('Desafio')}
                color={challengeDone ? colors.lavender : colors.navy}
                style={[styles.play, styles.secondary]}
                accessibilityHint={tr(
                  challengeDone
                    ? 'Ya jugaste el desafío de hoy'
                    : 'Los mismos ejercicios para todos',
                )}
              />
              <Button
                label="Multijugador"
                onPress={() => navigation.navigate('Multijugador')}
                color={colors.lavender}
                style={[styles.play, styles.secondary]}
              />
              <View style={styles.links}>
                <Pressable
                  onPress={() => navigation.navigate('Progreso')}
                  accessibilityRole="button"
                  hitSlop={8}
                >
                  <Text style={styles.link}>Progreso</Text>
                </Pressable>
                <Pressable
                  onPress={() => navigation.navigate('Amigos')}
                  accessibilityRole="button"
                  hitSlop={8}
                >
                  <Text style={styles.link}>Amigos</Text>
                </Pressable>
                <Pressable
                  onPress={() => navigation.navigate('Ajustes')}
                  accessibilityRole="button"
                  hitSlop={8}
                >
                  <Text style={styles.link}>Ajustes</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Card>
      </ScrollView>
      <Tutorial
        visible={showTutorial}
        onClose={() => {
          setShowTutorial(false);
          setTutorialSeen(true);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: scale(20),
    paddingTop: scale(8),
  },
  plusBadge: {
    fontFamily: fonts.semibold,
    fontSize: scale(14),
    color: colors.white,
    backgroundColor: colors.green,
    paddingHorizontal: scale(12),
    paddingVertical: scale(4),
    borderRadius: scale(14),
    overflow: 'hidden',
  },
  shop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(10),
    paddingLeft: scale(10),
    paddingRight: scale(14),
    paddingVertical: scale(6),
    borderRadius: scale(20),
    backgroundColor: colors.whiteSoft,
  },
  shopText: {
    fontFamily: fonts.medium,
    fontSize: scale(15),
    color: colors.whiteMuted,
  },
  dot: {
    position: 'absolute',
    top: scale(2),
    right: scale(2),
    width: scale(10),
    height: scale(10),
    borderRadius: scale(5),
    backgroundColor: colors.wine,
  },
  pressed: {
    opacity: 0.8,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: scale(16),
  },
  card: {
    justifyContent: 'center',
  },
  cardWide: {
    paddingHorizontal: scale(72),
  },
  content: {
    width: '100%',
    alignItems: 'center',
  },
  contentWide: {
    flexDirection: 'row',
    gap: scale(28),
  },
  column: {
    flex: 1,
    width: 'auto',
    marginBottom: 0,
  },
  columnWide: {
    flex: 1.25,
    width: 'auto',
  },
  brand: {
    width: '100%',
    alignItems: 'center',
    marginBottom: scale(32),
  },
  logo: {
    width: '92%',
    aspectRatio: 1200 / 364,
    marginBottom: scale(18),
  },
  tagline: {
    fontFamily: fonts.semibold,
    fontSize: scale(20),
    color: colors.navy,
    textAlign: 'center',
  },
  actions: {
    width: '100%',
    alignItems: 'center',
  },
  play: {
    minWidth: scale(220),
  },
  links: {
    flexDirection: 'row',
    gap: scale(28),
    marginTop: scale(22),
  },
  link: {
    fontFamily: fonts.medium,
    fontSize: scale(14),
    color: colors.navyMuted,
    textDecorationLine: 'underline',
  },
  secondary: {
    marginTop: scale(14),
  },
});
