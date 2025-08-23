import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

// Screens
import MenuScreen from './src/screens/MenuScreen';
import MathExerciseScreen from './src/screens/MathExerciseScreen';
import AlgebraScreen from './src/screens/AlgebraScreen';
import GeometryScreen from './src/screens/GeometryScreen';
import TrigonometryScreen from './src/screens/TrigonometryScreen';
import CalculusScreen from './src/screens/CalculusScreen';

// Types
import { RootStackParamList } from './src/types';

const Stack = createStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Menu">
        <Stack.Screen name="Menu" component={MenuScreen} />
        <Stack.Screen name="Aritmética" component={MathExerciseScreen} />
        <Stack.Screen name="Álgebra" component={AlgebraScreen} />
        <Stack.Screen name="Geometría" component={GeometryScreen} />
        <Stack.Screen name="Trigonometría" component={TrigonometryScreen} />
        <Stack.Screen name="Cálculo" component={CalculusScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
