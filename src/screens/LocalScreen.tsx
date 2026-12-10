import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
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

type Props = StackScreenProps<RootStackParamList, 'Local'>;

export default function LocalScreen({ navigation }: Props) {
  const { joinLocal, getLastLocal } = useOnline();
  const [address, setAddress] = useState('');
  const [nombre, setNombre] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Recuerda la última dirección y nombre usados
  useEffect(() => {
    getLastLocal().then(last => {
      if (last) {
        setAddress(last.address);
        setNombre(last.nombre);
      } else if (Platform.OS === 'web') {
        // En la web abierta desde la PC servidor, la dirección es la misma
        const page = (globalThis as { location?: { host: string } }).location;
        setAddress(page?.host ?? '');
      }
    });
  }, [getLastLocal]);

  const conectar = async () => {
    setError(null);
    setBusy(true);
    try {
      await joinLocal(address, nombre);
      navigation.replace('Online');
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
            <Text style={styles.title}>Wi-Fi local</Text>
            <Text style={styles.subtitle}>
              Juega con quienes estén en tu misma red, sin internet
            </Text>

            <View style={styles.form}>
              <Text style={styles.label}>Dirección del servidor</Text>
              <TextField
                value={address}
                onChangeText={setAddress}
                placeholder={tr('192.168.1.20:3000')}
                autoCapitalize="none"
                keyboardType="url"
                accessibilityLabel={tr('Dirección del servidor')}
              />
              <Text style={styles.label}>Tu nombre</Text>
              <TextField
                value={nombre}
                onChangeText={setNombre}
                placeholder={tr('Tu nombre')}
                maxLength={14}
                autoCapitalize="words"
                accessibilityLabel={tr('Tu nombre')}
              />
            </View>

            <Text style={styles.hint}>
              La dirección aparece en la PC al iniciar el servidor con npm start
              dentro de la carpeta server.
            </Text>
            {error && <Text style={styles.error}>{error}</Text>}

            <Button
              label="Conectar"
              onPress={conectar}
              disabled={busy || !address.trim() || !nombre.trim()}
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
    fontSize: scale(34),
    lineHeight: scale(42),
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
  form: {
    alignSelf: 'stretch',
    gap: scale(8),
  },
  label: {
    marginTop: scale(6),
    fontFamily: fonts.semibold,
    fontSize: scale(14),
    color: colors.navy,
  },
  hint: {
    marginTop: scale(14),
    fontFamily: fonts.regular,
    fontSize: scale(13),
    lineHeight: scale(18),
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
