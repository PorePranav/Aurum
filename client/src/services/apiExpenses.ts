import api from './api';
import type {
  Expense,
  ExpensePage,
  ExpensePageParams,
  ExpensePayload,
  UpdateExpensePayload,
} from '../types/types';

export async function fetchExpenses(): Promise<Expense[]> {
  const { data } = await api.get('/expenses');
  return data.data;
}

export async function fetchExpensePage({
  page,
  limit,
  q,
}: ExpensePageParams): Promise<ExpensePage> {
  const { data } = await api.get('/expenses', {
    params: { page, limit, ...(q && { q }) },
  });
  return { expenses: data.data, pagination: data.pagination };
}

export async function createExpense(
  newExpense: ExpensePayload,
): Promise<Expense> {
  const { data } = await api.post('/expenses', newExpense);
  return data.data;
}

export async function updateExpense({
  expenseId,
  newExpenseData,
}: UpdateExpensePayload): Promise<Expense> {
  const { data } = await api.patch(`/expenses/${expenseId}`, newExpenseData);
  return data.data;
}

export async function deleteExpense(expenseId: string) {
  await api.delete(`/expenses/${expenseId}`);
}
