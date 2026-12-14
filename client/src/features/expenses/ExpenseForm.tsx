import { useState, type ChangeEvent, type FormEvent } from 'react';
import DatePicker from 'react-datepicker';
import toast from 'react-hot-toast';
import '../../styles/datepicker.css';

import { useCards } from './useCards';
import { useCategories } from './useCategories';
import { useCreateExpense } from './useCreateExpense';
import { useUpdateExpense } from './useUpdateExpense';
import {
  type Expense,
  type ExpensePayload,
  type PaymentMethod,
  paymentMethods,
} from '../../types/types';
import { fromDateOnly, toDateOnly, todayDateOnly } from '../../utils/dates';
import { methodLabel } from '../../utils/insights';
import { computeSplit, emptySplit, splitStateFrom, type SplitState } from '../../utils/split';
import SplitEditor from './SplitEditor';

type ExpenseFormProps = {
  expense?: Expense;
  onCloseModal?: () => void;
};

type FormState = Omit<ExpensePayload, 'amount' | 'cardId' | 'split'> & {
  amount: string;
  cardId: string;
};

const inputClass = `
  w-full rounded-2xl border border-border bg-elevated
  px-4 py-3 text-primary outline-none transition-all
  placeholder:text-muted focus:border-accent disabled:opacity-60
`;

const labelClass = 'text-sm font-medium text-muted';

const textareaClass = `
  min-h-[120px]
  resize-none
`;

function initialState(expense?: Expense): FormState {
  if (!expense)
    return {
      item: '',
      paidTo: '',
      description: '',
      amount: '',
      paymentMethod: 'UPI',
      cardId: '',
      categoryId: '',
      date: todayDateOnly(),
    };

  return {
    item: expense.item,
    paidTo: expense.paidTo,
    description: expense.description ?? '',
    amount: String(Number(expense.totalAmount ?? expense.amount)),
    paymentMethod: expense.paymentMethod ?? 'UPI',
    cardId: expense.cardId ?? '',
    categoryId: expense.categoryId,
    date: expense.date.slice(0, 10),
  };
}

