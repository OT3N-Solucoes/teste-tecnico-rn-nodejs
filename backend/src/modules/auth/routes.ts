import { Router } from 'express';
import { HttpError } from '../../errors.js';
import { login, refresh } from './service.js';

export const authRoutes = Router();

authRoutes.post('/login', (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new HttpError(400, 'invalid_body', 'Informe e-mail e senha');
  }
  res.json(login(email, password));
});

authRoutes.post('/refresh', (req, res) => {
  const { refreshToken } = req.body ?? {};
  if (typeof refreshToken !== 'string') {
    throw new HttpError(400, 'invalid_body', 'Informe o refreshToken');
  }
  res.json(refresh(refreshToken));
});
