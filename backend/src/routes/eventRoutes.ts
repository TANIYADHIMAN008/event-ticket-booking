import { RequestHandler, Router } from 'express';
import { currentUser, requireAdmin } from '../middleware/auth';
import { BookingService } from '../services/bookingService';
import { EventService } from '../services/eventService';
import { createEventSchema, searchSchema, updateEventSchema } from '../validation';
import { asyncHandler, parseId } from './helpers';

export function eventRoutes(events: EventService, bookings: BookingService, authenticate: RequestHandler): Router {
  const router = Router();
  router.use(authenticate);

  router.get('/', (_req, res) => res.json(events.list()));
  // Declared before '/:id' routes so "search" is never parsed as an id.
  router.get('/search', (req, res) => res.json(events.search(searchSchema.parse(req.query))));

  router.post('/', requireAdmin, (req, res) => res.status(201).json(events.create(createEventSchema.parse(req.body))));
  router.put('/:id', requireAdmin, (req, res) => res.json(events.update(parseId(req.params.id), updateEventSchema.parse(req.body))));
  router.delete('/:id', requireAdmin, (req, res) => {
    events.remove(parseId(req.params.id));
    res.status(204).end();
  });
  router.post('/:id/add-seats', requireAdmin, (req, res) => res.json(events.addSeats(parseId(req.params.id), req.body?.seats)));

  router.post(
    '/:id/book',
    asyncHandler((req, res) => res.status(201).json(bookings.book(currentUser(res).id, parseId(req.params.id), req.body?.tickets))),
  );
  return router;
}
