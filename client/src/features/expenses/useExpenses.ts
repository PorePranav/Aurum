import { useQuery } from '@tanstack/react-query';

import { fetchExpenses as fetchExpensesApi } from '../../services/apiExpenses';

export function useExpenses() {
  const {
    data: expenses = [],
    isPending,
    error,
  } = useQuery({
    queryKey: ['expenses'],
    queryFn: fetchExpensesApi,
  });

  return {
    expenses,
    isPending,
    error,
  };
}
