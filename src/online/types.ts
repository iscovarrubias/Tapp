import type { Rama } from '../utils/mathUtils';

export type User = {
  id: number;
  usuario: string;
  partidas: number;
  victorias: number;
  mejorPuntaje: number;
  /** Racha diaria guardada en el servidor (solo cuentas). */
  racha?: number;
  mejorRacha?: number;
  /** true en el modo Wi-Fi local (sin cuenta). */
  invitado?: boolean;
};

export type RoomSettings = { ramas: Rama[]; timeLimit: number; nivel: string };

export type RoomPlayer = {
  id: number;
  usuario: string;
  /** Días de racha diaria (define el rango). */
  racha?: number;
  score: number;
  done: boolean;
  left: boolean;
};

export type Room = {
  code: string;
  hostId: number;
  status: 'espera' | 'jugando' | 'terminada';
  settings: RoomSettings;
  players: RoomPlayer[];
};

export type OnlineResult = {
  id: number;
  name: string;
  score: number;
  racha?: number;
  won: boolean;
};

export type ChallengeWeek = {
  dia: string;
  semana: { desde: string; hasta: string };
  ranking: { usuario: string; total: number; dias: number; racha?: number }[];
  miPuntaje: number | null;
};

export type RankingRow = {
  usuario: string;
  partidas: number;
  victorias: number;
  mejor_puntaje: number;
  racha?: number;
};

export type Friend = {
  usuario: string;
  racha: number;
  /** Puntos del desafío diario esta semana. */
  semana: number;
  mejorPuntaje: number;
};
