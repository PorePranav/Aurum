import api from './api';
import type { Friend, FriendShare } from '../types/types';

export async function fetchFriends(): Promise<Friend[]> {
  const { data } = await api.get('/friends');
  return data.data;
}

export async function createFriend(name: string): Promise<Friend> {
  const { data } = await api.post('/friends', { name });
  return data.data;
}

export async function fetchFriendShares(
  friendId: string,
  status: 'open' | 'settled',
): Promise<FriendShare[]> {
  const { data } = await api.get(`/friends/${friendId}/shares`, { params: { status } });
  return data.data;
}

export async function settleFriend(friendId: string): Promise<number> {
  const { data } = await api.post(`/friends/${friendId}/settle`);
  return data.data.settled;
}

export async function updateShare({
  shareId,
  settled,
}: {
  shareId: string;
  settled: boolean;
}): Promise<FriendShare> {
  const { data } = await api.patch(`/friends/shares/${shareId}`, { settled });
  return data.data;
}
