import { describe, expect, it } from 'vitest';
import { formatPrice, fromInputValue, getAvailability, toInputValue } from '../utils';

const base = { soldOut: false, hasStarted: false, dateTime: '2099-01-01T10:00:00.000Z', seatsAvailable: 5 };

describe('getAvailability', () => {
  it('allows booking an upcoming event with seats', () => expect(getAvailability(base)).toEqual({ canBook: true, label: 'Book tickets' }));
  it('disables booking when sold out', () => expect(getAvailability({ ...base, soldOut: true, seatsAvailable: 0 })).toEqual({ canBook: false, label: 'Sold out' }));
  it('disables booking when the server says it started', () => expect(getAvailability({ ...base, hasStarted: true }).canBook).toBe(false));
  it('disables booking when the date has passed on the client clock', () =>
    expect(getAvailability({ ...base, dateTime: '2000-01-01T00:00:00.000Z' })).toEqual({ canBook: false, label: 'Already started' }));
});

describe('formatting', () => {
  it('formats prices and shows Free for zero', () => {
    expect(formatPrice(12.5)).toBe('$12.50');
    expect(formatPrice(0)).toBe('Free');
  });
  it('round-trips datetime-local values', () => {
    const iso = '2027-05-05T13:30:00.000Z';
    expect(fromInputValue(toInputValue(iso))).toBe(iso);
  });
});
