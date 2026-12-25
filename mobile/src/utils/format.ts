import type { DeliveryStatus } from '../api/types';

export const STATUS_LABEL: Record<DeliveryStatus, string> = {
  available: 'Disponível',
  accepted: 'Aceita',
  in_transit: 'Em rota',
  delivered: 'Concluída',
};

export function formatMoney(cents: number) {
  const [integer, decimal] = (cents / 100).toFixed(2).split('.');
  return `R$ ${integer.replace(/\B(?=(\d{3})+$)/g, '.')},${decimal}`;
}

export function formatDateTime(iso: string) {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Soma dias a uma data de calendário (AAAA-MM-DD). */
export function addDays(date: string, days: number) {
  const next = new Date(`${date}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

export function formatDay(date: string) {
  return date.split('-').reverse().join('/');
}
