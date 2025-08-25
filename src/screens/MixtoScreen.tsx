import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, Button, Modal, TouchableOpacity } from 'react-native';
import styles from '../styles/styles';
import Keyboard from '../components/Keyboard';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../types';
import {
  generateArithmeticExercise,
  getArithmeticResult,
  ArithmeticExercise,
  generateAlgebraExercise,
  getAlgebraResult,
  AlgebraExercise,
  generateGeometryExercise,
  getGeometryResult,
  GeometryExercise,
  generateTrigExercise,
  getTrigResult,
  TrigExercise,
  generateCalculusExercise,
  getCalculusDerivative,
  CalculusExercise,
  isValidNumberInput,
} from '../utils/mathUtils';

type MixtoScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Mixto'>;
type Props = {
  navigation: MixtoScreenNavigationProp;
  route: { params: { ramas: string[]; timeLimit: number } };
};

type MixedExercise =
  | { type: 'Aritmética'; data: ArithmeticExercise }
  | { type: 'Álgebra'; data: AlgebraExercise }
  | { type: 'Geometría'; data: GeometryExercise }
  | { type: 'Trigonometría'; data: TrigExercise }
  | { type: 'Cálculo'; data: CalculusExercise };

export default function MixtoScreen({ route, navigation }: Props) {
  const { ramas, timeLimit } = route.params;

  const generarEjercicio = (): MixedExercise => {
    const rama = ramas[Math.floor(Math.random() * ramas.length)];
    switch (rama) {
      case 'Aritmética':
        return { type: 'Aritmética', data: generateArithmeticExercise() };
      case 'Álgebra':
        return { type: 'Álgebra', data: generateAlgebraExercise() };
      case 'Geometría':
        return { type: 'Geometría', data: generateGeometryExercise() };
      case 'Trigonometría':
        return { type: 'Trigonometría', data: generateTrigExercise() };
      case 'Cálculo':
        return { type: 'Cálculo', data: generateCalculusExercise() };
      default:
        return { type: 'Aritmética', data: generateArithmeticExercise() };
    }
  };

  const [exercise, setExercise] = useState<MixedExercise>(generarEjercicio());
  const [userAnswer, setUserAnswer] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(timeLimit);
  const [errors, setErrors] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameOverReason, setGameOverReason] = useState<'tiempo' | 'errores' | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (gameOver) return;
    if (timeLeft === 0) {
      setGameOver(true);
      setGameOverReason('tiempo');
      return;
    }
    timerRef.current = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [timeLeft, gameOver]);

  const advanceExercise = () => {
    if (gameOver) return;
    setExercise(generarEjercicio());
    setUserAnswer('');
    setResult(null);
    setTimeLeft(timeLimit);
  };

  const checkAnswer = () => {
    const user = parseFloat(userAnswer);
    if (isNaN(user)) {
      setResult('Ingresa un número válido');
      return;
    }
    let correctAnswer = 0;
    switch (exercise.type) {
      case 'Aritmética':
        correctAnswer = getArithmeticResult(exercise.data);
        break;
      case 'Álgebra':
        correctAnswer = getAlgebraResult(exercise.data);
        break;
      case 'Geometría':
        correctAnswer = getGeometryResult(exercise.data);
        break;
      case 'Trigonometría':
        correctAnswer = getTrigResult(exercise.data);
        break;
      case 'Cálculo':
        correctAnswer = parseFloat(getCalculusDerivative(exercise.data));
        break;
    }
    const isCorrect = Math.abs(user - correctAnswer) <= Math.max(0.01, Math.abs(correctAnswer) * 0.01);
    if (isCorrect) {
      setResult('Correcto');
      setTimeout(() => advanceExercise(), 1000);
    } else {
      const newErrors = errors + 1;
      setErrors(newErrors);
      if (newErrors >= 3) {
        setGameOver(true);
        setGameOverReason('errores');
      } else {
        setResult(`Incorrecto. Era ${correctAnswer}`);
        setTimeout(() => advanceExercise(), 1000);
      }
    }
  };

  const restartGame = () => {
    setErrors(0);
    setGameOver(false);
    setGameOverReason(null);
    setTimeLeft(timeLimit);
    advanceExercise();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Modo Mixto</Text>
      <Text style={styles.timer}>Tiempo restante: {timeLeft}s</Text>

      {/* Indicador de intentos */}
      <View style={styles.errorIndicators}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[styles.errorDot, { backgroundColor: i < errors ? 'red' : 'lightgray' }]} />
        ))}
      </View>

      {/* Ejercicio */}
      <Text style={styles.exercise}>
        {exercise.type === 'Aritmética' &&
          `${exercise.data.a} ${exercise.data.op} ${exercise.data.b} =`}
        {exercise.type === 'Álgebra' &&
          `x ${exercise.data.op} ${exercise.data.a} = ${exercise.data.b}`}
        {exercise.type === 'Geometría' && (() => {
          const g = exercise.data;
          switch (g.type) {
            case 'cuadrado': return `Área del cuadrado: lado = ${g.lado}`;
            case 'rectangulo': return `Área del rectángulo: ${g.ancho} x ${g.alto}`;
            case 'circulo': return `Área del círculo: radio = ${g.radio}`;
          }
        })()}
        {exercise.type === 'Trigonometría' &&
          `${exercise.data.func}(${exercise.data.angle}°)`}
        {exercise.type === 'Cálculo' &&
          `Derivar: ${exercise.data.coef}x^${exercise.data.exp}`}
      </Text>

      <TextInput
        style={styles.input}
        keyboardType="numeric"
        value={userAnswer}
        editable={!gameOver}
        placeholder="Escribe tu respuesta"
        onChangeText={setUserAnswer}
      />

      <Keyboard userAnswer={userAnswer} onInput={setUserAnswer} />

      {!gameOver && (
        <View style={styles.buttons}>
          <Button title="Verificar" onPress={checkAnswer} />
          <Button title="Nuevo ejercicio" onPress={advanceExercise} />
        </View>
      )}

      {result && <Text style={styles.result}>{result}</Text>}

      {/* 🔥 Popup de Game Over */}
      <Modal visible={gameOver} transparent animationType="fade">
        <View style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: 'rgba(0,0,0,0.5)',
        }}>
          <View style={{
            backgroundColor: 'white',
            padding: 20,
            borderRadius: 12,
            alignItems: 'center',
            width: '80%',
          }}>
            <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 10 }}>
              {gameOverReason === 'tiempo' ? '⏰ Ups, se acabó el tiempo' : '❌ Ya no te quedan intentos'}
            </Text>
            <TouchableOpacity
              style={{ backgroundColor: '#4CAF50', padding: 10, borderRadius: 8, marginVertical: 5, width: '100%' }}
              onPress={restartGame}
            >
              <Text style={{ color: 'white', textAlign: 'center', fontSize: 16 }}>🔄 Volver a intentarlo</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={{ backgroundColor: '#2196F3', padding: 10, borderRadius: 8, marginVertical: 5, width: '100%' }}
              onPress={() => navigation.navigate('Menu')}
            >
              <Text style={{ color: 'white', textAlign: 'center', fontSize: 16 }}>🏠 Volver al menú</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
