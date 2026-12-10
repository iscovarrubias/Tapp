import React, { useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import Text from '../components/Text';
import Screen from '../components/Screen';
import Card from '../components/Card';
import BackLink from '../components/BackLink';
import { tr } from '../i18n';
import { SERVER_URL } from '../online/config';
import { api } from '../online/api';
import { useOnline } from '../online/OnlineContext';
import { useStats } from '../stats/StatsContext';
import { setTutorialSeen } from '../onboarding/tutorial';
import type { RootStackParamList } from '../types';
import { colors, fonts, scale } from '../styles/theme';

type Props = StackScreenProps<RootStackParamList, 'Ajustes'>;

export const APP_VERSION = '1.0.0';

export default function SettingsScreen({ navigation }: Props) {
  const { wallet, accessibleMode, screenReader, setSetting } = useStats();
  const { user, token, logout } = useOnline();
  const hasAccount = !!token && !!user && !user.invitado;
  // Borrar la cuenta pide confirmar con un segundo toque
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteState, setDeleteState] = useState<string | null>(null);
  const deleteAccount = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    if (!token) {
      return;
    }
    setDeleteState('Borrando…');
    try {
      await api.deleteAccount(token);
      await logout();
      setConfirmDelete(false);
      setDeleteState('Tu cuenta y sus datos se borraron.');
    } catch (e) {
      setDeleteState((e as Error).message);
    }
  };

  return (
    <Screen>
      <BackLink onPress={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.card}>
          <Text style={styles.title}>Ajustes</Text>

          <View style={styles.group}>
            <Toggle
              label="Modo accesible"
              hint={
                screenReader
                  ? 'Activado porque usas un lector de pantalla'
                  : 'Más tiempo, ejercicios leídos en voz alta y respuesta con micrófono'
              }
              value={accessibleMode}
              disabled={screenReader}
              onChange={on => setSetting('accessibleMode', on)}
            />
            <Toggle
              label="Sonidos"
              hint="Sonidos suaves al responder"
              value={wallet.sound}
              onChange={on => setSetting('sound', on)}
            />
            <Toggle
              label="Vibración"
              hint="Una vibración corta al responder"
              value={wallet.vibration}
              onChange={on => setSetting('vibration', on)}
            />
            <Toggle
              label="Modo oscuro"
              hint="Tarjetas oscuras, ideal para jugar de noche"
              value={wallet.darkMode}
              onChange={on => setSetting('darkMode', on)}
            />
          </View>

          <View style={styles.group}>
            <Row
              label={
                user && !user.invitado ? `Cuenta: ${user.usuario}` : 'Cuenta'
              }
              onPress={() => navigation.navigate('Cuenta')}
            />
            <Row
              label="Ver el tutorial otra vez"
              onPress={async () => {
                await setTutorialSeen(false);
                navigation.popTo('Home');
              }}
            />
            <Row
              label="Política de privacidad"
              onPress={() =>
                Linking.openURL(`${SERVER_URL}/privacidad.html`).catch(() => {})
              }
            />
          </View>

          {hasAccount && (
            <View style={styles.group}>
              <Pressable
                onPress={deleteAccount}
                accessibilityRole="button"
                accessibilityHint={tr(
                  'Borra tu cuenta y su progreso del servidor. No se puede deshacer.',
                )}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <Text style={[styles.rowLabel, styles.danger, styles.rowText]}>
                  {confirmDelete
                    ? 'Toca otra vez para borrar tu cuenta'
                    : 'Borrar mi cuenta'}
                </Text>
              </Pressable>
              {confirmDelete && (
                <Text style={styles.deleteHint}>
                  Se borran tu cuenta, tu progreso guardado, tus puntajes del
                  desafío y tus amigos. No se puede deshacer. Lo guardado en
                  este dispositivo se mantiene.
                </Text>
              )}
            </View>
          )}
          {deleteState && (
            <Text style={styles.deleteState} accessibilityLiveRegion="polite">
              {deleteState}
            </Text>
          )}

          <Text style={styles.version}>{`Πrfect ${APP_VERSION}`}</Text>
        </Card>
      </ScrollView>
    </Screen>
  );
}

function Toggle({
  label,
  hint,
  value,
  disabled,
  onChange,
}: {
  label: string;
  hint: string;
  value: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <Pressable
      onPress={() => !disabled && onChange(!value)}
      accessibilityRole="switch"
      accessibilityLabel={tr(label)}
      accessibilityHint={tr(hint)}
      accessibilityState={{ checked: value, disabled }}
      style={styles.row}
    >
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowHint}>{hint}</Text>
      </View>
      <Switch
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ false: colors.lavenderSoft, true: colors.green }}
        thumbColor={colors.white}
        // En la web el círculo encendido usa otra propiedad
        {...({ activeThumbColor: colors.white } as object)}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      />
    </Pressable>
  );
}

function Row({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Text style={[styles.rowLabel, styles.rowText]}>{label}</Text>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingBottom: scale(20),
  },
  card: {
    alignItems: 'stretch',
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: scale(32),
    lineHeight: scale(40),
    color: colors.navy,
    textAlign: 'center',
    marginBottom: scale(12),
  },
  group: {
    marginTop: scale(16),
    borderRadius: scale(20),
    backgroundColor: colors.navySoft,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(12),
    paddingHorizontal: scale(16),
    paddingVertical: scale(14),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.lavenderSoft,
  },
  pressed: {
    opacity: 0.7,
  },
  rowText: {
    flex: 1,
  },
  rowLabel: {
    fontFamily: fonts.semibold,
    fontSize: scale(16),
    color: colors.navy,
  },
  rowHint: {
    fontFamily: fonts.regular,
    fontSize: scale(13),
    color: colors.navyMuted,
    marginTop: scale(2),
  },
  chevron: {
    fontFamily: fonts.medium,
    fontSize: scale(22),
    color: colors.navyMuted,
  },
  danger: {
    color: colors.wine,
  },
  deleteHint: {
    fontFamily: fonts.regular,
    fontSize: scale(13),
    color: colors.navyMuted,
    paddingHorizontal: scale(16),
    paddingBottom: scale(14),
  },
  deleteState: {
    fontFamily: fonts.medium,
    fontSize: scale(14),
    color: colors.navy,
    textAlign: 'center',
    marginTop: scale(12),
  },
  version: {
    fontFamily: fonts.regular,
    fontSize: scale(13),
    color: colors.navyMuted,
    textAlign: 'center',
    marginTop: scale(24),
  },
});
