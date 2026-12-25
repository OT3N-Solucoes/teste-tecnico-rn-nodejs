export type DeliveryStatus = 'available' | 'accepted' | 'in_transit' | 'delivered';

export interface Driver {
  id: number;
  name: string;
  email: string;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface DeliverySummary {
  id: number;
  code: string;
  status: DeliveryStatus;
  feeCents: number;
  scheduledFor: string;
  customerName: string;
  district: string;
  itemsCount: number;
  updatedAt: string | null;
}

export interface DeliveryDetail {
  id: number;
  code: string;
  status: DeliveryStatus;
  driverId: number | null;
  feeCents: number;
  scheduledFor: string;
  acceptedAt: string | null;
  deliveredAt: string | null;
  recipientName: string | null;
  customer: { name: string; district: string; phone: string; address: string };
  items: { id: number; description: string; quantity: number }[];
}

export interface Page<T> {
  data: T[];
  meta: { page: number; perPage: number; total: number };
}

export interface Earnings {
  date: string;
  deliveriesCount: number;
  totalCents: number;
}
