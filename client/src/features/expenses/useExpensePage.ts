import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { fetchExpensePage } from '../../services/apiExpenses';
import type { ExpensePageParams } from '../../types/types';

export function useExpensePage(params: ExpensePageParams) {
  const { data, isPending, isFetching, isPlaceholderData, error } = useQuery({
    queryKey: ['expenses', 'page', params],
    queryFn: () => fetchExpensePage(params),
    placeholderData: keepPreviousData,
  });

  return {
    expenses: data?.expenses ?? [],
    pagination: data?.pagination,
    isPending,
    isFetching,
    isPlaceholderData,
    error,
  };
}
