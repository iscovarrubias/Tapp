import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, Button } from 'react-native';
import styles from '../styles/styles';
import Keyboard from '../components/Keyboard';
import {
  GeometryExercise,
  generateGeometryExercise,
  getGeometryResult,
  isValidNumberInput,
} from '../utils/mathUtils';

export default function GeometryScreen() {
  const [exercise, setExercise] = useState<GeometryExercise>(generateGeometryExercise());
  const [userAnswer, setUserAnswer] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(20);
  const [errors, setErrors] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timeLeft === 0) {
      advanceExercise();
      return;
    }
    timerRef.current = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [timeLeft]);

  const advanceExercise = () => {
    if (gameOver) return;
    setExercise(generateGeometryExercise());
    setUserAnswer('');
    setResult(null);
    setTimeLeft(20);
  };

  const handleUserInput = (input: string) => {
    if (gameOver) return;
    setUserAnswer(input);
    const user = parseFloat(input);
    if (input.trim() === '' || isNaN(user)) {
      setResult(null);
      return;
    }
    const correctAnswer = getGeometryResult(exercise);
    const isCorrect = Math.abs(user - correctAnswer) <= Math.max(0.01, Math.abs(correctAnswer) * 0.01);
    if (isCorrect) {
      setResult('Correcto');
      setTimeout(() => advanceExercise(), 800);
    } else {
      setResult(null);
    }
  };

  const checkAnswer = () => {
    const user = parseFloat(userAnswer);
    if (isNaN(user)) {
      setResult('Ingresa un número válido');
      return;
    }
    const correctAnswer = getGeometryResult(exercise);
    const isCorrect = Math.abs(user - correctAnswer) <= Math.max(0.01, Math.abs(correctAnswer) * 0.01);
    if (isCorrect) {
      setResult('Correcto');
      setTimeout(() => advanceExercise(), 1000);
    } else {
      const newErrors = errors + 1;
      setErrors(newErrors);
      setResult(`Incorrecto. Era ${correctAnswer}`);
      if (newErrors >= 3) {
        setGameOver(true);
        setResult('❌ Perdiste. Intenta de nuevo.');
      } else {
        setTimeout(() => advanceExercise(), 1000);
      }
    }
  };

  const restartGame = () => {
    setErrors(0);
    setGameOver(false);
    advanceExercise();
  };

  const displayExercise = () => {
    switch (exercise.type) {
      case 'cuadrado': return `Área de cuadrado, lado=${exercise.lado}`;
      case 'rectangulo': return `Área de rectángulo, ${exercise.ancho}x${exercise.alto}`;
      case 'circulo': return `Área de círculo, radio=${exercise.radio}`;
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Geometría</Text>
      <Text style={styles.timer}>Tiempo restante: {timeLeft}s</Text>

      <View style={styles.errorIndicators}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[styles.errorDot, { backgroundColor: i < errors ? 'red' : 'lightgray' }]} />
        ))}
      </View>

      <Text style={styles.exercise}>{displayExercise()}</Text>

      <TextInput
        style={styles.input}
        keyboardType="numeric"
        value={userAnswer}
        editable={false}
        placeholder="Escribe tu respuesta"
      />

      <Keyboard userAnswer={userAnswer} onInput={handleUserInput} />

      {gameOver ? (
        <Button title="Intentar de nuevo" onPress={restartGame} />
      ) : (
        <View style={styles.buttons}>
          <Button title="Verificar" onPress={checkAnswer} />
          <Button title="Nuevo ejercicio" onPress={advanceExercise} />
        </View>
      )}

      {result && <Text style={styles.result}>{result}</Text>}
    </View>
  );
}
