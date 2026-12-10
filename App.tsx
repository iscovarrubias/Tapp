import React, { useMemo } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import IntroScreen from './src/screens/IntroScreen';
import HomeScreen from './src/screens/HomeScreen';
import MenuScreen from './src/screens/MenuScreen';
import DifficultyScreen from './src/screens/DifficultyScreen';
import GameScreen from './src/screens/GameScreen';
import MultiplayerScreen from './src/screens/MultiplayerScreen';
import PlayersScreen from './src/screens/PlayersScreen';
import ResultsScreen from './src/screens/ResultsScreen';
import AccountScreen from './src/screens/AccountScreen';
import OnlineScreen from './src/screens/OnlineScreen';
import LocalScreen from './src/screens/LocalScreen';
import RoomScreen from './src/screens/RoomScreen';
import ShopScreen from './src/screens/ShopScreen';
import ChallengeScreen from './src/screens/ChallengeScreen';
import ProgressScreen from './src/screens/ProgressScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import FriendsScreen from './src/screens/FriendsScreen';
import AdHost from './src/components/AdHost';
import SoundHost from './src/components/SoundHost';
import { OnlineProvider } from './src/online/OnlineContext';
import { StatsProvider, useAppTheme } from './src/stats/StatsContext';
import type { RootStackParamList } from './src/types';

const Stack = createStackNavigator<RootStackParamList>();

function Navigation() {
  const theme = useAppTheme();
  // Fondo del tema en las transiciones para que no se vea un destello blanco
  const navigationTheme = useMemo(
    () => ({
      ...DefaultTheme,
      colors: { ...DefaultTheme.colors, background: theme.background },
    }),
    [theme.background],
  );

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        initialRouteName="Intro"
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Intro" component={IntroScreen} />
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Tienda" component={ShopScreen} />
        <Stack.Screen name="Desafio" component={ChallengeScreen} />
        <Stack.Screen name="Progreso" component={ProgressScreen} />
        <Stack.Screen name="Ajustes" component={SettingsScreen} />
        <Stack.Screen name="Amigos" component={FriendsScreen} />
        <Stack.Screen name="Multijugador" component={MultiplayerScreen} />
        <Stack.Screen name="Jugadores" component={PlayersScreen} />
        <Stack.Screen name="Cuenta" component={AccountScreen} />
        <Stack.Screen name="Local" component={LocalScreen} />
        <Stack.Screen name="Online" component={OnlineScreen} />
        <Stack.Screen name="Sala" component={RoomScreen} />
        <Stack.Screen name="Menu" component={MenuScreen} />
        <Stack.Screen name="Difficulty" component={DifficultyScreen} />
        <Stack.Screen
          name="Juego"
          component={GameScreen}
          options={{ gestureEnabled: false }}
        />
        <Stack.Screen name="Resultados" component={ResultsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatsProvider>
        <OnlineProvider>
          <Navigation />
          <AdHost />
          <SoundHost />
        </OnlineProvider>
      </StatsProvider>
    </SafeAreaProvider>
  );
}
