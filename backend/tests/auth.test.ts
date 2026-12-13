import jwt from 'jsonwebtoken';
import { buildTestApp } from './helpers';

describe('auth', () => {
  const body = { name: 'Asha', email: 'Asha@Example.com', password: 'password123' };

  it('registers a user, normalises the email and returns a token', async () => {
    const { api } = buildTestApp();
    const res = await api.post('/api/auth/register').send(body);
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'user' });
    expect(res.body.token).toEqual(expect.any(String));
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
  });

  it('makes configured admin emails admins', async () => {
    const { register } = buildTestApp();
    expect((await register('admin@test.dev')).user.role).toBe('admin');
  });

  it('rejects a duplicate email regardless of case', async () => {
    const { api } = buildTestApp();
    await api.post('/api/auth/register').send(body);
    const res = await api.post('/api/auth/register').send({ ...body, email: 'ASHA@example.com' });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already exists/);
  });

  it.each([
    [{ ...body, email: 'nope' }, /email/],
    [{ ...body, password: 'short' }, /at least 8/],
    [{ ...body, name: '  ' }, /name/],
    [{}, /required/],
  ])('rejects invalid registration %#', async (payload, message) => {
    const res = await buildTestApp().api.post('/api/auth/register').send(payload);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(message);
  });

  it('logs in with correct credentials', async () => {
    const { api } = buildTestApp();
    await api.post('/api/auth/register').send(body);
    const res = await api.post('/api/auth/login').send({ email: 'asha@example.com', password: body.password });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    const { api } = buildTestApp();
    await api.post('/api/auth/register').send(body);
    const wrong = await api.post('/api/auth/login').send({ email: body.email, password: 'wrong-password' });
    const unknown = await api.post('/api/auth/login').send({ email: 'ghost@example.com', password: 'whatever1' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.error).toBe(unknown.body.error);
  });

  describe('token protection', () => {
    it('rejects requests without a token', async () => {
      const res = await buildTestApp().api.get('/api/events');
      expect(res.status).toBe(401);
    });

    it('rejects a garbage token and a token signed with another secret', async () => {
      const { api, bearer } = buildTestApp();
      expect((await api.get('/api/events').set(bearer('garbage'))).status).toBe(401);
      const forged = jwt.sign({ role: 'admin' }, 'other-secret', { subject: '1' });
      expect((await api.get('/api/events').set(bearer(forged))).status).toBe(401);
    });

    it('rejects an expired token', async () => {
      const { api, bearer } = buildTestApp();
      const expired = jwt.sign({ role: 'user', email: 'a@b.c' }, 'test-secret', { subject: '1', expiresIn: -10 });
      expect((await api.get('/api/events').set(bearer(expired))).status).toBe(401);
    });
  });

  it('answers malformed JSON with 400 and unknown routes with 404', async () => {
    const { api } = buildTestApp();
    const bad = await api.post('/api/auth/login').set('Content-Type', 'application/json').send('{oops');
    expect(bad.status).toBe(400);
    expect((await api.get('/api/nothing')).status).toBe(404);
  });
});
