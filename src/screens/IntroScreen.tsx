import React, { useCallback, useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import Video from 'react-native-video';
import type { StackScreenProps } from '@react-navigation/stack';
import type { RootStackParamList } from '../types';
import { tr } from '../i18n';
import { cardMetrics } from '../components/Card';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../stats/StatsContext';
import { colors, fonts, scale } from '../styles/theme';


const LOGO = require('../../assets/LOGO.png');
/** Logo en color crema, para el modo oscuro. */
const LOGO_LIGHT = require('../../assets/LOGO-claro.png');
type Props = StackScreenProps<RootStackParamList, 'Intro'>;

/**
 * true: muestra el video assets/videos/Intro.mp4 (solo en el teléfono).
 * false: muestra la intro animada hecha con código (también en la web).
 */
const USE_VIDEO_INTRO = false;

/** Tiempo máximo del video, por si no avisa que terminó. */
const MAX_VIDEO_MS = 6000;
const useNative = Platform.OS !== 'web';

export default function IntroScreen({ navigation }: Props) {
  const done = useRef(false);
  const theme = useAppTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  // replace: así el botón "atrás" desde Inicio no vuelve a mostrar la intro
  const finish = useCallback(() => {
    if (!done.current) {
      done.current = true;
      navigation.replace('Home');
    }
  }, [navigation]);

  const card = useRef(new Animated.Value(0)).current;
  const logo = useRef(new Animated.Value(0)).current;
  const tagline = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (USE_VIDEO_INTRO && Platform.OS !== 'web') {
      const timer = setTimeout(finish, MAX_VIDEO_MS);
      return () => clearTimeout(timer);
    }
    const animation = Animated.sequence([
      Animated.spring(card, {
        toValue: 1,
        friction: 7,
        tension: 50,
        useNativeDriver: useNative,
      }),
      Animated.timing(logo, {
        toValue: 1,
        duration: 450,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: useNative,
      }),
      Animated.timing(tagline, {
        toValue: 1,
        duration: 350,
        useNativeDriver: useNative,
      }),
      Animated.delay(700),
      Animated.timing(fade, {
        toValue: 0,
        duration: 300,
        useNativeDriver: useNative,
      }),
    ]);
    animation.start(({ finished }) => finished && finish());
    return () => animation.stop();
  }, [card, logo, tagline, fade, finish]);

  if (USE_VIDEO_INTRO && Platform.OS !== 'web') {
    return (
      <Pressable
        style={styles.video}
        onPress={finish}
        accessibilityLabel={tr('Saltar introducción')}
      >
        <StatusBar hidden />
        <Video
          source={require('../../assets/videos/Intro.mp4')}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          onEnd={finish}
          onError={finish}
          muted
          repeat={false}
          playInBackground={false}
        />
      </Pressable>
    );
  }

  // La tarjeta de la intro mide lo mismo que la del inicio en cualquier
  // pantalla (teléfono, tablet, horizontal o computador).
  const { cardWidth, cardHeight, radius } = cardMetrics(width, height, insets);
  const logoWidth = Math.min(cardWidth * 0.72, scale(300));

  return (
    <Pressable
      style={[styles.container, { backgroundColor: theme.background }]}
      onPress={finish}
      accessibilityLabel={tr('Saltar introducción')}
    >
      <StatusBar barStyle="light-content" backgroundColor={theme.background} />
      <Animated.View
        style={[
          styles.card,
          {
            width: cardWidth,
            height: cardHeight,
            borderRadius: radius,
            backgroundColor: theme.card,
            opacity: Animated.multiply(card, fade),
            transform: [
              {
                scale: card.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.6, 1],
                }),
              },
            ],
          },
        ]}
      >
        <Animated.View
          style={{
            opacity: logo,
            transform: [
              {
                translateY: logo.interpolate({
                  inputRange: [0, 1],
                  outputRange: [scale(24), 0],
                }),
              },
            ],
          }}
        >
          <Image
            source={theme.dark ? LOGO_LIGHT : LOGO}
            style={[styles.logo, { width: logoWidth }]}
            resizeMode="contain"
            accessibilityLabel={tr('Logo de la app')}
          />
        </Animated.View>
        <Animated.Text style={[styles.tagline, { opacity: tagline }]}>
          {tr('Juego educativo de matemáticas')}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  video: {
    flex: 1,
    backgroundColor: colors.black,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: scale(20),
  },
  logo: {
    aspectRatio: 1200 / 364,
  },
  tagline: {
    marginTop: scale(16),
    fontFamily: fonts.semibold,
    fontSize: scale(18),
    color: colors.navy,
    textAlign: 'center',
  },
});
