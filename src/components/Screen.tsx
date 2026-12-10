import React from 'react';
import {
  StatusBar,
  StyleSheet,
  View,
  ViewStyle,
  StyleProp,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../styles/theme';
import { useAppTheme } from '../stats/StatsContext';

type Props = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Respeta también el borde inferior (gestos / barra de navegación). */
  bottomInset?: boolean;
};

/** Fondo azul de la app, con márgenes para notch y barra de estado. */
export default function Screen({ children, style, bottomInset = true }: Props) {
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const padding = {
    paddingTop: insets.top,
    paddingBottom: bottomInset ? insets.bottom : 0,
  };
  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: theme.background },
        padding,
        style,
      ]}
    >
      <StatusBar barStyle="light-content" backgroundColor={theme.background} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.navy,
  },
});
