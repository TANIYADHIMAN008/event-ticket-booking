import { buildTestApp, FUTURE, PAST } from './helpers';

describe('events: create / list / update / delete', () => {
  it('lets an admin create an event with a normalised code and category', async () => {
    const { api, bearer, setup, validEvent } = buildTestApp();
    const { admin } = await setup();
    const res = await api.post('/api/events').set(bearer(admin.token)).send(validEvent({ code: 'abc-9', category: 'Concert' }));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ code: 'ABC-9', category: 'concert', seatsAvailable: 10, soldOut: false, hasStarted: false });
    expect(res.body.id).toEqual(expect.any(Number));
  });

  it('forbids non-admins from create, update, delete and add-seats', async () => {
    const { api, bearer, setup, validEvent } = buildTestApp();
    const { user, createEvent } = await setup();
    const event = await createEvent();
    const h = bearer(user.token);
    expect((await api.post('/api/events').set(h).send(validEvent({ code: 'X' }))).status).toBe(403);
    expect((await api.put(`/api/events/${event.id}`).set(h).send({ name: 'Hacked' })).status).toBe(403);
    expect((await api.delete(`/api/events/${event.id}`).set(h)).status).toBe(403);
    expect((await api.post(`/api/events/${event.id}/add-seats`).set(h).send({ seats: 5 })).status).toBe(403);
  });

  describe('unique event code', () => {
    it('rejects creating a duplicate code, case-insensitively', async () => {
      const { api, bearer, setup, validEvent } = buildTestApp();
      const { admin, createEvent } = await setup();
      await createEvent({ code: 'DUP-1' });
      const res = await api.post('/api/events').set(bearer(admin.token)).send(validEvent({ code: 'dup-1' }));
      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already in use/);
    });

    it('rejects updating to a code that belongs to another event', async () => {
      const { api, bearer, setup } = buildTestApp();
      const { admin, createEvent } = await setup();
      await createEvent({ code: 'A-1' });
      const b = await createEvent({ code: 'B-1' });
      const res = await api.put(`/api/events/${b.id}`).set(bearer(admin.token)).send({ code: 'A-1' });
      expect(res.status).toBe(409);
    });

    it('allows an event to keep its own code on update', async () => {
      const { api, bearer, setup } = buildTestApp();
      const { admin, createEvent } = await setup();
      const e = await createEvent({ code: 'KEEP-1' });
      const res = await api.put(`/api/events/${e.id}`).set(bearer(admin.token)).send({ code: 'keep-1', name: 'Renamed' });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ code: 'KEEP-1', name: 'Renamed' });
    });
  });

  it.each([
    ['missing name', { name: undefined }, /name/],
    ['negative price', { price: -1 }, /negative/],
    ['fractional seats', { seatsAvailable: 2.5 }, /whole number/],
    ['bad date', { dateTime: 'tomorrow-ish' }, /valid ISO/],
    ['past date', { dateTime: PAST }, /future/],
  ])('rejects an event with %s', async (_label, over, message) => {
    const { api, bearer, setup, validEvent } = buildTestApp();
    const { admin } = await setup();
    const res = await api.post('/api/events').set(bearer(admin.token)).send(validEvent(over));
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(message);
  });

  it('lists only upcoming events, soonest first', async () => {
    const { api, bearer, setup, clock, db } = buildTestApp();
    const { user, createEvent } = await setup();
    await createEvent({ code: 'LATE', dateTime: '2027-03-01T10:00:00.000Z' });
    await createEvent({ code: 'SOON', dateTime: '2027-01-20T10:00:00.000Z' });
    await createEvent({ code: 'GONE', dateTime: '2027-01-15T10:00:00.000Z' });
    clock.now = new Date('2027-01-16T00:00:00.000Z'); // GONE is now in the past
    const res = await api.get('/api/events').set(bearer(user.token));
    expect(res.body.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATE']);
    expect(db.prepare('SELECT COUNT(*) n FROM events').get()).toEqual({ n: 3 });
  });

  it('updates details but never lets a PUT overwrite seats', async () => {
    const { api, bearer, setup } = buildTestApp();
    const { admin, createEvent } = await setup();
    const e = await createEvent();
    const res = await api.put(`/api/events/${e.id}`).set(bearer(admin.token)).send({ price: 30, venue: 'Annex', seatsAvailable: 999 });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ price: 30, venue: 'Annex', seatsAvailable: 10 });
  });

  it('rejects an empty update, an unknown id and a bad id', async () => {
    const { api, bearer, setup } = buildTestApp();
    const { admin, createEvent } = await setup();
    const e = await createEvent();
    const h = bearer(admin.token);
    expect((await api.put(`/api/events/${e.id}`).set(h).send({})).status).toBe(400);
    expect((await api.put('/api/events/9999').set(h).send({ name: 'x' })).status).toBe(404);
    expect((await api.put('/api/events/abc').set(h).send({ name: 'x' })).status).toBe(400);
  });

  it('deletes an event with no confirmed bookings', async () => {
    const { api, bearer, setup } = buildTestApp();
    const { admin, createEvent } = await setup();
    const e = await createEvent();
    expect((await api.delete(`/api/events/${e.id}`).set(bearer(admin.token))).status).toBe(204);
    expect((await api.delete(`/api/events/${e.id}`).set(bearer(admin.token))).status).toBe(404);
  });

  it('refuses to delete an event that still has confirmed bookings', async () => {
    const { api, bearer, setup } = buildTestApp();
    const { admin, user, createEvent } = await setup();
    const e = await createEvent();
    await api.post(`/api/events/${e.id}/book`).set(bearer(user.token)).send({ tickets: 1 });
    const res = await api.delete(`/api/events/${e.id}`).set(bearer(admin.token));
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/confirmed booking/);
  });

  describe('add-seats', () => {
    it('adds seats to an event', async () => {
      const { api, bearer, setup } = buildTestApp();
      const { admin, createEvent } = await setup();
      const e = await createEvent({ seatsAvailable: 0 });
      const res = await api.post(`/api/events/${e.id}/add-seats`).set(bearer(admin.token)).send({ seats: 50 });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ seatsAvailable: 50, soldOut: false });
    });

    it.each([[0], [-5], [1.5], ['10'], [null]])('rejects seats=%p', async (seats) => {
      const { api, bearer, setup } = buildTestApp();
      const { admin, createEvent } = await setup();
      const e = await createEvent();
      const res = await api.post(`/api/events/${e.id}/add-seats`).set(bearer(admin.token)).send({ seats });
      expect(res.status).toBe(400);
      expect((await api.get('/api/events').set(bearer(admin.token))).body[0].seatsAvailable).toBe(10);
    });
  });

  it('marks events that have started when the clock passes them', async () => {
    const { api, bearer, setup, clock } = buildTestApp();
    const { user, createEvent } = await setup();
    const e = await createEvent();
    clock.now = new Date(new Date(FUTURE).getTime() + 1000);
    const list = await api.get('/api/events').set(bearer(user.token));
    expect(list.body).toEqual([]); // started events drop off the upcoming list
    expect((await api.get(`/api/events/search?q=Rock`).set(bearer(user.token))).body).toEqual([]);
    expect(e.hasStarted).toBe(false);
  });
});
