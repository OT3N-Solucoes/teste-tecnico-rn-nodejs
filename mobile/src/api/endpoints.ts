import { request } from './client';
import type { DeliveryDetail, DeliveryStatus, DeliverySummary, Driver, Earnings, Page, Tokens } from './types';

export function login(email: string, password: string) {
  return request<Tokens & { driver: Driver }>('/auth/login', { method: 'POST', body: { email, password } });
}

export function listDeliveries(params: { status: DeliveryStatus; q: string }) {
  return request<Page<DeliverySummary>>(
    `/deliveries?status=${params.status}&q=${encodeURIComponent(params.q)}&page=1&perPage=20`,
  );
}

export function getDelivery(id: number) {
  return request<DeliveryDetail>(`/deliveries/${id}`);
}

export function acceptDelivery(id: number) {
  return request<DeliveryDetail>(`/deliveries/${id}/accept`, { method: 'POST' });
}

export function startDelivery(id: number) {
  return request<DeliveryDetail>(`/deliveries/${id}/start`, { method: 'POST' });
}

export function getEarnings(date?: string) {
  return request<Earnings>(date ? `/earnings?date=${date}` : '/earnings');
}
