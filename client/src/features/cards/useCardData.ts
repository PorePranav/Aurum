import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import {
  fetchCardsOverview,
  fetchStatements,
  saveRewardEntry,
  updateCard,
  updateStatement,
} from '../../services/apiCards';

function invalidateCards(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ['cards-overview'] });
  queryClient.invalidateQueries({ queryKey: ['card-history'] });
}

export function useCardsOverview() {
  const { data: cards = [], isPending, error } = useQuery({
    queryKey: ['cards-overview'],
    queryFn: fetchCardsOverview,
  });
  return { cards, isPending, error };
}

export function useStatements(cardId: string) {
  const { data: statements = [], isPending } = useQuery({
    queryKey: ['card-history', cardId],
    queryFn: () => fetchStatements(cardId),
  });
  return { statements, isPending };
}

export function useUpdateCard() {
  const queryClient = useQueryClient();
  const { mutate, isPending } = useMutation({
    mutationFn: updateCard,
    onSuccess: () => {
      toast.success('Card settings saved');
      invalidateCards(queryClient);
    },
    onError: (e) => toast.error(e.message || 'Could not save card'),
  });
  return { updateCard: mutate, isSaving: isPending };
}

export function useUpdateStatement() {
  const queryClient = useQueryClient();
  const { mutate, isPending } = useMutation({
    mutationFn: updateStatement,
    onSuccess: (_d, { paid }) => {
      toast.success(paid === undefined ? 'Bill updated' : paid ? 'Bill marked as paid' : 'Bill marked as unpaid');
      invalidateCards(queryClient);
    },
    onError: (e) => toast.error(e.message || 'Could not update bill'),
  });
  return { updateStatement: mutate, isUpdating: isPending };
}

export function useSaveRewards() {
  const queryClient = useQueryClient();
  const { mutate, isPending } = useMutation({
    mutationFn: saveRewardEntry,
    onSuccess: () => {
      toast.success('Rewards saved');
      invalidateCards(queryClient);
    },
    onError: (e) => toast.error(e.message || 'Could not save rewards'),
  });
  return { saveRewards: mutate, isSaving: isPending };
}
