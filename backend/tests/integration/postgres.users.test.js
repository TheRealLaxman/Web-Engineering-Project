import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { createContainer } from '../../src/container.js';
import { createPool } from '../../src/db/pool.js';
import { bootstrapAdmin } from '../../src/data/bootstrap-admin.js';
import { ADMIN, fakeHash, fakeVerify } from '../helpers.js';
import { TEST_DATABASE_URL, tryResetTestDb } from '../setup/postgres.js';

const AUTH = '/api/v1/auth';

describe('PostgreSQL users persistence (integration)', () => {
  let pool;

  beforeAll(async () => {
    pool = await tryResetTestDb();
  }, 30_000);

  beforeEach(async () => {
    if (pool) await pool.query('TRUNCATE users CASCADE');
  });

  afterAll(async () => {
    if (pool) await pool.end();
  });

  async function buildApp(dbPool = pool) {
    const container = createContainer({
      pool: dbPool,
      hashPassword: fakeHash,
      verifyPassword: fakeVerify,
    });
    await bootstrapAdmin(container.usersService, { email: ADMIN.email, password: ADMIN.password });
    return createApp(container);
  }

  it('data written by one process is visible to a fresh one', async (ctx) => {
    if (!pool) ctx.skip();

    const app = await buildApp();
    const sita = {
      firstName: 'Sita',
      lastName: 'Sharma',
      email: 'sita@example.com',
      password: 'Secret123!',
    };
    const registered = await request(app).post(`${AUTH}/register`).send(sita);
    expect(registered.status).toBe(201);

    const freshPool = createPool(TEST_DATABASE_URL);
    try {
      const freshApp = await buildApp(freshPool);
      const login = await request(freshApp)
        .post(`${AUTH}/login`)
        .send({ email: sita.email, password: sita.password });
      expect(login.status).toBe(200);
      expect(login.body.data.user.email).toBe(sita.email);
    } finally {
      await freshPool.end();
    }

    const { rows } = await pool.query('SELECT email, role FROM users WHERE email = $1', [sita.email]);
    expect(rows).toEqual([{ email: sita.email, role: 'customer' }]);
  });

  it('maps the unique email index violation to 409', async (ctx) => {
    if (!pool) ctx.skip();

    const container = createContainer({
      pool,
      hashPassword: fakeHash,
      verifyPassword: fakeVerify,
    });
    const repo = container.usersRepository;
    const base = { firstName: 'Ram', lastName: 'Thapa', role: 'customer', passwordHash: 'x' };

    await repo.create({ ...base, email: 'Dup@Example.com' });
    await expect(repo.create({ ...base, email: 'dup@example.com' })).rejects.toMatchObject({
      status: 409,
    });
  });

  it('round-trips structured address and date of birth', async (ctx) => {
    if (!pool) ctx.skip();

    const container = createContainer({
      pool,
      hashPassword: fakeHash,
      verifyPassword: fakeVerify,
    });
    const address = { street: 'Lakeside Road 5', city: 'Pokhara', country: 'Nepal' };
    const created = await container.usersRepository.create({
      firstName: 'Gita',
      lastName: 'Karki',
      email: 'gita@example.com',
      role: 'customer',
      passwordHash: 'x',
      address,
      dateOfBirth: '2001-02-28',
    });

    const found = await container.usersRepository.findById(created.id);
    expect(found.address).toEqual(address);
    expect(found.dateOfBirth).toBe('2001-02-28');
  });
});
