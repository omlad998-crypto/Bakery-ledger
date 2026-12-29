import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Percent,
  Plus,
  Pencil,
  Trash2,
  Wallet,
  Wheat,
} from 'lucide-react';
import { BAKERY_FLATLAY_IMAGE, CATEGORY_COLORS } from '../lib/constants';
import {
  formatCompactMoney,
  formatDisplayDate,
  formatMoney,
  formatMonthLabel,
  getMonthKey,
  getRecentMonthKeys,
} from '../lib/format';
import type { BakeryProfile, BakeryTransaction, TransactionType } from '../types';

interface OverviewViewProps {
  bakery: BakeryProfile;
  allTransactions: BakeryTransaction[];
  filteredTransactions: BakeryTransaction[];
  selectedMonth: string;
  onAddEntry: (type: TransactionType) => void;
  onEditEntry: (tx: BakeryTransaction) => void;
  onDeleteEntry: (tx: BakeryTransaction) => void;
  onOpenLedger: () => void;
  onLoadSampleData: () => Promise<void>;
  loadingSample: boolean;
}

export function OverviewView({
  bakery,
  allTransactions,
  filteredTransactions,
  selectedMonth,
  onAddEntry,
  onEditEntry,
  onDeleteEntry,
  onOpenLedger,
  onLoadSampleData,
  loadingSample,
}: OverviewViewProps) {
  const [chartMode, setChartMode] = useState<'monthly' | 'daily'>('monthly');
  const [breakdownType, setBreakdownType] = useState<TransactionType>('expense');
  const [flatlayFailed, setFlatlayFailed] = useState(false);

  const metrics = useMemo(() => {
    let incomeCents = 0;
    let expenseCents = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    let ingredientsCents = 0;

    for (const tx of filteredTransactions) {
      if (tx.type === 'income') {
        incomeCents += tx.amountCents;
        incomeCount += 1;
      } else {
        expenseCents += tx.amountCents;
        expenseCount += 1;
        if (tx.category === 'Ingredients') {
          ingredientsCents += tx.amountCents;
        }
      }
    }

    const netCents = incomeCents - expenseCents;
    const marginPct = incomeCents > 0 ? (netCents / incomeCents) * 100 : null;
    const ingredientsSharePct =
      incomeCents > 0 ? (ingredientsCents / incomeCents) * 100 : null;
    const budgetPct =
      bakery.monthlyExpenseBudgetCents > 0
        ? (expenseCents / bakery.monthlyExpenseBudgetCents) * 100
        : null;

    return {
      incomeCents,
      expenseCents,
      netCents,
      incomeCount,
      expenseCount,
      marginPct,
      ingredientsSharePct,
      budgetPct,
    };
  }, [filteredTransactions, bakery.monthlyExpenseBudgetCents]);

  const chartData = useMemo(() => {
    if (chartMode === 'monthly') {
      const monthKeys = getRecentMonthKeys(6);
      const map = new Map<string, { income: number; expense: number }>();
      for (const k of monthKeys) {
        map.set(k, { income: 0, expense: 0 });
      }
      for (const tx of allTransactions) {
        const k = getMonthKey(tx.date);
        const bucket = map.get(k);
        if (!bucket) continue;
        if (tx.type === 'income') {
          bucket.income += tx.amountCents / 100;
        } else {
          bucket.expense += tx.amountCents / 100;
        }
      }
      return monthKeys.map((k) => {
        const b = map.get(k) ?? { income: 0, expense: 0 };
        const [y, m] = k.split('-').map(Number);
        const shortLabel = new Intl.DateTimeFormat('en-US', {
          month: 'short',
          timeZone: 'UTC',
        }).format(new Date(Date.UTC(y, m - 1, 1)));
        return { label: shortLabel, income: b.income, expense: b.expense };
      });
    }

    const dayMap = new Map<string, { income: number; expense: number }>();
    const sorted = [...filteredTransactions].sort((a, b) => a.date.localeCompare(b.date));
    for (const tx of sorted) {
      const bucket = dayMap.get(tx.date) ?? { income: 0, expense: 0 };
      if (tx.type === 'income') {
        bucket.income += tx.amountCents / 100;
      } else {
        bucket.expense += tx.amountCents / 100;
      }
      dayMap.set(tx.date, bucket);
    }

    return Array.from(dayMap.entries())
      .slice(-14)
      .map(([iso, vals]) => {
        const parts = iso.split('-').map(Number);
        const label = new Intl.DateTimeFormat('en-US', {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        }).format(new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])));
        return { label, income: vals.income, expense: vals.expense };
      });
  }, [allTransactions, filteredTransactions, chartMode]);

  const breakdownRows = useMemo(() => {
    const totals = new Map<string, number>();
    let grandTotal = 0;
    for (const tx of filteredTransactions) {
      if (tx.type !== breakdownType) continue;
      totals.set(tx.category, (totals.get(tx.category) ?? 0) + tx.amountCents);
      grandTotal += tx.amountCents;
    }

    return Array.from(totals.entries())
      .map(([category, cents]) => ({
        category,
        cents,
        pct: grandTotal > 0 ? (cents / grandTotal) * 100 : 0,
        color:
          CATEGORY_COLORS[category as keyof typeof CATEGORY_COLORS] ?? '#6366F1',
      }))
      .sort((a, b) => b.cents - a.cents);
  }, [filteredTransactions, breakdownType]);

  const recentEntries = useMemo(
    () => filteredTransactions.slice(0, 7),
    [filteredTransactions]
  );

  // First-time empty state when the bakery has zero records
  if (allTransactions.length === 0) {
    return (
      <div className="bg-white border border-[#F3E1D8] rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch shadow-sm">
        <div className="md:col-span-5 min-h-[240px] relative bg-[#FFF1F2]">
          {!flatlayFailed ? (
            <img
              src={BAKERY_FLATLAY_IMAGE}
              alt="Scored sourdough loaf with ceramic bowl of flour and bench scraper"
              referrerPolicy="no-referrer"
              onError={() => setFlatlayFailed(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#FFF1F2] to-[#FEF3C7]">
              <Wheat className="w-12 h-12 text-[#E11D48]/50" strokeWidth={1.25} />
            </div>
          )}
        </div>
        <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
          <h2 className="font-display text-2xl font-medium text-[#2D1B36] tracking-tight">
            Your ledger is ready for today&apos;s bake
          </h2>
          <p className="mt-3 text-sm text-[#6B5B73] leading-relaxed max-w-md">
            Start tracking counter sales, wholesale deliveries, flour and butter orders, and staff payroll in {bakery.currency === 'INR' ? 'rupees (₹)' : bakery.currency}. Charts and profit margins update automatically.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onAddEntry('income')}
              className="min-h-[42px] px-5 py-2 inline-flex items-center gap-2 rounded-xl bg-[#E11D48] text-white text-sm font-medium hover:bg-[#BE123C] transition-colors cursor-pointer whitespace-nowrap shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add first entry</span>
            </button>
            {!bakery.sampleLoaded && (
              <button
                type="button"
                onClick={() => void onLoadSampleData()}
                disabled={loadingSample}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#FFFBEB] border border-[#FCD34D] text-sm font-medium text-[#92400E] hover:bg-[#FEF3C7] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                {loadingSample ? 'Loading samples…' : 'Load 10 sample entries'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-surface-enter">
      {/* 4 colorful KPI summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#065F46]">Total Income</div>
            <div className="w-8 h-8 rounded-lg bg-[#10B981] text-white flex items-center justify-center shrink-0">
              <ArrowUpRight className="w-4 h-4" strokeWidth={2.2} />
            </div>
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold text-[#047857] tabular-nums tracking-tight">
            {formatMoney(metrics.incomeCents, bakery.currency)}
          </div>
          <div className="mt-1.5 text-xs text-[#047857]/80 tabular-nums">
            {metrics.incomeCount} {metrics.incomeCount === 1 ? 'sale' : 'sales'}
            <span aria-hidden="true"> · </span>
            {formatMonthLabel(selectedMonth)}
          </div>
        </div>

        <div className="bg-[#FFF1F2] border border-[#FECDD3] rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#9F1239]">Total Expenses</div>
            <div className="w-8 h-8 rounded-lg bg-[#F43F5E] text-white flex items-center justify-center shrink-0">
              <ArrowDownRight className="w-4 h-4" strokeWidth={2.2} />
            </div>
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold text-[#BE123C] tabular-nums tracking-tight">
            {formatMoney(metrics.expenseCents, bakery.currency)}
          </div>
          <div className="mt-1.5 text-xs text-[#BE123C]/80 tabular-nums">
            {metrics.expenseCount} {metrics.expenseCount === 1 ? 'cost' : 'costs'}
            {selectedMonth !== 'all' && metrics.budgetPct !== null && (
              <>
                <span aria-hidden="true"> · </span>
                {metrics.budgetPct.toFixed(0)}% of budget
              </>
            )}
          </div>
        </div>

        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#92400E]">Net Profit</div>
            <div className="w-8 h-8 rounded-lg bg-[#F59E0B] text-white flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" strokeWidth={2} />
            </div>
          </div>
          <div
            className={`mt-3 font-mono text-2xl font-semibold tabular-nums tracking-tight ${
              metrics.netCents > 0
                ? 'text-[#047857]'
                : metrics.netCents < 0
                ? 'text-[#BE123C]'
                : 'text-[#92400E]'
            }`}
          >
            {formatMoney(metrics.netCents, bakery.currency, true)}
          </div>
          <div className="mt-1.5 text-xs text-[#92400E]/85">
            {metrics.netCents > 0
              ? 'Net surplus'
              : metrics.netCents < 0
              ? 'Net deficit'
              : 'Break-even'}
          </div>
        </div>

        <div className="bg-[#EEF2FF] border border-[#C7D2FE] rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#3730A3]">Profit Margin</div>
            <div className="w-8 h-8 rounded-lg bg-[#6366F1] text-white flex items-center justify-center shrink-0">
              <Percent className="w-4 h-4" strokeWidth={2.2} />
            </div>
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold text-[#312E81] tabular-nums tracking-tight">
            {metrics.marginPct !== null ? `${metrics.marginPct.toFixed(1)}%` : '—'}
          </div>
          <div className="mt-1.5 text-xs text-[#3730A3]/80 tabular-nums">
            {metrics.ingredientsSharePct !== null
              ? `Ingredients ${metrics.ingredientsSharePct.toFixed(1)}% of sales`
              : 'No sales in period'}
          </div>
        </div>
      </div>

      {/* Main chart row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-white border border-[#F3E1D8] rounded-2xl p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-lg font-medium text-[#2D1B36]">
                Income vs. Expenses
              </h2>
              <p className="text-xs text-[#7D6B85] mt-0.5">
                {chartMode === 'monthly'
                  ? 'Last 6 months across all entries'
                  : `Daily activity (${formatMonthLabel(selectedMonth)})`}
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#FDF2F4] rounded-xl">
              <button
                type="button"
                onClick={() => setChartMode('monthly')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  chartMode === 'monthly'
                    ? 'bg-[#E11D48] text-white'
                    : 'text-[#6B5B73] hover:text-[#2D1B36]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setChartMode('daily')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  chartMode === 'daily'
                    ? 'bg-[#E11D48] text-white'
                    : 'text-[#6B5B73] hover:text-[#2D1B36]'
                }`}
              >
                Daily
              </button>
            </div>
          </div>

          <div className="w-full h-[270px] flex-1 min-h-[240px]">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={5} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3E8EE" vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#6B5B73', fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={66}
                    tick={{ fill: '#6B5B73', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                    tickFormatter={(v: number) => formatCompactMoney(v * 100, bakery.currency)}
                  />
                  <Tooltip
                    cursor={{ fill: '#FFF9F5' }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #F3E1D8',
                      borderRadius: '10px',
                      fontSize: '12px',
                      fontFamily: 'JetBrains Mono, monospace',
                    }}
                    formatter={(value: unknown, name: unknown) => [
                      formatMoney(Math.round(Number(value ?? 0) * 100), bakery.currency),
                      name === 'income' ? 'Income' : 'Expenses',
                    ]}
                  />
                  <Bar dataKey="income" name="income" fill="#10B981" radius={[5, 5, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="expense" name="expense" fill="#F43F5E" radius={[5, 5, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-[#7D6B85]">
                No entries in this period yet.
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-[#F8ECE7] flex items-center gap-6 text-xs text-[#6B5B73]">
            <div className="flex items-center gap-2">
              <span className="inline-block w-3 h-3 rounded bg-[#10B981]" aria-hidden="true" />
              <span>Income</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block w-3 h-3 rounded bg-[#F43F5E]" aria-hidden="true" />
              <span>Expenses</span>
            </div>
          </div>
        </div>

        {/* Category breakdown panel */}
        <div className="lg:col-span-4 bg-white border border-[#F3E1D8] rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-5">
            <h2 className="font-display text-lg font-medium text-[#2D1B36]">
              By category
            </h2>
            <div className="flex items-center gap-1 p-1 bg-[#FDF2F4] rounded-xl">
              <button
                type="button"
                onClick={() => setBreakdownType('expense')}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  breakdownType === 'expense'
                    ? 'bg-[#F43F5E] text-white'
                    : 'text-[#6B5B73] hover:text-[#2D1B36]'
                }`}
              >
                Costs
              </button>
              <button
                type="button"
                onClick={() => setBreakdownType('income')}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  breakdownType === 'income'
                    ? 'bg-[#10B981] text-white'
                    : 'text-[#6B5B73] hover:text-[#2D1B36]'
                }`}
              >
                Sales
              </button>
            </div>
          </div>

          {breakdownRows.length > 0 ? (
            <div className="space-y-4 flex-1">
              {breakdownRows.map((row) => (
                <div key={row.category}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="text-[#2D1B36] font-medium truncate">{row.category}</span>
                    <span className="font-mono text-xs font-medium text-[#2D1B36] tabular-nums shrink-0">
                      {formatMoney(row.cents, bakery.currency)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-3">
                    <div className="flex-1 h-2 bg-[#F8F1F3] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(row.pct, 3)}%`,
                          backgroundColor: row.color,
                        }}
                      />
                    </div>
                    <span className="font-mono text-[11px] text-[#7D6B85] tabular-nums w-10 text-right shrink-0">
                      {row.pct.toFixed(0)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <p className="text-sm text-[#7D6B85]">
                No {breakdownType === 'income' ? 'income' : 'expense'} entries in{' '}
                {formatMonthLabel(selectedMonth)}.
              </p>
              <button
                type="button"
                onClick={() => onAddEntry(breakdownType)}
                className="mt-3 text-xs font-medium text-[#E11D48] underline underline-offset-4 cursor-pointer"
              >
                Log {breakdownType === 'income' ? 'income' : 'an expense'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Recent entries ledger preview */}
      <div className="bg-white border border-[#F3E1D8] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#F8ECE7] flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-medium text-[#2D1B36]">
            Recent entries
          </h2>
          <button
            type="button"
            onClick={onOpenLedger}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#E11D48] hover:text-[#BE123C] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>View full ledger</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {recentEntries.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F8ECE7] bg-[#FFFBF8] text-xs font-medium text-[#7D6B85]">
                  <th className="py-3 pl-6 pr-4 font-medium">Entry</th>
                  <th className="py-3 px-4 font-medium whitespace-nowrap">Date</th>
                  <th className="py-3 px-4 font-medium whitespace-nowrap">Type</th>
                  <th className="py-3 px-4 font-medium text-right whitespace-nowrap">Amount</th>
                  <th className="py-3 pl-2 pr-6 font-medium text-right w-20">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FAF0EC]">
                {recentEntries.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FFF9F5] transition-colors">
                    <td className="py-3 pl-6 pr-4">
                      <div className="text-sm font-medium text-[#2D1B36]">{tx.title}</div>
                      <div className="text-xs text-[#7D6B85] mt-0.5">
                        {tx.category}
                        <span aria-hidden="true"> · </span>
                        {tx.paymentMethod}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-[#6B5B73] tabular-nums whitespace-nowrap">
                      {formatDisplayDate(tx.date)}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <span
                        className={
                          tx.type === 'income' ? 'text-[#059669] font-medium' : 'text-[#E11D48] font-medium'
                        }
                      >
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
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(tx)}
                          aria-label={`Delete ${tx.title}`}
                          className="p-1.5 rounded-md text-[#7D6B85] hover:text-[#E11D48] hover:bg-[#FFF1F2] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-10 text-center text-sm text-[#7D6B85]">
            No entries recorded for {formatMonthLabel(selectedMonth)}.
          </div>
        )}
      </div>
    </div>
  );
}
