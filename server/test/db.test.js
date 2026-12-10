import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, openPostgres } from '../src/db.js';

/**
 * Las dos bases de datos (SQLite y PostgreSQL) deben comportarse igual.
 * PostgreSQL solo se prueba si existe TEST_DATABASE_URL.
 */
const engines = [['SQLite', () => openDatabase(':memory:')]];
if (process.env.TEST_DATABASE_URL) {
  engines.push(['PostgreSQL', () => openPostgres(process.env.TEST_DATABASE_URL)]);
}

for (const [name, open] of engines) {
  describe(`base de datos ${name}`, () => {
    it('cuentas, resultados, racha, progreso y desafíos', async () => {
      const db = await open();
      const suffix = Date.now() % 100000;
      const id = await db.createUser(`Ana${suffix}`, 'hash');
      assert.equal((await db.findByName(`ana${suffix}`)).id, id);
      await db.saveResult(id, true, 7);
      await db.saveResult(id, false, 3);
      await db.saveRacha(id, 4, 6);
      const row = await db.findById(id);
      assert.equal(row.partidas, 2);
      assert.equal(row.victorias, 1);
      assert.equal(row.mejor_puntaje, 7);
      assert.equal(row.racha_vigente, 4);
      assert.ok((await db.ranking(50)).some(r => r.usuario === `Ana${suffix}`));

      assert.equal(await db.getProgress(id), null);
      await db.saveProgress(id, '{"a":1}', 123);
      assert.deepEqual(await db.getProgress(id), { data: '{"a":1}', updated: 123 });

      assert.equal(await db.saveChallenge(id, '2030-01-07', 10), true);
      assert.equal(await db.saveChallenge(id, '2030-01-07', 99), false);
      await db.saveChallenge(id, '2030-01-08', 5);
      assert.equal(await db.getChallenge(id, '2030-01-07'), 10);
      const week = await db.weekRanking('2030-01-07', '2030-01-13');
      const mine = week.find(r => r.usuario === `Ana${suffix}`);
      assert.equal(Number(mine.total), 15);
      assert.equal(Number(mine.dias), 2);

      const bea = await db.createUser(`Bea${suffix}`, 'hash');
      await db.saveChallenge(bea, '2030-01-09', 8);
      await db.addFriend(id, bea);
      await db.addFriend(id, bea);
      assert.equal(await db.countFriends(id), 1);
      const friends = await db.friends(id, '2030-01-07', '2030-01-13');
      assert.equal(friends.length, 1);
      assert.equal(friends[0].usuario, `Bea${suffix}`);
      assert.equal(Number(friends[0].semana), 8);
      await db.removeFriend(id, bea);
      assert.equal((await db.friends(id, '2030-01-07', '2030-01-13')).length, 0);

      await db.addFriend(bea, id);
      await db.deleteUser(id);
      assert.equal(await db.findById(id), undefined);
      assert.equal((await db.friends(bea, '2030-01-07', '2030-01-13')).length, 0);
      assert.equal(await db.getChallenge(id, '2030-01-07'), undefined);
      await db.close();
    });
  });
}
