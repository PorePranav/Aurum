import api from './api';
import type { CardOverview, CardSettingsPayload, PaymentCard, RewardEntry, Statement } from '../types/types';

export async function fetchCards(): Promise<PaymentCard[]> {
  const { data } = await api.get('/cards');
  return data.data;
}

export async function fetchCardsOverview(): Promise<CardOverview[]> {
  const { data } = await api.get('/cards/overview');
  return data.data;
}

export async function fetchStatements(cardId: string): Promise<Statement[]> {
  const { data } = await api.get(`/cards/${cardId}/statements`);
  return data.data;
}

export async function updateCard({ cardId, settings }: { cardId: string; settings: CardSettingsPayload }) {
  const { data } = await api.patch(`/cards/${cardId}`, settings);
  return data.data;
}

export type StatementUpdate = { cardId: string; cycleEnd: string; paid?: boolean; actualAmount?: number | null };

export async function updateStatement({ cardId, cycleEnd, ...changes }: StatementUpdate) {
  const { data } = await api.put(`/cards/${cardId}/statements/${cycleEnd}`, changes);
  return data.data;
}

export async function saveRewardEntry({
  cardId,
  month,
  value,
  redeemed,
}: {
  cardId: string;
  month: string;
  value: number;
  redeemed: number | null;
}): Promise<RewardEntry> {
  const { data } = await api.put(`/cards/${cardId}/rewards/${month}`, { value, redeemed });
  return data.data;
}
