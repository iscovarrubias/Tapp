import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, scale } from '../styles/theme';

export type ModeIconKind = 'telefono' | 'wifi' | 'online';

type Props = {
  kind: ModeIconKind;
  /** Color del trazo. */
  color?: string;
  size?: number;
};

/**
 * Íconos simples dibujados con vistas (sin imágenes ni emojis):
 * un teléfono, la señal de Wi-Fi y un globo para online.
 */
export default function ModeIcon({
  kind,
  color = colors.white,
  size = scale(30),
}: Props) {
  const stroke = Math.max(2, Math.round(size * 0.09));

  if (kind === 'telefono') {
    const w = size * 0.6;
    return (
      <View style={[styles.box, { width: size, height: size }]}>
        <View
          style={[
            styles.phone,
            {
              width: w,
              height: size,
              borderRadius: w * 0.22,
              borderWidth: stroke,
              borderColor: color,
              paddingBottom: stroke * 1.2,
            },
          ]}
        >
          <View
            style={{
              width: w * 0.32,
              height: stroke,
              borderRadius: stroke,
              backgroundColor: color,
            }}
          />
        </View>
      </View>
    );
  }

  if (kind === 'wifi') {
    // Tres arcos concéntricos (bordes superiores de círculos) y un punto.
    const arcs = [1, 0.66, 0.33];
    return (
      <View style={[styles.box, { width: size, height: size }]}>
        <View
          style={{
            width: size,
            height: size * 0.82,
            alignItems: 'center',
            overflow: 'hidden',
          }}
        >
          {arcs.map(f => {
            const d = size * 1.1 * f;
            return (
              <View
                key={f}
                style={{
                  position: 'absolute',
                  top: size * 0.12 + (size * 1.1 - d) / 2,
                  width: d,
                  height: d,
                  borderRadius: d / 2,
                  borderWidth: stroke,
                  borderColor: 'transparent',
                  borderTopColor: color,
                }}
              />
            );
          })}
        </View>
        <View
          style={{
            position: 'absolute',
            top: size * 0.62,
            width: stroke * 1.9,
            height: stroke * 1.9,
            borderRadius: stroke,
            backgroundColor: color,
          }}
        />
      </View>
    );
  }

  // Globo: círculo, meridiano ovalado y dos paralelos.
  return (
    <View style={[styles.box, { width: size, height: size }]}>
      <View
        style={[
          styles.globe,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: stroke,
            borderColor: color,
          },
        ]}
      >
        <View
          style={{
            position: 'absolute',
            width: size * 0.46,
            height: size,
            borderRadius: size / 2,
            borderWidth: stroke,
            borderColor: color,
            top: -stroke,
          }}
        />
        <View
          style={{
            position: 'absolute',
            width: size,
            height: stroke,
            backgroundColor: color,
          }}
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
  phone: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  globe: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
