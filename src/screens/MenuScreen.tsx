import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Button, ScrollView } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../types';

type MenuScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Menu'>;

type Props = {
  navigation: MenuScreenNavigationProp;
};

const ramas = [
  { key: 'Aritmética', label: '🔢 Aritmética' },
  { key: 'Álgebra', label: '🔤 Álgebra' },
  { key: 'Geometría', label: '📐 Geometría' },
  { key: 'Trigonometría', label: '📏 Trigonometría' },
  { key: 'Cálculo', label: '∫ Cálculo' },
];

export default function MenuScreen({ navigation }: Props) {
  const [seleccionadas, setSeleccionadas] = useState<string[]>([]);

  const toggleRama = (rama: string) => {
    if (seleccionadas.includes(rama)) {
      setSeleccionadas(seleccionadas.filter((r) => r !== rama));
    } else {
      setSeleccionadas([...seleccionadas, rama]);
    }
  };

const empezarJuego = () => {
  if (seleccionadas.length === 0) return;
  navigation.navigate('Difficulty', { ramas: seleccionadas });
};


  return (
    <View style={styles.container}>
      <Text style={styles.title}>Elige una o varias ramas</Text>

      <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center' }}>
        {ramas.map((rama) => (
          <TouchableOpacity
            key={rama.key}
            style={[
              styles.button,
              seleccionadas.includes(rama.key) && styles.buttonSelected,
            ]}
            onPress={() => toggleRama(rama.key)}
          >
            <Text style={styles.buttonText}>{rama.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Button
        title={seleccionadas.length > 1 ? "🎲 Jugar en Modo Mixto" : "▶ Jugar"}
        onPress={empezarJuego}
        disabled={seleccionadas.length === 0}
      />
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
  buttonSelected: {
    backgroundColor: '#2ecc71', 
  },
  buttonText: { color: 'white', fontSize: 18, fontWeight: '600' },
});
