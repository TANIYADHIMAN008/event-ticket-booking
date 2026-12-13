import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from '../api';
import { BookModal } from '../components/BookModal';
import { EventItem } from '../types';

const event: EventItem = { id: 7, code: 'X', name: 'Jazz', venue: 'Blue Room', category: 'concert', dateTime: '2099-03-01T19:00:00.000Z', price: 10, seatsAvailable: 3, soldOut: false, hasStarted: false };

describe('<BookModal />', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('updates the total and never lets the count exceed available seats', async () => {
    render(<BookModal event={event} onClose={vi.fn()} onBooked={vi.fn()} />);
    const more = screen.getByRole('button', { name: /more tickets/i });
    await userEvent.click(more);
    await userEvent.click(more);
    expect(screen.getByTestId('total')).toHaveTextContent('$30.00');
    expect(more).toBeDisabled();
  });

  it('books the chosen number of tickets', async () => {
    const book = vi.spyOn(api, 'book').mockResolvedValue({} as never);
    const onBooked = vi.fn();
    render(<BookModal event={event} onClose={vi.fn()} onBooked={onBooked} />);
    await userEvent.click(screen.getByRole('button', { name: /more tickets/i }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    await waitFor(() => expect(onBooked).toHaveBeenCalledWith(2));
    expect(book).toHaveBeenCalledWith(7, 2);
  });

  it('shows the server error when booking fails', async () => {
    vi.spyOn(api, 'book').mockRejectedValue(new ApiError('Only 1 seat(s) left', 400));
    render(<BookModal event={event} onClose={vi.fn()} onBooked={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat(s) left');
  });
});
