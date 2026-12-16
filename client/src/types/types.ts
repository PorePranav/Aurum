export type Category = {
  id: string;
  name: string;
  icon?: string | null;
  color?: string | null;
};

export type PaymentCard = {
  id: string;
  name: string;
};

export type CardConfig = {
  id: string;
  name: string;
  statementDay: number;
  cycleEndDay: number;
  dueDays: number;
  creditLimit: number;
  rewardType: 'CASHBACK' | 'POINTS';
};

export type CardSettingsPayload = Pick<CardConfig, 'statementDay' | 'cycleEndDay' | 'dueDays' | 'creditLimit'>;

export type CycleStatus = 'open' | 'closed' | 'paid' | 'due' | 'overdue' | 'empty';

export type CycleSummary = {
  start: string;
  end: string;
  statementDate: string;
  dueDate: string;
  spent: number;
  trackedSpent: number;
  actualAmount: number | null;
  count: number;
  paidAt: string | null;
  status: CycleStatus;
  daysLeft: number;
};

export type Statement = CycleSummary & {
  expenses: { id: string; item: string; paidTo: string; date: string; charged: number }[];
};

export type RewardEntry = { month: string; value: number; redeemed: number | null };

export type CardOverview = {
  card: CardConfig;
  current: Statement | null;
  lastBill: CycleSummary | null;
  unpaid: CycleSummary[];
  rewards: RewardEntry[];
};

export type Friend = {
  id: string;
  name: string;
  owes: number;
  openCount: number;
};

export type ExpenseShare = {
  id: string;
  amount: string | number;
  settledAt: string | null;
  friend: { id: string; name: string };
};

export type FriendShare = {
  id: string;
  amount: string | number;
  settledAt: string | null;
  expense: {
    id: string;
    item: string;
    paidTo: string;
    date: string;
    totalAmount: string | number | null;
  };
};

export type SplitPayload = {
  total: number;
  shares: { friendId: string; amount: number }[];
};

export type LoginPayload = {
  email: string;
  password: string;
};

export type User = {
  id: string;
  email: string;
  name: string;
};

export const paymentMethods = ['CASH', 'UPI', 'CARD', 'NETBANKING'] as const;

export type PaymentMethod = (typeof paymentMethods)[number];

export type Expense = {
  id: string;
  date: string;
  item: string;
  amount: string | number;
  totalAmount: string | number | null;
  shares: ExpenseShare[];
  paymentMethod: PaymentMethod | null;
  cardId: string | null;
  card: PaymentCard | null;
  categoryId: string;
  userId: string;
  paidTo: string;
  description: string | null;
  category: Pick<Category, 'id' | 'name'>;
};

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type ExpensePage = {
  expenses: Expense[];
  pagination: Pagination;
};

export type ExpensePageParams = {
  page: number;
  limit: number;
  q?: string;
};

export type ExpensePayload = {
  date: string;
  item: string;
  amount: number;
  split: SplitPayload | null;
  paymentMethod: PaymentMethod;
  cardId: string | null;
  categoryId: string;
  paidTo: string;
  description: string;
};

export type UpdateExpensePayload = {
  expenseId: string;
  newExpenseData: Partial<ExpensePayload>;
};

export type ApiError = {
  message: string;
};

export type Position = {
  x: number;
  y: number;
};

export type MenusContextType = {
  openId: string;
  close: () => void;
  open: (id: string) => void;
  position: Position;
  setPosition: React.Dispatch<React.SetStateAction<Position>>;
};

export type HoldingType = 'CASH' | 'BANK' | 'PPF' | 'EPF' | 'NPS' | 'MUTUAL_FUNDS' | 'STOCKS' | 'GOLD' | 'BONDS' | 'OTHER';

export type Holding = {
  id: string;
  name: string;
  type: HoldingType;
  note: string | null;
  sortOrder: number;
  archived: boolean;
};

export type Snapshot = { month: string; values: Record<string, number> };

export type Portfolio = { holdings: Holding[]; snapshots: Snapshot[] };

export type HoldingPayload = { name: string; type: HoldingType; note: string | null };
