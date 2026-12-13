import { z } from 'zod';

/** ISO date-time -> normalised UTC ISO string, so string comparison equals chronological comparison. */
const isoDateTime = z
  .string({ required_error: 'dateTime is required' })
  .refine((v) => !Number.isNaN(Date.parse(v)), 'dateTime must be a valid ISO-8601 date and time')
  .transform((v) => new Date(v).toISOString());

const text = (field: string, max = 120) =>
  z
    .string({ required_error: `${field} is required`, invalid_type_error: `${field} must be text` })
    .trim()
    .min(1, `${field} is required`)
    .max(max, `${field} must be at most ${max} characters`);

export const registerSchema = z.object({
  name: text('name', 80),
  email: z.string({ required_error: 'email is required' }).trim().toLowerCase().email('email is not valid'),
  password: z
    .string({ required_error: 'password is required' })
    .min(8, 'password must be at least 8 characters')
    .max(128),
});

export const loginSchema = z.object({
  email: z.string({ required_error: 'email is required' }).trim().toLowerCase(),
  password: z.string({ required_error: 'password is required' }),
});

const eventFields = {
  code: text('code', 32).transform((c) => c.toUpperCase()),
  name: text('name'),
  venue: text('venue'),
  category: text('category', 40).transform((c) => c.toLowerCase()),
  dateTime: isoDateTime,
  price: z.number({ required_error: 'price is required', invalid_type_error: 'price must be a number' }).min(0, 'price cannot be negative'),
  seatsAvailable: z
    .number({ required_error: 'seatsAvailable is required', invalid_type_error: 'seatsAvailable must be a number' })
    .int('seatsAvailable must be a whole number')
    .min(0, 'seatsAvailable cannot be negative'),
};

export const createEventSchema = z.object(eventFields);

/** Seats are changed only through bookings, cancellations and add-seats, never through a plain update. */
const { seatsAvailable: _omit, ...updatable } = eventFields;
export const updateEventSchema = z
  .object(updatable)
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Provide at least one field to update');

const optionalNumber = (field: string) =>
  z.preprocess(
    (v) => (v === undefined || v === '' ? undefined : Number(v)),
    z.number({ invalid_type_error: `${field} must be a number` }).min(0, `${field} cannot be negative`).optional(),
  );

const searchDate = (field: string, endOfDay: boolean) =>
  z
    .string()
    .optional()
    .transform((v, ctx) => {
      if (!v) return undefined;
      const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(v);
      const parsed = new Date(dateOnly ? `${v}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z` : v);
      if (Number.isNaN(parsed.getTime())) {
        ctx.addIssue({ code: 'custom', message: `${field} must be a valid date` });
        return z.NEVER;
      }
      return parsed.toISOString();
    });

export const searchSchema = z
  .object({
    q: z.string().trim().optional(),
    name: z.string().trim().optional(),
    venue: z.string().trim().optional(),
    category: z.string().trim().optional(),
    from: searchDate('from', false),
    to: searchDate('to', true),
    minPrice: optionalNumber('minPrice'),
    maxPrice: optionalNumber('maxPrice'),
  })
  .refine((s) => !(s.from && s.to) || s.from <= s.to, 'from must not be after to')
  .refine((s) => s.minPrice === undefined || s.maxPrice === undefined || s.minPrice <= s.maxPrice, 'minPrice must not exceed maxPrice');

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchFilters = z.infer<typeof searchSchema>;
