
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import path from 'path';
import fs from 'fs';
import { Config } from './config';
import { Db } from './db';
import { authenticate } from './middleware/auth';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { authRoutes } from './routes/authRoutes';
import { bookingRoutes } from './routes/bookingRoutes';
import { eventRoutes } from './routes/eventRoutes';
import { AuthService } from './services/authService';
import { BookingService } from './services/bookingService';
import { EventService } from './services/eventService';
import { Clock } from './types';

export interface AppDeps {
  db: Db;
  config: Config;
  clock?: Clock;
}

export function createServices({ db, config, clock = () => new Date() }: AppDeps) {
  const auth = new AuthService(db, config, clock);
  const events = new EventService(db, clock);
  const bookings = new BookingService(db, events, clock);
  return { auth, events, bookings };
}

export function createApp(deps: AppDeps) {
  const { auth, events, bookings } = createServices(deps);
  const requireLogin = authenticate(auth);

  const app = express();
  app.use(helmet());
  app.use(cors({ origin: deps.config.corsOrigin }));
  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes(auth));
  app.use('/api/events', eventRoutes(events, bookings, requireLogin));
  app.use('/api/bookings', bookingRoutes(bookings, requireLogin));

  // Serve the React frontend from the same Render service.
  const frontendDist = path.resolve(__dirname, '../../frontend/dist');

  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));

    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        return next();
      }

      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
