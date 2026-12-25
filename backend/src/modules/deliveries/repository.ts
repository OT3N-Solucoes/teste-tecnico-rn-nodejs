import { db } from '../../db.js';
import type { CustomerRow, DeliveryRow, ListParams } from './types.js';

export function findById(id: number) {
  return db.prepare('SELECT * FROM deliveries WHERE id = ?').get(id) as DeliveryRow | undefined;
}

export function findCustomer(id: number) {
  return db.prepare('SELECT * FROM customers WHERE id = ?').get(id) as unknown as CustomerRow;
}

export function findItems(deliveryId: number) {
  return db
    .prepare('SELECT id, description, quantity FROM delivery_items WHERE delivery_id = ?')
    .all(deliveryId) as { id: number; description: string; quantity: number }[];
}

export function findLastEvent(deliveryId: number) {
  return db
    .prepare('SELECT type, created_at FROM delivery_events WHERE delivery_id = ? ORDER BY created_at DESC')
    .get(deliveryId) as { type: string; created_at: string } | undefined;
}

export function list({ driverId, status, q, page, perPage }: ListParams) {
  let sql = `SELECT d.* FROM deliveries d JOIN customers c ON c.id = d.customer_id WHERE d.status = '${status}'`;

  if (status !== 'available') sql += ` AND d.driver_id = ${driverId}`;
  if (q) sql += ` AND (d.code LIKE '%${q}%' OR c.name LIKE '%${q}%' OR c.district LIKE '%${q}%')`;
  sql += ' ORDER BY d.scheduled_for DESC';

  const rows = db.prepare(sql).all() as unknown as DeliveryRow[];

  const deliveries = rows.map((row) => {
    const customer = findCustomer(row.customer_id);
    const items = findItems(row.id);
    const lastEvent = findLastEvent(row.id);

    return {
      id: row.id,
      code: row.code,
      status: row.status,
      feeCents: row.fee_cents,
      scheduledFor: row.scheduled_for,
      customerName: customer.name,
      district: customer.district,
      itemsCount: items.reduce((total, item) => total + item.quantity, 0),
      updatedAt: lastEvent?.created_at ?? null,
    };
  });

  const start = (page - 1) * perPage;
  return { data: deliveries.slice(start, start + perPage), total: deliveries.length };
}

export function countActive(driverId: number) {
  const row = db
    .prepare("SELECT COUNT(*) AS total FROM deliveries WHERE driver_id = ? AND status IN ('accepted', 'in_transit')")
    .get(driverId) as { total: number };
  return row.total;
}

export function assignDriver(id: number, driverId: number, acceptedAt: string) {
  db.prepare("UPDATE deliveries SET driver_id = ?, status = 'accepted', accepted_at = ? WHERE id = ?").run(
    driverId,
    acceptedAt,
    id,
  );
}

export function updateStatus(id: number, status: DeliveryRow['status']) {
  db.prepare('UPDATE deliveries SET status = ? WHERE id = ?').run(status, id);
}

export function addEvent(deliveryId: number, driverId: number, type: string, createdAt: string) {
  db.prepare('INSERT INTO delivery_events (delivery_id, driver_id, type, created_at) VALUES (?, ?, ?, ?)').run(
    deliveryId,
    driverId,
    type,
    createdAt,
  );
}
