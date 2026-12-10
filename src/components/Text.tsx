import React from 'react';
import { Text as NativeText, type TextProps } from 'react-native';
import { tr } from '../i18n';

const translate = (node: React.ReactNode): React.ReactNode =>
  typeof node === 'string' ? tr(node) : node;

/**
 * Igual que <Text> de React Native, pero traduce automáticamente el texto
 * (y su etiqueta de accesibilidad) al idioma del dispositivo.
 */
export default function Text({
  children,
  accessibilityLabel,
  ...props
}: TextProps) {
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
      accessibilityLabel={
        accessibilityLabel ? tr(accessibilityLabel) : accessibilityLabel
      }
    >
      {content}
    </NativeText>
  );
}
