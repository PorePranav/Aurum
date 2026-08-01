import api from './api';
import type {
  CreateExpensePayload,
  UpdateExpensePayload,
} from '../types/types';

export async function fetchExpenses() {
  const { data } = await api.get('/expenses', { withCredentials: true });

  return data.data;
}

export async function createExpense({
  date,
  item,
  amount,
  paymentMethod,
  categoryId,
  paidTo,
  description,
}: CreateExpensePayload) {
  const { data } = await api.post(
    '/expenses',
    {
      date,
      item,
      amount,
      paymentMethod,
      categoryId,
      paidTo,
      description,
    },
    { withCredentials: true },
  );

  return data.data;
}

export async function updateExpense({
  expenseId,
  newExpenseData,
}: UpdateExpensePayload) {
  const { data } = await api.patch(`/expenses/${expenseId}`, newExpenseData, {
    withCredentials: true,
  });

  return data.data;
}
