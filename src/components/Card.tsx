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
 * Radio fijo de rectángulo redondeado: nunca se ve como un círculo ni un
 * óvalo, sea cual sea el tamaño de la pantalla.
 */
export const cardRadius = (cardWidth: number) =>
  Math.min(scale(56), cardWidth * 0.14);

/**
 * Medidas de la tarjeta crema para una ventana. Las usan la tarjeta y la
 * intro, para que la intro tenga la misma forma que el Inicio.
 */
export function cardMetrics(
  width: number,
  height: number,
  insets: { top: number; bottom: number },
) {
  const wide = isWideLayout(width, height);
  // En teléfonos angostos la tarjeta usa casi todo el ancho, dejando un
  // borde azul parejo a los lados.
  const widthShare = width < 500 ? 0.92 : 0.9;
  const cardWidth = Math.min(
    width * widthShare,
    wide ? CARD_MAX_WIDTH_WIDE : CARD_MAX_WIDTH,
  );
  // Alto: la ventana menos el enlace superior y un margen.
  const cardHeight = Math.max(
    height - insets.top - insets.bottom - CARD_VERTICAL_SPACE,
    scale(320),
  );
  return { wide, cardWidth, cardHeight, radius: cardRadius(cardWidth) };
}

/** La tarjeta crema característica de la app. */
export default function Card({ children, style, variant = 'pill' }: Props) {
  const theme = useAppTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { cardWidth, cardHeight, radius } = cardMetrics(width, height, insets);

  // La tarjeta de los menús ocupa siempre el mismo alto en todas las
  // pantallas. Solo crece si el contenido no cabe (y entonces se desplaza).
  const flat = StyleSheet.flatten(style) ?? {};
  const minHeight =
    variant === 'pill'
      ? cardHeight
      : typeof flat.minHeight === 'number'
      ? Math.min(flat.minHeight, cardHeight)
      : flat.minHeight;

  const shape: ViewStyle =
    variant === 'pill'
      ? {
          borderRadius: radius,
          paddingTop: scale(32),
          paddingBottom: scale(32),
        }
      : {
          borderTopLeftRadius: radius,
          borderTopRightRadius: radius,
          borderBottomLeftRadius: radius,
          borderBottomRightRadius: radius,
          paddingTop: scale(24),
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
