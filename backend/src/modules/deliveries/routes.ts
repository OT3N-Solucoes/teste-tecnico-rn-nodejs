import { Router } from 'express';
import { HttpError } from '../../errors.js';
import * as repository from './repository.js';
import * as service from './service.js';
import { DELIVERY_STATUSES, type DeliveryStatus } from './types.js';

export const deliveryRoutes = Router();

function parseId(value: string) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'invalid_id', 'Id inválido');
  return id;
}

deliveryRoutes.get('/', (req, res) => {
  const status = String(req.query.status ?? 'available') as DeliveryStatus;
  if (!DELIVERY_STATUSES.includes(status)) {
    throw new HttpError(400, 'invalid_status', 'Status inválido');
  }
  const q = String(req.query.q ?? '').trim();
  const page = Math.max(1, Number(req.query.page) || 1);
  const perPage = Math.min(100, Math.max(1, Number(req.query.perPage) || 20));

  const { data, total } = repository.list({ driverId: req.driverId, status, q, page, perPage });
  res.json({ data, meta: { page, perPage, total } });
});

deliveryRoutes.get('/:id', (req, res) => {
  res.json(service.getDetail(parseId(req.params.id)));
});

deliveryRoutes.post('/:id/accept', async (req, res) => {
  res.json(await service.accept(parseId(req.params.id), req.driverId));
});

deliveryRoutes.post('/:id/start', (req, res) => {
  res.json(service.start(parseId(req.params.id), req.driverId));
});
