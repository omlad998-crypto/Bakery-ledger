import { formatDisplayDate, formatMoney } from '../lib/format';
import type { BakeryTransaction, CurrencyCode } from '../types';

interface ConfirmDeleteModalProps {
  transaction: BakeryTransaction | null;
  currency: CurrencyCode;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function ConfirmDeleteModal({
  transaction,
  currency,
  deleting,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  if (!transaction) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#2D1B36]/55"
        onClick={onCancel}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
        className="relative z-10 w-full max-w-sm bg-white border border-[#F3E1D8] rounded-2xl p-6 animate-surface-enter shadow-lg"
      >
        <h2
          id="delete-modal-title"
          className="font-display text-lg font-medium text-[#2D1B36]"
        >
          Delete this entry?
        </h2>
        <p className="mt-2 text-sm text-[#6B5B73] leading-relaxed">
          This will permanently remove{' '}
          <span className="font-medium text-[#2D1B36]">{transaction.title}</span> (
          <span className="font-mono tabular-nums">
            {formatMoney(transaction.amountCents, currency)}
          </span>{' '}
          on {formatDisplayDate(transaction.date)}).
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="min-h-[40px] px-4 py-2 text-sm font-medium text-[#6B5B73] bg-white border border-[#E7D3CA] rounded-xl hover:bg-[#FFF9F5] cursor-pointer whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void onConfirm()}
            disabled={deleting}
            className="min-h-[40px] px-4 py-2 text-sm font-medium text-white bg-[#E11D48] rounded-xl hover:bg-[#BE123C] disabled:opacity-60 cursor-pointer whitespace-nowrap shadow-sm"
          >
            {deleting ? 'Deleting…' : 'Delete entry'}
          </button>
        </div>
      </div>
    </div>
  );
}
