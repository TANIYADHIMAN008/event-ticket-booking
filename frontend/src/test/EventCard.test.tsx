import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventCard } from '../components/EventCard';
import { EventItem } from '../types';

const event: EventItem = { id: 1, code: 'CON-1', name: 'Neon Harbor Live', venue: 'Skyline Arena', category: 'concert', dateTime: '2099-03-01T19:00:00.000Z', price: 59.5, seatsAvailable: 4, soldOut: false, hasStarted: false };

describe('<EventCard />', () => {
  it('shows details and calls onBook when enabled', async () => {
    const onBook = vi.fn();
    render(<EventCard event={event} onBook={onBook} />);
    expect(screen.getByText('Neon Harbor Live')).toBeInTheDocument();
    expect(screen.getByText('$59.50')).toBeInTheDocument();
    expect(screen.getByText('4 seats left')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /book tickets for neon harbor live/i }));
    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables the button when sold out', () => {
    render(<EventCard event={{ ...event, soldOut: true, seatsAvailable: 0 }} onBook={vi.fn()} />);
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables the button when the event has started', () => {
    render(<EventCard event={{ ...event, hasStarted: true }} onBook={vi.fn()} />);
    expect(screen.getByRole('button', { name: /already started/i })).toBeDisabled();
  });
});
