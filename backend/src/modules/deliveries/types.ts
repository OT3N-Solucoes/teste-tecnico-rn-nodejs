export const DELIVERY_STATUSES = ['available', 'accepted', 'in_transit', 'delivered'] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export interface DeliveryRow {
  id: number;
  code: string;
  customer_id: number;
  driver_id: number | null;
  status: DeliveryStatus;
  fee_cents: number;
  scheduled_for: string;
  accepted_at: string | null;
  delivered_at: string | null;
  recipient_name: string | null;
}

export interface CustomerRow {
  id: number;
  name: string;
  phone: string;
  address: string;
  district: string;
}

export interface ListParams {
  driverId: number;
  status: DeliveryStatus;
  q: string;
  page: number;
  perPage: number;
}
