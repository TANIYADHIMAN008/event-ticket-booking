import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api';
import { BookModal } from '../components/BookModal';
import { EventCard } from '../components/EventCard';
import { useToast } from '../toast';
import { EventItem, SearchParams } from '../types';
import { CATEGORIES } from '../utils';

const EMPTY: SearchParams = { q: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

export function EventsPage() {
  const toast = useToast();
  const [filters, setFilters] = useState<SearchParams>(EMPTY);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState<EventItem | null>(null);
  const filtering = Object.values(filters).some(Boolean);

  const load = useCallback(async (f: SearchParams) => {
    try {
      setEvents(await api.events(f));
      setError('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load events.');
    }
  }, []);

  // Debounced so typing in the search box does not fire a request per keystroke.
  useEffect(() => {
    const t = setTimeout(() => load(filters), 300);
    return () => clearTimeout(t);
  }, [filters, load]);

  const set = (key: keyof SearchParams) => (e: { target: { value: string } }) => setFilters({ ...filters, [key]: e.target.value });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h1 className="font-display text-4xl font-extrabold">Upcoming events</h1>
        {events && <p className="text-ink-soft">{events.length} {events.length === 1 ? 'event' : 'events'} {filtering ? 'match your filters' : 'on sale'}</p>}
      </div>

      <form role="search" aria-label="Filter events" onSubmit={(e) => e.preventDefault()} className="mt-6 grid gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="q">Search</label>
          <input id="q" type="search" className="field" placeholder="Name, venue or code" value={filters.q} onChange={set('q')} />
        </div>
        <div>
          <label className="label" htmlFor="cat">Category</label>
          <select id="cat" className="field capitalize" value={filters.category} onChange={set('category')}>
            <option value="">All</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div><label className="label" htmlFor="from">From</label><input id="from" type="date" className="field" value={filters.from} onChange={set('from')} /></div>
        <div><label className="label" htmlFor="to">To</label><input id="to" type="date" className="field" value={filters.to} onChange={set('to')} /></div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label" htmlFor="min">Min $</label><input id="min" type="number" min={0} className="field" value={filters.minPrice} onChange={set('minPrice')} /></div>
          <div><label className="label" htmlFor="max">Max $</label><input id="max" type="number" min={0} className="field" value={filters.maxPrice} onChange={set('maxPrice')} /></div>
        </div>
        {filtering && <button type="button" className="text-left text-sm font-bold text-violet-stub underline sm:col-span-2 lg:col-span-6" onClick={() => setFilters(EMPTY)}>Clear all filters</button>}
      </form>

      <div className="mt-6 space-y-5">
        {error && <p role="alert" className="rounded-xl bg-coral/10 px-4 py-3 font-medium text-coral">{error}</p>}
        {!events && !error && [0, 1, 2].map((i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-white/70" />)}
        {events?.length === 0 && (
          <div className="rounded-2xl border-2 border-dashed border-ink/20 p-10 text-center">
            <p className="font-display text-2xl font-extrabold">{filtering ? 'Nothing matches those filters' : 'No upcoming events yet'}</p>
            <p className="mt-1 text-ink-soft">{filtering ? 'Try a wider date range or a different category.' : 'Check back soon.'}</p>
          </div>
        )}
        {events?.map((e) => <EventCard key={e.id} event={e} onBook={setBooking} />)}
      </div>

      {booking && (
        <BookModal
          event={booking}
          onClose={() => setBooking(null)}
          onBooked={(n) => {
            toast(`Booked ${n} ticket${n === 1 ? '' : 's'} for ${booking.name}`);
            setBooking(null);
            load(filters);
          }}
        />
      )}
    </div>
  );
}
