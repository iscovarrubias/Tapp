import { SERVER_URL } from './config';
import type { ChallengeWeek, Friend, RankingRow, User } from './types';
import type { Progress } from '../utils/economy';

export class ApiError extends Error {}

/**
 * Convierte lo que escribe el usuario ("192.168.1.20", "192.168.1.20:3000"
 * o una dirección completa) en una URL del servidor.
 */
export function normalizeServerAddress(input: string): string {
  let address = input.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(address)) {
    address = `http://${address}`;
  }
  // Si no trae puerto, se usa el del servidor por defecto (3000)
  if (
    /^http:/i.test(address) &&
    !/:\d+$/.test(address.replace(/^http:\/\//i, ''))
  ) {
    address = `${address}:3000`;
  }
  return address;
}

async function request<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string;
    baseUrl?: string;
  } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch((options.baseUrl ?? SERVER_URL) + path, {
      method: options.method ?? 'GET',
      headers: {
        'content-type': 'application/json',
        ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError('No se pudo conectar con el servidor');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.error ?? 'Algo salió mal, inténtalo de nuevo');
  }
  return data as T;
}

type AuthResponse = { token: string; user: User };

export const api = {
  register: (usuario: string, clave: string) =>
    request<AuthResponse>('/api/registro', {
      method: 'POST',
      body: { usuario, clave },
    }),
  login: (usuario: string, clave: string) =>
    request<AuthResponse>('/api/login', {
      method: 'POST',
      body: { usuario, clave },
    }),
  me: (token: string) => request<{ user: User }>('/api/yo', { token }),
  guest: (baseUrl: string, nombre: string) =>
    request<AuthResponse>('/api/invitado', {
      method: 'POST',
      body: { nombre },
      baseUrl,
    }),
  ranking: () => request<{ ranking: RankingRow[] }>('/api/ranking'),
  getProgress: (token: string) =>
    request<{ progreso: Progress | null; updated: number }>('/api/progreso', {
      token,
    }),
  putProgress: (token: string, progreso: Progress, updated: number) =>
    request<{ ok: boolean }>('/api/progreso', {
      method: 'PUT',
      body: { progreso, updated },
      token,
    }),
  challenge: (dia: string, token?: string) =>
    request<ChallengeWeek>(`/api/desafio?dia=${dia}`, { token }),
  sendChallenge: (token: string, dia: string, puntaje: number) =>
    request<{ ok: boolean; guardado: boolean }>('/api/desafio', {
      method: 'POST',
      body: { dia, puntaje },
      token,
    }),
  deleteAccount: (token: string) =>
    request<{ ok: boolean }>('/api/cuenta', { method: 'DELETE', token }),
  friends: (token: string, dia: string) =>
    request<{ amigos: Friend[] }>(`/api/amigos?dia=${dia}`, { token }),
  addFriend: (token: string, usuario: string) =>
    request<{ ok: boolean; usuario: string }>('/api/amigos', {
      method: 'POST',
      body: { usuario },
      token,
    }),
  removeFriend: (token: string, usuario: string) =>
    request<{ ok: boolean }>(`/api/amigos/${encodeURIComponent(usuario)}`, {
      method: 'DELETE',
      token,
    }),
};
