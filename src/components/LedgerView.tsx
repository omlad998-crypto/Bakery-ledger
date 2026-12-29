import { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../lib/constants';
import { exportTransactionsCsv, formatDisplayDate, formatMoney, formatMonthLabel } from '../lib/format';
import type { BakeryProfile, BakeryTransaction, TransactionType } from '../types';

interface LedgerViewProps {
  bakery: BakeryProfile;
  transactions: BakeryTransaction[];
  selectedMonth: string;
  onAddEntry: (type: TransactionType) => void;
  onEditEntry: (tx: BakeryTransaction) => void;
  onDeleteEntry: (tx: BakeryTransaction) => void;
}

export function LedgerView({
  bakery,
  transactions,
  selectedMonth,
  onAddEntry,
  onEditEntry,
  onDeleteEntry,
}: LedgerViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const availableCategories = useMemo(() => {
    if (typeFilter === 'income') return INCOME_CATEGORIES;
    if (typeFilter === 'expense') return EXPENSE_CATEGORIES;
    return [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];
  }, [typeFilter]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (q) {
        const hay = `${tx.title} ${tx.category} ${tx.paymentMethod} ${tx.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, typeFilter, categoryFilter, searchQuery]);

  const summary = useMemo(() => {
    let incomeCents = 0;
    let expenseCents = 0;
    for (const tx of filtered) {
      if (tx.type === 'income') incomeCents += tx.amountCents;
      else expenseCents += tx.amountCents;
    }
    return {
      incomeCents,
      expenseCents,
      netCents: incomeCents - expenseCents,
    };
  }, [filtered]);

  const handleTypeFilter = (next: 'all' | TransactionType) => {
    setTypeFilter(next);
    setCategoryFilter('all');
  };

  return (
    <div className="space-y-5 animate-surface-enter">
      {/* Toolbar */}
      <div className="bg-white border border-[#F3E1D8] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#7D6B85] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search descriptions, categories, notes…"
              aria-label="Search ledger entries"
              className="w-full min-h-[40px] pl-9 pr-3 py-2 text-sm bg-[#FFF9F5] border border-[#E7D3CA] rounded-xl text-[#2D1B36] placeholder:text-[#A493AC] focus:bg-white focus:border-[#E11D48] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#FDF2F4] rounded-xl shrink-0" role="group" aria-label="Filter by type">
            {(['all', 'income', 'expense'] as const).map((opt) => {
              const active = typeFilter === opt;
              const activeClass =
                opt === 'income'
                  ? 'bg-[#10B981] text-white'
                  : opt === 'expense'
                  ? 'bg-[#F43F5E] text-white'
                  : 'bg-[#2D1B36] text-white';
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleTypeFilter(opt)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    active ? activeClass : 'text-[#6B5B73] hover:text-[#2D1B36]'
                  }`}
                >
                  {opt === 'all' ? 'All' : opt === 'income' ? 'Income' : 'Expenses'}
                </button>
              );
            })}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="min-h-[40px] px-3 py-2 text-sm bg-white border border-[#E7D3CA] rounded-xl text-[#2D1B36] focus:border-[#E11D48] focus:outline-none"
          >
            <option value="all">All categories</option>
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() =>
              exportTransactionsCsv(
                filtered,
                bakery.currency,
                `${bakery.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${selectedMonth}.csv`
              )
            }
            className="min-h-[40px] px-3.5 py-2 inline-flex items-center gap-2 text-sm font-medium text-[#2D1B36] bg-[#FFFBEB] border border-[#FCD34D] rounded-xl hover:bg-[#FEF3C7] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#B45309]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Ledger table */}
      <div className="bg-white border border-[#F3E1D8] rounded-2xl overflow-hidden">
        {filtered.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#F3E1D8] bg-[#FFFBF8] text-xs font-medium text-[#7D6B85]">
                    <th className="py-3 pl-6 pr-4 font-medium whitespace-nowrap">Date</th>
                    <th className="py-3 px-4 font-medium">Description</th>
                    <th className="py-3 px-4 font-medium whitespace-nowrap">Category</th>
                    <th className="py-3 px-4 font-medium whitespace-nowrap">Payment</th>
                    <th className="py-3 px-4 font-medium whitespace-nowrap">Type</th>
                    <th className="py-3 px-4 font-medium text-right whitespace-nowrap">Amount</th>
                    <th className="py-3 pl-2 pr-6 font-medium text-right w-24">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FAF0EC]">
                  {filtered.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#FFF9F5] transition-colors">
                      <td className="py-3 pl-6 pr-4 text-xs font-mono text-[#6B5B73] tabular-nums whitespace-nowrap">
                        {formatDisplayDate(tx.date)}
                      </td>
                      <td className="py-3 px-4 min-w-[200px]">
                        <div className="text-sm font-medium text-[#2D1B36]">{tx.title}</div>
                        {tx.notes && (
                          <div className="text-xs text-[#7D6B85] mt-0.5 line-clamp-1 max-w-md">
                            {tx.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-sm text-[#6B5B73] whitespace-nowrap">
                        {tx.category}
                      </td>
                      <td className="py-3 px-4 text-sm text-[#6B5B73] whitespace-nowrap">
                        {tx.paymentMethod}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                        <span className={tx.type === 'income' ? 'text-[#059669]' : 'text-[#E11D48]'}>
                          {tx.type === 'income' ? 'Income' : 'Expense'}
                        </span>
                      </td>
                      <td
                        className={`py-3 px-4 text-sm font-mono font-medium text-right tabular-nums whitespace-nowrap ${
                          tx.type === 'income' ? 'text-[#047857]' : 'text-[#BE123C]'
                        }`}
                      >
                        {formatMoney(
                          tx.type === 'expense' ? -tx.amountCents : tx.amountCents,
                          bakery.currency,
                          true
                        )}
                      </td>
                      <td className="py-3 pl-2 pr-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditEntry(tx)}
                            aria-label={`Edit ${tx.title}`}
                            className="p-1.5 rounded-md text-[#7D6B85] hover:text-[#6366F1] hover:bg-[#EEF2FF] cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(tx)}
                            aria-label={`Delete ${tx.title}`}
                            className="p-1.5 rounded-md text-[#7D6B85] hover:text-[#E11D48] hover:bg-[#FFF1F2] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Filtered totals footer */}
            <div className="px-6 py-3.5 bg-[#FFFBF8] border-t border-[#F3E1D8] flex flex-wrap items-center justify-between gap-4 text-xs">
              <span className="text-[#6B5B73] tabular-nums">
                Showing {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}
                <span aria-hidden="true"> · </span>
                {formatMonthLabel(selectedMonth)}
              </span>
              <div className="flex flex-wrap items-center gap-5 font-mono tabular-nums">
                <span className="text-[#047857] font-medium">
                  In: {formatMoney(summary.incomeCents, bakery.currency)}
                </span>
                <span className="text-[#BE123C] font-medium">
                  Out: {formatMoney(summary.expenseCents, bakery.currency)}
                </span>
                <span
                  className={`font-semibold ${
                    summary.netCents >= 0 ? 'text-[#2D1B36]' : 'text-[#BE123C]'
                  }`}
                >
                  Net: {formatMoney(summary.netCents, bakery.currency, true)}
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-medium text-[#2D1B36]">No matching entries found</p>
            <p className="mt-1 text-sm text-[#7D6B85]">
              Try clearing your search or filters, or log a new bakery entry.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              {(searchQuery || typeFilter !== 'all' || categoryFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setTypeFilter('all');
                    setCategoryFilter('all');
                  }}
                  className="min-h-[40px] px-4 py-2 text-sm font-medium text-[#2D1B36] bg-white border border-[#E7D3CA] rounded-xl hover:bg-[#FFF9F5] cursor-pointer"
                >
                  Clear filters
                </button>
              )}
              <button
                type="button"
                onClick={() => onAddEntry(typeFilter === 'expense' ? 'expense' : 'income')}
                className="min-h-[40px] px-4 py-2 inline-flex items-center gap-2 text-sm font-medium text-white bg-[#E11D48] rounded-xl hover:bg-[#BE123C] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add entry</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
