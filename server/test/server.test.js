import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { io as connect } from 'socket.io-client';
import { createApp } from '../src/app.js';
import { openDatabase } from '../src/db.js';
import { RoomManager, RoomError } from '../src/rooms.js';

const SECRET = 'secreto-de-prueba-largo';
const settings = { ramas: ['Aritmética'], timeLimit: 10, nivel: 'Difícil' };

describe('salas (lógica)', () => {
  it('crea, une, empieza y termina una partida', () => {
    const rooms = new RoomManager();
    const ana = { id: 1, usuario: 'ana' };
    const beto = { id: 2, usuario: 'beto' };
    const room = rooms.create(ana, settings);
    assert.equal(room.code.length, 4);
    assert.throws(() => rooms.start(1), RoomError); // falta un jugador
    rooms.join(beto, room.code.toLowerCase());
    assert.throws(() => rooms.start(2), RoomError); // beto no es anfitrión
    rooms.start(1);
    assert.equal(typeof room.seed, 'number');
    rooms.updateScore(1, 5, true);
    assert.equal(rooms.finishIfDone(room), null);
    rooms.updateScore(2, 3, false);
    rooms.updateScore(2, 1, true); // el puntaje no baja
    const results = rooms.finishIfDone(room);
    assert.deepEqual(
      results.map(r => [r.name, r.score, r.won]),
      [
        ['ana', 5, true],
        ['beto', 3, false],
      ],
    );
  });

  it('rechaza ajustes inválidos y salas inexistentes', () => {
    const rooms = new RoomManager();
    assert.throws(() => rooms.create({ id: 1, usuario: 'a' }, { ramas: [] }), RoomError);
    assert.throws(() => rooms.join({ id: 1, usuario: 'a' }, 'ZZZZ'), RoomError);
  });

  it('pasa el anfitrión si se va y cierra la sala vacía', () => {
    const rooms = new RoomManager();
    const room = rooms.create({ id: 1, usuario: 'a' }, settings);
    rooms.join({ id: 2, usuario: 'b' }, room.code);
    rooms.leave(1);
    assert.equal(room.hostId, 2);
    rooms.leave(2);
    assert.equal(rooms.rooms.size, 0);
  });
});

