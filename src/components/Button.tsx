import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  TextStyle,
  ViewStyle,
} from 'react-native';
import Text from './Text';
import { tr } from '../i18n';
import { colors, fonts, scale, shadow } from '../styles/theme';

type Props = {
  label: string;
  onPress: () => void;
  /** Color de fondo (por defecto, el verde de la app). */
  color?: string;
  textColor?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityHint?: string;
};

/** Botón principal: redondeado, con borde lavanda y sombra suave. */
export default function Button({
  label,
  onPress,
  color = colors.green,
  textColor = colors.white,
  disabled = false,
  style,
  textStyle,
  accessibilityHint,
}: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityHint={tr(accessibilityHint)}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: color },
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Text
        style={[styles.text, { color: textColor }, textStyle]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: scale(52),
    paddingHorizontal: scale(22),
    borderRadius: scale(22),
    borderWidth: 2,
    borderColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  disabled: {
    opacity: 0.45,
    elevation: 0,
    shadowOpacity: 0,
  },
  text: {
    fontFamily: fonts.semibold,
    fontSize: scale(19),
  },
});
