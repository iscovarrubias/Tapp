import React from 'react';
import {
  Image,
  ImageStyle,
  StyleProp,
  StyleSheet,
  View,
} from 'react-native';
import Text from './Text';
import { tr } from '../i18n';
import { colors, fonts, scale } from '../styles/theme';

type Props = { size?: number; style?: StyleProp<ImageStyle> };

const COIN = require('../../assets/coin.png');

/** Moneda Πrfect: un ícono dorado con el símbolo π (una sola imagen). */
export default function Coin({ size = scale(22), style }: Props) {
  return (
    <Image
      source={COIN}
      style={[{ width: size, height: size }, style]}
      resizeMode="contain"
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}

/** Cantidad de monedas con su ícono. */
export function CoinAmount({
  amount,
  light = false,
  size,
}: {
  amount: number;
  /** Texto blanco (sobre el fondo azul). */
  light?: boolean;
  size?: number;
}) {
  return (
    <View
      style={styles.amount}
      accessible
      accessibilityLabel={tr(
        `${amount} ${amount === 1 ? 'moneda' : 'monedas'}`,
      )}
    >
      <Coin size={size} />
      <Text style={[styles.amountText, light && styles.light]}>{amount}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  amount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(6),
  },
  amountText: {
    fontFamily: fonts.bold,
    fontSize: scale(17),
    color: colors.navy,
  },
  light: {
    color: colors.white,
  },
});
