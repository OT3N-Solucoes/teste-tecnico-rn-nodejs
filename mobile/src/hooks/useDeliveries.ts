import { useEffect, useState } from 'react';
import { listDeliveries } from '../api/endpoints';
import type { DeliveryStatus, DeliverySummary } from '../api/types';

const POLLING_INTERVAL_MS = 15_000;

interface Filters {
  status: DeliveryStatus;
  q: string;
}

export function useDeliveries(filters: Filters) {
  const [deliveries, setDeliveries] = useState<DeliverySummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const page = await listDeliveries(filters);
      setDeliveries(page.data);
      setTotal(page.meta.total);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar as entregas');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    load();
  }, [filters.status, filters.q]);

  // Mantém a lista atualizada enquanto a tela está aberta.
  useEffect(() => {
    const timer = setInterval(load, POLLING_INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);

  return { deliveries, total, loading, error, reload: load };
}
