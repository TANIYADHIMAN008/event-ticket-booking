import request from 'supertest';
import { createApp } from '../src/app';
import { Config } from '../src/config';
import { openDatabase } from '../src/db';

export const NOW = new Date('2027-01-10T12:00:00.000Z');
export const FUTURE = '2027-02-01T18:00:00.000Z';
export const PAST = '2027-01-01T18:00:00.000Z';

const config: Config = {
  port: 0,
  databaseFile: ':memory:',
  jwtSecret: 'test-secret',
  jwtExpiresIn: '1h',
  adminEmails: ['admin@test.dev'],
  corsOrigin: '*',
  bcryptCost: 4, // cheap hashing keeps the suite fast
};

/** A fresh app + isolated SQLite database + controllable clock for every test. */
export function buildTestApp() {
  const clock = { now: new Date(NOW) };
  const db = openDatabase(':memory:');
  const app = createApp({ db, config, clock: () => clock.now });
  const api = request(app);

  const register = async (email: string, name = 'Test User') => {
    const res = await api.post('/api/auth/register').send({ name, email, password: 'password123' });
    return { token: res.body.token as string, user: res.body.user, res };
  };
  const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

  const validEvent = (over: Record<string, unknown> = {}) => ({
    code: 'EVT-1',
    name: 'Rock Night',
    venue: 'Main Hall',
    category: 'concert',
    dateTime: FUTURE,
    price: 20,
    seatsAvailable: 10,
    ...over,
  });

  /** Creates an admin, a normal user and (optionally) an event. */
  async function setup() {
    const admin = await register('admin@test.dev', 'Admin');
    const user = await register('user@test.dev', 'User');
    const createEvent = async (over: Record<string, unknown> = {}) =>
      (await api.post('/api/events').set(bearer(admin.token)).send(validEvent(over))).body;
    return { admin, user, createEvent };
  }

  return { app, api, db, clock, register, bearer, validEvent, setup };
}
