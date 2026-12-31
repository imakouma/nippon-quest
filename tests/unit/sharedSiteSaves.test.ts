import { PGlite } from '@electric-sql/pglite';
import { betterAuth } from 'better-auth';
import { memoryAdapter } from 'better-auth/adapters/memory';
import { testUtils } from 'better-auth/plugins';
import type { Pool } from 'pg';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { createAccountApi } from '../../server/account-api';
import { authOptions, privateProfile } from '../../server/auth';
import { relayBackupAccount } from '../../server/backup-account';
import { SAVE_TABLE_SQL, saveRepository } from '../../server/save-repository';
import { createNewGame } from '../../src/core/state/newGame';

const official = 'https://nippon-quest-bay.vercel.app';
const backup = 'https://nippon-quest-95uf.vercel.app';
const auth = betterAuth({
  ...authOptions({} as Pool, { NQ_ORIGIN: official, BETTER_AUTH_SECRET: crypto.randomUUID() }),
  database: memoryAdapter({ user: [], session: [] }),
  plugins: [testUtils()],
});
const db = new PGlite();
beforeAll(async () => {
  await db.exec('CREATE TABLE "user" (id text PRIMARY KEY)');
  await db.exec(SAVE_TABLE_SQL);
}, 60_000);
afterAll(() => db.close());

const api = createAccountApi({
  origin: official,
  providers: ['google'],
  repository: saveRepository({
    query: (sql: string, values?: unknown[]) => db.query(sql, values),
  } as Pick<Pool, 'query'>),
  session: async (request) => {
    const session = await auth.api.getSession({ headers: request.headers });
    return session ? { userId: session.user.id, createdAt: session.session.createdAt } : null;
  },
});

async function player() {
  const { test } = await auth.$context;
  const profile = privateProfile('google', crypto.randomUUID());
  const user = await test.saveUser(test.createUser(profile));
  await db.query('INSERT INTO "user" VALUES ($1)', [user.id]);
  return user.id;
}

// Separate logins issue independent signed cookies for the same account.
async function login(site: string, userId: string) {
  const { test } = await auth.$context;
  const { headers } = await test.login({ userId });
  function request(path: string, body?: unknown, owner = userId) {
    const h = new Headers(headers);
    if (path !== 'session') h.set('x-nq-owner', owner);
    if (body) {
      h.set('origin', site);
      h.set('content-type', 'application/json');
    }
    const req = new Request(`${site}/api/account/${path}`, {
      method: body ? 'PUT' : 'GET',
      headers: h,
      body: JSON.stringify(body),
    });
    return site === backup ? relayBackupAccount(req, api) : api(req);
  }
  return request;
}

function save(revision: number, gold: number) {
  const state = createNewGame({ name: 'ハル', grade: 3 });
  state.player.gold = gold;
  return { revision, mutation: crypto.randomUUID(), state };
}

it('continues the same adventure on both sites and rejects a stale concurrent save', async () => {
  const owner = await player();
  const main = await login(official, owner);
  const other = await login(backup, owner);
  for (const site of [main, other]) {
    expect(await (await site('session')).json()).toMatchObject({ userId: owner });
  }
  expect((await main('slots/1', save(0, 123))).status).toBe(200);
  expect(await (await other('slots')).json()).toMatchObject([
    { slot: 1, revision: 1, state: { player: { gold: 123 } } },
  ]);
  expect((await other('slots/1', save(1, 456))).status).toBe(200);
  for (const site of [main, other]) {
    expect((await site('slots/1', save(1, 789))).status).toBe(409);
  }
  expect(await (await main('slots')).json()).toMatchObject([
    { slot: 1, revision: 2, state: { player: { gold: 456 } } },
  ]);
});

it('never uses a different signed-in player’s owner header to read or overwrite an adventure', async () => {
  const owner = await player();
  const main = await login(official, owner);
  const other = await login(backup, await player());
  expect((await main('slots/1', save(0, 123))).status).toBe(200);
  expect(await (await other('slots')).json()).toEqual([]);
  expect((await other('slots', undefined, owner)).status).toBe(401);
  expect((await other('slots/1', save(1, 999), owner)).status).toBe(401);
  expect(await (await main('slots')).json()).toMatchObject([
    { slot: 1, revision: 1, state: { player: { gold: 123 } } },
  ]);
});
