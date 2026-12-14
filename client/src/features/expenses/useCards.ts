import { useQuery } from '@tanstack/react-query';

import { fetchCards as fetchCardsApi } from '../../services/apiCards';

export function useCards() {
  const {
    data: cards = [],
    isPending,
    error,
  } = useQuery({
    queryKey: ['cards'],
    queryFn: fetchCardsApi,
    staleTime: Infinity,
  });

  return { cards, isPending, error };
}
