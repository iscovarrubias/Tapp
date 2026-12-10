import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/Text';
import { tr } from '../i18n';
import type { StackScreenProps } from '@react-navigation/stack';
import { useFocusEffect } from '@react-navigation/native';
import type { RootStackParamList } from '../types';
import Screen from '../components/Screen';
import Card from '../components/Card';
import Button from '../components/Button';
import RankBadge from '../components/RankBadge';
import { useStats } from '../stats/StatsContext';
import BackLink from '../components/BackLink';
import TextField from '../components/TextField';
import { useOnline } from '../online/OnlineContext';
import { api } from '../online/api';
import type { RankingRow } from '../online/types';
import { colors, fonts, scale } from '../styles/theme';

type Props = StackScreenProps<RootStackParamList, 'Online'>;

export default function OnlineScreen({ navigation }: Props) {
  const { user, connected, joinRoom, logout, leaveLocal, refreshUser } =
    useOnline();
  const { dayStreak } = useStats();
  const leaving = useRef(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ranking, setRanking] = useState<RankingRow[]>([]);

  // Si se cierra la sesión, vuelve a la pantalla de cuenta
  useEffect(() => {
    if (!user && !leaving.current) {
      navigation.replace('Cuenta');
    }
  }, [user, navigation]);

  const isGuest = !!user?.invitado;
  const salir = async () => {
    if (isGuest) {
      // Sale del modo local y vuelve al menú multijugador
      leaving.current = true;
      navigation.popTo('Multijugador');
      await leaveLocal();
    } else {
      await logout();
    }
  };

  // Actualiza estadísticas y ranking cada vez que se vuelve a esta pantalla
  useFocusEffect(
    useCallback(() => {
      refreshUser().catch(() => {});
      if (user?.invitado) {
        return;
      }
      api
        .ranking()
        .then(r => setRanking(r.ranking.slice(0, 5)))
        .catch(() => {});
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const join = async () => {
    setError(null);
    setBusy(true);
    try {
      await joinRoom(code);
      navigation.navigate('Sala');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <Screen>
      <BackLink onPress={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.card}>
          <Text style={styles.label}>{isGuest ? 'Wi-Fi local' : 'Hola,'}</Text>
          <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
            {user.usuario}
          </Text>
          <Text style={[styles.status, !connected && styles.statusOff]}>
            {connected ? 'Conectado' : 'Conectando con el servidor…'}
          </Text>
          <RankBadge days={dayStreak} size="normal" style={styles.rank} />

          {isGuest ? (
            <View style={styles.spacer} />
          ) : (
            <View style={styles.stats}>
              <Stat value={user.partidas} label="Partidas" />
              <Stat value={user.victorias} label="Victorias" />
              <Stat value={user.mejorPuntaje} label="Mejor" />
            </View>
          )}

          <Button
            label="Crear sala"
            onPress={() => navigation.navigate('Menu', { online: true })}
            disabled={!connected}
            style={styles.wide}
          />

          <View style={styles.joinRow}>
            <TextField
              value={code}
              onChangeText={text => setCode(text.toUpperCase())}
              placeholder={tr('Código')}
              autoCapitalize="characters"
              maxLength={4}
              style={styles.codeInput}
              accessibilityLabel={tr('Código de la sala')}
            />
            <Button
              label="Unirme"
              onPress={join}
              color={colors.lavender}
              disabled={!connected || code.length !== 4 || busy}
              style={styles.joinButton}
            />
          </View>
          {error && <Text style={styles.error}>{error}</Text>}

          {!isGuest && ranking.length > 0 && (
            <View style={styles.ranking}>
              <Text style={styles.rankingTitle}>Ranking</Text>
              {ranking.map((row, i) => (
                <View key={row.usuario} style={styles.rankingRow}>
                  <Text style={styles.rankingPlace}>{i + 1}</Text>
                  <Text style={styles.rankingName} numberOfLines={1}>
                    {row.usuario}
                  </Text>
                  <RankBadge days={row.racha ?? 0} showDays={false} />
                  <Text style={styles.rankingWins}>
                    {row.victorias}{' '}
                    {row.victorias === 1 ? 'victoria' : 'victorias'}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <Text
            style={styles.logout}
            onPress={salir}
            accessibilityRole="button"
          >
            {isGuest ? 'Salir del modo local' : 'Cerrar sesión'}
          </Text>
        </Card>
      </ScrollView>
    </Screen>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: scale(20),
  },
  card: {
    justifyContent: 'center',
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: scale(16),
    color: colors.navyMuted,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: scale(34),
    color: colors.navy,
  },
  status: {
    fontFamily: fonts.medium,
    fontSize: scale(13),
    color: colors.green,
  },
  statusOff: {
    color: colors.wine,
  },
  stats: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    justifyContent: 'space-around',
    marginVertical: scale(18),
  },
  spacer: {
    height: scale(20),
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    fontFamily: fonts.bold,
    fontSize: scale(26),
    color: colors.navy,
  },
  statLabel: {
    fontFamily: fonts.regular,
    fontSize: scale(13),
    color: colors.navyMuted,
  },
  wide: {
    alignSelf: 'stretch',
  },
  joinRow: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    gap: scale(10),
    marginTop: scale(12),
  },
  codeInput: {
    flex: 1,
    width: 0,
    alignSelf: 'auto',
    textAlign: 'center',
    letterSpacing: 4,
    fontFamily: fonts.bold,
  },
  joinButton: {
    flex: 1,
    width: 0,
  },
  rank: {
    marginTop: scale(10),
  },
  error: {
    marginTop: scale(10),
    fontFamily: fonts.medium,
    fontSize: scale(14),
    color: colors.wine,
    textAlign: 'center',
  },
  ranking: {
    alignSelf: 'stretch',
    marginTop: scale(20),
    gap: scale(6),
  },
  rankingTitle: {
    fontFamily: fonts.semibold,
    fontSize: scale(16),
    color: colors.green,
    textAlign: 'center',
    marginBottom: scale(4),
  },
  rankingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(10),
  },
  rankingPlace: {
    width: scale(18),
    fontFamily: fonts.bold,
    fontSize: scale(15),
    color: colors.navy,
  },
  rankingName: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: scale(15),
    color: colors.navy,
  },
  rankingWins: {
    fontFamily: fonts.regular,
    fontSize: scale(14),
    color: colors.navyMuted,
  },
  logout: {
    marginTop: scale(20),
    fontFamily: fonts.medium,
    fontSize: scale(14),
    color: colors.navyMuted,
    textDecorationLine: 'underline',
  },
});
