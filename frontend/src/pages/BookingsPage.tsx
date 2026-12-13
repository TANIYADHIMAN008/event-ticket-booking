import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api';
import { useToast } from '../toast';
import { Booking } from '../types';
import { formatDateTime, formatPrice } from '../utils';

export function BookingsPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setBookings(await api.myBookings());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load your bookings.');
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function cancel(b: Booking) {
    if (!window.confirm(`Cancel ${b.tickets} ticket(s) for ${b.event.name}?`)) return;
    setBusyId(b.id);
    try {
      await api.cancelBooking(b.id);
      toast('Booking cancelled. Your tickets were released.');
      await load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not cancel.', 'error');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <h1 className="font-display text-4xl font-extrabold">My bookings</h1>
      {error && <p role="alert" className="mt-6 rounded-xl bg-coral/10 px-4 py-3 font-medium text-coral">{error}</p>}
      {!bookings && !error && <div className="mt-6 h-32 animate-pulse rounded-2xl bg-white/70" />}
      {bookings?.length === 0 && (
        <div className="mt-6 rounded-2xl border-2 border-dashed border-ink/20 p-10 text-center">
          <p className="font-display text-2xl font-extrabold">No bookings yet</p>
          <Link to="/" className="btn-primary mt-4">Browse events</Link>
        </div>
      )}
      <ul className="mt-6 space-y-4">
        {bookings?.map((b) => (
          <li key={b.id} className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 shadow-sm ${b.status === 'cancelled' ? 'opacity-70' : ''}`}>
            <div className="min-w-0">
              <p className="font-display text-xl font-extrabold">{b.event.name}</p>
              <p className="text-ink-soft">{b.event.venue} · {formatDateTime(b.event.dateTime)}</p>
              <p className="mt-2 text-sm text-ink-faint">Booked {formatDateTime(b.bookedAt)}</p>
            </div>
            <div className="text-right">
              <p className="font-bold">{b.tickets} ticket{b.tickets === 1 ? '' : 's'} · {formatPrice(b.totalPrice)}</p>
              <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${b.status === 'confirmed' ? 'bg-emerald-100 text-emerald-800' : 'bg-ink/10 text-ink-soft'}`}>{b.status}</span>
            </div>
            {b.canCancel && <button className="btn-danger" disabled={busyId === b.id} onClick={() => cancel(b)}>{busyId === b.id ? 'Cancelling…' : 'Cancel'}</button>}
          </li>
        ))}
      </ul>
    </div>
  );
}
