import api from './api';
import type { PaymentCard } from '../types/types';

export async function fetchCards(): Promise<PaymentCard[]> {
  const { data } = await api.get('/cards');
  return data.data;
}
