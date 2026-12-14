import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import {
  createFriend as createFriendApi,
  fetchFriends,
  fetchFriendShares,
  settleFriend as settleFriendApi,
  updateShare as updateShareApi,
} from '../../services/apiFriends';
import type { Friend } from '../../types/types';

export function useFriends() {
  const { data: friends = [], isPending, error } = useQuery({
    queryKey: ['friends'],
    queryFn: fetchFriends,
  });

  const totalOwed = friends.reduce((s, f) => s + f.owes, 0);

  return { friends, totalOwed, isPending, error };
}

export function useFriendShares(friendId: string, status: 'open' | 'settled', enabled = true) {
  const { data: shares = [], isPending } = useQuery({
    queryKey: ['friend-shares', friendId, status],
    queryFn: () => fetchFriendShares(friendId, status),
    enabled,
  });

  return { shares, isPending };
}

export function invalidateBalances(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ['friends'] });
  queryClient.invalidateQueries({ queryKey: ['friend-shares'] });
  queryClient.invalidateQueries({ queryKey: ['expenses'] });
}

export function useCreateFriend() {
  const queryClient = useQueryClient();

  const { mutate: createFriend, isPending: isCreating } = useMutation<Friend, Error, string>({
    mutationFn: createFriendApi,
    onSuccess: (friend) => {
      toast.success(`Added ${friend.name}`);
      queryClient.invalidateQueries({ queryKey: ['friends'] });
    },
    onError: (error) => {
      toast.error(error.message || 'Could not add friend');
    },
  });

  return { createFriend, isCreating };
}

export function useSettleFriend() {
  const queryClient = useQueryClient();

  const { mutate: settleFriend, isPending: isSettling } = useMutation<
    number,
    Error,
    { friendId: string; name: string }
  >({
    mutationFn: ({ friendId }) => settleFriendApi(friendId),
    onSuccess: (_count, { name }) => {
      toast.success(`${name} is all settled`);
      invalidateBalances(queryClient);
    },
    onError: (error) => toast.error(error.message || 'Could not settle'),
  });

  return { settleFriend, isSettling };
}

export function useUpdateShare() {
  const queryClient = useQueryClient();

  const { mutate: updateShare, isPending: isUpdating } = useMutation({
    mutationFn: updateShareApi,
    onSuccess: (_share, { settled }) => {
      toast.success(settled ? 'Marked as paid back' : 'Marked as owed again');
      invalidateBalances(queryClient);
    },
    onError: (error) => toast.error(error.message || 'Could not update'),
  });

  return { updateShare, isUpdating };
}
