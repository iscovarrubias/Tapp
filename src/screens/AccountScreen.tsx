import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Text from '../components/Text';
import { tr } from '../i18n';
import type { StackScreenProps } from '@react-navigation/stack';
import type { RootStackParamList } from '../types';
import Screen from '../components/Screen';
import Card from '../components/Card';
import Button from '../components/Button';
import BackLink from '../components/BackLink';
import TextField from '../components/TextField';
import { useOnline } from '../online/OnlineContext';
import { colors, fonts, scale } from '../styles/theme';

type Props = StackScreenProps<RootStackParamList, 'Cuenta'>;

export default function AccountScreen({ navigation }: Props) {
  const { login, register } = useOnline();
  const [mode, setMode] = useState<'login' | 'registro'>('login');
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [clave2, setClave2] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRegister = mode === 'registro';

  const submit = async () => {
    setError(null);
    if (isRegister && clave !== clave2) {
      setError('Las contraseñas no coinciden');
      return;
    }
    setBusy(true);
    try {
      await (isRegister ? register(usuario, clave) : login(usuario, clave));
      // Si vino desde Amigos, Desafío o Ajustes, vuelve ahí; si no, al modo online
      const { routes, index } = navigation.getState();
      const from = routes[index - 1]?.name;
      if (from === 'Amigos' || from === 'Desafio' || from === 'Ajustes') {
        navigation.goBack();
      } else {
        navigation.replace('Online');
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <BackLink onPress={() => navigation.goBack()} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Card style={styles.card}>
            <Text style={styles.title}>
              {isRegister ? 'Crea tu cuenta' : 'Inicia sesión'}
            </Text>
            <Text style={styles.subtitle}>
              Para jugar online necesitas una cuenta
            </Text>

            <View style={styles.tabs}>
              {(['login', 'registro'] as const).map(tab => (
                <Pressable
                  key={tab}
                  onPress={() => {
                    setMode(tab);
                    setError(null);
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: mode === tab }}
                  style={[styles.tab, mode === tab && styles.tabActive]}
                >
                  <Text
                    style={[
                      styles.tabText,
                      mode === tab && styles.tabTextActive,
                    ]}
                  >
                    {tab === 'login' ? 'Entrar' : 'Registrarme'}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.form}>
              <TextField
                value={usuario}
                onChangeText={setUsuario}
                placeholder={tr('Usuario')}
                autoCapitalize="none"
                maxLength={16}
                textContentType="username"
                accessibilityLabel={tr('Usuario')}
              />
              <TextField
                value={clave}
                onChangeText={setClave}
                placeholder={tr('Contraseña')}
                secureTextEntry
                autoCapitalize="none"
                textContentType={isRegister ? 'newPassword' : 'password'}
                accessibilityLabel={tr('Contraseña')}
              />
              {isRegister && (
                <TextField
                  value={clave2}
                  onChangeText={setClave2}
                  placeholder={tr('Repite la contraseña')}
                  secureTextEntry
                  autoCapitalize="none"
                  textContentType="newPassword"
                  accessibilityLabel={tr('Repite la contraseña')}
                />
              )}
            </View>

            {isRegister && (
              <Text style={styles.hint}>
                Usuario de 3 a 16 letras o números, contraseña de 6 o más
                caracteres
              </Text>
            )}
            {error && <Text style={styles.error}>{error}</Text>}

            <Button
              label={isRegister ? 'Crear cuenta' : 'Entrar'}
              onPress={submit}
              disabled={busy || !usuario || !clave}
              style={styles.submit}
            />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: scale(20),
  },
  card: {
    justifyContent: 'center',
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: scale(32),
    lineHeight: scale(40),
    color: colors.navy,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: fonts.medium,
    fontSize: scale(15),
    color: colors.green,
    textAlign: 'center',
    marginTop: scale(4),
    marginBottom: scale(20),
  },
  tabs: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    backgroundColor: colors.lavenderSoft,
    borderRadius: scale(20),
    padding: scale(4),
    marginBottom: scale(16),
  },
  tab: {
    flex: 1,
    paddingVertical: scale(9),
    borderRadius: scale(16),
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: colors.navy,
  },
  tabText: {
    fontFamily: fonts.semibold,
    fontSize: scale(15),
    color: colors.navy,
  },
  tabTextActive: {
    color: colors.white,
  },
  form: {
    alignSelf: 'stretch',
    gap: scale(12),
  },
  hint: {
    marginTop: scale(10),
    fontFamily: fonts.regular,
    fontSize: scale(13),
    color: colors.navyMuted,
    textAlign: 'center',
  },
  error: {
    marginTop: scale(12),
    fontFamily: fonts.medium,
    fontSize: scale(14),
    color: colors.wine,
    textAlign: 'center',
  },
  submit: {
    marginTop: scale(22),
    minWidth: scale(200),
  },
});
