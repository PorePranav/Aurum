import type { Expense, SplitPayload } from '../types/types';

export type SplitMode = 'equal' | 'custom';

export type SplitState = {
  enabled: boolean;
  mode: SplitMode;
  friendIds: string[];
  custom: Record<string, string>;
};

export type SplitResult = {
  shares: { friendId: string; amount: number }[];
  myShare: number;
  error: string | null;
};

const toPaise = (n: number) => Math.round(n * 100);

export const emptySplit = (): SplitState => ({
  enabled: false,
  mode: 'equal',
  friendIds: [],
  custom: {},
});

export function computeSplit(total: number, state: SplitState): SplitResult {
  const totalPaise = toPaise(total);
  const n = state.friendIds.length;

  if (!n) return { shares: [], myShare: total, error: 'Pick at least one friend to split with' };
  if (!(totalPaise > 0)) return { shares: [], myShare: 0, error: 'Enter the total bill' };

  if (state.mode === 'equal') {
    const each = Math.floor(totalPaise / (n + 1));
    return {
      shares: state.friendIds.map((friendId) => ({ friendId, amount: each / 100 })),
      myShare: (totalPaise - each * n) / 100,
      error: null,
    };
  }

  const shares = state.friendIds.map((friendId) => ({
    friendId,
    amount: toPaise(Number(state.custom[friendId]) || 0) / 100,
  }));
  const friendsPaise = shares.reduce((s, x) => s + toPaise(x.amount), 0);
  const myPaise = totalPaise - friendsPaise;

  let error: string | null = null;
  if (shares.some((s) => !(s.amount > 0))) error = 'Enter an amount for each friend';
  else if (myPaise < 0) error = "Friends' shares add up to more than the bill";

  return { shares, myShare: myPaise / 100, error };
}

export function toSplitPayload(total: number, result: SplitResult): SplitPayload {
  return { total, shares: result.shares };
}

export function splitStateFrom(expense: Expense): SplitState {
  if (expense.totalAmount === null || !expense.shares.length) return emptySplit();

  const friendIds = expense.shares.map((s) => s.friend.id);
  const custom = Object.fromEntries(
    expense.shares.map((s) => [s.friend.id, String(Number(s.amount))]),
  );

  const equal = computeSplit(Number(expense.totalAmount), {
    enabled: true,
    mode: 'equal',
    friendIds,
    custom: {},
  });
  const isEqual = equal.shares.every(
    (s) => toPaise(s.amount) === toPaise(Number(custom[s.friendId])),
  );

  return { enabled: true, mode: isEqual ? 'equal' : 'custom', friendIds, custom };
}
