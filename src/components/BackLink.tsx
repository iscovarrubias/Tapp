import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Text from './Text';
import { tr } from '../i18n';
import { colors, fonts, scale } from '../styles/theme';

/** Enlace discreto "‹ Atrás" sobre el fondo azul. */
export default function BackLink({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={tr('Atrás')}
      style={styles.link}
    >
      <Text style={styles.text}>‹ Atrás</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    alignSelf: 'flex-start',
    paddingHorizontal: scale(20),
    paddingVertical: scale(10),
  },
  text: {
    fontFamily: fonts.medium,
    fontSize: scale(16),
    color: colors.whiteMuted,
  },
});
