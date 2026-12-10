import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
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
import { getLocale, tr } from '../i18n';
import { api } from '../online/api';
import { useOnline } from '../online/OnlineContext';
import type { ChallengeWeek } from '../online/types';
import { useStats } from '../stats/StatsContext';
import { challengeSeed } from '../utils/achievements';
import { RAMAS } from '../utils/mathUtils';
import { dayKey } from '../utils/streak';
import type { RootStackParamList } from '../types';
import { colors, fonts, scale } from '../styles/theme';

type Props = StackScreenProps<RootStackParamList, 'Desafio'>;

/** Reglas del desafío: iguales para todos. */
export const CHALLENGE = { timeLimit: 20, nivel: 'Desafío diario' };

function longDate(day: string, weekday = true) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(getLocale(), {
    weekday: weekday ? 'long' : undefined,
    day: 'numeric',
    month: 'long',
  });
}

export default function ChallengeScreen({ navigation }: Props) {
  const { totals } = useStats();
  const { user, token } = useOnline();
  const hasAccount = !!token && !!user && !user.invitado;
  const today = dayKey();
  const [week, setWeek] = useState<ChallengeWeek | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    api
      .challenge(today, hasAccount ? token ?? undefined : undefined)
      .then(setWeek)
      .catch(e => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [today, hasAccount, token]);

  // Se recarga al volver de jugar
  useFocusEffect(load);

  const localScore =
    totals.lastChallenge?.day === today ? totals.lastChallenge.score : null;
  const myScore = localScore ?? week?.miPuntaje ?? null;
  const played = myScore !== null;

  const play = () =>
    navigation.navigate('Juego', {
      ramas: [...RAMAS],
      timeLimit: CHALLENGE.timeLimit,
      nivel: CHALLENGE.nivel,
      seed: challengeSeed(today),
      mode: 'desafio',
      day: today,
    });

  return (
    <Screen>
      <BackLink onPress={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.card}>
          <Text style={styles.title}>Desafío diario</Text>
          <Text style={styles.date}>{longDate(today)}</Text>
          <Text style={styles.rules}>
            Los mismos ejercicios para todos: todas las ramas, 20 segundos por
            ejercicio. Solo cuenta tu primer intento.
          </Text>

          {played ? (
            <View style={styles.done} accessible>
              <Text style={styles.doneLabel}>Tu puntaje de hoy</Text>
              <Text style={styles.doneScore}>{myScore}</Text>
              <Text style={styles.doneHint}>
                Vuelve mañana para un desafío nuevo
              </Text>
            </View>
          ) : (
            <Button
              label="Jugar el desafío"
              onPress={play}
              style={styles.play}
            />
          )}

          <View style={styles.divider} />
          <Text style={styles.section}>Ranking de la semana</Text>
          {week && (
            <Text style={styles.week}>
              {tr(
                `Del ${longDate(week.semana.desde, false)} al ${longDate(
                  week.semana.hasta,
                  false,
                )}`,
              )}
            </Text>
          )}

          {loading && !week ? (
            <ActivityIndicator color={colors.navy} style={styles.loader} />
          ) : error ? (
            <Pressable onPress={load} accessibilityRole="button">
              <Text style={styles.empty}>
                {tr('No se pudo cargar el ranking. Toca para reintentar.')}
              </Text>
            </Pressable>
          ) : week && week.ranking.length > 0 ? (
            <View style={styles.table}>
              {week.ranking.map((row, i) => {
                const me = hasAccount && row.usuario === user?.usuario;
                return (
                  <View
                    key={row.usuario}
                    style={[styles.row, me && styles.rowMe]}
                    accessible
                    accessibilityLabel={tr(
                      `Puesto ${i + 1}: ${row.usuario}, ${row.total} puntos`,
                    )}
                  >
                    <Text style={[styles.pos, me && styles.textMe]}>
                      {i + 1}
                    </Text>
                    <Text
                      style={[styles.name, me && styles.textMe]}
                      numberOfLines={1}
                    >
                      {row.usuario}
                    </Text>
                    <Text style={[styles.days, me && styles.textMeSoft]}>
                      {row.dias === 1 ? '1 día' : `${row.dias} días`}
                    </Text>
                    <Text style={[styles.total, me && styles.textMe]}>
                      {row.total}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <Text style={styles.empty}>
              Nadie ha jugado esta semana. ¡Sé el primero!
            </Text>
          )}

          {!hasAccount && (
            <Pressable
              onPress={() => navigation.navigate('Cuenta')}
              accessibilityRole="button"
              hitSlop={8}
              style={styles.join}
            >
              <Text style={styles.joinText}>
                Crea una cuenta para aparecer en el ranking
              </Text>
            </Pressable>
          )}
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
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
  date: {
    fontFamily: fonts.medium,
    fontSize: scale(15),
    color: colors.green,
    textAlign: 'center',
    marginTop: scale(4),
  },
  rules: {
    fontFamily: fonts.regular,
    fontSize: scale(15),
    lineHeight: scale(22),
    color: colors.navyMuted,
    textAlign: 'center',
    marginTop: scale(14),
    marginBottom: scale(20),
    maxWidth: scale(420),
  },
  play: {
    minWidth: scale(240),
  },
  done: {
    alignItems: 'center',
  },
  doneLabel: {
    fontFamily: fonts.medium,
    fontSize: scale(15),
    color: colors.navyMuted,
  },
  doneScore: {
    fontFamily: fonts.bold,
    fontSize: scale(56),
    lineHeight: scale(66),
    color: colors.navy,
  },
  doneHint: {
    fontFamily: fonts.medium,
    fontSize: scale(14),
    color: colors.green,
  },
  divider: {
    alignSelf: 'stretch',
    height: 1,
    backgroundColor: colors.lavenderSoft,
    marginVertical: scale(24),
  },
  section: {
    fontFamily: fonts.bold,
    fontSize: scale(20),
    color: colors.navy,
  },
  week: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: scale(13),
    color: colors.navyMuted,
    marginTop: scale(2),
  },
  loader: {
    marginTop: scale(20),
  },
  table: {
    alignSelf: 'stretch',
    marginTop: scale(14),
    gap: scale(6),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: scale(14),
    paddingVertical: scale(10),
    borderRadius: scale(14),
    backgroundColor: colors.navySoft,
    gap: scale(10),
  },
  rowMe: {
    backgroundColor: colors.navy,
  },
  pos: {
    width: scale(24),
    fontFamily: fonts.bold,
    fontSize: scale(16),
    color: colors.navyMuted,
  },
  name: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: scale(16),
    color: colors.navy,
  },
  days: {
    fontFamily: fonts.regular,
    fontSize: scale(13),
    color: colors.navyMuted,
  },
  total: {
    minWidth: scale(36),
    textAlign: 'right',
    fontFamily: fonts.bold,
    fontSize: scale(18),
    color: colors.navy,
  },
  textMe: {
    color: colors.white,
  },
  textMeSoft: {
    color: colors.whiteMuted,
  },
  empty: {
    fontFamily: fonts.regular,
    fontSize: scale(15),
    color: colors.navyMuted,
    textAlign: 'center',
    marginTop: scale(16),
  },
  join: {
    marginTop: scale(18),
    paddingVertical: scale(4),
  },
  joinText: {
    fontFamily: fonts.semibold,
    fontSize: scale(15),
    color: colors.navy,
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
});
