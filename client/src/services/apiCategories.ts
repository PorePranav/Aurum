import api from './api';
import type { Category } from '../types/types';

export async function fetchCategories(): Promise<Category[]> {
  const { data } = await api.get('/categories');
  return data.data;
}
