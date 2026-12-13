import { EventItem } from '../types';
import { categoryTint, formatDate, formatPrice, formatTime, getAvailability } from '../utils';

interface Props {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

/** One event rendered as a ticket: details on the left, price and Book action on the stub. */
export function EventCard({ event, onBook }: Props) {
  const { canBook, label } = getAvailability(event);
  const seatsText = event.soldOut ? 'No seats left' : `${event.seatsAvailable} seat${event.seatsAvailable === 1 ? '' : 's'} left`;
  const lowStock = !event.soldOut && event.seatsAvailable <= 10;

  return (
    <article className="ticket" aria-label={event.name}>
      <div className="flex-1 p-5 sm:p-6">
        <div className="mb-3 flex items-center gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${categoryTint[event.category] ?? 'bg-ink/10 text-ink-soft'}`}>{event.category}</span>
          <span className="text-xs font-medium text-ink-faint">{event.code}</span>
        </div>
        <h3 className="font-display text-2xl font-extrabold leading-tight">{event.name}</h3>
        <p className="mt-1 text-ink-soft">{event.venue}</p>
        <p className="mt-4 font-bold">
          {formatDate(event.dateTime)}
          <span className="font-medium text-ink-soft"> at {formatTime(event.dateTime)}</span>
        </p>
        <p className={`mt-1 text-sm font-medium ${lowStock ? 'text-coral' : 'text-ink-faint'}`}>{seatsText}</p>
      </div>

      <div className="ticket-stub flex flex-row items-center justify-between gap-4 border-t-2 border-dashed border-white/40 p-5 sm:w-56 sm:flex-col sm:items-stretch sm:justify-center sm:border-l-2 sm:border-t-0">
        <div className="sm:text-center">
          <p className="font-display text-3xl font-extrabold text-glow">{formatPrice(event.price)}</p>
          {event.price > 0 && <p className="text-xs text-white/70">per ticket</p>}
        </div>
        <button type="button" disabled={!canBook} onClick={() => onBook(event)} aria-label={canBook ? `Book tickets for ${event.name}` : `${label}: ${event.name}`} className="btn bg-glow text-ink hover:brightness-95 disabled:bg-white/20 disabled:text-white">
          {label}
        </button>
      </div>
    </article>
  );
}
