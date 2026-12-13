import { buildTestApp, FUTURE } from './helpers';

async function world(eventOver: Record<string, unknown> = {}) {
  const ctx = buildTestApp();
  const people = await ctx.setup();
  const event = await people.createEvent(eventOver);
  const book = (token: string, tickets: unknown, id = event.id) =>
    ctx.api.post(`/api/events/${id}/book`).set(ctx.bearer(token)).send({ tickets });
  const seats = async () => (await ctx.api.get('/api/events').set(ctx.bearer(people.user.token))).body[0]?.seatsAvailable;
  return { ...ctx, ...people, event, book, seats };
}

describe('booking', () => {
  it('books tickets, stores the booking and decreases seats', async () => {
    const { book, user, seats } = await world({ price: 19.99, seatsAvailable: 10 });
    const res = await book(user.token, 3);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ tickets: 3, totalPrice: 59.97, status: 'confirmed', userId: user.user.id });
    expect(res.body.bookedAt).toEqual(expect.any(String));
    expect(res.body.event).toMatchObject({ code: 'EVT-1', name: 'Rock Night' });
    expect(await seats()).toBe(7);
  });

  it('can book exactly the remaining seats and then reports sold out', async () => {
    const { book, user, api, bearer } = await world({ seatsAvailable: 2 });
    expect((await book(user.token, 2)).status).toBe(201);
    const list = await api.get('/api/events').set(bearer(user.token));
    expect(list.body[0]).toMatchObject({ seatsAvailable: 0, soldOut: true });
    const again = await book(user.token, 1);
    expect(again.status).toBe(400);
    expect(again.body.error).toMatch(/sold out/);
  });

  it.each([[0], [-2], [1.5], ['2'], [null], [undefined]])('rejects tickets=%p and leaves seats unchanged', async (tickets) => {
    const { book, user, seats } = await world({ seatsAvailable: 5 });
    const res = await book(user.token, tickets);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/tickets must be a whole number of at least 1/);
    expect(await seats()).toBe(5);
  });

  it('rejects more tickets than seats with a clear error and leaves seats unchanged', async () => {
    const { book, user, seats } = await world({ seatsAvailable: 3 });
    const res = await book(user.token, 4);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Only 3 seat/);
    expect(await seats()).toBe(3);
  });

  it('rejects booking an event that has started', async () => {
    const { book, user, clock } = await world();
    clock.now = new Date(new Date(FUTURE).getTime());
    const res = await book(user.token, 1);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already started/);
  });

  it('answers 404 for an unknown event and 401 when logged out', async () => {
    const { book, user, api, event } = await world();
    expect((await book(user.token, 1, 9999)).status).toBe(404);
    expect((await api.post(`/api/events/${event.id}/book`).send({ tickets: 1 })).status).toBe(401);
  });

  it('keeps the price paid even if the event price changes later', async () => {
    const { book, user, api, admin, bearer, event } = await world({ price: 10 });
    const booked = await book(user.token, 2);
    await api.put(`/api/events/${event.id}`).set(bearer(admin.token)).send({ price: 99 });
    const mine = await api.get('/api/bookings/me').set(bearer(user.token));
    expect(booked.body.totalPrice).toBe(20);
    expect(mine.body[0].totalPrice).toBe(20);
  });

  it('never oversells when requests pile up', async () => {
    const { book, user, admin, seats, api, bearer } = await world({ seatsAvailable: 5 });
    const results = await Promise.all([1, 2, 3, 4].map((i) => book(i % 2 ? user.token : admin.token, 2)));
    expect(results.filter((r) => r.status === 201)).toHaveLength(2);
    expect(await seats()).toBe(1);
    expect((await api.get('/api/bookings/me').set(bearer(user.token))).status).toBe(200);
  });
});

describe('GET /api/bookings/me', () => {
  it("lists only the caller's bookings, newest first, with cancellability", async () => {
    const { book, user, admin, api, bearer, clock } = await world();
    await book(user.token, 1);
    clock.now = new Date(clock.now.getTime() + 60_000);
    await book(user.token, 2);
    await book(admin.token, 1);
    const res = await api.get('/api/bookings/me').set(bearer(user.token));
    expect(res.body.map((b: { tickets: number }) => b.tickets)).toEqual([2, 1]);
    expect(res.body.every((b: { canCancel: boolean }) => b.canCancel)).toBe(true);
  });
});

describe('cancellation', () => {
  const cancel = (ctx: Awaited<ReturnType<typeof world>>, token: string, id: number) =>
    ctx.api.post(`/api/bookings/${id}/cancel`).set(ctx.bearer(token));

  it('cancels a booking and returns its tickets to the seats', async () => {
    const ctx = await world({ seatsAvailable: 10 });
    const { body: b } = await ctx.book(ctx.user.token, 4);
    expect(await ctx.seats()).toBe(6);
    const res = await cancel(ctx, ctx.user.token, b.id);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'cancelled', canCancel: false });
    expect(await ctx.seats()).toBe(10);
  });

  it('does not allow cancelling twice and does not return seats twice', async () => {
    const ctx = await world({ seatsAvailable: 10 });
    const { body: b } = await ctx.book(ctx.user.token, 4);
    await cancel(ctx, ctx.user.token, b.id);
    const again = await cancel(ctx, ctx.user.token, b.id);
    expect(again.status).toBe(409);
    expect(again.body.error).toMatch(/already cancelled/);
    expect(await ctx.seats()).toBe(10);
  });

  it("forbids cancelling someone else's booking, even for an admin", async () => {
    const ctx = await world({ seatsAvailable: 10 });
    const { body: b } = await ctx.book(ctx.user.token, 2);
    expect((await cancel(ctx, ctx.admin.token, b.id)).status).toBe(403);
    expect(await ctx.seats()).toBe(8);
  });

  it('refuses to cancel once the event has started', async () => {
    const ctx = await world({ seatsAvailable: 10 });
    const { body: b } = await ctx.book(ctx.user.token, 2);
    ctx.clock.now = new Date(FUTURE);
    const res = await cancel(ctx, ctx.user.token, b.id);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/started/);
    const mine = await ctx.api.get('/api/bookings/me').set(ctx.bearer(ctx.user.token));
    expect(mine.body[0]).toMatchObject({ status: 'confirmed', canCancel: false });
  });

  it('answers 404 for an unknown booking', async () => {
    const ctx = await world();
    expect((await cancel(ctx, ctx.user.token, 12345)).status).toBe(404);
  });
});
