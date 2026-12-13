import { Booking, EventFormValues, EventItem, SearchParams, User } from './types';

const TOKEN_KEY = 'stubly.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

let onUnauthorized: () => void = () => {};
/** The auth provider registers a callback so an expired token logs the user out everywhere. */
export const setUnauthorizedHandler = (fn: () => void) => (onUnauthorized = fn);

async function request<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = tokenStore.get();
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: init.method ?? 'GET',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError(data?.error ?? `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

const query = (params: SearchParams) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v && qs.set(k, v));
  return qs.toString();
};

export const api = {
  register: (b: { name: string; email: string; password: string }) => request<{ user: User; token: string }>('/auth/register', { method: 'POST', body: b }),
  login: (b: { email: string; password: string }) => request<{ user: User; token: string }>('/auth/login', { method: 'POST', body: b }),
  events: (params: SearchParams = {}) => {
    const qs = query(params);
    return request<EventItem[]>(qs ? `/events/search?${qs}` : '/events');
  },
  createEvent: (b: EventFormValues) => request<EventItem>('/events', { method: 'POST', body: b }),
  updateEvent: (id: number, b: Partial<Omit<EventFormValues, 'seatsAvailable'>>) => request<EventItem>(`/events/${id}`, { method: 'PUT', body: b }),
  deleteEvent: (id: number) => request<null>(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: number, seats: number) => request<EventItem>(`/events/${id}/add-seats`, { method: 'POST', body: { seats } }),
  book: (id: number, tickets: number) => request<Booking>(`/events/${id}/book`, { method: 'POST', body: { tickets } }),
  myBookings: () => request<Booking[]>('/bookings/me'),
  cancelBooking: (id: number) => request<Booking>(`/bookings/${id}/cancel`, { method: 'POST' }),
};