export default function ExpenseForm({ expense, onCloseModal }: ExpenseFormProps) {
  const isEdit = Boolean(expense);

  const { categories, isPending: isLoadingCategories } = useCategories();
  const { cards, isPending: isLoadingCards } = useCards();
  const { createExpense, isCreating } = useCreateExpense();
  const { updateExpense, isUpdating } = useUpdateExpense();
  const isWorking = isCreating || isUpdating;

  const [formData, setFormData] = useState<FormState>(() =>
    initialState(expense),
  );
  const isCard = formData.paymentMethod === 'CARD';

  const [split, setSplit] = useState<SplitState>(() =>
    expense ? splitStateFrom(expense) : emptySplit(),
  );
  const total = Number(formData.amount) || 0;
  const splitResult = computeSplit(total, split);

  function handleChange(
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) {
    const { id, value } = e.target;

    setFormData((prev) => ({ ...prev, [id]: value }));
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (split.enabled && splitResult.error) {
      toast.error(splitResult.error);
      return;
    }

    const payload: ExpensePayload = {
      ...formData,
      amount: split.enabled ? splitResult.myShare : total,
      split: split.enabled ? { total, shares: splitResult.shares } : null,
      cardId: isCard ? formData.cardId : null,
    };

    if (expense) {
      updateExpense(
        { expenseId: expense.id, newExpenseData: payload },
        { onSuccess: onCloseModal },
      );
    } else {
      createExpense(payload, { onSuccess: onCloseModal });
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
      <div>
        <h2 className="pr-10 text-2xl font-semibold tracking-wide text-primary sm:text-3xl">
          {isEdit ? 'Edit Expense' : 'Add Expense'}
        </h2>

        <p className="mt-2 text-sm text-muted">
          {isEdit
            ? 'Update your expense details.'
            : 'Track your spending effortlessly.'}
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="item" className={labelClass}>
            Expense Name
          </label>
          <input
            id="item"
            type="text"
            required
            minLength={2}
            maxLength={50}
            value={formData.item}
            onChange={handleChange}
            placeholder="Pav Bhaji"
            className={inputClass}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="paidTo" className={labelClass}>
            Paid To
          </label>
          <input
            id="paidTo"
            type="text"
            required
            minLength={2}
            maxLength={50}
            value={formData.paidTo}
            onChange={handleChange}
            placeholder="UP Wala"
            className={inputClass}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="amount" className={labelClass}>
            {split.enabled ? 'Total bill (₹)' : 'Amount (₹)'}
          </label>
          <input
            id="amount"
            type="number"
            inputMode="decimal"
            required
            min="0.01"
            step="0.01"
            value={formData.amount}
            onChange={handleChange}
            placeholder="0.00"
            className={inputClass}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="categoryId" className={labelClass}>
            Category
          </label>
          <select
            id="categoryId"
            required
            disabled={isLoadingCategories}
            value={formData.categoryId}
            onChange={handleChange}
            className={inputClass}
          >
            <option value="">
              {isLoadingCategories ? 'Loading categories...' : 'Select category'}
            </option>
            {categories.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label htmlFor="paymentMethod" className={labelClass}>
            Payment Method
          </label>
          <select
            id="paymentMethod"
            required
            value={formData.paymentMethod}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                paymentMethod: e.target.value as PaymentMethod,
              }))
            }
            className={inputClass}
          >
            {paymentMethods.map((method) => (
              <option key={method} value={method}>
                {methodLabel(method)}
              </option>
            ))}
          </select>
        </div>

        {isCard && (
          <div className="space-y-2">
            <label htmlFor="cardId" className={labelClass}>
              Card
            </label>
            <select
              id="cardId"
              required
              disabled={isLoadingCards}
              value={formData.cardId}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="">
                {isLoadingCards ? 'Loading cards...' : 'Select card'}
              </option>
              {cards.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="space-y-2">
          <label htmlFor="date" className={labelClass}>
            Date
          </label>
          <DatePicker
            id="date"
            selected={formData.date ? fromDateOnly(formData.date) : null}
            onChange={(date: Date | null) =>
              setFormData((prev) => ({
                ...prev,
                date: date ? toDateOnly(date) : '',
              }))
            }
            maxDate={new Date()}
            dateFormat="dd/MM/yyyy"
            placeholderText="DD/MM/YYYY"
            required
            className={inputClass}
            wrapperClassName="w-full"
            calendarClassName="aurum-datepicker"
            formatWeekDay={(day) => day.substring(0, 2)}
            popperPlacement="bottom-start"
            popperProps={{
              strategy: 'fixed',
            }}
          />
        </div>

        <div className="space-y-3 md:col-span-2">
          <label className="inline-flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={split.enabled}
              onChange={(e) => setSplit((prev) => ({ ...prev, enabled: e.target.checked }))}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="relative h-6 w-11 rounded-full bg-elevated ring-1 ring-border transition-colors peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-primary after:transition-transform peer-checked:after:translate-x-5"
            />
            <span className="text-sm font-medium text-primary">
              I paid for a group: split this bill
            </span>
          </label>

          {split.enabled && (
            <SplitEditor state={split} onChange={setSplit} result={splitResult} total={total} />
          )}
        </div>

        <div className="space-y-2 md:col-span-2">
          <label htmlFor="description" className={labelClass}>
            Description
          </label>
          <textarea
            id="description"
            maxLength={200}
            value={formData.description}
            onChange={handleChange}
            placeholder="Lunch after work..."
            className={`${inputClass} ${textareaClass}`}
          />
        </div>
      </div>

      <div className="flex justify-end gap-4">
        <button
          type="button"
          onClick={onCloseModal}
          disabled={isWorking}
          className="
            rounded-2xl
            border
            border-border
            bg-elevated
            px-5
            py-3
            font-medium
            text-muted
            transition-all
            hover:border-accent/40
            hover:text-primary
            disabled:opacity-60
          "
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={isWorking}
          className="
            rounded-2xl
            bg-accent
            px-6
            py-3
            text-base
            font-semibold
            transition-all
            hover:opacity-90
            disabled:opacity-70
          "
        >
          {isEdit
            ? isUpdating
              ? 'Saving...'
              : 'Save Changes'
            : isCreating
              ? 'Adding...'
              : 'Add Expense'}
        </button>
      </div>
    </form>
  );
}
