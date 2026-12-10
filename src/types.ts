import type { Rama } from './utils/mathUtils';

/** `racha`: días de racha diaria del jugador (solo en el modo online). */
export type PlayerResult = { name: string; score: number; racha?: number };

/**
 * Ajustes de una partida.
 * - `players`: solo en el modo por turnos (mismo teléfono).
 * - `seed`: solo en el modo online (todos reciben los mismos ejercicios).
 */
export type MatchParams = {
  ramas: Rama[];
  timeLimit: number;
  nivel: string;
  players?: string[];
  seed?: number;
  /** practica: sin reloj. desafio: el desafío diario del día `day`. */
  mode?: 'practica' | 'desafio';
  day?: string;
};

/** De dónde viene la selección de ramas y dificultad. */
export type SetupParams = { players?: string[]; online?: boolean };

export type RootStackParamList = {
  Intro: undefined;
  Home: undefined;
  Tienda: undefined;
  Desafio: undefined;
  Progreso: undefined;
  Ajustes: undefined;
  Amigos: undefined;
  Multijugador: undefined;
  Jugadores: undefined;
  Cuenta: undefined;
  Local: undefined;
  Online: undefined;
  Sala: undefined;
  Menu: SetupParams | undefined;
  Difficulty: SetupParams & { ramas: Rama[] };
  Juego: MatchParams;
  Resultados: MatchParams & { results: PlayerResult[]; online?: boolean };
};
