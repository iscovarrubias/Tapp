import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/Text';
import { tr } from '../i18n';
import type { StackScreenProps } from '@react-navigation/stack';
import type { RootStackParamList } from '../types';
import Screen from '../components/Screen';
import Card from '../components/Card';
import Button from '../components/Button';
import BackLink from '../components/BackLink';
import RankBadge from '../components/RankBadge';
import { useOnline } from '../online/OnlineContext';
import { colors, fonts, scale } from '../styles/theme';

type Props = StackScreenProps<RootStackParamList, 'Sala'>;

export default function RoomScreen({ navigation }: Props) {
  const { user, room, startGame, leaveRoom, onGameStart } = useOnline();
  const [error, setError] = useState<string | null>(null);

  // Cuando el anfitrión empieza, todos pasan al juego con la misma semilla
  useEffect(
    () =>
      onGameStart(({ seed, settings }) =>
        navigation.navigate('Juego', { ...settings, seed }),
      ),
    [onGameStart, navigation],
  );

  const salir = () => {
    leaveRoom();
    navigation.popTo('Online');
  };

  if (!room || !user) {
    return (
      <Screen>
        <BackLink onPress={salir} />
        <View style={styles.empty}>
          <Text style={styles.emptyText}>La sala ya no está disponible</Text>
          <Button label="Volver" onPress={salir} color={colors.lavender} />
        </View>
      </Screen>
    );
  }

  const isHost = room.hostId === user.id;
  const players = room.players.filter(p => !p.left);
  const empezar = async () => {
    setError(null);
    try {
      await startGame();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Screen>
      <BackLink onPress={salir} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.card}>
          <Text style={styles.label}>Código de la sala</Text>
          <Text
            style={styles.code}
            selectable
            accessibilityLabel={tr(`Código ${room.code.split('').join(' ')}`)}
          >
            {room.code}
          </Text>
          <Text style={styles.settings}>
            {room.settings.ramas.length > 1
              ? `Modo mixto, ${room.settings.ramas.length} ramas`
              : room.settings.ramas[0]}
            {`, ${room.settings.nivel} (${room.settings.timeLimit} s)`}
          </Text>

          <View style={styles.list}>
            {players.map(p => (
              <View key={p.id} style={styles.player}>
                <Text style={styles.playerName} numberOfLines={1}>
                  {p.usuario}
                  {p.id === user.id ? ' (tú)' : ''}
                </Text>
                <RankBadge days={p.racha ?? 0} />
                {p.id === room.hostId && (
                  <Text style={styles.host}>Anfitrión</Text>
                )}
              </View>
            ))}
          </View>

          <Text style={styles.hint}>
            {isHost
              ? players.length < 2
                ? 'Comparte el código para que se unan'
                : 'Cuando estén todos, empieza la partida'
              : 'Esperando a que el anfitrión empiece'}
          </Text>
          {error && <Text style={styles.error}>{error}</Text>}

          {isHost && (
            <Button
              label="Empezar partida"
              onPress={empezar}
              disabled={players.length < 2}
              style={styles.start}
            />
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
    justifyContent: 'center',
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: scale(16),
    color: colors.navyMuted,
  },
  code: {
    fontFamily: fonts.bold,
    fontSize: scale(56),
    letterSpacing: scale(8),
    color: colors.navy,
  },
  settings: {
    fontFamily: fonts.medium,
    fontSize: scale(15),
    color: colors.green,
    textAlign: 'center',
    marginBottom: scale(20),
  },
  list: {
    alignSelf: 'stretch',
    gap: scale(10),
  },
  player: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(10),
    minHeight: scale(52),
    paddingHorizontal: scale(18),
    borderRadius: scale(16),
    backgroundColor: colors.lavender,
  },
  playerName: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: scale(17),
    color: colors.navy,
  },
  host: {
    fontFamily: fonts.medium,
    fontSize: scale(12),
    color: colors.navy,
  },
  hint: {
    marginTop: scale(16),
    fontFamily: fonts.regular,
    fontSize: scale(14),
    color: colors.navyMuted,
    textAlign: 'center',
  },
  error: {
    marginTop: scale(10),
    fontFamily: fonts.medium,
    fontSize: scale(14),
    color: colors.wine,
    textAlign: 'center',
  },
  start: {
    marginTop: scale(20),
    minWidth: scale(220),
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: scale(16),
  },
  emptyText: {
    fontFamily: fonts.medium,
    fontSize: scale(17),
    color: colors.white,
  },
});
