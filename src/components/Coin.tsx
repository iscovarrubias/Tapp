import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Text from './Text';
import { tr } from '../i18n';
import { colors, fonts, rankColors, scale } from '../styles/theme';

type Props = { size?: number; style?: StyleProp<ViewStyle> };

/** Moneda Πrfect: un círculo dorado con el símbolo π. */
export default function Coin({ size = scale(22), style }: Props) {
  return (
    <View
      style={[
        styles.coin,
        { width: size, height: size, borderRadius: size / 2 },
        style,
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text style={[styles.symbol, { fontSize: size * 0.62 }]}>π</Text>
    </View>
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
  coin: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: rankColors.oro,
    borderWidth: 2,
    borderColor: rankColors.oroClaro,
  },
  symbol: {
    fontFamily: fonts.bold,
    color: colors.white,
    marginTop: -1,
  },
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
