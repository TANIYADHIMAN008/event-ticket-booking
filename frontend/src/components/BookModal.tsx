import { FormEvent, useState } from 'react';
import { api, ApiError } from '../api';
import { EventItem } from '../types';
import { formatDateTime, formatPrice } from '../utils';
import { Modal } from './Modal';

interface Props {
  event: EventItem;
  onClose: () => void;
  onBooked: (tickets: number) => void;
}

export function BookModal({ event, onClose, onBooked }: Props) {
  const [tickets, setTickets] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const total = Math.round(event.price * tickets * 100) / 100;
  const clamp = (n: number) => Math.min(Math.max(1, n), event.seatsAvailable);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.book(event.id, tickets);
      onBooked(tickets);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Booking failed. Please try again.');
      setBusy(false);
    }
  }

  return (
    <Modal title="Book tickets" onClose={onClose}>
      <form onSubmit={submit}>
        <p className="font-display text-xl font-extrabold">{event.name}</p>
        <p className="text-ink-soft">{event.venue} · {formatDateTime(event.dateTime)}</p>

        <label className="label mt-6" htmlFor="tickets">How many tickets?</label>
        <div className="flex items-center gap-3">
          <button type="button" className="btn-ghost h-11 w-11 !p-0 text-lg" aria-label="Fewer tickets" disabled={tickets <= 1} onClick={() => setTickets(clamp(tickets - 1))}>−</button>
          <input id="tickets" type="number" inputMode="numeric" min={1} max={event.seatsAvailable} step={1} className="field w-20 text-center text-lg font-bold" value={tickets} onChange={(e) => setTickets(clamp(Math.floor(Number(e.target.value)) || 1))} />
          <button type="button" className="btn-ghost h-11 w-11 !p-0 text-lg" aria-label="More tickets" disabled={tickets >= event.seatsAvailable} onClick={() => setTickets(clamp(tickets + 1))}>+</button>
          <span className="text-sm text-ink-faint">{event.seatsAvailable} available</span>
        </div>

        <div className="mt-6 flex items-baseline justify-between rounded-xl bg-stage px-4 py-3">
          <span className="text-ink-soft">{tickets} × {formatPrice(event.price)}</span>
          <span className="font-display text-2xl font-extrabold" data-testid="total">{formatPrice(total)}</span>
        </div>

        {error && <p role="alert" className="mt-4 rounded-xl bg-coral/10 px-4 py-3 text-sm font-medium text-coral">{error}</p>}

        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Booking…' : `Confirm booking`}</button>
        </div>
      </form>
    </Modal>
  );
}
