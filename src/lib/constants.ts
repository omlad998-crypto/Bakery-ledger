import type {
  CurrencyCode,
  ExpenseCategory,
  IncomeCategory,
  PaymentMethod,
  TransactionCategory,
  TransactionType,
} from '../types';

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const VALIDATION_LIMITS = {
  idMaxLength: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  bakeryNameMin: 1,
  bakeryNameMax: 80,
  budgetCentsMin: 0,
  budgetCentsMax: 1000000000,
  titleMin: 1,
  titleMax: 120,
  amountCentsMin: 1,
  amountCentsMax: 100000000,
  datePattern: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  notesMax: 400,
} as const;

export const CURRENCIES: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: 'INR', label: 'Indian Rupee (₹)', symbol: '₹' },
  { code: 'USD', label: 'US Dollar ($)', symbol: '$' },
  { code: 'EUR', label: 'Euro (€)', symbol: '€' },
  { code: 'GBP', label: 'British Pound (£)', symbol: '£' },
  { code: 'CAD', label: 'Canadian Dollar (CA$)', symbol: 'CA$' },
  { code: 'AUD', label: 'Australian Dollar (A$)', symbol: 'A$' },
];

export const INCOME_CATEGORIES: IncomeCategory[] = [
  'Retail Sales',
  'Wholesale',
  'Custom Cakes',
  'Coffee & Drinks',
  'Catering',
];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Ingredients',
  'Payroll',
  'Rent & Utilities',
  'Packaging',
  'Equipment',
  'Marketing',
  'Other',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Card',
  'Cash',
  'Bank Transfer',
  'Check',
];

export const DEFAULT_BAKERY_NAME = 'Hearth & Flour';
export const DEFAULT_CURRENCY: CurrencyCode = 'INR';
export const DEFAULT_MONTHLY_BUDGET_CENTS = 15000000; // ₹1,50,000.00

export function getCategoriesForType(type: TransactionType): TransactionCategory[] {
  return type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

export const BAKERY_HERO_IMAGE = '/src/assets/images/bakery_hero_interior_1798525172670.jpg';
export const BAKERY_FLATLAY_IMAGE = '/src/assets/images/bakery_pastry_flatlay_1798525171293.jpg';

export interface SampleEntrySeed {
  type: TransactionType;
  title: string;
  category: TransactionCategory;
  amountCents: number;
  dayOffset: number;
  paymentMethod: PaymentMethod;
  notes: string;
}

// 10 realistic starter entries in paise (₹) loaded ONLY upon explicit user button click (guarded by sampleLoaded sentinel)
export const STARTER_SAMPLE_ENTRIES: SampleEntrySeed[] = [
  {
    type: 'income',
    title: 'Weekend Counter & Pastry Sales',
    category: 'Retail Sales',
    amountCents: 4825000,
    dayOffset: -1,
    paymentMethod: 'Card',
    notes: 'Saturday & Sunday sourdough loaves, croissants, and danishes.',
  },
  {
    type: 'income',
    title: 'Third Wave Cafe Wholesale',
    category: 'Wholesale',
    amountCents: 2640000,
    dayOffset: -3,
    paymentMethod: 'Bank Transfer',
    notes: 'Weekly standing order — 120 brioche buns, 45 country boules.',
  },
  {
    type: 'income',
    title: 'Espresso & Morning Drinks',
    category: 'Coffee & Drinks',
    amountCents: 1384000,
    dayOffset: -4,
    paymentMethod: 'Card',
    notes: 'Mid-week beverage register settlement.',
  },
  {
    type: 'income',
    title: 'Three-Tier Wedding Cake Deposit',
    category: 'Custom Cakes',
    amountCents: 2200000,
    dayOffset: -7,
    paymentMethod: 'Bank Transfer',
    notes: 'Cardamom pistachio sponge with vanilla buttercream.',
  },
  {
    type: 'income',
    title: 'Office Morning Breakfast Box',
    category: 'Catering',
    amountCents: 1450000,
    dayOffset: -11,
    paymentMethod: 'Card',
    notes: '60 assorted viennoiserie and filter coffee flasks.',
  },
  {
    type: 'expense',
    title: 'Organic Bread Flour & Maida (20 bags)',
    category: 'Ingredients',
    amountCents: 1680000,
    dayOffset: -2,
    paymentMethod: 'Bank Transfer',
    notes: 'Stone-milled wheat supplier invoice #4821.',
  },
  {
    type: 'expense',
    title: 'Baker & Front Desk Staff Payroll',
    category: 'Payroll',
    amountCents: 4200000,
    dayOffset: -5,
    paymentMethod: 'Bank Transfer',
    notes: 'Two morning bakers and part-time counter staff.',
  },
  {
    type: 'expense',
    title: 'Cultured Butter & Farm Eggs',
    category: 'Ingredients',
    amountCents: 942000,
    dayOffset: -6,
    paymentMethod: 'Card',
    notes: 'Unsalted butter sheets for croissant lamination.',
  },
  {
    type: 'expense',
    title: 'Shop Lease & Deck Oven Electricity',
    category: 'Rent & Utilities',
    amountCents: 2850000,
    dayOffset: -10,
    paymentMethod: 'Bank Transfer',
    notes: 'Monthly storefront rent plus electric and commercial gas.',
  },
  {
    type: 'expense',
    title: 'Kraft Pastry Boxes & Loaf Bags',
    category: 'Packaging',
    amountCents: 465000,
    dayOffset: -13,
    paymentMethod: 'Card',
    notes: 'Restock of 1,000 windowed cake boxes and butter paper sheets.',
  },
];

// Vibrant sunlit patisserie chart colors
export const CATEGORY_COLORS: Record<TransactionCategory, string> = {
  'Retail Sales': '#10B981',
  Wholesale: '#0D9488',
  'Custom Cakes': '#EC4899',
  'Coffee & Drinks': '#F59E0B',
  Catering: '#6366F1',
  Ingredients: '#F43F5E',
  Payroll: '#8B5CF6',
  'Rent & Utilities': '#EA580C',
  Packaging: '#EAB308',
  Equipment: '#0EA5E9',
  Marketing: '#DB2777',
  Other: '#94A3B8',
};
