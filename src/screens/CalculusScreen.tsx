import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, Button, Modal, TouchableOpacity } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../types'; // 👈 importa tus tipos de navegación
import styles from '../styles/styles';
import Keyboard from '../components/Keyboard';
import {
  CalculusExercise,
  generateCalculusExercise,
  getCalculusDerivative,
} from '../utils/mathUtils';

// 👇 Tipo de navegación para esta pantalla
type CalculusScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Cálculo'>;

type Props = {
  navigation: CalculusScreenNavigationProp;
  route: { params?: { timeLimit?: number } };
};

export default function CalculusScreen({ navigation, route }: Props) {
  const [exercise, setExercise] = useState<CalculusExercise>(generateCalculusExercise());
  const [userAnswer, setUserAnswer] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [errors, setErrors] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [loseReason, setLoseReason] = useState<'time' | 'errors' | null>(null);

  const timeLimit = route.params?.timeLimit || 20;
  const [timeLeft, setTimeLeft] = useState(timeLimit);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (gameOver) return;

    if (timeLeft === 0) {
      setLoseReason('time');
      setGameOver(true);
      return;
    }

    timerRef.current = setTimeout(() => setTimeLeft((t) => t - 1), 1000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [timeLeft, gameOver]);

  const advanceExercise = () => {
    if (gameOver) return;
    setExercise(generateCalculusExercise());
    setUserAnswer('');
    setResult(null);
    setTimeLeft(timeLimit);
  };

  const handleUserInput = (input: string) => {
    if (gameOver) return;
    setUserAnswer(input);
  };

  const checkAnswer = () => {
    const correctAnswer = getCalculusDerivative(exercise);

    if (userAnswer.trim() === correctAnswer) {
      setResult('✅ Correcto');
      setTimeout(() => advanceExercise(), 1000);
    } else {
      const newErrors = errors + 1;
      setErrors(newErrors);
      setResult(`❌ Incorrecto. Era ${correctAnswer}`);
      if (newErrors >= 3) {
        setLoseReason('errors');
        setGameOver(true);
      } else {
        setTimeout(() => advanceExercise(), 1000);
      }
    }
  };

  const restartGame = () => {
    setErrors(0);
    setGameOver(false);
    setLoseReason(null);
    setResult(null);
    setExercise(generateCalculusExercise()); // 👈 fuerza nuevo ejercicio
    setUserAnswer('');
    setTimeLeft(timeLimit); // 👈 reinicia el tiempo
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Cálculo</Text>
      <Text style={styles.timer}>Tiempo restante: {timeLeft}s</Text>

      <View style={styles.errorIndicators}>
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={[
              styles.errorDot,
              { backgroundColor: i < errors ? 'red' : 'lightgray' },
            ]}
          />
        ))}
      </View>

      <Text style={styles.exercise}>
        Deriva: {exercise.coef}x^{exercise.exp}
      </Text>

      <TextInput
        style={styles.input}
        keyboardType="default"
        value={userAnswer}
        editable={false}
        placeholder="Escribe tu respuesta"
      />

      <Keyboard userAnswer={userAnswer} onInput={handleUserInput} />

      {!gameOver && (
        <View style={styles.buttons}>
          <Button title="Verificar" onPress={checkAnswer} />
          <Button title="Nuevo ejercicio" onPress={advanceExercise} />
        </View>
      )}

      {result && <Text style={styles.result}>{result}</Text>}

      {/* 🔥 Popup de Game Over */}
      <Modal visible={gameOver} transparent animationType="fade">
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: 'rgba(0,0,0,0.5)',
          }}
        >
          <View
            style={{
              backgroundColor: 'white',
              padding: 20,
              borderRadius: 12,
              alignItems: 'center',
              width: '80%',
            }}
          >
            <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 10 }}>
              {loseReason === 'time'
                ? '⏱ Se acabó el tiempo'
                : '❌ Ya no te quedan intentos'}
            </Text>
            <TouchableOpacity
              style={{
                backgroundColor: '#4CAF50',
                padding: 10,
                borderRadius: 8,
                marginVertical: 5,
                width: '100%',
              }}
              onPress={restartGame} // ✅ ahora sí reinicia
            >
              <Text style={{ color: 'white', textAlign: 'center', fontSize: 16 }}>
                🔄 Volver a intentarlo
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={{
                backgroundColor: '#2196F3',
                padding: 10,
                borderRadius: 8,
                marginVertical: 5,
                width: '100%',
              }}
              onPress={() => navigation.navigate('Menu')} // ✅ ahora sí vuelve al menú
            >
              <Text style={{ color: 'white', textAlign: 'center', fontSize: 16 }}>
                🏠 Volver al menú
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
