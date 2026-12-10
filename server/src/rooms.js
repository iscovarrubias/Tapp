import { randomInt } from 'node:crypto';

export const MAX_PLAYERS = 6;
const RAMAS = [
  'Aritmética',
  'Álgebra',
  'Geometría',
  'Trigonometría',
  'Cálculo',
];
// Sin letras que se confunden (O/0, I/1)
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export class RoomError extends Error {}

/** Valida la racha que informa la app: { dias, mejor } enteros acotados. */
export function parseRacha(input) {
  const clean = value => {
    const n = Math.floor(Number(value));
    return Number.isFinite(n) ? Math.max(0, Math.min(n, 10000)) : 0;
  };
  return { dias: clean(input?.dias), mejor: clean(input?.mejor) };
}

/** Valida los ajustes que manda la app al crear una sala. */
export function parseSettings(input) {
  const ramas = Array.isArray(input?.ramas)
    ? RAMAS.filter(r => input.ramas.includes(r))
    : [];
  const timeLimit = Number(input?.timeLimit);
  const nivel =
    typeof input?.nivel === 'string' ? input.nivel.slice(0, 20) : '';
  if (ramas.length === 0) {
    throw new RoomError('Elige al menos una rama');
  }
  if (!Number.isInteger(timeLimit) || timeLimit < 3 || timeLimit > 60) {
    throw new RoomError('Dificultad no válida');
  }
  return { ramas, timeLimit, nivel };
}

/**
 * Estado de todas las salas en memoria. No sabe nada de sockets: recibe
 * acciones y devuelve el estado nuevo, así se puede probar fácilmente.
 */
export class RoomManager {
  constructor() {
    this.rooms = new Map();
    this.roomOf = new Map(); // userId -> código
  }

  newCode() {
    let code;
    do {
      code = Array.from(
        { length: 4 },
        () => CODE_CHARS[randomInt(CODE_CHARS.length)],
      ).join('');
    } while (this.rooms.has(code));
    return code;
  }

  create(user, settings) {
    this.leave(user.id);
    const code = this.newCode();
    const room = {
      code,
      hostId: user.id,
      settings: parseSettings(settings),
      status: 'espera', // espera | jugando | terminada
      seed: null,
      players: new Map(),
    };
    this.rooms.set(code, room);
    this.addPlayer(room, user);
    return room;
  }

  join(user, rawCode) {
    const code = String(rawCode ?? '')
      .trim()
      .toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      throw new RoomError('No existe una sala con ese código');
    }
    if (room.players.has(user.id)) {
      room.players.get(user.id).racha = parseRacha(user.racha);
      return room;
    }
    if (room.status === 'jugando') {
      throw new RoomError('La partida ya empezó');
    }
    if (room.players.size >= MAX_PLAYERS) {
      throw new RoomError('La sala está llena');
    }
    this.leave(user.id);
    this.addPlayer(room, user);
    return room;
  }

  addPlayer(room, user) {
    room.players.set(user.id, {
      id: user.id,
      usuario: user.usuario,
      racha: parseRacha(user.racha),
      score: 0,
      done: false,
    });
    this.roomOf.set(user.id, room.code);
  }

  get(userId) {
    const code = this.roomOf.get(userId);
    return code ? this.rooms.get(code) : undefined;
  }

  /** Saca al usuario de su sala. Devuelve la sala (o undefined si se cerró). */
  leave(userId) {
    const room = this.get(userId);
    if (!room) {
      return undefined;
    }
    this.roomOf.delete(userId);
    if (room.status === 'jugando') {
      // Si se va a mitad de partida, conserva su puntaje como terminado
      const player = room.players.get(userId);
      player.done = true;
      player.left = true;
    } else {
      room.players.delete(userId);
    }
    const remaining = [...room.players.values()].filter(p => !p.left);
    if (remaining.length === 0) {
      this.rooms.delete(room.code);
      return undefined;
    }
    if (room.hostId === userId) {
      room.hostId = remaining[0].id;
    }
    return room;
  }

  start(userId) {
    const room = this.get(userId);
    if (!room) {
      throw new RoomError('No estás en una sala');
    }
    if (room.hostId !== userId) {
      throw new RoomError('Solo quien creó la sala puede empezar');
    }
    if (room.status === 'jugando') {
      throw new RoomError('La partida ya empezó');
    }
    // Quita a quienes se fueron en la partida anterior
    for (const [id, player] of room.players) {
      if (player.left) {
        room.players.delete(id);
      }
    }
    if (room.players.size < 2) {
      throw new RoomError('Se necesitan al menos 2 jugadores');
    }
    room.status = 'jugando';
    room.seed = randomInt(1, 2 ** 31 - 1);
    for (const player of room.players.values()) {
      player.score = 0;
      player.done = false;
    }
    return room;
  }

  updateScore(userId, score, done) {
    const room = this.get(userId);
    if (!room || room.status !== 'jugando') {
      return undefined;
    }
    const player = room.players.get(userId);
    if (player.done) {
      return room;
    }
    const value = Math.max(0, Math.min(Number(score) || 0, 10000));
    // El puntaje solo puede subir
    player.score = Math.max(player.score, Math.floor(value));
    player.done = player.done || !!done;
    return room;
  }

  /** Si todos terminaron, cierra la partida y devuelve los resultados. */
  finishIfDone(room) {
    if (room.status !== 'jugando') {
      return null;
    }
    const players = [...room.players.values()];
    if (!players.every(p => p.done)) {
      return null;
    }
    room.status = 'terminada';
    const sorted = players
      .map(p => ({
        id: p.id,
        name: p.usuario,
        score: p.score,
        racha: p.racha.dias,
      }))
      .sort((a, b) => b.score - a.score);
    const top = sorted[0].score;
    return sorted.map(r => ({ ...r, won: r.score === top && top > 0 }));
  }
}

/** Versión de la sala que se envía a la app. */
export function serializeRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    status: room.status,
    settings: room.settings,
    players: [...room.players.values()].map(p => ({
      id: p.id,
      usuario: p.usuario,
      racha: p.racha.dias,
      score: p.score,
      done: p.done,
      left: !!p.left,
    })),
  };
}
