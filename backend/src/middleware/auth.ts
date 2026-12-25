import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { HttpError } from '../errors.js';

declare module 'express-serve-static-core' {
  interface Request {
    driverId: number;
  }
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const token = req.header('authorization')?.replace(/^Bearer /, '');
  if (!token) throw new HttpError(401, 'unauthenticated', 'Token não informado');

  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    req.driverId = Number(payload.sub);
  } catch {
    throw new HttpError(401, 'token_expired', 'Token inválido ou expirado');
  }
  next();
};
