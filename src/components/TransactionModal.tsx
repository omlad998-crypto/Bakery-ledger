import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  CURRENCIES,
  PAYMENT_METHODS,
  VALIDATION_LIMITS,
  getCategoriesForType,
} from '../lib/constants';
import { getTodayIso, parseAmountToCents } from '../lib/format';
import type {
  BakeryTransaction,
  CurrencyCode,
  PaymentMethod,
  TransactionCategory,
  TransactionType,
} from '../types';
import type { TransactionInputPayload } from '../services/bakeryService';

interface TransactionModalProps {
  open: boolean;
  currency: CurrencyCode;
  initialType?: TransactionType;
  editingTransaction?: BakeryTransaction | null;
  onClose: () => void;
  onSubmit: (payload: TransactionInputPayload, editingId?: string) => Promise<void>;
}

export function TransactionModal({
  open,
  currency,
  initialType = 'income',
  editingTransaction,
  onClose,
  onSubmit,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(initialType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<TransactionCategory>(
    getCategoriesForType(initialType)[0]
  );
  const [date, setDate] = useState(getTodayIso());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Card');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingTransaction) {
      setType(editingTransaction.type);
      setTitle(editingTransaction.title);
      setAmount((editingTransaction.amountCents / 100).toFixed(2));
      setCategory(editingTransaction.category);
      setDate(editingTransaction.date);
      setPaymentMethod(editingTransaction.paymentMethod);
      setNotes(editingTransaction.notes);
    } else {
      setType(initialType);
      setTitle('');
      setAmount('');
      setCategory(getCategoriesForType(initialType)[0]);
      setDate(getTodayIso());
      setPaymentMethod('Card');
      setNotes('');
    }
  }, [open, editingTransaction, initialType]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const categories = getCategoriesForType(type);
  const currencySymbol =
    CURRENCIES.find((c) => c.code === currency)?.symbol ?? '₹';

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const validCategories = getCategoriesForType(nextType);
    if (!validCategories.includes(category)) {
      setCategory(validCategories[0]);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < VALIDATION_LIMITS.titleMin) {
      setError('Please enter a short description.');
      return;
    }
    if (trimmedTitle.length > VALIDATION_LIMITS.titleMax) {
      setError(`Description must be ${VALIDATION_LIMITS.titleMax} characters or fewer.`);
      return;
    }

    const cleanedAmount = amount.replace(/[,₹$\s]/g, '');
    const amountCents = parseAmountToCents(cleanedAmount);
    if (amountCents === null || amountCents < VALIDATION_LIMITS.amountCentsMin) {
      setError('Enter a valid amount greater than zero (up to 2 decimal places).');
      return;
    }
    if (amountCents > VALIDATION_LIMITS.amountCentsMax) {
      setError('Amount exceeds the maximum allowed entry limit.');
      return;
    }

    if (!VALIDATION_LIMITS.datePattern.test(date)) {
      setError('Please select a valid date.');
      return;
    }

    if (notes.trim().length > VALIDATION_LIMITS.notesMax) {
      setError(`Notes must be ${VALIDATION_LIMITS.notesMax} characters or fewer.`);
      return;
    }

    setSaving(true);
    try {
      await onSubmit(
        {
          type,
          title: trimmedTitle,
          category,
          amountCents,
          date,
          paymentMethod,
          notes: notes.trim(),
        },
        editingTransaction?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#2D1B36]/55"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-modal-title"
        className="relative z-10 w-full max-w-lg bg-white border border-[#F3E1D8] rounded-2xl animate-surface-enter max-h-[90vh] overflow-y-auto shadow-lg"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#F8ECE7] bg-[#FFFBF8]">
          <h2
            id="transaction-modal-title"
            className="font-display text-xl font-medium text-[#2D1B36]"
          >
            {editingTransaction ? 'Edit entry' : 'Add entry'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#6B5B73] hover:bg-[#FDF2F4] hover:text-[#2D1B36] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-5">
          {/* Vibrant Income / Expense switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#FDF2F4] rounded-xl" role="group" aria-label="Entry type">
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                type === 'income'
                  ? 'bg-[#10B981] text-white shadow-sm'
                  : 'text-[#6B5B73] hover:text-[#2D1B36]'
              }`}
            >
              Income
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                type === 'expense'
                  ? 'bg-[#F43F5E] text-white shadow-sm'
                  : 'text-[#6B5B73] hover:text-[#2D1B36]'
              }`}
            >
              Expense
            </button>
          </div>

          <div>
            <label
              htmlFor="tx-title"
              className="block text-sm font-medium text-[#2D1B36] mb-1.5"
            >
              Description
            </label>
            <input
              id="tx-title"
              type="text"
              required
              autoFocus
              maxLength={VALIDATION_LIMITS.titleMax}
              placeholder={
                type === 'income'
                  ? 'e.g. Saturday counter sales'
                  : 'e.g. Organic bread flour (20 bags)'
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-[#E7D3CA] rounded-xl text-[#2D1B36] placeholder:text-[#A493AC] focus:border-[#E11D48] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="tx-amount"
                className="block text-sm font-medium text-[#2D1B36] mb-1.5"
              >
                Amount ({currency})
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#7D6B85] font-mono select-none">
                  {currencySymbol}
                </span>
                <input
                  id="tx-amount"
                  type="text"
                  inputMode="decimal"
                  required
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full min-h-[42px] pl-9 pr-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-[#E7D3CA] rounded-xl text-[#2D1B36] placeholder:text-[#A493AC] focus:border-[#E11D48] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="tx-date"
                className="block text-sm font-medium text-[#2D1B36] mb-1.5"
              >
                Date
              </label>
              <input
                id="tx-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-[#E7D3CA] rounded-xl text-[#2D1B36] focus:border-[#E11D48] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="tx-category"
                className="block text-sm font-medium text-[#2D1B36] mb-1.5"
              >
                Category
              </label>
              <select
                id="tx-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TransactionCategory)}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#E7D3CA] rounded-xl text-[#2D1B36] focus:border-[#E11D48] focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tx-payment"
                className="block text-sm font-medium text-[#2D1B36] mb-1.5"
              >
                Payment method
              </label>
              <select
                id="tx-payment"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#E7D3CA] rounded-xl text-[#2D1B36] focus:border-[#E11D48] focus:outline-none"
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="tx-notes" className="text-sm font-medium text-[#2D1B36]">
                Notes (optional)
              </label>
              <span className="text-xs text-[#7D6B85] tabular-nums">
                {notes.length}/{VALIDATION_LIMITS.notesMax}
              </span>
            </div>
            <textarea
              id="tx-notes"
              rows={2}
              maxLength={VALIDATION_LIMITS.notesMax}
              placeholder="Invoice number, supplier details, or bake notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E7D3CA] rounded-xl text-[#2D1B36] placeholder:text-[#A493AC] focus:border-[#E11D48] focus:outline-none resize-none"
            />
          </div>

          {error && (
            <p className="text-sm text-[#BE123C]" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#F8ECE7]">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-[40px] px-4 py-2 text-sm font-medium text-[#6B5B73] bg-white border border-[#E7D3CA] rounded-xl hover:bg-[#FFF9F5] cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`min-h-[40px] px-5 py-2 text-sm font-medium text-white rounded-xl disabled:opacity-60 cursor-pointer whitespace-nowrap shadow-sm ${
                type === 'income'
                  ? 'bg-[#10B981] hover:bg-[#059669]'
                  : 'bg-[#E11D48] hover:bg-[#BE123C]'
              }`}
            >
              {saving ? 'Saving…' : editingTransaction ? 'Save changes' : 'Save entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
