import type { Timestamp } from 'firebase/firestore';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD';

export type TransactionType = 'income' | 'expense';

export type IncomeCategory =
  | 'Retail Sales'
  | 'Wholesale'
  | 'Custom Cakes'
  | 'Coffee & Drinks'
  | 'Catering';

export type ExpenseCategory =
  | 'Ingredients'
  | 'Payroll'
  | 'Rent & Utilities'
  | 'Packaging'
  | 'Equipment'
  | 'Marketing'
  | 'Other';

export type TransactionCategory = IncomeCategory | ExpenseCategory;

export type PaymentMethod = 'Card' | 'Cash' | 'Bank Transfer' | 'Check';

export interface BakeryProfile {
  ownerId: string;
  name: string;
  currency: CurrencyCode;
  monthlyExpenseBudgetCents: number;
  sampleLoaded: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface BakeryTransaction {
  id: string;
  ownerId: string;
  type: TransactionType;
  title: string;
  category: TransactionCategory;
  amountCents: number;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  notes: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface TransactionFormValues {
  type: TransactionType;
  title: string;
  category: TransactionCategory;
  amount: string; // decimal string from input
  date: string;
  paymentMethod: PaymentMethod;
  notes: string;
}

export type AppView = 'overview' | 'ledger' | 'reports' | 'settings';
