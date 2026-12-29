import type { BakeryTransaction, CurrencyCode } from '../types';

export function formatMoney(cents: number, currency: CurrencyCode = 'INR', showSign = false): string {
  const value = cents / 100;
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  const formatted = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));

  if (showSign && cents !== 0) {
    return cents > 0 ? `+${formatted}` : `−${formatted}`;
  }
  return cents < 0 ? `−${formatted}` : formatted;
}

export function formatCompactMoney(cents: number, currency: CurrencyCode = 'INR'): string {
  const value = cents / 100;
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    notation: Math.abs(value) >= 10000 ? 'compact' : 'standard',
    maximumFractionDigits: Math.abs(value) >= 10000 ? 1 : 0,
  }).format(value);
}

export function formatDisplayDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatMonthLabel(monthKey: string): string {
  if (monthKey === 'all') return 'All months';
  const [year, month] = monthKey.split('-').map(Number);
  if (!year || !month) return monthKey;
  const date = new Date(Date.UTC(year, month - 1, 1));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDateWithOffset(dayOffset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function getRecentMonthKeys(count = 6): string[] {
  const keys: string[] = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    keys.push(`${y}-${m}`);
  }
  return keys;
}

export function parseAmountToCents(raw: string): number | null {
  const cleaned = raw.replace(/[,$\s]/g, '');
  if (!cleaned || !/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }
  const value = Math.round(Number(cleaned) * 100);
  if (!Number.isFinite(value) || value < 1) {
    return null;
  }
  return value;
}

export function escapeCsvCell(value: string | number): string {
  const str = String(value);
  // Mitigate spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportTransactionsCsv(
  transactions: BakeryTransaction[],
  currency: CurrencyCode,
  filename = 'bakery-ledger.csv'
): void {
  const headers = [
    'Date',
    'Type',
    'Title',
    'Category',
    'Payment Method',
    `Amount (${currency})`,
    'Notes',
  ];

  const rows = transactions.map((tx) => {
    const signedAmount = (tx.type === 'expense' ? -tx.amountCents : tx.amountCents) / 100;
    return [
      escapeCsvCell(tx.date),
      escapeCsvCell(tx.type === 'income' ? 'Income' : 'Expense'),
      escapeCsvCell(tx.title),
      escapeCsvCell(tx.category),
      escapeCsvCell(tx.paymentMethod),
      escapeCsvCell(signedAmount.toFixed(2)),
      escapeCsvCell(tx.notes),
    ].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
