import React from 'react';
import {
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, isWideLayout, scale } from '../styles/theme';
import { useAppTheme } from '../stats/StatsContext';

type Props = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /**
   * pill: tarjeta crema con los extremos totalmente redondeados (menús).
   * arch: arco redondeado arriba y esquinas suaves abajo (pantalla de juego).
   */
  variant?: 'pill' | 'arch';
};

export const CARD_MAX_WIDTH = scale(520);
/** En pantallas anchas la tarjeta crece a lo ancho y los arcos son más bajos. */
export const CARD_MAX_WIDTH_WIDE = scale(1000);
/** Espacio azul que queda fuera de la tarjeta: enlace "Atrás" + margen inferior. */
export const CARD_VERTICAL_SPACE = scale(66);

/**
 * Redondeo de la tarjeta: esquinas amplias pero sin llegar a ser un óvalo
 * (antes era la mitad del ancho).
 */
const CARD_ROUNDNESS = 0.34;
export const cardRadius = (cardWidth: number) =>
  Math.min(scale(150), cardWidth * CARD_ROUNDNESS);

/** La tarjeta crema característica de la app. */
export default function Card({ children, style, variant = 'pill' }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const wide = isWideLayout(width, height);
  // En teléfonos angostos la tarjeta usa casi todo el ancho para que el
  // fondo azul no le quite espacio, dejando un borde azul parejo a los lados.
  const widthShare = width < 500 ? 0.92 : 0.9;
  const cardWidth = Math.min(
    width * widthShare,
    wide ? CARD_MAX_WIDTH_WIDE : CARD_MAX_WIDTH,
  );
  const radius = Math.min(
    cardRadius(cardWidth),
    wide ? height * 0.15 : Infinity,
  );

  // La tarjeta de los menús ocupa siempre el mismo alto en todas las
  // pantallas: el alto de la ventana menos el enlace superior y un margen.
  // Solo crece si el contenido no cabe (y entonces se desplaza).
  const flat = StyleSheet.flatten(style) ?? {};
  const available = Math.max(
    height - insets.top - insets.bottom - CARD_VERTICAL_SPACE,
    scale(320),
  );
  const minHeight =
    variant === 'pill'
      ? available
      : typeof flat.minHeight === 'number'
      ? Math.min(flat.minHeight, available)
      : flat.minHeight;

  const shape: ViewStyle =
    variant === 'pill'
      ? {
          borderRadius: radius,
          paddingTop: radius * 0.42,
          paddingBottom: radius * 0.42,
        }
      : {
          borderTopLeftRadius: radius,
          borderTopRightRadius: radius,
          borderBottomLeftRadius: scale(36),
          borderBottomRightRadius: scale(36),
          paddingTop: radius * 0.32,
          paddingBottom: scale(16),
        };

  return (
    <View
      style={[
        styles.card,
        { width: cardWidth },
        shape,
        { backgroundColor: theme.card },
        flat,
        { minHeight },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: 'center',
    alignItems: 'center',
    backgroundColor: colors.cream,
    paddingHorizontal: scale(24),
    overflow: 'hidden',
  },
});
