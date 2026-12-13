import { NextFunction, Request, RequestHandler, Response } from 'express';
import { badRequest } from '../errors';

/** Lets async handlers reject into Express' error pipeline. */
export const asyncHandler =
  (fn: (req: Request, res: Response) => Promise<unknown> | unknown): RequestHandler =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res)).catch(next);
  };

export function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw badRequest('id must be a positive whole number');
  return id;
}
