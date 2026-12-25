import { HttpError } from '../../errors.js';
import { isDriverEligible } from './eligibility.js';
import * as repository from './repository.js';

export const MAX_ACTIVE_DELIVERIES = 5;

function getOrFail(id: number) {
  const delivery = repository.findById(id);
  if (!delivery) throw new HttpError(404, 'not_found', 'Entrega não encontrada');
  return delivery;
}

export function getDetail(id: number) {
  const delivery = getOrFail(id);
  const customer = repository.findCustomer(delivery.customer_id);

  return {
    id: delivery.id,
    code: delivery.code,
    status: delivery.status,
    driverId: delivery.driver_id,
    feeCents: delivery.fee_cents,
    scheduledFor: delivery.scheduled_for,
    acceptedAt: delivery.accepted_at,
    deliveredAt: delivery.delivered_at,
    recipientName: delivery.recipient_name,
    customer: {
      name: customer.name,
      district: customer.district,
      phone: customer.phone,
      address: customer.address,
    },
    items: repository.findItems(id),
  };
}

export async function accept(id: number, driverId: number) {
  const delivery = getOrFail(id);

  if (delivery.status !== 'available') {
    throw new HttpError(409, 'already_taken', 'Esta entrega já foi aceita por outro motorista');
  }
  if (repository.countActive(driverId) >= MAX_ACTIVE_DELIVERIES) {
    throw new HttpError(409, 'active_limit', `Limite de ${MAX_ACTIVE_DELIVERIES} entregas ativas atingido`);
  }
  if (!(await isDriverEligible(driverId))) {
    throw new HttpError(403, 'not_eligible', 'Motorista com cadastro irregular');
  }

  const now = new Date().toISOString();
  repository.assignDriver(id, driverId, now);
  repository.addEvent(id, driverId, 'accepted', now);

  return getDetail(id);
}

export function start(id: number, driverId: number) {
  const delivery = getOrFail(id);

  if (delivery.status !== 'accepted') {
    throw new HttpError(409, 'invalid_status', 'A entrega precisa estar aceita para ser iniciada');
  }

  repository.updateStatus(id, 'in_transit');
  repository.addEvent(id, driverId, 'in_transit', new Date().toISOString());

  return getDetail(id);
}
