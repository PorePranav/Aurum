import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { createHolding, deleteSnapshot, fetchPortfolio, saveSnapshot, updateHolding } from '../../services/apiPortfolio';
import { monthName } from './portfolioUtils';

export function usePortfolio() {
  const { data, isPending, error } = useQuery({ queryKey: ['portfolio'], queryFn: fetchPortfolio });
  return { holdings: data?.holdings ?? [], snapshots: data?.snapshots ?? [], isPending, error };
}

function usePortfolioMutation<T, R>(fn: (arg: T) => Promise<R>, success: (arg: T) => string, failure: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (_d, arg) => {
      toast.success(success(arg));
      queryClient.invalidateQueries({ queryKey: ['portfolio'] });
    },
    onError: (e) => toast.error(e.message || failure),
  });
}

export function useSaveSnapshot() {
  const { mutate, isPending } = usePortfolioMutation(saveSnapshot, ({ month }) => `${monthName(month)} saved`, 'Could not save');
  return { saveSnapshot: mutate, isSaving: isPending };
}

export function useDeleteSnapshot() {
  const { mutate, isPending } = usePortfolioMutation(deleteSnapshot, (month) => `${monthName(month)} deleted`, 'Could not delete');
  return { deleteSnapshot: mutate, isDeleting: isPending };
}

export function useCreateHolding() {
  const { mutate, isPending } = usePortfolioMutation(createHolding, ({ name }) => `${name} added`, 'Could not add holding');
  return { createHolding: mutate, isCreating: isPending };
}

export function useUpdateHolding() {
  const { mutate, isPending } = usePortfolioMutation(updateHolding, () => 'Holding updated', 'Could not update holding');
  return { updateHolding: mutate, isUpdating: isPending };
}
