import { Db } from '../db';
import { badRequest, conflict, forbidden, notFound } from '../errors';
import { BookingDto, BookingStatus, Clock } from '../types';
import { EventService, assertPositiveInteger } from './eventService';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
  code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
}

const SELECT_BOOKING = `
  SELECT b.*, e.code, e.name, e.venue, e.category, e.date_time
  FROM bookings b JOIN events e ON e.id = b.event_id`;

/** Money is rounded to cents to avoid floating point drift (e.g. 19.99 * 3). */
export const totalFor = (price: number, tickets: number): number => Math.round(price * tickets * 100) / 100;

/** Booking and cancellation. Each operation runs in one transaction so seats never go out of sync. */
export class BookingService {
  constructor(
    private readonly db: Db,
    private readonly events: EventService,
    private readonly clock: Clock,
  ) {}

  book(userId: number, eventId: number, tickets: unknown): BookingDto {
    assertPositiveInteger(tickets, 'tickets');

    const id = this.db.transaction((): number => {
      const event = this.events.getRow(eventId);
      const now = this.clock().toISOString();
      if (event.date_time <= now) throw conflict('This event has already started and can no longer be booked');
      if (event.seats_available === 0) throw badRequest('This event is sold out');
      if (tickets > event.seats_available) {
        throw badRequest(`Only ${event.seats_available} seat(s) left, you asked for ${tickets}`);
      }
      this.db.prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ?').run(tickets, eventId);
      // The price is copied into the booking so later price edits never change what was paid.
      const { lastInsertRowid } = this.db
        .prepare("INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status) VALUES (?, ?, ?, ?, ?, 'confirmed')")
        .run(userId, eventId, tickets, totalFor(event.price, tickets), now);
      return Number(lastInsertRowid);
    })();

    return this.getDto(id);
  }

  cancel(userId: number, bookingId: number): BookingDto {
    this.db.transaction(() => {
      const booking = this.find(bookingId);
      if (!booking) throw notFound('Booking');
      if (booking.user_id !== userId) throw forbidden('You can only cancel your own bookings');
      if (booking.status === 'cancelled') throw conflict('This booking is already cancelled');
      if (booking.date_time <= this.clock().toISOString()) throw conflict('The event has started, so this booking can no longer be cancelled');

      this.db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(bookingId);
      this.db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(booking.tickets, booking.event_id);
    })();
    return this.getDto(bookingId);
  }

  listForUser(userId: number): BookingDto[] {
    const rows = this.db.prepare(`${SELECT_BOOKING} WHERE b.user_id = ? ORDER BY b.booked_at DESC, b.id DESC`).all(userId) as BookingRow[];
    return rows.map((r) => this.toDto(r));
  }

  private find(id: number): BookingRow | undefined {
    return this.db.prepare(`${SELECT_BOOKING} WHERE b.id = ?`).get(id) as BookingRow | undefined;
  }

  private getDto(id: number): BookingDto {
    return this.toDto(this.find(id) as BookingRow);
  }

  private toDto(r: BookingRow): BookingDto {
    return {
      id: r.id,
      userId: r.user_id,
      eventId: r.event_id,
      tickets: r.tickets,
      totalPrice: r.total_price,
      bookedAt: r.booked_at,
      status: r.status,
      canCancel: r.status === 'confirmed' && r.date_time > this.clock().toISOString(),
      event: { id: r.event_id, code: r.code, name: r.name, venue: r.venue, category: r.category, dateTime: r.date_time },
    };
  }
}
