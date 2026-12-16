import api from './api';
import type { Holding, HoldingPayload, Portfolio } from '../types/types';

export async function fetchPortfolio(): Promise<Portfolio> {
  const { data } = await api.get('/portfolio');
  return data.data;
}

export async function createHolding(holding: HoldingPayload): Promise<Holding> {
  const { data } = await api.post('/portfolio/holdings', holding);
  return data.data;
}

export async function updateHolding({ id, ...changes }: Partial<HoldingPayload> & { id: string; archived?: boolean }): Promise<Holding> {
  const { data } = await api.patch(`/portfolio/holdings/${id}`, changes);
  return data.data;
}

export async function saveSnapshot({ month, values }: { month: string; values: { holdingId: string; amount: number }[] }) {
  const { data } = await api.put(`/portfolio/snapshots/${month}`, { values });
  return data.data;
}

export async function deleteSnapshot(month: string) {
  await api.delete(`/portfolio/snapshots/${month}`);
}
