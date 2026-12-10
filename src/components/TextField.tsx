import React from 'react';
import { StyleSheet, TextInput, TextInputProps } from 'react-native';
import { colors, fonts, scale } from '../styles/theme';

/** Campo de texto con el estilo de la app (blanco, borde lavanda). */
export default function TextField({ style, ...props }: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={colors.lavender}
      autoCorrect={false}
      {...props}
      style={[styles.input, style]}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    alignSelf: 'stretch',
    minHeight: scale(52),
    borderRadius: scale(16),
    borderWidth: 2,
    borderColor: colors.lavender,
    backgroundColor: colors.white,
    paddingHorizontal: scale(16),
    fontFamily: fonts.medium,
    fontSize: scale(18),
    color: colors.navy,
  },
});
