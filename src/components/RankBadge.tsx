import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Text from './Text';
import { tr } from '../i18n';
import { colors, fonts, scale } from '../styles/theme';
import { rankFor } from '../utils/streak';
import Flame from './Flame';

type Props = {
  /** Días de racha diaria. */
  days: number;
  /** Muestra también los días de racha. */
  showDays?: boolean;
  size?: 'small' | 'normal';
  style?: StyleProp<ViewStyle>;
};

/** Insignia del rango de racha (Novato, Bronce, Plata, Oro, Diamante, Leyenda). */
export default function RankBadge({
  days,
  showDays = true,
  size = 'small',
  style,
}: Props) {
  const rank = rankFor(days);
  const small = size === 'small';
  const withDays = showDays && days > 0;
  return (
    <View
      style={[
        styles.badge,
        small ? styles.small : styles.normal,
        { backgroundColor: rank.color },
        style,
      ]}
      accessibilityLabel={tr(
        `Rango ${rank.name}, racha de ${days} ${days === 1 ? 'día' : 'días'}`,
      )}
    >
      <Text
        style={[styles.text, small ? styles.textSmall : styles.textNormal]}
        numberOfLines={1}
      >
        {rank.name}
      </Text>
      {withDays && (
        <>
          <Flame size={small ? scale(12) : scale(15)} color={colors.white} />
          <Text
            style={[styles.text, small ? styles.textSmall : styles.textNormal]}
          >
            {days}
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(4),
    flexShrink: 0,
    alignSelf: 'center',
    borderRadius: scale(20),
  },
  small: {
    paddingHorizontal: scale(9),
    paddingVertical: scale(2),
  },
  normal: {
    paddingHorizontal: scale(14),
    paddingVertical: scale(5),
  },
  text: {
    fontFamily: fonts.semibold,
    color: colors.white,
  },
  textSmall: {
    fontSize: scale(12),
  },
  textNormal: {
    fontSize: scale(15),
  },
});
