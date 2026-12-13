export type Role = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface EventItem {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  price: number;
  seatsAvailable: number;
  soldOut: boolean;
  hasStarted: boolean;
}

export interface Booking {
  id: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: 'confirmed' | 'cancelled';
  canCancel: boolean;
  event: Pick<EventItem, 'id' | 'code' | 'name' | 'venue' | 'category' | 'dateTime'>;
}

export interface EventFormValues {
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string; // ISO
  price: number;
  seatsAvailable: number;
}

export interface SearchParams {
  q?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}
