import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/Text';
import type { StackScreenProps } from '@react-navigation/stack';
import type { PlayerResult, RootStackParamList } from '../types';
import Screen from '../components/Screen';
import Card from '../components/Card';
import Button from '../components/Button';
import RankBadge from '../components/RankBadge';
import { useOnline } from '../online/OnlineContext';
import { colors, fonts, scale } from '../styles/theme';

type Props = StackScreenProps<RootStackParamList, 'Resultados'>;

/** Ordena de mayor a menor puntaje; en empate se respeta el orden de turno. */
export function rankResults(results: PlayerResult[]) {
  const sorted = [...results].sort((a, b) => b.score - a.score);
  const top = sorted[0]?.score ?? 0;
  const winners = sorted.filter(r => r.score === top);
  return { sorted, winners };
}

export default function ResultsScreen({ navigation, route }: Props) {
  const { results, online, ...match } = route.params;
  const { leaveRoom } = useOnline();
  const { sorted, winners } = rankResults(results);
  const headline =
    winners.length === 1
      ? `¡Gana ${winners[0].name}!`
      : `¡Empate entre ${winners.map(w => w.name).join(' y ')}!`;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.card}>
          <Text style={styles.label}>Resultados</Text>
          <Text style={styles.title}>{headline}</Text>

          <View style={styles.list}>
            {sorted.map((result, index) => {
              const isWinner = result.score === winners[0].score;
              return (
                <View
                  key={result.name}
                  style={[styles.row, isWinner && styles.rowWinner]}
                >
                  <Text style={[styles.place, isWinner && styles.textWinner]}>
                    {index + 1}
                  </Text>
                  <Text
                    style={[styles.name, isWinner && styles.textWinner]}
                    numberOfLines={1}
                  >
                    {result.name}
                  </Text>
                  {online && <RankBadge days={result.racha ?? 0} />}
                  <Text style={[styles.points, isWinner && styles.textWinner]}>
                    {result.score}
                  </Text>
                </View>
              );
            })}
          </View>

          {online ? (
            <>
              <Button
                label="Volver a la sala"
                onPress={() => navigation.popTo('Sala')}
                style={styles.button}
              />
              <Button
                label="Salir de la sala"
                onPress={() => {
                  leaveRoom();
                  navigation.popTo('Online');
                }}
                color={colors.lavender}
                style={styles.button}
              />
            </>
          ) : (
            <>
              <Button
                label="Revancha"
                onPress={() => navigation.replace('Juego', match)}
                style={styles.button}
              />
              <Button
                label="Cambiar ramas"
                onPress={() =>
                  navigation.popTo('Menu', { players: match.players })
                }
                color={colors.lavender}
                style={styles.button}
              />
              <Button
                label="Inicio"
                onPress={() => navigation.popTo('Home')}
                color={colors.lavender}
                style={styles.button}
              />
            </>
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
    paddingVertical: scale(20),
  },
  card: {
    justifyContent: 'center',
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: scale(16),
    color: colors.green,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: scale(32),
    lineHeight: scale(40),
    color: colors.navy,
    textAlign: 'center',
    marginTop: scale(4),
    marginBottom: scale(24),
  },
  list: {
    width: '100%',
    gap: scale(10),
    marginBottom: scale(18),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: scale(54),
    paddingHorizontal: scale(18),
    borderRadius: scale(16),
    backgroundColor: colors.lavender,
    gap: scale(12),
  },
  rowWinner: {
    backgroundColor: colors.green,
  },
  place: {
    width: scale(22),
    fontFamily: fonts.bold,
    fontSize: scale(18),
    color: colors.navy,
  },
  name: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: scale(18),
    color: colors.navy,
  },
  points: {
    fontFamily: fonts.bold,
    fontSize: scale(22),
    color: colors.navy,
  },
  textWinner: {
    color: colors.white,
  },
  button: {
    alignSelf: 'stretch',
    marginTop: scale(10),
  },
});
