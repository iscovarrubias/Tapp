import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { io, Socket } from 'socket.io-client';
import { SERVER_URL } from './config';
import { api, normalizeServerAddress } from './api';
import type { OnlineResult, Room, RoomSettings, User } from './types';
import { useStats } from '../stats/StatsContext';

const TOKEN_KEY = 'tapp.token';
const LOCAL_KEY = 'tapp.local';

type Reply = { ok?: boolean; error?: string; room?: Room };

type GameStart = { seed: number; settings: RoomSettings };

type OnlineState = {
  /** true mientras se revisa si hay una sesión guardada. */
  loading: boolean;
  user: User | null;
  /** Sesión actual (null sin cuenta). */
  token: string | null;
  room: Room | null;
  connected: boolean;
  login: (usuario: string, clave: string) => Promise<void>;
  register: (usuario: string, clave: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Modo Wi-Fi local: entra como invitado al servidor de una PC de la red. */
  joinLocal: (address: string, nombre: string) => Promise<void>;
  /** Sale del modo local y recupera la sesión online guardada (si hay). */
  leaveLocal: () => Promise<void>;
  /** Última dirección y nombre usados en el modo local. */
  getLastLocal: () => Promise<{ address: string; nombre: string } | null>;
  refreshUser: () => Promise<void>;
  createRoom: (settings: RoomSettings) => Promise<Room>;
  joinRoom: (code: string) => Promise<Room>;
  leaveRoom: () => void;
  startGame: () => Promise<void>;
  sendScore: (score: number, done: boolean) => void;
  /** Suscripción al inicio de partida y a los resultados. */
  onGameStart: (listener: (start: GameStart) => void) => () => void;
  onGameEnd: (listener: (results: OnlineResult[]) => void) => () => void;
};

const OnlineContext = createContext<OnlineState | null>(null);

export function useOnline(): OnlineState {
  const value = useContext(OnlineContext);
  if (!value) {
    throw new Error('useOnline debe usarse dentro de <OnlineProvider>');
  }
  return value;
}

export function OnlineProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [serverUrl, setServerUrl] = useState(SERVER_URL);
  const [user, setUser] = useState<User | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const startListeners = useRef(new Set<(s: GameStart) => void>());
  const endListeners = useRef(new Set<(r: OnlineResult[]) => void>());
  // Racha diaria del jugador, que se muestra a los rivales en la sala
  const { dayStreak, stats, wallet, snapshot, applyRemote } = useStats();
  const racha = useRef({ dias: 0, mejor: 0 });
  racha.current = { dias: dayStreak, mejor: stats.longestDayStreak };

  // Recupera la sesión online guardada
  const restoreSession = useCallback(async () => {
    setServerUrl(SERVER_URL);
    setToken(null);
    setUser(null);
    try {
      const saved = await AsyncStorage.getItem(TOKEN_KEY);
      if (saved) {
        const { user: me } = await api.me(saved);
        setToken(saved);
        setUser(me);
      }
    } catch {
      // Sin conexión o sesión vencida: se queda sin sesión
    }
  }, []);

  useEffect(() => {
    restoreSession().finally(() => setLoading(false));
  }, [restoreSession]);

  // Conecta el socket mientras haya sesión
  useEffect(() => {
    if (!token) {
      return;
    }
    const socket = io(serverUrl, {
      auth: { token },
      transports: ['websocket'],
    });
    socketRef.current = socket;
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => {
      setConnected(false);
      setRoom(null);
    });
    socket.on('sala:estado', (next: Room) => setRoom(next));
    socket.on('partida:inicio', (start: GameStart) =>
      startListeners.current.forEach(l => l(start)),
    );
    socket.on('partida:fin', ({ results }: { results: OnlineResult[] }) =>
      endListeners.current.forEach(l => l(results)),
    );
    return () => {
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
      setRoom(null);
    };
  }, [token, serverUrl]);

  // Cuentas: trae el progreso guardado (otro dispositivo) y lo junta
  const isAccount = !!token && !!user && !user.invitado;
  const synced = useRef(false);
  useEffect(() => {
    synced.current = false;
    if (!isAccount || !token) {
      return;
    }
    let cancelled = false;
    api
      .getProgress(token)
      .then(({ progreso, updated }) => {
        if (!cancelled && progreso) {
          applyRemote(progreso, updated);
        }
      })
      .catch(() => {})
      .finally(() => {
        synced.current = !cancelled;
      });
    return () => {
      cancelled = true;
    };
  }, [isAccount, token, applyRemote]);

  // y guarda los cambios en la cuenta (unos segundos después)
  useEffect(() => {
    if (!isAccount || !token) {
      return;
    }
    const timer = setTimeout(() => {
      if (synced.current) {
        const { updated, ...progreso } = snapshot();
        api.putProgress(token, progreso, updated).catch(() => {});
      }
    }, 3000);
    return () => clearTimeout(timer);
  }, [isAccount, token, stats, wallet, snapshot]);

  const saveSession = useCallback(async (t: string, u: User) => {
    await AsyncStorage.setItem(TOKEN_KEY, t);
    setToken(t);
    setUser(u);
  }, []);

  const emit = useCallback(
    (event: string, payload?: unknown) =>
      new Promise<Reply>((resolve, reject) => {
        const socket = socketRef.current;
        if (!socket?.connected) {
          reject(new Error('Sin conexión con el servidor'));
          return;
        }
        socket
          .timeout(8000)
          .emit(event, payload ?? {}, (err: Error | null, reply: Reply) => {
            if (err) {
              reject(new Error('El servidor no respondió'));
            } else if (reply?.error) {
              reject(new Error(reply.error));
            } else {
              resolve(reply);
            }
          });
      }),
    [],
  );

  // Acciones estables (no cambian entre renders) para usarlas en efectos
  const createRoom = useCallback(
    async (settings: RoomSettings) => {
      const reply = await emit('sala:crear', {
        ...settings,
        racha: racha.current,
      });
      setRoom(reply.room!);
      return reply.room!;
    },
    [emit],
  );
  const joinRoom = useCallback(
    async (code: string) => {
      const reply = await emit('sala:unirse', {
        code,
        racha: racha.current,
      });
      setRoom(reply.room!);
      return reply.room!;
    },
    [emit],
  );
  const leaveRoom = useCallback(() => {
    socketRef.current?.emit('sala:salir', {});
    setRoom(null);
  }, []);
  const startGame = useCallback(async () => {
    await emit('sala:empezar');
  }, [emit]);
  const sendScore = useCallback((score: number, done: boolean) => {
    socketRef.current?.emit('partida:puntaje', { score, done });
  }, []);
  const onGameStart = useCallback((listener: (start: GameStart) => void) => {
    startListeners.current.add(listener);
    return () => {
      startListeners.current.delete(listener);
    };
  }, []);
  const onGameEnd = useCallback(
    (listener: (results: OnlineResult[]) => void) => {
      endListeners.current.add(listener);
      return () => {
        endListeners.current.delete(listener);
      };
    },
    [],
  );

  const value = useMemo<OnlineState>(
    () => ({
      loading,
      user,
      token,
      room,
      connected,
      login: async (usuario, clave) => {
        const r = await api.login(usuario.trim(), clave);
        await saveSession(r.token, r.user);
      },
      register: async (usuario, clave) => {
        const r = await api.register(usuario.trim(), clave);
        await saveSession(r.token, r.user);
      },
      logout: async () => {
        await AsyncStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setUser(null);
      },
      joinLocal: async (address, nombre) => {
        const url = normalizeServerAddress(address);
        const r = await api.guest(url, nombre.trim());
        await AsyncStorage.setItem(
          LOCAL_KEY,
          JSON.stringify({ address: address.trim(), nombre: nombre.trim() }),
        );
        setServerUrl(url);
        setToken(r.token);
        setUser({
          ...r.user,
          partidas: 0,
          victorias: 0,
          mejorPuntaje: 0,
          invitado: true,
        });
      },
      leaveLocal: restoreSession,
      getLastLocal: async () => {
        try {
          const raw = await AsyncStorage.getItem(LOCAL_KEY);
          return raw ? JSON.parse(raw) : null;
        } catch {
          return null;
        }
      },
      refreshUser: async () => {
        if (token && !user?.invitado) {
          const { user: me } = await api.me(token);
          setUser(me);
        }
      },
      createRoom,
      joinRoom,
      leaveRoom,
      startGame,
      sendScore,
      onGameStart,
      onGameEnd,
    }),
    [
      loading,
      restoreSession,
      user,
      room,
      connected,
      token,
      saveSession,
      createRoom,
      joinRoom,
      leaveRoom,
      startGame,
      sendScore,
      onGameStart,
      onGameEnd,
    ],
  );

  return (
    <OnlineContext.Provider value={value}>{children}</OnlineContext.Provider>
  );
}
