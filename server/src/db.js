import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

/**
 * Base de datos del servidor. Hay dos versiones con las mismas funciones
 * (todas devuelven promesas):
 *
 * - SQLite (un archivo): para la PC de la casa o el modo Wi-Fi local.
 * - PostgreSQL (por ejemplo Neon, gratis): para publicar el servidor sin que
 *   se borren las cuentas. Se usa si existe la variable DATABASE_URL.
 */
export async function createDatabase(env = process.env) {
  if (env.DATABASE_URL) {
    return openPostgres(env.DATABASE_URL);
  }
  return openDatabase(env.DB_PATH || './data/tapp.db');
}

/* ------------------------------ SQLite ------------------------------ */

export function openDatabase(path) {
  if (path !== ':memory:') {
    mkdirSync(dirname(path), { recursive: true });
  }
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario TEXT NOT NULL UNIQUE COLLATE NOCASE,
      clave TEXT NOT NULL,
      creado TEXT NOT NULL DEFAULT (datetime('now')),
      partidas INTEGER NOT NULL DEFAULT 0,
      victorias INTEGER NOT NULL DEFAULT 0,
      mejor_puntaje INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS desafios (
      usuario_id INTEGER NOT NULL,
      dia TEXT NOT NULL,
      puntaje INTEGER NOT NULL,
      PRIMARY KEY (usuario_id, dia)
    );
    CREATE TABLE IF NOT EXISTS amigos (
      usuario_id INTEGER NOT NULL,
      amigo_id INTEGER NOT NULL,
      PRIMARY KEY (usuario_id, amigo_id)
    );
  `);

  // Columnas nuevas (se agregan si la base es de una versión anterior)
  const columns = db
    .prepare('PRAGMA table_info(usuarios)')
    .all()
    .map(c => c.name);
  const addColumn = (name, definition) => {
    if (!columns.includes(name)) {
      db.exec(`ALTER TABLE usuarios ADD COLUMN ${name} ${definition}`);
    }
  };
  addColumn('racha_dias', 'INTEGER NOT NULL DEFAULT 0');
  addColumn('mejor_racha', 'INTEGER NOT NULL DEFAULT 0');
  addColumn('racha_fecha', 'TEXT');
  addColumn('progreso', 'TEXT');
  addColumn('progreso_fecha', 'INTEGER NOT NULL DEFAULT 0');

  // La racha guardada solo vale si se actualizó hace menos de 2 días
  const vigente = (
    p = '',
  ) => `CASE WHEN ${p}racha_fecha >= datetime('now', '-2 days')
    THEN ${p}racha_dias ELSE 0 END`;

  const q = {
    insert: db.prepare('INSERT INTO usuarios (usuario, clave) VALUES (?, ?)'),
    byName: db.prepare(
      `SELECT *, ${vigente()} AS racha_vigente FROM usuarios WHERE usuario = ?`,
    ),
    byId: db.prepare(
      `SELECT *, ${vigente()} AS racha_vigente FROM usuarios WHERE id = ?`,
    ),
    result: db.prepare(`
      UPDATE usuarios
      SET partidas = partidas + 1,
          victorias = victorias + ?,
          mejor_puntaje = MAX(mejor_puntaje, ?)
      WHERE id = ?`),
    racha: db.prepare(`
      UPDATE usuarios
      SET racha_dias = ?, mejor_racha = MAX(mejor_racha, ?),
          racha_fecha = datetime('now')
      WHERE id = ?`),
    ranking: db.prepare(`
      SELECT usuario, partidas, victorias, mejor_puntaje,
             ${vigente()} AS racha
      FROM usuarios
      WHERE partidas > 0
      ORDER BY victorias DESC, mejor_puntaje DESC, usuario
      LIMIT ?`),
    getProgress: db.prepare(
      'SELECT progreso, progreso_fecha FROM usuarios WHERE id = ?',
    ),
    saveProgress: db.prepare(
      'UPDATE usuarios SET progreso = ?, progreso_fecha = ? WHERE id = ?',
    ),
    saveChallenge: db.prepare(
      'INSERT OR IGNORE INTO desafios (usuario_id, dia, puntaje) VALUES (?, ?, ?)',
    ),
    getChallenge: db.prepare(
      'SELECT puntaje FROM desafios WHERE usuario_id = ? AND dia = ?',
    ),
    week: db.prepare(`
      SELECT u.usuario, SUM(d.puntaje) AS total, COUNT(*) AS dias,
             ${vigente('u.')} AS racha
      FROM desafios d JOIN usuarios u ON u.id = d.usuario_id
      WHERE d.dia >= ? AND d.dia <= ?
      GROUP BY u.id
      ORDER BY total DESC, dias DESC, u.usuario
      LIMIT ?`),
    addFriend: db.prepare(
      'INSERT OR IGNORE INTO amigos (usuario_id, amigo_id) VALUES (?, ?)',
    ),
    removeFriend: db.prepare(
      'DELETE FROM amigos WHERE usuario_id = ? AND amigo_id = ?',
    ),
    countFriends: db.prepare(
      'SELECT COUNT(*) AS n FROM amigos WHERE usuario_id = ?',
    ),
    friends: db.prepare(`
      SELECT u.usuario, u.mejor_puntaje, ${vigente('u.')} AS racha,
             COALESCE((SELECT SUM(d.puntaje) FROM desafios d
                       WHERE d.usuario_id = u.id AND d.dia >= ? AND d.dia <= ?), 0)
               AS semana
      FROM amigos a JOIN usuarios u ON u.id = a.amigo_id
      WHERE a.usuario_id = ?
      ORDER BY semana DESC, racha DESC, u.usuario`),
  };

  return {
    createUser: async (usuario, clave) =>
      Number(q.insert.run(usuario, clave).lastInsertRowid),
    findByName: async usuario => q.byName.get(usuario),
    findById: async id => q.byId.get(id),
    saveResult: async (id, won, score) => {
      q.result.run(won ? 1 : 0, score, id);
    },
    saveRacha: async (id, dias, mejor) => {
      q.racha.run(dias, mejor, id);
    },
    ranking: async (limit = 20) => q.ranking.all(limit).map(plain),
    getProgress: async id => {
      const row = q.getProgress.get(id);
      return row?.progreso
        ? { data: row.progreso, updated: Number(row.progreso_fecha) }
        : null;
    },
    saveProgress: async (id, data, updated) => {
      q.saveProgress.run(data, updated, id);
    },
    saveChallenge: async (id, dia, puntaje) =>
      q.saveChallenge.run(id, dia, puntaje).changes > 0,
    getChallenge: async (id, dia) => q.getChallenge.get(id, dia)?.puntaje,
    weekRanking: async (desde, hasta, limit = 20) =>
      q.week.all(desde, hasta, limit).map(plain),
    addFriend: async (id, amigoId) => {
      q.addFriend.run(id, amigoId);
    },
    removeFriend: async (id, amigoId) => {
      q.removeFriend.run(id, amigoId);
    },
    countFriends: async id => Number(q.countFriends.get(id).n),
    deleteUser: async id => {
      db.prepare('DELETE FROM desafios WHERE usuario_id = ?').run(id);
      db.prepare('DELETE FROM amigos WHERE usuario_id = ? OR amigo_id = ?').run(
        id,
        id,
      );
      db.prepare('DELETE FROM usuarios WHERE id = ?').run(id);
    },
    friends: async (id, desde, hasta) =>
      q.friends.all(desde, hasta, id).map(plain),
    close: async () => db.close(),
  };
}

/* ----------------------------- PostgreSQL ----------------------------- */

export async function openPostgres(url) {
  const { default: pg } = await import('pg');
  const local = /localhost|127\.0\.0\.1|host=\//.test(url);
  const pool = new pg.Pool({
    connectionString: url,
    ssl: local ? false : { rejectUnauthorized: false },
    max: 5,
  });
  await pool.query(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id SERIAL PRIMARY KEY,
      usuario TEXT NOT NULL,
      clave TEXT NOT NULL,
      creado TIMESTAMPTZ NOT NULL DEFAULT now(),
      partidas INTEGER NOT NULL DEFAULT 0,
      victorias INTEGER NOT NULL DEFAULT 0,
      mejor_puntaje INTEGER NOT NULL DEFAULT 0,
      racha_dias INTEGER NOT NULL DEFAULT 0,
      mejor_racha INTEGER NOT NULL DEFAULT 0,
      racha_fecha TIMESTAMPTZ,
      progreso TEXT,
      progreso_fecha BIGINT NOT NULL DEFAULT 0
    );
    CREATE UNIQUE INDEX IF NOT EXISTS usuarios_nombre ON usuarios (lower(usuario));
    CREATE TABLE IF NOT EXISTS desafios (
      usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      dia TEXT NOT NULL,
      puntaje INTEGER NOT NULL,
      PRIMARY KEY (usuario_id, dia)
    );
    CREATE TABLE IF NOT EXISTS amigos (
      usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      amigo_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      PRIMARY KEY (usuario_id, amigo_id)
    );
  `);

  const vigente = (
    p = '',
  ) => `CASE WHEN ${p}racha_fecha >= now() - interval '2 days'
    THEN ${p}racha_dias ELSE 0 END`;
  const one = async (sql, params) => (await pool.query(sql, params)).rows[0];
  const all = async (sql, params) => (await pool.query(sql, params)).rows;

  return {
    createUser: async (usuario, clave) =>
      (
        await one(
          'INSERT INTO usuarios (usuario, clave) VALUES ($1, $2) RETURNING id',
          [usuario, clave],
        )
      ).id,
    findByName: async usuario =>
      one(
        `SELECT *, ${vigente()} AS racha_vigente FROM usuarios
         WHERE lower(usuario) = lower($1)`,
        [usuario],
      ),
    findById: async id =>
      one(
        `SELECT *, ${vigente()} AS racha_vigente FROM usuarios WHERE id = $1`,
        [id],
      ),
    saveResult: async (id, won, score) => {
      await pool.query(
        `UPDATE usuarios SET partidas = partidas + 1,
           victorias = victorias + $1,
           mejor_puntaje = GREATEST(mejor_puntaje, $2)
         WHERE id = $3`,
        [won ? 1 : 0, score, id],
      );
    },
    saveRacha: async (id, dias, mejor) => {
      await pool.query(
        `UPDATE usuarios SET racha_dias = $1,
           mejor_racha = GREATEST(mejor_racha, $2), racha_fecha = now()
         WHERE id = $3`,
        [dias, mejor, id],
      );
    },
    ranking: async (limit = 20) =>
      all(
        `SELECT usuario, partidas, victorias, mejor_puntaje, ${vigente()} AS racha
         FROM usuarios WHERE partidas > 0
         ORDER BY victorias DESC, mejor_puntaje DESC, usuario LIMIT $1`,
        [limit],
      ),
    getProgress: async id => {
      const row = await one(
        'SELECT progreso, progreso_fecha FROM usuarios WHERE id = $1',
        [id],
      );
      return row?.progreso
        ? { data: row.progreso, updated: Number(row.progreso_fecha) }
        : null;
    },
    saveProgress: async (id, data, updated) => {
      await pool.query(
        'UPDATE usuarios SET progreso = $1, progreso_fecha = $2 WHERE id = $3',
        [data, updated, id],
      );
    },
    saveChallenge: async (id, dia, puntaje) =>
      (
        await pool.query(
          `INSERT INTO desafios (usuario_id, dia, puntaje) VALUES ($1, $2, $3)
           ON CONFLICT DO NOTHING`,
          [id, dia, puntaje],
        )
      ).rowCount > 0,
    getChallenge: async (id, dia) =>
      (
        await one(
          'SELECT puntaje FROM desafios WHERE usuario_id = $1 AND dia = $2',
          [id, dia],
        )
      )?.puntaje,
    weekRanking: async (desde, hasta, limit = 20) =>
      all(
        `SELECT u.usuario, SUM(d.puntaje)::int AS total, COUNT(*)::int AS dias,
                ${vigente('u.')} AS racha
         FROM desafios d JOIN usuarios u ON u.id = d.usuario_id
         WHERE d.dia >= $1 AND d.dia <= $2
         GROUP BY u.id
         ORDER BY total DESC, dias DESC, u.usuario LIMIT $3`,
        [desde, hasta, limit],
      ),
    addFriend: async (id, amigoId) => {
      await pool.query(
        'INSERT INTO amigos (usuario_id, amigo_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [id, amigoId],
      );
    },
    removeFriend: async (id, amigoId) => {
      await pool.query(
        'DELETE FROM amigos WHERE usuario_id = $1 AND amigo_id = $2',
        [id, amigoId],
      );
    },
    countFriends: async id =>
      Number(
        (
          await one(
            'SELECT COUNT(*)::int AS n FROM amigos WHERE usuario_id = $1',
            [id],
          )
        ).n,
      ),
    friends: async (id, desde, hasta) =>
      all(
        `SELECT u.usuario, u.mejor_puntaje, ${vigente('u.')} AS racha,
                COALESCE((SELECT SUM(d.puntaje) FROM desafios d
                          WHERE d.usuario_id = u.id AND d.dia >= $1 AND d.dia <= $2), 0)::int
                  AS semana
         FROM amigos a JOIN usuarios u ON u.id = a.amigo_id
         WHERE a.usuario_id = $3
         ORDER BY semana DESC, racha DESC, u.usuario`,
        [desde, hasta, id],
      ),
    // desafíos y amigos se borran solos (ON DELETE CASCADE)
    deleteUser: async id => {
      await pool.query('DELETE FROM usuarios WHERE id = $1', [id]);
    },
    close: async () => pool.end(),
  };
}

const plain = row => ({ ...row });

/** Datos públicos de un usuario (nunca se envía la clave). */
export function publicUser(row) {
  return {
    id: row.id,
    usuario: row.usuario,
    partidas: row.partidas,
    victorias: row.victorias,
    mejorPuntaje: row.mejor_puntaje,
    racha: row.racha_vigente ?? 0,
    mejorRacha: row.mejor_racha ?? 0,
  };
}
