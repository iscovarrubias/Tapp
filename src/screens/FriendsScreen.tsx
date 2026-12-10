import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import Text from '../components/Text';
import Screen from '../components/Screen';
import Card from '../components/Card';
import Button from '../components/Button';
import BackLink from '../components/BackLink';
import TextField from '../components/TextField';
import Flame from '../components/Flame';
import { tr } from '../i18n';
import { api } from '../online/api';
import { useOnline } from '../online/OnlineContext';
import type { Friend } from '../online/types';
import { dayKey } from '../utils/streak';
import type { RootStackParamList } from '../types';
import { colors, fonts, scale } from '../styles/theme';

type Props = StackScreenProps<RootStackParamList, 'Amigos'>;

export default function FriendsScreen({ navigation }: Props) {
  const { user, token } = useOnline();
  const hasAccount = !!token && !!user && !user.invitado;
  const [friends, setFriends] = useState<Friend[] | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(
    null,
  );

  const load = useCallback(() => {
    if (!hasAccount || !token) {
      return;
    }
    api
      .friends(token, dayKey())
      .then(r => setFriends(r.amigos))
      .catch(e => setMessage({ text: (e as Error).message, ok: false }));
  }, [hasAccount, token]);
  useFocusEffect(load);

  const add = async () => {
    const usuario = name.trim();
    if (!usuario || !token) {
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const r = await api.addFriend(token, usuario);
      setName('');
      setMessage({ text: `Agregaste a ${r.usuario}`, ok: true });
      load();
    } catch (e) {
      setMessage({ text: (e as Error).message, ok: false });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (usuario: string) => {
    if (!token) {
      return;
    }
    setFriends(list => list?.filter(f => f.usuario !== usuario) ?? null);
    await api.removeFriend(token, usuario).catch(() => load());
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
            <Text style={styles.title}>Amigos</Text>
            <Text style={styles.subtitle}>
              Mira la racha y los puntos del desafío de tus amigos
            </Text>

            {!hasAccount ? (
              <>
                <Text style={styles.empty}>
                  Necesitas una cuenta para agregar amigos.
                </Text>
                <Button
                  label="Entrar o crear cuenta"
                  onPress={() => navigation.navigate('Cuenta')}
                  style={styles.button}
                />
              </>
            ) : (
              <>
                <View style={styles.addRow}>
                  <TextField
                    value={name}
                    onChangeText={setName}
                    placeholder={tr('Nombre de usuario')}
                    accessibilityLabel={tr('Nombre de usuario de tu amigo')}
                    autoCapitalize="none"
                    maxLength={16}
                    returnKeyType="done"
                    onSubmitEditing={add}
                    style={styles.input}
                  />
                  <Button
                    label="Agregar"
                    onPress={add}
                    disabled={busy || !name.trim()}
                    style={styles.addButton}
                  />
                </View>
                {message && (
                  <Text
                    style={[styles.message, message.ok && styles.messageOk]}
                    accessibilityLiveRegion="polite"
                  >
                    {message.text}
                  </Text>
                )}

                {friends === null ? (
                  <ActivityIndicator
                    color={colors.navy}
                    style={styles.loader}
                  />
                ) : friends.length === 0 ? (
                  <Text style={styles.empty}>
                    Aún no agregas amigos. Pídeles su nombre de usuario.
                  </Text>
                ) : (
                  <View style={styles.list}>
                    {friends.map(f => (
                      <View
                        key={f.usuario}
                        style={styles.row}
                        accessible
                        accessibilityLabel={tr(
                          `${f.usuario}: racha de ${f.racha} días, ${f.semana} puntos esta semana`,
                        )}
                        accessibilityActions={[
                          { name: 'delete', label: tr('Quitar') },
                        ]}
                        onAccessibilityAction={() => remove(f.usuario)}
                      >
                        <View style={styles.info}>
                          <Text style={styles.name} numberOfLines={1}>
                            {f.usuario}
                          </Text>
                          <View style={styles.meta}>
                            <Flame size={scale(14)} off={f.racha === 0} />
                            <Text style={styles.metaText}>
                              {f.racha === 1 ? '1 día' : `${f.racha} días`}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.points}>
                          <Text style={styles.pointsValue}>{f.semana}</Text>
                          <Text style={styles.pointsLabel}>esta semana</Text>
                        </View>
                        <Pressable
                          onPress={() => remove(f.usuario)}
                          hitSlop={8}
                          accessibilityRole="button"
                          accessibilityLabel={tr(`Quitar a ${f.usuario}`)}
                          style={styles.remove}
                        >
                          <Text style={styles.removeText}>Quitar</Text>
                        </Pressable>
                      </View>
                    ))}
                  </View>
                )}
                <Text style={styles.me}>
                  {`Tu nombre de usuario: ${user?.usuario}`}
                </Text>
              </>
            )}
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
    paddingBottom: scale(20),
  },
  card: {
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
    color: colors.navyMuted,
    textAlign: 'center',
    marginTop: scale(6),
    marginBottom: scale(20),
  },
  button: {
    minWidth: scale(240),
    marginTop: scale(16),
  },
  addRow: {
    alignSelf: 'stretch',
    gap: scale(10),
  },
  input: {
    alignSelf: 'stretch',
  },
  addButton: {
    alignSelf: 'stretch',
  },
  message: {
    fontFamily: fonts.medium,
    fontSize: scale(14),
    color: colors.wine,
    marginTop: scale(10),
  },
  messageOk: {
    color: colors.green,
  },
  loader: {
    marginTop: scale(24),
  },
  empty: {
    fontFamily: fonts.regular,
    fontSize: scale(15),
    color: colors.navyMuted,
    textAlign: 'center',
    marginTop: scale(20),
  },
  list: {
    alignSelf: 'stretch',
    gap: scale(8),
    marginTop: scale(18),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(12),
    paddingHorizontal: scale(14),
    paddingVertical: scale(10),
    borderRadius: scale(16),
    backgroundColor: colors.navySoft,
  },
  info: {
    flex: 1,
  },
  name: {
    fontFamily: fonts.semibold,
    fontSize: scale(17),
    color: colors.navy,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(6),
    marginTop: scale(2),
  },
  metaText: {
    fontFamily: fonts.regular,
    fontSize: scale(13),
    color: colors.navyMuted,
  },
  points: {
    alignItems: 'flex-end',
  },
  pointsValue: {
    fontFamily: fonts.bold,
    fontSize: scale(20),
    color: colors.navy,
  },
  pointsLabel: {
    fontFamily: fonts.regular,
    fontSize: scale(12),
    color: colors.navyMuted,
  },
  remove: {
    paddingVertical: scale(4),
  },
  removeText: {
    fontFamily: fonts.medium,
    fontSize: scale(13),
    color: colors.wine,
    textDecorationLine: 'underline',
  },
  me: {
    fontFamily: fonts.regular,
    fontSize: scale(13),
    color: colors.navyMuted,
    textAlign: 'center',
    marginTop: scale(24),
  },
});
