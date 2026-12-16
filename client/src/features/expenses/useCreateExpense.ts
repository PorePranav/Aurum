import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';

import { createExpense as createExpenseApi } from '../../services/apiExpenses';
import type { Expense, ExpensePayload } from '../../types/types';

export function useCreateExpense() {
  const queryClient = useQueryClient();

  const { mutate: createExpense, isPending: isCreating } = useMutation<
    Expense,
    Error,
    ExpensePayload
  >({
    mutationFn: createExpenseApi,
    onSuccess: () => {
      toast.success('Expense added');
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['cards-overview'] });
      queryClient.invalidateQueries({ queryKey: ['card-history'] });
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      queryClient.invalidateQueries({ queryKey: ['friend-shares'] });
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to add expense');
    },
  });

  return { createExpense, isCreating };
}
