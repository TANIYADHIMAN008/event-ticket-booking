import { Db } from '../db';
import { badRequest, conflict, notFound } from '../errors';
import { Clock, EventDto } from '../types';
import { CreateEventInput, SearchFilters, UpdateEventInput } from '../validation';

export interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  price: number;
  seats_available: number;
}

/** Escapes LIKE wildcards so user input is matched literally. */
const like = (term: string) => `%${term.replace(/[\\%_]/g, '\\$&')}%`;

/** Whole numbers only, at least 1. Shared by booking and add-seats. */
export function assertPositiveInteger(value: unknown, field: string): asserts value is number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw badRequest(`${field} must be a whole number of at least 1`);
  }
}

/** Event catalogue: CRUD, search and seat top-ups. */
export class EventService {
  constructor(
    private readonly db: Db,
    private readonly clock: Clock,
  ) {}

  toDto(row: EventRow): EventDto {
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      venue: row.venue,
      category: row.category,
      dateTime: row.date_time,
      price: row.price,
      seatsAvailable: row.seats_available,
      soldOut: row.seats_available === 0,
      hasStarted: row.date_time <= this.clock().toISOString(),
    };
  }

  create(input: CreateEventInput): EventDto {
    this.assertInFuture(input.dateTime);
    this.assertCodeFree(input.code);
    try {
      const { lastInsertRowid } = this.db
        .prepare('INSERT INTO events (code, name, venue, category, date_time, price, seats_available) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(input.code, input.name, input.venue, input.category, input.dateTime, input.price, input.seatsAvailable);
      return this.get(Number(lastInsertRowid));
    } catch (err) {
      throw this.translateUniqueViolation(err, input.code);
    }
  }

  get(id: number): EventDto {
    return this.toDto(this.getRow(id));
  }

  getRow(id: number): EventRow {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow | undefined;
    if (!row) throw notFound('Event');
    return row;
  }

  /** Upcoming events, soonest first. */
  list(): EventDto[] {
    return this.search({});
  }

  /** Upcoming events matching every supplied filter. */
  search(filters: SearchFilters): EventDto[] {
    const where = ['date_time > ?'];
    const params: (string | number)[] = [this.clock().toISOString()];
    const add = (clause: string, ...values: (string | number)[]) => {
      where.push(clause);
      params.push(...values);
    };

    if (filters.q) {
      const t = like(filters.q);
      add(`(name LIKE ? ESCAPE '\\' OR venue LIKE ? ESCAPE '\\' OR category LIKE ? ESCAPE '\\' OR code LIKE ? ESCAPE '\\')`, t, t, t, t);
    }
    if (filters.name) add(`name LIKE ? ESCAPE '\\'`, like(filters.name));
    if (filters.venue) add(`venue LIKE ? ESCAPE '\\'`, like(filters.venue));
    if (filters.category) add('LOWER(category) = ?', filters.category.toLowerCase());
    if (filters.from) add('date_time >= ?', filters.from);
    if (filters.to) add('date_time <= ?', filters.to);
    if (filters.minPrice !== undefined) add('price >= ?', filters.minPrice);
    if (filters.maxPrice !== undefined) add('price <= ?', filters.maxPrice);

    const rows = this.db.prepare(`SELECT * FROM events WHERE ${where.join(' AND ')} ORDER BY date_time ASC, id ASC`).all(...params) as EventRow[];
    return rows.map((r) => this.toDto(r));
  }

  update(id: number, input: UpdateEventInput): EventDto {
    const current = this.getRow(id);
    if (input.dateTime) this.assertInFuture(input.dateTime);
    if (input.code && input.code.toLowerCase() !== current.code.toLowerCase()) this.assertCodeFree(input.code, id);

    const next = {
      code: input.code ?? current.code,
      name: input.name ?? current.name,
      venue: input.venue ?? current.venue,
      category: input.category ?? current.category,
      dateTime: input.dateTime ?? current.date_time,
      price: input.price ?? current.price,
    };
    try {
      this.db
        .prepare('UPDATE events SET code = ?, name = ?, venue = ?, category = ?, date_time = ?, price = ? WHERE id = ?')
        .run(next.code, next.name, next.venue, next.category, next.dateTime, next.price, id);
    } catch (err) {
      throw this.translateUniqueViolation(err, next.code);
    }
    return this.get(id);
  }

  /** Deleting an event that still has confirmed bookings would silently void paid tickets, so it is refused. */
  remove(id: number): void {
    this.getRow(id);
    const active = this.db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE event_id = ? AND status = 'confirmed'").get(id) as { n: number };
    if (active.n > 0) {
      throw conflict(`Cannot delete an event with ${active.n} confirmed booking(s). Cancel them first.`);
    }
    this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
  }

  addSeats(id: number, seats: unknown): EventDto {
    assertPositiveInteger(seats, 'seats');
    this.getRow(id);
    this.db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(seats, id);
    return this.get(id);
  }

  private assertInFuture(dateTime: string): void {
    if (dateTime <= this.clock().toISOString()) throw badRequest('Event date and time must be in the future');
  }

  private assertCodeFree(code: string, exceptId?: number): void {
    const hit = this.db.prepare('SELECT id FROM events WHERE code = ?').get(code) as { id: number } | undefined;
    if (hit && hit.id !== exceptId) throw conflict(`Event code "${code}" is already in use`);
  }

  private translateUniqueViolation(err: unknown, code: string): unknown {
    return (err as { code?: string }).code === 'SQLITE_CONSTRAINT_UNIQUE' ? conflict(`Event code "${code}" is already in use`) : err;
  }
}
