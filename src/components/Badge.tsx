import React from 'react';
import { StyleSheet, View } from 'react-native';
import Text from './Text';
import { colors, fonts, rankColors, scale } from '../styles/theme';

type Props = {
  mark: string;
  unlocked: boolean;
  size?: number;
};

/** Insignia de un logro: un círculo con un número o letra, sin íconos. */
export default function Badge({ mark, unlocked, size = scale(52) }: Props) {
  return (
    <View
      style={[
        styles.outer,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: Math.max(2, size * 0.06),
        },
        unlocked ? styles.outerOn : styles.outerOff,
      ]}
    >
      <Text
        style={[
          styles.mark,
          { fontSize: size * (mark.length > 2 ? 0.3 : 0.38) },
          unlocked ? styles.markOn : styles.markOff,
        ]}
        numberOfLines={1}
      >
        {mark}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerOn: {
    backgroundColor: rankColors.oro,
    borderColor: rankColors.oroClaro,
  },
  outerOff: {
    backgroundColor: colors.navySoft,
    borderColor: colors.lavenderSoft,
  },
  mark: {
    fontFamily: fonts.bold,
  },
  markOn: {
    color: colors.white,
  },
  markOff: {
    color: colors.lavender,
  },
});
