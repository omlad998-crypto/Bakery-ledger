import { useEffect, useState, type FormEvent } from 'react';
import { CURRENCIES, VALIDATION_LIMITS } from '../lib/constants';
import { parseAmountToCents } from '../lib/format';
import type { BakeryProfile, CurrencyCode } from '../types';
import type { BakerySettingsUpdate } from '../services/bakeryService';

interface SettingsViewProps {
  bakery: BakeryProfile;
  userEmail: string | null;
  onSaveSettings: (updates: BakerySettingsUpdate) => Promise<void>;
  onLoadSampleData: () => Promise<void>;
  loadingSample: boolean;
  onSignOut: () => Promise<void>;
}

export function SettingsView({
  bakery,
  userEmail,
  onSaveSettings,
  onLoadSampleData,
  loadingSample,
  onSignOut,
}: SettingsViewProps) {
  const [name, setName] = useState(bakery.name);
  const [currency, setCurrency] = useState<CurrencyCode>(bakery.currency);
  const [budget, setBudget] = useState((bakery.monthlyExpenseBudgetCents / 100).toFixed(2));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  useEffect(() => {
    setName(bakery.name);
    setCurrency(bakery.currency);
    setBudget((bakery.monthlyExpenseBudgetCents / 100).toFixed(2));
  }, [bakery]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMessage(null);

    const trimmedName = name.trim();
    if (trimmedName.length < VALIDATION_LIMITS.bakeryNameMin) {
      setError('Bakery name is required.');
      return;
    }
    if (trimmedName.length > VALIDATION_LIMITS.bakeryNameMax) {
      setError(`Bakery name must be ${VALIDATION_LIMITS.bakeryNameMax} characters or fewer.`);
      return;
    }

    const cleanedBudget = budget.replace(/[,₹$\s]/g, '');
    let budgetCents = 0;
    if (cleanedBudget !== '' && cleanedBudget !== '0' && cleanedBudget !== '0.00') {
      const parsed = parseAmountToCents(cleanedBudget);
      if (parsed === null || parsed > VALIDATION_LIMITS.budgetCentsMax) {
        setError('Enter a valid monthly budget amount (0 or higher).');
        return;
      }
      budgetCents = parsed;
    }

    setSaving(true);
    try {
      await onSaveSettings({
        name: trimmedName,
        currency,
        monthlyExpenseBudgetCents: budgetCents,
      });
      setSavedMessage('Settings saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6 animate-surface-enter">
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="bg-white border border-[#F3E1D8] rounded-2xl p-6 space-y-5"
      >
        <div>
          <h2 className="font-display text-xl font-medium text-[#2D1B36]">
            Bakery profile
          </h2>
          <p className="text-xs text-[#7D6B85] mt-1">
            Configure your shop name, display currency (default Indian Rupee ₹), and monthly expense budget target.
          </p>
        </div>

        <div>
          <label
            htmlFor="bakery-name"
            className="block text-sm font-medium text-[#2D1B36] mb-1.5"
          >
            Bakery name
          </label>
          <input
            id="bakery-name"
            type="text"
            required
            maxLength={VALIDATION_LIMITS.bakeryNameMax}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-[#E7D3CA] rounded-xl text-[#2D1B36] focus:border-[#E11D48] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="bakery-currency"
              className="block text-sm font-medium text-[#2D1B36] mb-1.5"
            >
              Currency
            </label>
            <select
              id="bakery-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#E7D3CA] rounded-xl text-[#2D1B36] focus:border-[#E11D48] focus:outline-none"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="bakery-budget"
              className="block text-sm font-medium text-[#2D1B36] mb-1.5"
            >
              Monthly expense budget
            </label>
            <input
              id="bakery-budget"
              type="text"
              inputMode="decimal"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="150000.00"
              className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-[#E7D3CA] rounded-xl text-[#2D1B36] focus:border-[#E11D48] focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <p className="text-sm text-[#BE123C]" role="alert">
            {error}
          </p>
        )}
        {savedMessage && (
          <p className="text-sm text-[#047857] font-medium" role="status">
            {savedMessage}
          </p>
        )}

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="min-h-[40px] px-5 py-2 text-sm font-medium text-white bg-[#E11D48] rounded-xl hover:bg-[#BE123C] disabled:opacity-60 cursor-pointer whitespace-nowrap shadow-sm"
          >
            {saving ? 'Saving…' : 'Save settings'}
          </button>
        </div>
      </form>

      {!bakery.sampleLoaded && (
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-[#92400E]">Sample bakery entries</h3>
            <p className="text-xs text-[#92400E]/80 mt-1">
              Populate 10 realistic sales and supply entries in rupees once to explore reports and charts.
            </p>
          </div>
          <button
            type="button"
            disabled={loadingSample}
            onClick={() => void onLoadSampleData()}
            className="min-h-[40px] px-4 py-2 text-sm font-medium text-[#92400E] bg-white border border-[#FCD34D] rounded-xl hover:bg-[#FEF3C7] disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
          >
            {loadingSample ? 'Loading…' : 'Load sample entries'}
          </button>
        </div>
      )}

      <div className="bg-white border border-[#F3E1D8] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-[#2D1B36]">Account</h3>
          <p className="text-xs text-[#7D6B85] mt-1">
            Signed in as {userEmail || 'Google user'}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onSignOut()}
          className="min-h-[40px] px-4 py-2 text-sm font-medium text-[#6B5B73] bg-white border border-[#E7D3CA] rounded-xl hover:text-[#2D1B36] hover:bg-[#FFF9F5] cursor-pointer whitespace-nowrap shrink-0"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
