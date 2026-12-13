import { EventItem } from './types';

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'comedy', 'festival'];

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const formatPrice = (n: number) => (n === 0 ? 'Free' : money.format(n));
export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(iso));
export const formatTime = (iso: string) => new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
export const formatDateTime = (iso: string) => `${formatDate(iso)} at ${formatTime(iso)}`;

/** ISO (UTC) -> value for <input type="datetime-local"> in the viewer's timezone. */
export function toInputValue(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export const fromInputValue = (value: string) => new Date(value).toISOString();

export type Availability = { canBook: boolean; label: string };

/** Single source of truth for the Book button: disabled when sold out or already started. */
export function getAvailability(event: Pick<EventItem, 'soldOut' | 'hasStarted' | 'dateTime' | 'seatsAvailable'>, now = new Date()): Availability {
  if (event.hasStarted || new Date(event.dateTime) <= now) return { canBook: false, label: 'Already started' };
  if (event.soldOut || event.seatsAvailable === 0) return { canBook: false, label: 'Sold out' };
  return { canBook: true, label: 'Book tickets' };
}

export const categoryTint: Record<string, string> = {
  concert: 'bg-fuchsia-100 text-fuchsia-800',
  conference: 'bg-sky-100 text-sky-800',
  sports: 'bg-emerald-100 text-emerald-800',
  theatre: 'bg-amber-100 text-amber-800',
  comedy: 'bg-orange-100 text-orange-800',
  festival: 'bg-rose-100 text-rose-800',
};
