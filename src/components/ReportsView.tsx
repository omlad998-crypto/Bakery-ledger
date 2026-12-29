import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_METHODS } from '../lib/constants';
import {
  exportTransactionsCsv,
  formatCompactMoney,
  formatMoney,
  formatMonthLabel,
  getMonthKey,
  getRecentMonthKeys,
} from '../lib/format';
import type { BakeryProfile, BakeryTransaction } from '../types';

interface ReportsViewProps {
  bakery: BakeryProfile;
  allTransactions: BakeryTransaction[];
  filteredTransactions: BakeryTransaction[];
  selectedMonth: string;
}

export function ReportsView({
  bakery,
  allTransactions,
  filteredTransactions,
  selectedMonth,
}: ReportsViewProps) {
  const statement = useMemo(() => {
    const incomeMap = new Map<string, number>();
    const expenseMap = new Map<string, number>();
    const paymentMap = new Map<string, { income: number; expense: number }>();

    let totalIncome = 0;
    let totalExpense = 0;

    for (const tx of filteredTransactions) {
      if (tx.type === 'income') {
        incomeMap.set(tx.category, (incomeMap.get(tx.category) ?? 0) + tx.amountCents);
        totalIncome += tx.amountCents;
      } else {
        expenseMap.set(tx.category, (expenseMap.get(tx.category) ?? 0) + tx.amountCents);
        totalExpense += tx.amountCents;
      }

      const pay = paymentMap.get(tx.paymentMethod) ?? { income: 0, expense: 0 };
      if (tx.type === 'income') pay.income += tx.amountCents;
      else pay.expense += tx.amountCents;
      paymentMap.set(tx.paymentMethod, pay);
    }

    const revenueRows = INCOME_CATEGORIES.map((category) => ({
      category,
      cents: incomeMap.get(category) ?? 0,
    })).filter((r) => r.cents > 0);

    const expenseRows = EXPENSE_CATEGORIES.map((category) => ({
      category,
      cents: expenseMap.get(category) ?? 0,
    })).filter((r) => r.cents > 0);

    const paymentRows = PAYMENT_METHODS.map((method) => {
      const p = paymentMap.get(method) ?? { income: 0, expense: 0 };
      return {
        method,
        income: p.income,
        expense: p.expense,
        totalVolume: p.income + p.expense,
      };
    }).filter((r) => r.totalVolume > 0);

    return {
      revenueRows,
      expenseRows,
      paymentRows,
      totalIncome,
      totalExpense,
      netIncome: totalIncome - totalExpense,
    };
  }, [filteredTransactions]);

  const netTrend = useMemo(() => {
    const monthKeys = getRecentMonthKeys(6);
    const map = new Map<string, number>();
    for (const k of monthKeys) map.set(k, 0);

    for (const tx of allTransactions) {
      const k = getMonthKey(tx.date);
      if (!map.has(k)) continue;
      const delta = tx.type === 'income' ? tx.amountCents : -tx.amountCents;
      map.set(k, (map.get(k) ?? 0) + delta);
    }

    return monthKeys.map((k) => {
      const [y, m] = k.split('-').map(Number);
      const label = new Intl.DateTimeFormat('en-US', {
        month: 'short',
        timeZone: 'UTC',
      }).format(new Date(Date.UTC(y, m - 1, 1)));
      return {
        label,
        net: (map.get(k) ?? 0) / 100,
      };
    });
  }, [allTransactions]);

  const budgetRemaining = bakery.monthlyExpenseBudgetCents - statement.totalExpense;
  const budgetRatio =
    bakery.monthlyExpenseBudgetCents > 0
      ? Math.min((statement.totalExpense / bakery.monthlyExpenseBudgetCents) * 100, 100)
      : 0;
  const overBudget = statement.totalExpense > bakery.monthlyExpenseBudgetCents;

  return (
    <div className="space-y-6 animate-surface-enter">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Profit & Loss Statement */}
        <div className="lg:col-span-7 bg-white border border-[#F3E1D8] rounded-2xl overflow-hidden">
          <div className="px-6 py-5 border-b border-[#F8ECE7] bg-gradient-to-r from-[#FFF9F5] to-[#FDF2F4] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-medium text-[#2D1B36]">
                Profit &amp; Loss Statement
              </h2>
              <p className="text-xs text-[#7D6B85] mt-0.5">
                {bakery.name}
                <span aria-hidden="true"> · </span>
                {formatMonthLabel(selectedMonth)}
              </p>
            </div>
            <button
              type="button"
              disabled={filteredTransactions.length === 0}
              onClick={() =>
                exportTransactionsCsv(
                  filteredTransactions,
                  bakery.currency,
                  `${bakery.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-pnl-${selectedMonth}.csv`
                )
              }
              className="min-h-[38px] px-3.5 py-1.5 inline-flex items-center gap-2 text-xs font-medium text-[#92400E] bg-[#FFFBEB] border border-[#FCD34D] rounded-xl hover:bg-[#FEF3C7] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="p-6 space-y-6">
            <div>
              <div className="text-xs font-semibold text-[#047857] pb-2 border-b border-[#A7F3D0]">
                Revenue
              </div>
              {statement.revenueRows.length > 0 ? (
                <div className="divide-y divide-[#FAF0EC]">
                  {statement.revenueRows.map((row) => (
                    <div key={row.category} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                      <span className="text-[#2D1B36]">{row.category}</span>
                      <div className="flex items-center gap-5 font-mono tabular-nums">
                        <span className="text-xs text-[#7D6B85] w-12 text-right">
                          {statement.totalIncome > 0
                            ? `${((row.cents / statement.totalIncome) * 100).toFixed(0)}%`
                            : '—'}
                        </span>
                        <span className="text-[#2D1B36] w-32 text-right">
                          {formatMoney(row.cents, bakery.currency)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-3 text-sm text-[#7D6B85]">No revenue recorded in this period.</p>
              )}
              <div className="pt-3 mt-1 border-t border-[#A7F3D0] flex items-center justify-between text-sm font-semibold">
                <span className="text-[#065F46]">Total Revenue</span>
                <span className="font-mono tabular-nums text-[#047857]">
                  {formatMoney(statement.totalIncome, bakery.currency)}
                </span>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-[#BE123C] pb-2 border-b border-[#FECDD3]">
                Operating Expenses
              </div>
              {statement.expenseRows.length > 0 ? (
                <div className="divide-y divide-[#FAF0EC]">
                  {statement.expenseRows.map((row) => (
                    <div key={row.category} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                      <span className="text-[#2D1B36]">{row.category}</span>
                      <div className="flex items-center gap-5 font-mono tabular-nums">
                        <span className="text-xs text-[#7D6B85] w-12 text-right">
                          {statement.totalIncome > 0
                            ? `${((row.cents / statement.totalIncome) * 100).toFixed(0)}%`
                            : '—'}
                        </span>
                        <span className="text-[#2D1B36] w-32 text-right">
                          {formatMoney(row.cents, bakery.currency)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-3 text-sm text-[#7D6B85]">No expenses recorded in this period.</p>
              )}
              <div className="pt-3 mt-1 border-t border-[#FECDD3] flex items-center justify-between text-sm font-semibold">
                <span className="text-[#9F1239]">Total Expenses</span>
                <span className="font-mono tabular-nums text-[#BE123C]">
                  {formatMoney(statement.totalExpense, bakery.currency)}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] flex items-baseline justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[#2D1B36]">Net Operating Income</div>
                <div className="text-xs text-[#92400E] mt-0.5 tabular-nums">
                  {statement.totalIncome > 0
                    ? `${((statement.netIncome / statement.totalIncome) * 100).toFixed(1)}% margin`
                    : 'No revenue yet'}
                </div>
              </div>
              <div
                className={`font-mono text-2xl font-semibold tabular-nums ${
                  statement.netIncome > 0
                    ? 'text-[#047857]'
                    : statement.netIncome < 0
                    ? 'text-[#BE123C]'
                    : 'text-[#2D1B36]'
                }`}
              >
                {formatMoney(statement.netIncome, bakery.currency, true)}
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Budget + Net Trend + Payment Mix */}
        <div className="lg:col-span-5 space-y-6">
          {selectedMonth !== 'all' && bakery.monthlyExpenseBudgetCents > 0 && (
            <div className="bg-white border border-[#F3E1D8] rounded-2xl p-6">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-lg font-medium text-[#2D1B36]">
                  Monthly expense budget
                </h3>
                <span
                  className={`text-xs font-semibold ${
                    overBudget ? 'text-[#E11D48]' : 'text-[#059669]'
                  }`}
                >
                  {overBudget ? 'Over budget' : 'Within budget'}
                </span>
              </div>
              <div className="mt-4 flex items-baseline justify-between text-sm font-mono tabular-nums">
                <span className="font-semibold text-[#2D1B36]">
                  {formatMoney(statement.totalExpense, bakery.currency)}
                </span>
                <span className="text-[#7D6B85]">
                  of {formatMoney(bakery.monthlyExpenseBudgetCents, bakery.currency)}
                </span>
              </div>
              <div className="mt-2.5 h-2.5 bg-[#F8F1F3] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${budgetRatio}%`,
                    backgroundColor: overBudget ? '#F43F5E' : '#F59E0B',
                  }}
                />
              </div>
              <p className="mt-2.5 text-xs text-[#7D6B85] tabular-nums">
                {overBudget
                  ? `${formatMoney(Math.abs(budgetRemaining), bakery.currency)} above monthly target`
                  : `${formatMoney(budgetRemaining, bakery.currency)} remaining for ${formatMonthLabel(selectedMonth)}`}
              </p>
            </div>
          )}

          {/* 6-month Net Profit Trend */}
          <div className="bg-white border border-[#F3E1D8] rounded-2xl p-6">
            <h3 className="font-display text-lg font-medium text-[#2D1B36]">
              Net cash flow trend
            </h3>
            <p className="text-xs text-[#7D6B85] mt-0.5 mb-4">
              Monthly net surplus or deficit (last 6 months)
            </p>
            <div className="h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={netTrend} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="netFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366F1" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#6366F1" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3E8EE" vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#6B5B73', fontSize: 11 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={64}
                    tick={{ fill: '#6B5B73', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                    tickFormatter={(v: number) => formatCompactMoney(v * 100, bakery.currency)}
                  />
                  <ReferenceLine y={0} stroke="#CBD5E1" strokeDasharray="2 2" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #C7D2FE',
                      borderRadius: '10px',
                      fontSize: '12px',
                      fontFamily: 'JetBrains Mono, monospace',
                    }}
                    formatter={(val: unknown) => [
                      formatMoney(Math.round(Number(val ?? 0) * 100), bakery.currency, true),
                      'Net profit',
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="net"
                    stroke="#6366F1"
                    strokeWidth={2.5}
                    fill="url(#netFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-[#F3E1D8] rounded-2xl p-6">
            <h3 className="font-display text-lg font-medium text-[#2D1B36] mb-4">
              Payment methods
            </h3>
            {statement.paymentRows.length > 0 ? (
              <div className="divide-y divide-[#FAF0EC]">
                {statement.paymentRows.map((row) => (
                  <div key={row.method} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                    <span className="text-[#2D1B36] font-medium">{row.method}</span>
                    <div className="text-right font-mono text-xs tabular-nums space-x-3">
                      {row.income > 0 && (
                        <span className="text-[#047857]">
                          +{formatMoney(row.income, bakery.currency)}
                        </span>
                      )}
                      {row.expense > 0 && (
                        <span className="text-[#BE123C]">
                          −{formatMoney(row.expense, bakery.currency)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#7D6B85]">No payment records in this period.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
