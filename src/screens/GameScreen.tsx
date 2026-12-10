import React, {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import {
  AppState,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import Text from '../components/Text';
import { tr } from '../i18n';
import type { StackScreenProps } from '@react-navigation/stack';
import type { PlayerResult, RootStackParamList } from '../types';
import Screen from '../components/Screen';
import Card from '../components/Card';
import Button from '../components/Button';
import Keyboard from '../components/Keyboard';
import Flame from '../components/Flame';
import GameOverModal from '../components/GameOverModal';
import TurnModal from '../components/TurnModal';
import WaitingModal from '../components/WaitingModal';
import { useOnline } from '../online/OnlineContext';
import { useStats } from '../stats/StatsContext';
import { ads } from '../monetization/ads';
import {
  canListen,
  canSpeak,
  listen,
  parseSpokenAnswer,
  speak,
  spokenMath,
} from '../accessibility/speech';
import { EXTRA_SECONDS } from '../utils/economy';
import { cue } from '../feedback/feedback';
import {
  newlyUnlocked,
  unlockedIds,
  type Achievement,
} from '../utils/achievements';
import { api } from '../online/api';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  colors,
  difficultyColors,
  fonts,
  isWideLayout,
  scale,
} from '../styles/theme';
import {
  createSeededRandom,
  generateExercise,
  prettifyPower,
} from '../utils/mathUtils';
import {
  FEEDBACK_DELAY,
  MAX_ERRORS,
  createGame,
  gameReducer,
} from '../utils/gameReducer';

type Props = StackScreenProps<RootStackParamList, 'Juego'>;

export default function GameScreen({ navigation, route }: Props) {
  const { ramas, timeLimit, nivel, players, seed, mode, day } = route.params;
  const isTurns = !!players && players.length > 1;
  const practice = mode === 'practica';
  const isChallenge = mode === 'desafio';
  // El desafío diario usa semilla (mismos ejercicios para todos) sin ser online
  const isOnline = seed !== undefined && !isChallenge;
  const online = useOnline();
  const {
    stats,
    wallet,
    plus,
    recordGame,
    consumeExtraTime,
    wantsInterstitial,
    markInterstitial,
    accessibleMode,
    totals,
    recordAnswer,
  } = useStats();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const unlockedBefore = useRef<string[]>([]);
  // Modo accesible: el triple de tiempo (mínimo 30 s), salvo en online
  // y en el desafío diario (todos con las mismas reglas)
  const effectiveLimit =
    accessibleMode && !isOnline && !isChallenge
      ? Math.max(timeLimit * 3, 30)
      : timeLimit;
  const [listening, setListening] = useState(false);
  const isSolo = !isTurns && !isOnline && !practice && !isChallenge;
  // Plus trae un uso gratis de tiempo extra por partida
  const [freeExtraUsed, setFreeExtraUsed] = useState(false);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Tablet en horizontal o navegador: tarjeta a la izquierda, teclado a la derecha
  const wide = isWideLayout(width, height);

  // En el modo online todos usan la misma semilla: mismos ejercicios
  const rng = useRef(
    seed !== undefined ? createSeededRandom(seed) : Math.random,
  );
  const newExercise = useCallback(
    () => generateExercise(ramas, rng.current),
    [ramas],
  );

  const [state, dispatch] = useReducer(gameReducer, undefined, () =>
    createGame(
      newExercise(),
      effectiveLimit,
      totals.bestScore,
      isTurns,
      practice,
    ),
  );
  // Modo por turnos: jugador actual y puntajes de los que ya jugaron
  const [turn, setTurn] = useState(0);
  const [results, setResults] = useState<PlayerResult[]>([]);
  const { exercise, phase, feedback } = state;

  // Modo accesible: lee cada ejercicio y el resultado en voz alta
  const readExercise = useCallback(
    () => speak(`${tr(exercise.caption)}. ${spokenMath(tr(exercise.prompt))}`),
    [exercise],
  );
  useEffect(() => {
    if (accessibleMode && phase === 'playing') {
      readExercise();
    }
  }, [accessibleMode, phase, readExercise]);
  useEffect(() => {
    if (accessibleMode && phase === 'feedback' && feedback) {
      const message = tr(
        feedbackMessage(feedback, exercise.answerText, state.streak),
      );
      speak(
        feedback === 'correct'
          ? message
          : `${message}. ${spokenMath(tr(exercise.explanation))}`,
      );
    }
    // Solo al mostrar el resultado
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessibleMode, phase, feedback]);

  // Sonido, vibración y estadísticas por rama en cada respuesta
  useEffect(() => {
    if (phase !== 'feedback' || !feedback) {
      return;
    }
    cue(feedback === 'correct' ? 'correct' : 'wrong');
    if (!isTurns && feedback !== 'timeout') {
      recordAnswer(exercise.rama, feedback === 'correct');
    }
    // Solo al mostrar el resultado
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, feedback]);

  const answerByVoice = async () => {
    setListening(true);
    const heard = await listen();
    setListening(false);
    dispatch({ type: 'voice', value: heard ? parseSpokenAnswer(heard) : '' });
  };

  // Reloj: corre solo mientras se puede responder y la app está en primer plano
  useEffect(() => {
    if (phase !== 'playing') {
      return;
    }
    const interval = setInterval(() => {
      if (AppState.currentState === 'active') {
        dispatch({ type: 'tick' });
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [phase, exercise]);

  // Tras mostrar el resultado, pasa al siguiente ejercicio (o al final)
  useEffect(() => {
    if (phase !== 'feedback') {
      return;
    }
    if (feedback !== 'correct' && practice) {
      // En práctica se espera a que lea la explicación y pulse "Siguiente"
      return;
    }
    const delay =
      feedback === 'correct'
        ? FEEDBACK_DELAY.correct
        : accessibleMode
        ? FEEDBACK_DELAY.explain * 2
        : FEEDBACK_DELAY.explain;
    const timeout = setTimeout(
      () => dispatch({ type: 'next', exercise: newExercise() }),
      delay,
    );
    return () => clearTimeout(timeout);
  }, [phase, feedback, newExercise, practice, accessibleMode]);
  const goNext = () => dispatch({ type: 'next', exercise: newExercise() });

  const handleKey = useCallback(
    (key: string) => dispatch({ type: 'key', key }),
    [],
  );

  // Anuncio entre partidas: solo al salir del fin de juego, y no siempre
  const afterAd = async (action: () => void) => {
    if (wantsInterstitial()) {
      await ads.show('interstitial');
      markInterstitial();
    }
    action();
  };

  const restart = () => {
    setFreeExtraUsed(false);
    setAchievements([]);
    dispatch({ type: 'restart', exercise: newExercise() });
  };

  const canAddTime =
    isSolo && (wallet.extraTime > 0 || (plus && !freeExtraUsed));
  const addTime = () => {
    if (plus && !freeExtraUsed) {
      setFreeExtraUsed(true);
    } else if (!consumeExtraTime()) {
      return;
    }
    dispatch({ type: 'addTime', seconds: EXTRA_SECONDS });
  };

  // Modo online: avisa al servidor cada punto y cuando termina la partida
  const { sendScore, onGameEnd } = online;
  const finished = phase === 'over';
  useEffect(() => {
    if (isOnline) {
      sendScore(state.score, finished);
    }
  }, [isOnline, sendScore, state.score, finished]);

  // Si sale a mitad de partida, cuenta como terminada con su puntaje actual
  const latestScore = useRef(state.score);
  latestScore.current = state.score;
  const latestPhase = useRef(phase);
  latestPhase.current = phase;
  const latestBestStreak = useRef(state.bestStreak);
  latestBestStreak.current = state.bestStreak;
  useEffect(
    () => () => {
      if (isOnline) {
        sendScore(latestScore.current, true);
      }
      // Desafío diario: salir antes de terminar también usa el intento
      if (isChallenge && day && latestPhase.current !== 'over') {
        recordGame({
          score: latestScore.current,
          bestStreak: latestBestStreak.current,
          challengeDay: day,
        });
        if (online.token && !online.user?.invitado) {
          api
            .sendChallenge(online.token, day, latestScore.current)
            .catch(() => {});
        }
      }
    },
    // Solo al salir de la pantalla
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isOnline, sendScore],
  );

  useEffect(() => {
    if (!isOnline) {
      return;
    }
    return onGameEnd(finalResults =>
      navigation.replace('Resultados', {
        ...route.params,
        online: true,
        results: finalResults.map(r => ({
          name: r.name,
          score: r.score,
          racha: r.racha,
        })),
      }),
    );
  }, [isOnline, onGameEnd, navigation, route.params]);
  // Al terminar cada partida se actualizan la racha diaria y la mejor racha
  const [newStreakRecord, setNewStreakRecord] = useState(false);
  useEffect(() => {
    if (phase === 'playing' && state.score === 0 && state.errors === 0) {
      unlockedBefore.current = unlockedIds(stats, totals);
    }
    // Al empezar cada partida
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);
  useEffect(() => {
    if (phase === 'over' && practice && state.score === 0) {
      // Práctica sin respuestas correctas: no cuenta como partida
      setCoinsEarned(0);
    } else if (phase === 'over') {
      setNewStreakRecord(
        !isTurns &&
          state.bestStreak >= 3 &&
          state.bestStreak > stats.bestAnswerStreak,
      );
      const earned = recordGame({
        countsForAds: !isOnline,
        score: state.score,
        // En el modo por turnos juegan varias personas en el mismo teléfono
        bestStreak: isTurns ? 0 : state.bestStreak,
        practice,
        solo: isSolo,
        challengeDay: isChallenge ? day : undefined,
      });
      setCoinsEarned(earned);
      cue('end');
      if (isChallenge && day && online.token && !online.user?.invitado) {
        api.sendChallenge(online.token, day, state.score).catch(() => {});
      }
    }
    // Solo cuando cambia la fase
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Logros nuevos: se calculan cuando ya se guardó la partida
  useEffect(() => {
    if (phase === 'over' && !isTurns) {
      const fresh = newlyUnlocked(unlockedBefore.current, stats, totals);
      if (fresh.length > 0) {
        unlockedBefore.current = unlockedIds(stats, totals);
        setAchievements(prev => [...prev, ...fresh]);
        cue('achievement');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, stats, totals]);

  const goToMenu = () =>
    isChallenge
      ? navigation.popTo('Home')
      : navigation.popTo('Menu', { players });

  const nextTurn = () => {
    if (!players) {
      return;
    }
    const done = [...results, { name: players[turn], score: state.score }];
    if (turn + 1 < players.length) {
      setResults(done);
      setTurn(turn + 1);
      dispatch({
        type: 'restart',
        exercise: newExercise(),
        waitForStart: true,
      });
    } else {
      navigation.replace('Resultados', { ...route.params, results: done });
    }
  };

  const playing = phase === 'playing';
  const progress = Math.min(1, state.timeLeft / state.timeLimit);
  const timerColor =
    progress > 0.5
      ? difficultyColors[0]
      : progress > 0.25
      ? difficultyColors[2]
      : colors.wine;
  const keyboardWidth = Math.min(width * 0.4, scale(600));
  const keyboardHeight = wide
    ? Math.round(
        Math.min(
          height - insets.top - insets.bottom - scale(70),
          keyboardWidth * 1.05,
        ),
      )
    : Math.round(Math.min(Math.max(height * 0.36, 240), 400));
  const keyboardStyle = useMemo(
    () => (wide ? { width: keyboardWidth } : undefined),
    [wide, keyboardWidth],
  );

  return (
    <Screen>
      {/* Barra superior */}
      <View style={styles.header}>
        <Pressable
          onPress={() =>
            practice && phase !== 'over'
              ? dispatch({ type: 'finish' })
              : navigation.goBack()
          }
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={tr(
            practice ? 'Terminar práctica' : 'Salir del juego',
          )}
          style={styles.headerButton}
        >
          <Text style={styles.headerButtonText}>
            {practice ? '‹ Terminar' : '‹ Salir'}
          </Text>
        </Pressable>
        <View style={styles.scoreGroup}>
          <Text
            style={styles.score}
            numberOfLines={1}
            accessibilityLabel={tr(`Puntaje ${state.score}`)}
          >
            {isTurns ? `${players[turn]}: ` : 'Puntaje: '}
            {state.score}
          </Text>
          {state.streak >= 2 && (
            <View
              style={styles.streak}
              accessible
              accessibilityLabel={tr(`${state.streak} correctas seguidas`)}
            >
              <Flame size={scale(15)} color={colors.white} />
              <Text style={styles.streakText}>{state.streak}</Text>
            </View>
          )}
        </View>
        <Text style={styles.level} numberOfLines={1}>
          {nivel}
        </Text>
      </View>

      <View style={[styles.body, wide && styles.bodyWide]}>
        {/* Tarjeta del ejercicio */}
        <View style={[styles.cardArea, wide && styles.cardAreaWide]}>
          <Card variant="arch" style={[styles.card, wide && styles.cardWide]}>
            {practice ? (
              <View style={styles.timerRow}>
                <Text style={styles.practiceLabel}>Práctica sin reloj</Text>
              </View>
            ) : (
              <View style={styles.timerRow}>
                <Text style={[styles.timer, !playing && styles.dim]}>
                  {state.timeLeft}s
                </Text>
                <View style={styles.timerTrack}>
                  <View
                    style={[
                      styles.timerFill,
                      {
                        width: `${progress * 100}%`,
                        backgroundColor: timerColor,
                      },
                    ]}
                  />
                </View>
                {canAddTime && (
                  <Pressable
                    onPress={addTime}
                    disabled={!playing}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={tr(`Sumar ${EXTRA_SECONDS} segundos`)}
                    style={[styles.extra, !playing && styles.dim]}
                  >
                    <Text style={styles.extraText}>+{EXTRA_SECONDS} s</Text>
                  </Pressable>
                )}
                <View
                  style={styles.lives}
                  accessibilityLabel={tr(
                    `Errores: ${state.errors} de ${MAX_ERRORS}`,
                  )}
                >
                  {Array.from({ length: MAX_ERRORS }, (_, i) => (
                    <View
                      key={i}
                      style={[
                        styles.lifeDot,
                        i < state.errors && styles.lifeLost,
                      ]}
                    />
                  ))}
                </View>
              </View>
            )}

            <View style={styles.exerciseBlock}>
              {ramas.length > 1 && (
                <Text style={styles.chip}>{exercise.rama}</Text>
              )}
              <Text style={styles.caption}>{exercise.caption}</Text>
              <Text
                style={styles.prompt}
                adjustsFontSizeToFit
                numberOfLines={1}
                minimumFontScale={0.6}
              >
                {exercise.prompt}
              </Text>
            </View>

            <View
              style={[
                styles.answerBox,
                feedback === 'correct' && styles.answerCorrect,
                (feedback === 'wrong' || feedback === 'skipped') &&
                  styles.answerWrong,
              ]}
              accessibilityLabel={tr(`Tu respuesta: ${state.input || 'vacía'}`)}
            >
              <Text
                onLight
                style={[styles.answerText, !state.input && styles.placeholder]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {state.input ? prettifyPower(state.input) : 'Tu respuesta'}
              </Text>
            </View>

            <View style={styles.actions}>
              {phase === 'feedback' ? (
                <View style={styles.feedbackBlock}>
                  <FeedbackBanner
                    kind={feedback}
                    answer={exercise.answerText}
                    streak={state.streak}
                  />
                  {feedback !== 'correct' && (
                    <Pressable
                      onPress={goNext}
                      accessibilityRole="button"
                      accessibilityHint={tr('Pasar al siguiente ejercicio')}
                      style={styles.explain}
                    >
                      <Text style={styles.explainTitle}>Así se resuelve</Text>
                      <Text style={styles.explainText}>
                        {exercise.explanation}
                      </Text>
                      <Text style={styles.explainNext}>Siguiente ›</Text>
                    </Pressable>
                  )}
                </View>
              ) : (
                <>
                  <Button
                    label="Verificar"
                    onPress={() => dispatch({ type: 'submit' })}
                    disabled={!playing}
                    style={styles.actionButton}
                  />
                  <Button
                    label="Saltar"
                    onPress={() => dispatch({ type: 'skip' })}
                    disabled={!playing}
                    color={colors.lavender}
                    style={styles.actionButton}
                    accessibilityHint={tr('Saltar cuenta como un error')}
                  />
                </>
              )}
            </View>
            {accessibleMode && phase !== 'feedback' && (
              <View style={styles.voiceRow}>
                {canSpeak && (
                  <Pressable
                    onPress={readExercise}
                    accessibilityRole="button"
                    style={styles.voiceButton}
                  >
                    <Text onLight style={styles.voiceText}>
                      Repetir
                    </Text>
                  </Pressable>
                )}
                {canListen && (
                  <Pressable
                    onPress={answerByVoice}
                    disabled={!playing || listening}
                    accessibilityRole="button"
                    style={[styles.voiceButton, listening && styles.dim]}
                  >
                    <Text onLight style={styles.voiceText}>
                      {listening ? 'Escuchando…' : 'Responder con voz'}
                    </Text>
                  </Pressable>
                )}
              </View>
            )}
            <Text style={styles.notice}>{state.notice ?? ' '}</Text>
          </Card>
        </View>

        <Keyboard
          mode={exercise.keyboard}
          onKey={handleKey}
          disabled={!playing}
          height={keyboardHeight}
          style={keyboardStyle}
        />
      </View>

      {isTurns && phase === 'ready' && (
        <TurnModal
          kind="ready"
          player={players[turn]}
          isFirstTurn={turn === 0}
          onStart={() => dispatch({ type: 'start' })}
          onExit={() => navigation.goBack()}
        />
      )}
      {isTurns && phase === 'over' && (
        <TurnModal
          kind="done"
          player={players[turn]}
          score={state.score}
          reason={state.loseReason}
          nextPlayer={players[turn + 1] ?? null}
          onContinue={nextTurn}
          onExit={() => navigation.goBack()}
        />
      )}
      {isOnline && phase === 'over' && (
        <WaitingModal
          score={state.score}
          players={online.room?.players ?? []}
          onExit={() => navigation.goBack()}
        />
      )}
      {!isTurns && !isOnline && (
        <GameOverModal
          visible={phase === 'over'}
          reason={state.loseReason}
          score={state.score}
          best={state.best}
          bestStreak={state.bestStreak}
          recordStreak={newStreakRecord}
          isRecord={isSolo && state.score > state.previousBest}
          coins={coinsEarned}
          mode={mode}
          achievements={achievements}
          onRestart={() =>
            isChallenge ? navigation.replace('Desafio') : afterAd(restart)
          }
          onMenu={() => afterAd(goToMenu)}
        />
      )}
    </Screen>
  );
}

function feedbackMessage(kind: string | null, answer: string, streak: number) {
  if (kind === 'wrong') {
    return `Incorrecto, era ${answer}`;
  }
  if (kind === 'skipped') {
    return `Saltado, era ${answer}`;
  }
  if (kind === 'timeout') {
    return `Se acabó el tiempo, era ${answer}`;
  }
  return streak >= 3 ? `¡${streak} seguidas!` : '¡Correcto!';
}

function FeedbackBanner({
  kind,
  answer,
  streak,
}: {
  kind: string | null;
  answer: string;
  streak: number;
}) {
  const isCorrect = kind === 'correct';
  const message = feedbackMessage(kind, answer, streak);

  return (
    <View
      style={[
        styles.banner,
        isCorrect ? styles.bannerCorrect : styles.bannerWrong,
      ]}
      accessibilityLiveRegion="polite"
    >
      <Text style={styles.bannerText} numberOfLines={1} adjustsFontSizeToFit>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  practiceLabel: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: scale(15),
    color: colors.navyMuted,
  },
  feedbackBlock: {
    flex: 1,
    alignItems: 'stretch',
    gap: scale(8),
  },
  explain: {
    backgroundColor: colors.navySoft,
    borderRadius: scale(16),
    paddingHorizontal: scale(14),
    paddingVertical: scale(10),
  },
  explainTitle: {
    fontFamily: fonts.semibold,
    fontSize: scale(13),
    color: colors.navyMuted,
    marginBottom: scale(2),
  },
  explainText: {
    fontFamily: fonts.medium,
    fontSize: scale(16),
    color: colors.navy,
  },
  explainNext: {
    fontFamily: fonts.semibold,
    fontSize: scale(14),
    color: colors.green,
    textAlign: 'right',
    marginTop: scale(4),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: scale(20),
    paddingVertical: scale(10),
  },
  headerButton: {
    minWidth: scale(80),
  },
  headerButtonText: {
    fontFamily: fonts.medium,
    fontSize: scale(16),
    color: colors.whiteMuted,
  },
  scoreGroup: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(8),
  },
  score: {
    flexShrink: 1,
    fontFamily: fonts.bold,
    fontSize: scale(20),
    color: colors.white,
  },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(4),
    backgroundColor: colors.whiteSoft,
    paddingHorizontal: scale(10),
    paddingVertical: scale(2),
    borderRadius: scale(12),
  },
  streakText: {
    fontFamily: fonts.bold,
    fontSize: scale(15),
    color: colors.white,
  },
  level: {
    minWidth: scale(80),
    textAlign: 'right',
    fontFamily: fonts.medium,
    fontSize: scale(14),
    color: colors.whiteMuted,
  },
  body: {
    flex: 1,
  },
  bodyWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: scale(20),
    paddingBottom: scale(16),
    gap: scale(16),
  },
  cardArea: {
    flex: 1,
    paddingBottom: scale(4),
  },
  cardAreaWide: {
    alignSelf: 'stretch',
    maxWidth: scale(880),
    paddingBottom: 0,
  },
  card: {
    flex: 1,
    justifyContent: 'space-evenly',
  },
  cardWide: {
    width: '100%',
  },
  timerRow: {
    width: '78%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(10),
  },
  timer: {
    minWidth: scale(42),
    fontFamily: fonts.bold,
    fontSize: scale(24),
    color: colors.navy,
  },
  dim: {
    opacity: 0.5,
  },
  timerTrack: {
    flex: 1,
    height: scale(8),
    borderRadius: scale(4),
    backgroundColor: colors.lavenderSoft,
    overflow: 'hidden',
  },
  timerFill: {
    height: '100%',
    borderRadius: scale(4),
  },
  voiceRow: {
    flexDirection: 'row',
    gap: scale(10),
  },
  voiceButton: {
    paddingHorizontal: scale(14),
    paddingVertical: scale(8),
    borderRadius: scale(14),
    borderWidth: 2,
    borderColor: colors.lavender,
    backgroundColor: colors.white,
  },
  voiceText: {
    fontFamily: fonts.semibold,
    fontSize: scale(14),
    color: colors.navy,
  },
  extra: {
    paddingHorizontal: scale(8),
    paddingVertical: scale(3),
    borderRadius: scale(10),
    backgroundColor: colors.green,
  },
  extraText: {
    fontFamily: fonts.semibold,
    fontSize: scale(13),
    color: colors.white,
  },
  lives: {
    flexDirection: 'row',
    gap: scale(6),
  },
  lifeDot: {
    width: scale(13),
    height: scale(13),
    borderRadius: scale(7),
    backgroundColor: colors.lavenderSoft,
  },
  lifeLost: {
    backgroundColor: colors.wine,
  },
  exerciseBlock: {
    width: '100%',
    alignItems: 'center',
  },
  chip: {
    fontFamily: fonts.semibold,
    fontSize: scale(13),
    color: colors.navy,
    backgroundColor: colors.lavenderSoft,
    paddingHorizontal: scale(12),
    paddingVertical: scale(3),
    borderRadius: scale(12),
    overflow: 'hidden',
    marginBottom: scale(6),
  },
  caption: {
    fontFamily: fonts.medium,
    fontSize: scale(16),
    color: colors.green,
    textAlign: 'center',
  },
  prompt: {
    fontFamily: fonts.bold,
    fontSize: scale(36),
    color: colors.navy,
    textAlign: 'center',
  },
  answerBox: {
    width: '86%',
    minHeight: scale(54),
    borderRadius: scale(16),
    borderWidth: 2,
    borderColor: colors.lavender,
    backgroundColor: colors.white,
    justifyContent: 'center',
    paddingHorizontal: scale(14),
  },
  answerCorrect: {
    borderColor: colors.green,
  },
  answerWrong: {
    borderColor: colors.wine,
  },
  answerText: {
    fontFamily: fonts.semibold,
    fontSize: scale(26),
    color: colors.navy,
    textAlign: 'center',
  },
  placeholder: {
    fontFamily: fonts.regular,
    fontSize: scale(18),
    color: colors.lavender,
  },
  actions: {
    width: '100%',
    minHeight: scale(56),
    flexDirection: 'row',
    justifyContent: 'center',
    gap: scale(12),
  },
  actionButton: {
    flex: 1,
    maxWidth: scale(170),
  },
  banner: {
    minHeight: scale(56),
    borderRadius: scale(16),
    justifyContent: 'center',
    paddingHorizontal: scale(16),
  },
  bannerCorrect: {
    backgroundColor: colors.green,
  },
  bannerWrong: {
    backgroundColor: colors.wine,
  },
  bannerText: {
    fontFamily: fonts.semibold,
    fontSize: scale(19),
    color: colors.white,
    textAlign: 'center',
  },
  notice: {
    fontFamily: fonts.medium,
    fontSize: scale(14),
    color: colors.wine,
    textAlign: 'center',
  },
});
