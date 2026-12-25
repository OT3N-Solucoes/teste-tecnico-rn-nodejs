import { Router } from 'express';
import { db } from '../../db.js';
import { HttpError } from '../../errors.js';

export const earningsRoutes = Router();

earningsRoutes.get('/', (req, res) => {
  const date = String(req.query.date ?? new Date().toISOString().slice(0, 10));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new HttpError(400, 'invalid_date', 'Use o formato AAAA-MM-DD');
  }

  const row = db
    .prepare(
      `SELECT COUNT(*) AS count, COALESCE(SUM(fee_cents), 0) AS total
         FROM deliveries
        WHERE driver_id = ? AND status = 'delivered' AND substr(delivered_at, 1, 10) = ?`,
    )
    .get(req.driverId, date) as { count: number; total: number };

  res.json({ date, deliveriesCount: row.count, totalCents: row.total });
});
