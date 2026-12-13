import { NextFunction, Request, RequestHandler, Response } from 'express';
import { forbidden, unauthorized } from '../errors';
import { AuthService } from '../services/authService';
import { AuthUser } from '../types';

/** Reads the identity placed on the request by `authenticate`. */
export const currentUser = (res: Response): AuthUser => res.locals.user as AuthUser;

/** Requires a valid `Authorization: Bearer <jwt>` header. */
export const authenticate =
  (auth: AuthService): RequestHandler =>
  (req: Request, res: Response, next: NextFunction) => {
    const header = req.header('authorization') ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) return next(unauthorized());
    try {
      res.locals.user = auth.verifyToken(token);
      next();
    } catch (err) {
      next(err);
    }
  };

/** Must run after `authenticate`. */
export const requireAdmin: RequestHandler = (_req, res, next) =>
  currentUser(res).role === 'admin' ? next() : next(forbidden('Admin access required'));
