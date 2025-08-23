import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import styles from '../styles/styles';

type Props = {
  userAnswer: string;
  onInput: (text: string) => void;
};

const keys = [
  ['7', '8', '9'],
  ['4', '5', '6'],
  ['1', '2', '3'],
  ['.', '0', '-'],
  ['←'],
];

export default function Keyboard({ userAnswer, onInput }: Props) {
  const handleKeyPress = (key: string) => {
    if (key === '←') {
      onInput(userAnswer.slice(0, -1));
    } else {
      onInput(userAnswer + key);
    }
  };

  return (
    <View style={styles.keyboard}>
      {keys.map((row, i) => (
        <View key={i} style={styles.keyboardRow}>
          {row.map((key) => (
            <TouchableOpacity
              key={key}
              style={[styles.key, key === '←' && styles.keyBackspace]}
              onPress={() => handleKeyPress(key)}
            >
              <Text style={styles.keyText}>{key}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ))}
    </View>
  );
}
