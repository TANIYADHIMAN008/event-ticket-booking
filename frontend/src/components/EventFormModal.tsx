import { FormEvent, useState } from 'react';
import { api, ApiError } from '../api';
import { EventItem } from '../types';
import { CATEGORIES, fromInputValue, toInputValue } from '../utils';
import { Modal } from './Modal';

interface Props {
  /** Pass an event to edit it; omit to create one. */
  event?: EventItem;
  onClose: () => void;
  onSaved: () => void;
}

export function EventFormModal({ event, onClose, onSaved }: Props) {
  const editing = Boolean(event);
  const [form, setForm] = useState({
    code: event?.code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: event?.category ?? CATEGORIES[0],
    dateTime: event ? toInputValue(event.dateTime) : '',
    price: String(event?.price ?? ''),
    seatsAvailable: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const base = { code: form.code, name: form.name, venue: form.venue, category: form.category, dateTime: fromInputValue(form.dateTime), price: Number(form.price) };
      if (event) await api.updateEvent(event.id, base);
      else await api.createEvent({ ...base, seatsAvailable: Number(form.seatsAvailable) });
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the event.');
      setBusy(false);
    }
  }

  const categories = CATEGORIES.includes(form.category) ? CATEGORIES : [form.category, ...CATEGORIES];
  return (
    <Modal title={editing ? 'Edit event' : 'Add event'} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="code">Event code</label><input id="code" className="field" required value={form.code} onChange={set('code')} placeholder="CON-001" /></div>
        <div>
          <label className="label" htmlFor="category">Category</label>
          <select id="category" className="field capitalize" value={form.category} onChange={set('category')}>{categories.map((c) => <option key={c}>{c}</option>)}</select>
        </div>
        <div className="sm:col-span-2"><label className="label" htmlFor="name">Name</label><input id="name" className="field" required value={form.name} onChange={set('name')} /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="venue">Venue</label><input id="venue" className="field" required value={form.venue} onChange={set('venue')} /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="dateTime">Date and time</label><input id="dateTime" type="datetime-local" className="field" required value={form.dateTime} onChange={set('dateTime')} /></div>
        <div><label className="label" htmlFor="price">Ticket price (USD)</label><input id="price" type="number" min={0} step="0.01" className="field" required value={form.price} onChange={set('price')} /></div>
        {!editing && <div><label className="label" htmlFor="seats">Seats available</label><input id="seats" type="number" min={0} step={1} className="field" required value={form.seatsAvailable} onChange={set('seatsAvailable')} /></div>}
        {editing && <p className="self-end text-sm text-ink-faint">Use “Add seats” on the event to change capacity.</p>}

        {error && <p role="alert" className="rounded-xl bg-coral/10 px-4 py-3 text-sm font-medium text-coral sm:col-span-2">{error}</p>}
        <div className="flex justify-end gap-3 sm:col-span-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Add event'}</button>
        </div>
      </form>
    </Modal>
  );
}
