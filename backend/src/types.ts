export type Role = 'user' | 'admin';
export type BookingStatus = 'confirmed' | 'cancelled';

/** Source of "now". Injected so business rules about time are deterministic in tests. */
export type Clock = () => Date;

export interface AuthUser {
  id: number;
  email: string;
  role: Role;
}

export interface PublicUser extends AuthUser {
  name: string;
}

export interface EventDto {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string; // ISO-8601, UTC
  price: number;
  seatsAvailable: number;
  soldOut: boolean;
  hasStarted: boolean;
}

export interface BookingDto {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  canCancel: boolean;
  event: Pick<EventDto, 'id' | 'code' | 'name' | 'venue' | 'category' | 'dateTime'>;
}
