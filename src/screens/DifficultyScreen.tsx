import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../types';

type DifficultyScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Difficulty'>;

type Props = {
  navigation: DifficultyScreenNavigationProp;
  route: { params: { ramas: string[] } };
};

export default function DifficultyScreen({ navigation, route }: Props) {
  const { ramas } = route.params;

  const levels = [
    { label: 'Súper Fácil', time: 30 },
    { label: 'Fácil', time: 25 },
    { label: 'Medio', time: 20 },
    { label: 'Medio Difícil', time: 15 },
    { label: 'Difícil', time: 10 },
    { label: 'Súper Difícil', time: 5 },
  ];

  const handlePress = (levelTime: number) => {
    if (ramas.length === 1) {
      type ExerciseScreens = Exclude<keyof RootStackParamList, 'Menu' | 'Mixto' | 'Difficulty'>;
      const screen = ramas[0] as ExerciseScreens;
      navigation.navigate(screen, { timeLimit: levelTime });
    } else {
      navigation.navigate('Mixto', { ramas, timeLimit: levelTime });
    }
  };

  return (
    <View style={styles.container}> 
      <Text style={styles.title}>Elige la dificultad</Text>
      {levels.map((level) => (
        <TouchableOpacity
          key={level.label}
          style={styles.button}
          onPress={() => handlePress(level.time)}
        >
          <Text style={styles.buttonText}>{level.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  button: {
    backgroundColor: '#4e73df',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 10,
    marginVertical: 8,
    width: '80%',
    alignItems: 'center',
  },
  buttonText: { color: 'white', fontSize: 18, fontWeight: '600' },
});
