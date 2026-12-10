import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import compression from 'compression';
import express from 'express';
import { Server } from 'socket.io';
import {
  GUEST_NAME_RULE,
  hashPassword,
  readGuestToken,
  readToken,
  signGuestToken,
  signToken,
  validateCredentials,
  verifyPassword,
} from './auth.js';
import { publicUser } from './db.js';
import { RoomError, RoomManager, parseRacha, serializeRoom } from './rooms.js';

/** Acepta un día AAAA-MM-DD a lo más a un día de distancia de hoy (UTC). */
function validDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const diff = Math.abs(Date.parse(value) - Date.parse(todayUtc()));
  return diff <= 86400000 * 1.5 ? value : null;
}

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

/** Lunes y domingo de la semana de un día. */
export function weekOf(dia) {
  const date = new Date(`${dia}T00:00:00Z`);
  const monday = new Date(date);
  monday.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  const key = d => d.toISOString().slice(0, 10);
  return { desde: key(monday), hasta: key(sunday) };
}

/**
 * Crea el servidor HTTP + Socket.io. No empieza a escuchar todavía.
 * `allowGuests`: permite entrar sin cuenta (modo Wi-Fi local).
 */
export function createApp({ db, secret, allowGuests = true }) {
  const app = express();
  app.use(express.json({ limit: '10kb' }));
  // Permite peticiones desde cualquier origen (útil para pruebas en navegador)
  app.use((req, res, next) => {
    res.set({
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'content-type, authorization',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    });
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    next();
  });

  const authUser = async req => {
    const header = req.get('authorization') ?? '';
    const id = readToken(header.replace(/^Bearer\s+/i, ''), secret);
    return id ? db.findById(id) : undefined;
  };

  const estado = (_req, res) =>
    res.json({ ok: true, servicio: 'tapp-server', invitados: allowGuests });
  app.get('/api/estado', estado);

  // Versión web del juego (se genera con "npm run web:build" en la app)
  const publicDir = resolve(
    dirname(fileURLToPath(import.meta.url)),
    '../public',
  );
  if (existsSync(resolve(publicDir, 'index.html'))) {
    // Comprime las respuestas (el app.js pasa de ~780 KB a ~240 KB)
    app.use(compression());
    app.use(
      express.static(publicDir, {
        setHeaders(res, path) {
          if (/-[A-Z0-9]{8}\.(js|png)$/.test(path)) {
            // Archivos con huella: si cambian, cambia el nombre
            res.setHeader(
              'Cache-Control',
              'public, max-age=31536000, immutable',
            );
          } else if (path.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=604800');
          }
        },
      }),
    );
  } else {
    app.get('/', estado);
  }

  let nextGuestId = 1;
  app.post('/api/invitado', (req, res) => {
    if (!allowGuests) {
      return res
        .status(403)
        .json({ error: 'Este servidor no permite entrar sin cuenta' });
    }
    const nombre = String(req.body?.nombre ?? '').trim();
    if (!GUEST_NAME_RULE.test(nombre)) {
      return res
        .status(400)
        .json({ error: 'Escribe un nombre de 1 a 14 letras o números' });
    }
    const id = nextGuestId++;
    res.status(201).json({
      token: signGuestToken(id, nombre, secret),
      user: { id: -id, usuario: nombre, invitado: true },
    });
  });

  app.post('/api/registro', async (req, res) => {
    const { usuario, clave } = req.body ?? {};
    const error = validateCredentials(usuario, clave);
    if (error) {
      return res.status(400).json({ error });
    }
    if (await db.findByName(usuario)) {
      return res.status(409).json({ error: 'Ese usuario ya existe' });
    }
    const id = await db.createUser(usuario, await hashPassword(clave));
    res.status(201).json({
      token: signToken(id, secret),
      user: publicUser(await db.findById(id)),
    });
  });

  app.post('/api/login', async (req, res) => {
    const { usuario, clave } = req.body ?? {};
    const row =
      typeof usuario === 'string' ? await db.findByName(usuario) : null;
    const ok =
      row &&
      typeof clave === 'string' &&
      (await verifyPassword(clave, row.clave));
    if (!ok) {
      return res
        .status(401)
        .json({ error: 'Usuario o contraseña incorrectos' });
    }
    res.json({ token: signToken(row.id, secret), user: publicUser(row) });
  });

  app.get('/api/yo', async (req, res) => {
    const row = await authUser(req);
    if (!row) {
      return res.status(401).json({ error: 'Sesión no válida' });
    }
    res.json({ user: publicUser(row) });
  });

  app.get('/api/ranking', async (_req, res) => {
    res.json({ ranking: await db.ranking(20) });
  });

  // Progreso de la cuenta (racha, monedas, compras): se sincroniza entre
  // dispositivos. Gana la versión más reciente.
  app.get('/api/progreso', async (req, res) => {
    const row = await authUser(req);
    if (!row) {
      return res.status(401).json({ error: 'Sesión no válida' });
    }
    const saved = await db.getProgress(row.id);
    res.json({
      progreso: saved ? JSON.parse(saved.data) : null,
      updated: saved?.updated ?? 0,
    });
  });

  app.put('/api/progreso', async (req, res) => {
    const row = await authUser(req);
    if (!row) {
      return res.status(401).json({ error: 'Sesión no válida' });
    }
    const { progreso, updated } = req.body ?? {};
    const time = Number(updated);
    if (!progreso || typeof progreso !== 'object' || !Number.isFinite(time)) {
      return res.status(400).json({ error: 'Datos no válidos' });
    }
    const saved = await db.getProgress(row.id);
    if (saved && saved.updated > time) {
      return res.json({ ok: true, guardado: false });
    }
    await db.saveProgress(row.id, JSON.stringify(progreso), time);
    const dias = Number(progreso?.stats?.dayStreak);
    if (Number.isInteger(dias) && dias >= 0) {
      const racha = parseRacha({
        dias,
        mejor: progreso?.stats?.longestDayStreak,
      });
      await db.saveRacha(row.id, racha.dias, racha.mejor);
    }
    res.json({ ok: true, guardado: true });
  });

  // Desafío diario: el mismo para todos; cuenta el primer intento del día
  app.get('/api/desafio', async (req, res) => {
    const dia = validDay(req.query.dia) ?? todayUtc();
    const { desde, hasta } = weekOf(dia);
    const row = await authUser(req);
    res.json({
      dia,
      semana: { desde, hasta },
      ranking: await db.weekRanking(desde, hasta, 20),
      miPuntaje: row ? (await db.getChallenge(row.id, dia)) ?? null : null,
    });
  });

  app.post('/api/desafio', async (req, res) => {
    const row = await authUser(req);
    if (!row) {
      return res.status(401).json({ error: 'Sesión no válida' });
    }
    const dia = validDay(req.body?.dia);
    const puntaje = Math.floor(Number(req.body?.puntaje));
    if (!dia || !Number.isFinite(puntaje) || puntaje < 0 || puntaje > 1000) {
      return res.status(400).json({ error: 'Datos no válidos' });
    }
    const guardado = await db.saveChallenge(row.id, dia, puntaje);
    res.json({ ok: true, guardado });
  });

  // Borrar la cuenta y todos sus datos (lo exige Google Play)
  app.delete('/api/cuenta', async (req, res) => {
    const row = await authUser(req);
    if (!row) {
      return res.status(401).json({ error: 'Sesión no válida' });
    }
    await db.deleteUser(row.id);
    res.json({ ok: true });
  });

  // Amigos: cada cuenta sigue a otras por su nombre de usuario
  const MAX_FRIENDS = 100;
  app.get('/api/amigos', async (req, res) => {
    const row = await authUser(req);
    if (!row) {
      return res.status(401).json({ error: 'Sesión no válida' });
    }
    const { desde, hasta } = weekOf(validDay(req.query.dia) ?? todayUtc());
    const amigos = await db.friends(row.id, desde, hasta);
    res.json({
      amigos: amigos.map(a => ({
        usuario: a.usuario,
        racha: Number(a.racha) || 0,
        semana: Number(a.semana) || 0,
        mejorPuntaje: Number(a.mejor_puntaje) || 0,
      })),
    });
  });

  app.post('/api/amigos', async (req, res) => {
    const row = await authUser(req);
    if (!row) {
      return res.status(401).json({ error: 'Sesión no válida' });
    }
    const nombre = String(req.body?.usuario ?? '').trim();
    const amigo = nombre ? await db.findByName(nombre) : undefined;
    if (!amigo) {
      return res.status(404).json({ error: 'No existe ese usuario' });
    }
    if (amigo.id === row.id) {
      return res.status(400).json({ error: 'No puedes agregarte a ti mismo' });
    }
    if ((await db.countFriends(row.id)) >= MAX_FRIENDS) {
      return res.status(400).json({ error: 'Llegaste al máximo de amigos' });
    }
    await db.addFriend(row.id, amigo.id);
    res.json({ ok: true, usuario: amigo.usuario });
  });

  app.delete('/api/amigos/:usuario', async (req, res) => {
    const row = await authUser(req);
    if (!row) {
      return res.status(401).json({ error: 'Sesión no válida' });
    }
    const amigo = await db.findByName(String(req.params.usuario));
    if (amigo) {
      await db.removeFriend(row.id, amigo.id);
    }
    res.json({ ok: true });
  });

  // Errores inesperados en las rutas: responde sin botar el servidor
  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'Error del servidor' });
  });

  const httpServer = createServer(app);
  const io = new Server(httpServer, { cors: { origin: '*' } });
  const rooms = new RoomManager();

  // Solo se conectan usuarios con sesión válida
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token ?? '';
    const id = readToken(token, secret);
    const row = id ? await db.findById(id).catch(() => undefined) : undefined;
    if (row) {
      socket.data.user = {
        id: row.id,
        usuario: row.usuario,
        racha: { dias: row.racha_vigente, mejor: row.mejor_racha },
      };
      return next();
    }
    const guest = allowGuests ? readGuestToken(token, secret) : null;
    if (guest) {
      socket.data.user = guest;
      return next();
    }
    next(new Error('Sesión no válida'));
  });

  const broadcast = room =>
    io.to(room.code).emit('sala:estado', serializeRoom(room));

  const finish = room => {
    const results = rooms.finishIfDone(room);
    if (results) {
      // Solo se guardan estadísticas de cuentas (los invitados tienen id negativo)
      for (const r of results.filter(x => x.id > 0)) {
        db.saveResult(r.id, r.won, r.score).catch(console.error);
      }
      io.to(room.code).emit('partida:fin', { results });
    }
    broadcast(room);
  };

  io.on('connection', socket => {
    const user = socket.data.user;

    // Envuelve cada evento: responde con { ok, ... } o { error }
    const on = (event, handler) =>
      socket.on(event, (payload, ack) => {
        const reply = typeof ack === 'function' ? ack : () => {};
        try {
          reply({ ok: true, ...(handler(payload ?? {}) ?? {}) });
        } catch (err) {
          if (!(err instanceof RoomError)) {
            console.error(err);
          }
          reply({
            error:
              err instanceof RoomError ? err.message : 'Error del servidor',
          });
        }
      });

    const leave = () => {
      const previous = rooms.get(user.id);
      const room = rooms.leave(user.id);
      if (previous) {
        socket.leave(previous.code);
      }
      if (room) {
        finish(room);
      }
    };

    // La app informa su racha diaria al crear o unirse a una sala
    const updateRacha = input => {
      if (input === undefined) {
        return;
      }
      user.racha = parseRacha(input);
      if (user.id > 0) {
        db.saveRacha(user.id, user.racha.dias, user.racha.mejor).catch(
          console.error,
        );
      }
    };

    on('sala:crear', settings => {
      updateRacha(settings.racha);
      leave();
      const room = rooms.create(user, settings);
      socket.join(room.code);
      broadcast(room);
      return { room: serializeRoom(room) };
    });

    on('sala:unirse', ({ code, racha }) => {
      updateRacha(racha);
      const before = rooms.get(user.id);
      const room = rooms.join(user, code);
      if (before && before.code !== room.code) {
        socket.leave(before.code);
      }
      socket.join(room.code);
      broadcast(room);
      return { room: serializeRoom(room) };
    });

    on('sala:salir', () => {
      leave();
    });

    on('sala:empezar', () => {
      const room = rooms.start(user.id);
      io.to(room.code).emit('partida:inicio', {
        seed: room.seed,
        settings: room.settings,
      });
      broadcast(room);
    });

    on('partida:puntaje', ({ score, done }) => {
      const room = rooms.updateScore(user.id, score, done);
      if (room) {
        finish(room);
      }
    });

    socket.on('disconnect', leave);
  });

  return { app, httpServer, io, rooms };
}
