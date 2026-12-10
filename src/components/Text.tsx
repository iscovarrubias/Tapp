import React from 'react';
import { StyleSheet, Text as NativeText, type TextProps } from 'react-native';
import { tr } from '../i18n';
import { useAppTheme } from '../stats/StatsContext';
import { colors } from '../styles/theme';
import { darkText } from '../styles/themes';

const translate = (node: React.ReactNode): React.ReactNode =>
  typeof node === 'string' ? tr(node) : node;

/**
 * Igual que <Text> de React Native, pero traduce automáticamente el texto
 * (y su etiqueta de accesibilidad) al idioma del dispositivo.
 */
type Props = TextProps & {
  /**
   * El texto está sobre una superficie clara fija (tecla blanca, campo de
   * respuesta, opción lavanda): en modo oscuro conserva su color.
   */
  onLight?: boolean;
};

/** En modo oscuro, los azules del texto pasan a tonos claros. */
const DARK_SWAP: Record<string, string> = {
  [colors.navy]: darkText.text,
  [colors.navyMuted]: darkText.muted,
  [colors.wine]: darkText.wine,
};

export default function Text({
  children,
  accessibilityLabel,
  onLight = false,
  style,
  ...props
}: Props) {
  const theme = useAppTheme();
  let finalStyle = style;
  if (theme.dark && !onLight) {
    const color = StyleSheet.flatten(style)?.color;
    const swap = typeof color === 'string' ? DARK_SWAP[color] : undefined;
    if (swap) {
      finalStyle = [style, { color: swap }];
    }
  }
  let content: React.ReactNode;
  if (
    Array.isArray(children) &&
    children.every(c => typeof c === 'string' || typeof c === 'number')
  ) {
    // Texto con partes variables ("3 de 5 seleccionadas"): se traduce entero
    // y, si la frase completa no está en el diccionario, por partes
    const whole = children.join('');
    const translated = tr(whole);
    content =
      translated !== whole
        ? translated
        : React.Children.map(children, translate);
  } else {
    content = Array.isArray(children)
      ? React.Children.map(children, translate)
      : translate(children);
  }
  return (
    <NativeText
      {...props}
      style={finalStyle}
      accessibilityLabel={
        accessibilityLabel ? tr(accessibilityLabel) : accessibilityLabel
      }
    >
      {content}
    </NativeText>
  );
}
