import React, { memo } from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import Text from './Text';
import { tr } from '../i18n';
import { colors, fonts, scale } from '../styles/theme';
import type { KeyboardMode } from '../utils/mathUtils';
import { BACKSPACE, KEY_ROWS } from '../utils/keyboardInput';

type Props = {
  mode: KeyboardMode;
  onKey: (key: string) => void;
  disabled?: boolean;
  height: number;
  style?: StyleProp<ViewStyle>;
};

const GAP = 8;

const ACCESSIBILITY_LABELS: Record<string, string> = {
  [BACKSPACE]: 'Borrar',
  '-': 'Cambiar signo',
  '.': 'Punto decimal',
  '^': 'Exponente',
};

/** Teclado numérico propio del juego (blanco sobre azul, borrar en vino). */
function Keyboard({ mode, onKey, disabled = false, height, style }: Props) {
  const rows = KEY_ROWS[mode];

  return (
    <View style={[styles.container, { height }, style]}>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map(key => {
            const isBackspace = key === BACKSPACE;
            // En el teclado algebraico el borrar ocupa dos espacios
            const flex = isBackspace ? 4 - row.length : 1;
            return (
              <Pressable
                key={key}
                onPress={() => onKey(key)}
                disabled={disabled}
                accessibilityRole="keyboardkey"
                accessibilityLabel={tr(ACCESSIBILITY_LABELS[key] ?? key)}
                style={({ pressed }) => [
                  styles.key,
                  { flex },
                  isBackspace ? styles.backspaceKey : styles.numberKey,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  onLight
                  style={[styles.keyText, isBackspace && styles.backspaceText]}
                >
                  {key === '-' ? '±' : key}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: scale(560),
    alignSelf: 'center',
    paddingHorizontal: scale(14),
    paddingVertical: GAP,
    gap: GAP,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    gap: GAP,
  },
  key: {
    borderRadius: scale(10),
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  numberKey: {
    backgroundColor: colors.white,
  },
  backspaceKey: {
    backgroundColor: colors.wine,
  },
  pressed: {
    opacity: 0.7,
  },
  keyText: {
    fontFamily: fonts.semibold,
    fontSize: scale(22),
    color: colors.navy,
  },
  backspaceText: {
    color: colors.white,
    fontSize: scale(24),
  },
});

// El reloj del juego redibuja la pantalla cada segundo: el teclado solo se
// redibuja si cambian sus props.
export default memo(Keyboard);
