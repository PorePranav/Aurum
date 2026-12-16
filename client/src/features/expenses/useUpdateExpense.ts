import { toast } from 'react-hot-toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { updateExpense as updateExpenseApi } from '../../services/apiExpenses';
import type { Expense, UpdateExpensePayload } from '../../types/types';

export function useUpdateExpense() {
  const queryClient = useQueryClient();

  const { mutate: updateExpense, isPending: isUpdating } = useMutation<
    Expense,
    Error,
    UpdateExpensePayload
  >({
    mutationFn: ({ expenseId, newExpenseData }: UpdateExpensePayload) =>
      updateExpenseApi({ expenseId, newExpenseData }),
    onSuccess: () => {
      toast.success('Expense updated');
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['cards-overview'] });
      queryClient.invalidateQueries({ queryKey: ['card-history'] });
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      queryClient.invalidateQueries({ queryKey: ['friend-shares'] });
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to update expense');
    },
  });

  return { updateExpense, isUpdating };
}
