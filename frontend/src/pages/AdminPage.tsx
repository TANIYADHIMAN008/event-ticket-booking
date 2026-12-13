import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api';
import { EventFormModal } from '../components/EventFormModal';
import { Modal } from '../components/Modal';
import { useToast } from '../toast';
import { EventItem } from '../types';
import { formatDateTime, formatPrice } from '../utils';

function AddSeatsModal({ event, onClose, onSaved }: { event: EventItem; onClose: () => void; onSaved: () => void }) {
  const [seats, setSeats] = useState('10');
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api.addSeats(event.id, Number(seats));
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add seats.');
    }
  }
  return (
    <Modal title="Add seats" onClose={onClose}>
      <form onSubmit={submit}>
        <p className="text-ink-soft">{event.name} currently has {event.seatsAvailable} seats available.</p>
        <label className="label mt-4" htmlFor="addseats">Seats to add</label>
        <input id="addseats" type="number" min={1} step={1} className="field" required value={seats} onChange={(e) => setSeats(e.target.value)} />
        {error && <p role="alert" className="mt-4 rounded-xl bg-coral/10 px-4 py-3 text-sm font-medium text-coral">{error}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary">Add seats</button>
        </div>
      </form>
    </Modal>
  );
}

type Dialog = { kind: 'form'; event?: EventItem } | { kind: 'seats'; event: EventItem } | null;

export function AdminPage() {
  const toast = useToast();
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);

  const load = useCallback(() => api.events().then(setEvents).catch((e) => toast(e.message, 'error')), [toast]);
  useEffect(() => { load(); }, [load]);

  const done = (message: string) => { setDialog(null); toast(message); load(); };

  async function remove(e: EventItem) {
    if (!window.confirm(`Delete “${e.name}”? This cannot be undone.`)) return;
    try {
      await api.deleteEvent(e.id);
      toast('Event deleted');
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not delete.', 'error');
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-extrabold">Manage events</h1>
        <button className="btn-primary" onClick={() => setDialog({ kind: 'form' })}>Add event</button>
      </div>

      <div className="mt-6 overflow-x-auto rounded-2xl bg-white shadow-sm">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-ink/10 text-ink-soft">
            <tr>{['Code', 'Event', 'When', 'Price', 'Seats', ''].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {events?.map((e) => (
              <tr key={e.id} className="border-b border-ink/5 last:border-0">
                <td className="px-4 py-3 font-medium text-ink-faint">{e.code}</td>
                <td className="px-4 py-3"><p className="font-bold">{e.name}</p><p className="text-ink-soft">{e.venue} · <span className="capitalize">{e.category}</span></p></td>
                <td className="px-4 py-3">{formatDateTime(e.dateTime)}</td>
                <td className="px-4 py-3">{formatPrice(e.price)}</td>
                <td className="px-4 py-3">{e.soldOut ? <span className="font-bold text-coral">Sold out</span> : e.seatsAvailable}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <button className="btn-ghost mr-2 !px-3 !py-1.5" onClick={() => setDialog({ kind: 'seats', event: e })}>Add seats</button>
                  <button className="btn-ghost mr-2 !px-3 !py-1.5" onClick={() => setDialog({ kind: 'form', event: e })}>Edit</button>
                  <button className="btn-danger !px-3 !py-1.5" onClick={() => remove(e)}>Delete</button>
                </td>
              </tr>
            ))}
            {events?.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-ink-soft">No upcoming events. Add the first one.</td></tr>}
          </tbody>
        </table>
      </div>

      {dialog?.kind === 'form' && <EventFormModal event={dialog.event} onClose={() => setDialog(null)} onSaved={() => done(dialog.event ? 'Event updated' : 'Event added')} />}
      {dialog?.kind === 'seats' && <AddSeatsModal event={dialog.event} onClose={() => setDialog(null)} onSaved={() => done('Seats added')} />}
    </div>
  );
}
