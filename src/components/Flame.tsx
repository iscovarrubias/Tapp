import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, difficultyColors } from '../styles/theme';

type Props = {
  size?: number;
  color?: string;
  /** Apagada (racha en 0). */
  off?: boolean;
};

/** Ícono de racha: una llama dibujada (gota girada), sin emojis. */
export default function Flame({
  size = 16,
  color = difficultyColors[4],
  off = false,
}: Props) {
  const outer = size * 0.72;
  return (
    <View
      style={[styles.box, { width: size, height: size }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View
        style={[
          styles.drop,
          {
            width: outer,
            height: outer,
            borderRadius: outer / 2,
            backgroundColor: off ? colors.lavender : color,
            marginTop: size * 0.18,
          },
          styles.point,
        ]}
      >
        <View
          style={[
            styles.core,
            {
              width: outer * 0.45,
              height: outer * 0.45,
              borderRadius: outer * 0.225,
            },
            styles.point,
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  drop: {
    transform: [{ rotate: '-45deg' }],
    alignItems: 'center',
    justifyContent: 'center',
  },
  point: {
    borderTopRightRadius: 0,
  },
  core: {
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    marginTop: '20%',
    marginRight: '20%',
  },
});
