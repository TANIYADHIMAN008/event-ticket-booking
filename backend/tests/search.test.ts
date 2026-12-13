import { buildTestApp } from './helpers';

describe('GET /api/events/search', () => {
  async function seeded() {
    const ctx = buildTestApp();
    const { user, createEvent } = await ctx.setup();
    await createEvent({ code: 'C1', name: 'Rock Night', venue: 'Main Hall', category: 'concert', price: 50, dateTime: '2027-02-01T18:00:00.000Z' });
    await createEvent({ code: 'C2', name: 'Jazz Evening', venue: 'Blue Room', category: 'concert', price: 25, dateTime: '2027-02-10T18:00:00.000Z' });
    await createEvent({ code: 'S1', name: 'Derby Match', venue: 'Main Stadium', category: 'sports', price: 15, dateTime: '2027-03-01T15:00:00.000Z' });
    const search = async (qs: string) => {
      const res = await ctx.api.get(`/api/events/search?${qs}`).set(ctx.bearer(user.token));
      return { status: res.status, codes: Array.isArray(res.body) ? res.body.map((e: { code: string }) => e.code) : res.body };
    };
    return { search, ...ctx };
  }

  it.each([
    ['name=rock', ['C1']],
    ['venue=main', ['C1', 'S1']],
    ['category=Sports', ['S1']],
    ['q=jazz', ['C2']],
    ['q=blue', ['C2']],
    ['minPrice=25', ['C1', 'C2']],
    ['maxPrice=25', ['C2', 'S1']],
    ['minPrice=20&maxPrice=30', ['C2']],
    ['from=2027-02-05&to=2027-02-28', ['C2']],
    ['to=2027-02-10', ['C1', 'C2']], // date-only "to" is inclusive of the whole day
    ['category=concert&maxPrice=30', ['C2']],
    ['', ['C1', 'C2', 'S1']],
    ['name=zzz', []],
  ])('filters by %s', async (qs, expected) => {
    const { search } = await seeded();
    expect(await search(qs)).toEqual({ status: 200, codes: expected });
  });

  it('treats % and _ in the search term literally', async () => {
    const { search } = await seeded();
    expect((await search('name=%25')).codes).toEqual([]);
  });

  it.each([['minPrice=abc'], ['minPrice=-1'], ['from=not-a-date'], ['minPrice=50&maxPrice=10'], ['from=2027-05-01&to=2027-04-01']])(
    'rejects invalid filter %s',
    async (qs) => {
      const { search } = await seeded();
      expect((await search(qs)).status).toBe(400);
    },
  );
});