describe('servidor (HTTP + Socket.io)', () => {
  let server;
  let url;
  let db;

  before(async () => {
    db = openDatabase(':memory:');
    server = createApp({ db, secret: SECRET }).httpServer;
    await new Promise(resolve => server.listen(0, resolve));
    url = `http://localhost:${server.address().port}`;
  });

  after(async () => {
    server.closeAllConnections?.();
    server.close();
    await db.close();
  });

  const post = (path, body) =>
    fetch(url + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

  it('registra, evita duplicados e inicia sesión', async () => {
    let res = await post('/api/registro', { usuario: 'ana', clave: '123' });
    assert.equal(res.status, 400);
    res = await post('/api/registro', { usuario: 'ana', clave: 'secreta1' });
    assert.equal(res.status, 201);
    res = await post('/api/registro', { usuario: 'ANA', clave: 'secreta1' });
    assert.equal(res.status, 409);
    res = await post('/api/login', { usuario: 'ana', clave: 'otra' });
    assert.equal(res.status, 401);
    res = await post('/api/login', { usuario: 'ana', clave: 'secreta1' });
    const { token, user } = await res.json();
    assert.equal(user.usuario, 'ana');
    assert.equal(user.clave, undefined);
    const me = await fetch(url + '/api/yo', {
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(me.status, 200);
  });

  it('juega una partida completa en vivo y guarda estadísticas', async () => {
    const register = async usuario =>
      (await (await post('/api/registro', { usuario, clave: 'secreta1' })).json()).token;
    const sockets = [];
    const open = token =>
      new Promise((resolve, reject) => {
        const s = connect(url, { auth: { token }, transports: ['websocket'] });
        sockets.push(s);
        s.on('connect', () => resolve(s));
        s.on('connect_error', reject);
      });
    const emit = (s, event, data) =>
      new Promise(resolve => s.emit(event, data, resolve));

    await assert.rejects(open('token-falso'));
    const host = await open(await register('caro'));
    const guest = await open(await register('dani'));

    const created = await emit(host, 'sala:crear', {
      ...settings,
      racha: { dias: 8, mejor: 12 },
    });
    assert.ok(created.ok);
    assert.equal(created.room.players[0].racha, 8);
    const joined = await emit(guest, 'sala:unirse', {
      code: created.room.code,
      racha: { dias: 'x', mejor: -3 },
    });
    assert.equal(joined.room.players.length, 2);
    assert.deepEqual(
      joined.room.players.map(p => p.racha),
      [8, 0],
    );

    const started = new Promise(resolve => guest.once('partida:inicio', resolve));
    assert.ok((await emit(host, 'sala:empezar')).ok);
    const { seed } = await started;
    assert.equal(typeof seed, 'number');

    const ended = new Promise(resolve => host.once('partida:fin', resolve));
    await emit(host, 'partida:puntaje', { score: 4, done: true });
    await emit(guest, 'partida:puntaje', { score: 7, done: true });
    const { results } = await ended;
    assert.equal(results[0].name, 'dani');
    assert.equal(results[1].racha, 8);

    const ranking = await (await fetch(url + '/api/ranking')).json();
    assert.equal(ranking.ranking[0].usuario, 'dani');
    assert.equal(ranking.ranking[0].victorias, 1);
    assert.equal(ranking.ranking[1].racha, 8);
    sockets.forEach(s => s.close());
  });

  it('sincroniza el progreso y guarda el desafío diario', async () => {
    const res = await post('/api/registro', { usuario: 'eli', clave: 'secreta1' });
    const { token } = await res.json();
    const auth = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
    const put = (body) =>
      fetch(url + '/api/progreso', { method: 'PUT', headers: auth, body: JSON.stringify(body) }).then(r => r.json());
    const progreso = { stats: { dayStreak: 5, longestDayStreak: 9 }, wallet: { coins: 40 } };
    assert.equal((await put({ progreso, updated: 200 })).guardado, true);
    // Una versión más antigua no pisa la nueva
    assert.equal((await put({ progreso: { wallet: { coins: 1 } }, updated: 100 })).guardado, false);
    const got = await (await fetch(url + '/api/progreso', { headers: auth })).json();
    assert.equal(got.progreso.wallet.coins, 40);
    const me = await (await fetch(url + '/api/yo', { headers: auth })).json();
    assert.equal(me.user.racha, 5);

    const dia = new Date().toISOString().slice(0, 10);
    const send = puntaje =>
      fetch(url + '/api/desafio', { method: 'POST', headers: auth, body: JSON.stringify({ dia, puntaje }) }).then(r => r.json());
    assert.equal((await send(12)).guardado, true);
    assert.equal((await send(30)).guardado, false); // solo cuenta el primer intento
    const bad = await fetch(url + '/api/desafio', { method: 'POST', headers: auth, body: JSON.stringify({ dia: '2001-01-01', puntaje: 5 }) });
    assert.equal(bad.status, 400);
    const week = await (await fetch(url + `/api/desafio?dia=${dia}`, { headers: auth })).json();
    assert.equal(week.miPuntaje, 12);
    assert.equal(week.ranking[0].usuario, 'eli');
    assert.equal(week.ranking[0].total, 12);

    // Amigos: agregar por nombre, ver su racha y puntos de la semana, quitar
    await post('/api/registro', { usuario: 'fer', clave: 'secreta1' });
    const add = usuario =>
      fetch(url + '/api/amigos', { method: 'POST', headers: auth, body: JSON.stringify({ usuario }) });
    assert.equal((await add('FER')).status, 200);
    assert.equal((await add('nadie')).status, 404);
    assert.equal((await add('eli')).status, 400);
    const list = await (await fetch(url + '/api/amigos', { headers: auth })).json();
    assert.deepEqual(list.amigos.map(a => a.usuario), ['fer']);
    await fetch(url + '/api/amigos/fer', { method: 'DELETE', headers: auth });
    const empty = await (await fetch(url + '/api/amigos', { headers: auth })).json();
    assert.equal(empty.amigos.length, 0);
    assert.equal((await fetch(url + '/api/amigos')).status, 401);

    // Borrar la cuenta: la sesión deja de valer y el nombre queda libre
    assert.equal((await fetch(url + '/api/cuenta', { method: 'DELETE', headers: auth })).status, 200);
    assert.equal((await fetch(url + '/api/yo', { headers: auth })).status, 401);
    assert.equal((await post('/api/registro', { usuario: 'eli', clave: 'secreta1' })).status, 201);
  });
});

describe('modo Wi-Fi local (invitados)', () => {
  it('permite jugar con nombre y no guarda estadísticas', async () => {
    const db = openDatabase(':memory:');
    const server = createApp({ db, secret: SECRET }).httpServer;
    await new Promise(resolve => server.listen(0, resolve));
    const url = `http://localhost:${server.address().port}`;
    const guest = async nombre => {
      const res = await fetch(url + '/api/invitado', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ nombre }),
      });
      return { status: res.status, ...(await res.json()) };
    };
    assert.equal((await guest('')).status, 400);
    const a = await guest('Ana');
    const b = await guest('Beto');
    assert.ok(a.user.id < 0);

    const open = token =>
      new Promise((resolve, reject) => {
        const s = connect(url, { auth: { token }, transports: ['websocket'] });
        s.on('connect', () => resolve(s));
        s.on('connect_error', reject);
      });
    const emit = (s, event, data) => new Promise(r => s.emit(event, data, r));
    const sa = await open(a.token);
    const sb = await open(b.token);
    const { room } = await emit(sa, 'sala:crear', settings);
    await emit(sb, 'sala:unirse', { code: room.code });
    await emit(sa, 'sala:empezar');
    const ended = new Promise(r => sa.once('partida:fin', r));
    await emit(sa, 'partida:puntaje', { score: 2, done: true });
    await emit(sb, 'partida:puntaje', { score: 1, done: true });
    const { results } = await ended;
    assert.equal(results[0].name, 'Ana');
    assert.deepEqual(await db.ranking(), []);
    sa.close();
    sb.close();
    server.close();
    await db.close();
  });

  it('se puede desactivar para servidores públicos', async () => {
    const db = openDatabase(':memory:');
    const server = createApp({ db, secret: SECRET, allowGuests: false }).httpServer;
    await new Promise(resolve => server.listen(0, resolve));
    const res = await fetch(`http://localhost:${server.address().port}/api/invitado`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ nombre: 'Ana' }),
    });
    assert.equal(res.status, 403);
    server.close();
    await db.close();
  });
});
