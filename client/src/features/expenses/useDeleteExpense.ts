import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';

import { deleteExpense as deleteExpenseApi } from '../../services/apiExpenses';

export function useDeleteExpense() {
  const queryClient = useQueryClient();

  const { mutate: deleteExpense, isPending: isDeleting } = useMutation<
    void,
    Error,
    string
  >({
    mutationFn: deleteExpenseApi,
    onSuccess: () => {
      toast.success('Expense deleted');
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['cards-overview'] });
      queryClient.invalidateQueries({ queryKey: ['card-history'] });
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      queryClient.invalidateQueries({ queryKey: ['friend-shares'] });
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to delete expense');
    },
  });

  return { deleteExpense, isDeleting };
}
