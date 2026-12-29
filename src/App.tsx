import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Menu, Plus } from 'lucide-react';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LedgerView } from './components/LedgerView';
import { OverviewView } from './components/OverviewView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { SignInScreen } from './components/SignInScreen';
import { TransactionModal } from './components/TransactionModal';
import { auth, isQuotaExceededError, signInWithGoogle, signOutUser } from './lib/firebase';
import { formatMonthLabel, getMonthKey, getRecentMonthKeys, getTodayIso } from './lib/format';
import {
  createTransaction,
  deleteTransaction,
  ensureBakeryProfile,
  fetchTransactions,
  loadSampleEntriesOnce,
  updateBakerySettings,
  updateTransaction,
  type BakerySettingsUpdate,
  type TransactionInputPayload,
} from './services/bakeryService';
import type { AppView, BakeryProfile, BakeryTransaction, TransactionType } from './types';

const VIEW_TITLES: Record<AppView, string> = {
  overview: 'Overview',
  ledger: 'Ledger',
  reports: 'Reports',
  settings: 'Settings',
};

function BakeryApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [bakery, setBakery] = useState<BakeryProfile | null>(null);
  const [transactions, setTransactions] = useState<BakeryTransaction[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<AppView>('overview');
  const [selectedMonth, setSelectedMonth] = useState<string>(getMonthKey(getTodayIso()));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialType, setModalInitialType] = useState<TransactionType>('income');
  const [editingTx, setEditingTx] = useState<BakeryTransaction | null>(null);

  const [deletingTx, setDeletingTx] = useState<BakeryTransaction | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setBakery(null);
        setTransactions([]);
        setDataError(null);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid) return;
    let cancelled = false;

    const loadWorkspace = async () => {
      setLoadingData(true);
      setDataError(null);
      try {
        const profile = await ensureBakeryProfile(uid);
        const rows = await fetchTransactions(uid);
        if (!cancelled) {
          setBakery(profile);
          setTransactions(rows);
        }
      } catch (err) {
        if (!cancelled) {
          setDataError(
            isQuotaExceededError(err)
              ? 'The daily Firestore free-tier quota has been reached. It resets at midnight Pacific.'
              : err instanceof Error
              ? err.message
              : 'Unable to load bakery data.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingData(false);
        }
      }
    };

    void loadWorkspace();
    return () => {
      cancelled = true;
    };
  }, [authReady, uid]);

  const monthOptions = useMemo(() => {
    const set = new Set<string>(getRecentMonthKeys(6));
    set.add(getMonthKey(getTodayIso()));
    for (const tx of transactions) {
      set.add(getMonthKey(tx.date));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    if (selectedMonth === 'all') return transactions;
    return transactions.filter((tx) => getMonthKey(tx.date) === selectedMonth);
  }, [transactions, selectedMonth]);

  const handleSignIn = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        setAuthError(null);
      } else {
        setAuthError('Sign-in was interrupted. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOutUser();
  }, []);

  const openAddModal = useCallback((type: TransactionType = 'income') => {
    setEditingTx(null);
    setModalInitialType(type);
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((tx: BakeryTransaction) => {
    setEditingTx(tx);
    setModalInitialType(tx.type);
    setModalOpen(true);
  }, []);

  const handleSaveTransaction = useCallback(
    async (payload: TransactionInputPayload, editingId?: string) => {
      if (!uid) return;
      if (editingId) {
        await updateTransaction(uid, editingId, payload);
        setTransactions((prev) =>
          prev
            .map((tx) =>
              tx.id === editingId
                ? {
                    ...tx,
                    ...payload,
                  }
                : tx
            )
            .sort((a, b) => b.date.localeCompare(a.date))
        );
      } else {
        const created = await createTransaction(uid, payload);
        setTransactions((prev) =>
          [created, ...prev].sort((a, b) => b.date.localeCompare(a.date))
        );
        const createdMonth = getMonthKey(created.date);
        if (selectedMonth !== 'all' && selectedMonth !== createdMonth) {
          setSelectedMonth(createdMonth);
        }
      }
    },
    [uid, selectedMonth]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!uid || !deletingTx) return;
    setDeleting(true);
    try {
      await deleteTransaction(uid, deletingTx.id);
      setTransactions((prev) => prev.filter((tx) => tx.id !== deletingTx.id));
      setDeletingTx(null);
    } finally {
      setDeleting(false);
    }
  }, [uid, deletingTx]);

  const handleSaveSettings = useCallback(
    async (updates: BakerySettingsUpdate) => {
      if (!uid) return;
      const saved = await updateBakerySettings(uid, updates);
      setBakery((prev) => (prev ? { ...prev, ...saved } : prev));
    },
    [uid]
  );

  const handleLoadSampleData = useCallback(async () => {
    if (!uid || !bakery || bakery.sampleLoaded) return;
    setLoadingSample(true);
    try {
      const seeded = await loadSampleEntriesOnce(uid);
      setBakery((prev) => (prev ? { ...prev, sampleLoaded: true } : prev));
      setTransactions((prev) =>
        [...seeded, ...prev].sort((a, b) => b.date.localeCompare(a.date))
      );
      setSelectedMonth(getMonthKey(getTodayIso()));
    } finally {
      setLoadingSample(false);
    }
  }, [uid, bakery]);

  // Initial auth readiness splash
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FFF9F5] flex items-center justify-center">
        <div className="font-display text-xl text-[#2D1B36]">Hearth &amp; Flour</div>
      </div>
    );
  }

  if (!user) {
    return (
      <SignInScreen
        onSignIn={handleSignIn}
        signingIn={signingIn}
        error={authError}
      />
    );
  }

  const showPeriodSelector = activeView !== 'settings';

  return (
    <div className="min-h-screen bg-[#FFF9F5] flex">
      <Sidebar
        bakeryName={bakery?.name ?? 'Hearth & Flour'}
        userName={user.displayName}
        userEmail={user.email}
        activeView={activeView}
        onSelectView={setActiveView}
        onSignOut={handleSignOut}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean single-row top bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-sm border-b border-[#F3E1D8] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-xl text-[#6B5B73] hover:bg-[#FDF2F4] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-xl sm:text-2xl font-medium text-[#2D1B36] tracking-tight truncate whitespace-nowrap">
              {VIEW_TITLES[activeView]}
            </h1>
            {showPeriodSelector && (
              <span className="hidden sm:inline text-sm text-[#7D6B85] whitespace-nowrap">
                <span aria-hidden="true">· </span>
                {formatMonthLabel(selectedMonth)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {showPeriodSelector && (
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                aria-label="Filter period"
                className="min-h-[38px] px-3 py-1.5 text-xs sm:text-sm bg-[#FFF9F5] border border-[#E7D3CA] rounded-xl text-[#2D1B36] focus:border-[#E11D48] focus:outline-none cursor-pointer"
              >
                <option value="all">All months</option>
                {monthOptions.map((key) => (
                  <option key={key} value={key}>
                    {formatMonthLabel(key)}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              disabled={!bakery}
              onClick={() => openAddModal('income')}
              className="min-h-[38px] px-3.5 sm:px-4 py-1.5 inline-flex items-center gap-1.5 rounded-xl bg-[#E11D48] text-white text-xs sm:text-sm font-medium hover:bg-[#BE123C] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Add entry</span>
            </button>
          </div>
        </header>

        {/* Main workspace viewport */}
        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {bakery && bakery.currency !== 'INR' && activeView !== 'settings' && (
            <div className="mb-5 bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl px-5 py-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#92400E]">
                Display currency is currently <span className="font-mono font-semibold">{bakery.currency}</span>. Switch your bakery ledger to Indian Rupees (₹)?
              </p>
              <button
                type="button"
                onClick={() =>
                  void handleSaveSettings({
                    name: bakery.name,
                    currency: 'INR',
                    monthlyExpenseBudgetCents: bakery.monthlyExpenseBudgetCents,
                  })
                }
                className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#F59E0B] text-white text-xs font-semibold hover:bg-[#D97706] cursor-pointer whitespace-nowrap shrink-0"
              >
                Switch to ₹ INR
              </button>
            </div>
          )}

          {dataError ? (
            <div className="bg-white border border-[#FECDD3] rounded-2xl p-6 text-sm text-[#BE123C]">
              {dataError}
            </div>
          ) : loadingData || !bakery ? (
            <div className="space-y-6" aria-busy="true" aria-label="Loading bakery ledger">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="h-[116px] bg-[#ECFDF5] border border-[#A7F3D0] rounded-2xl animate-pulse" />
                <div className="h-[116px] bg-[#FFF1F2] border border-[#FECDD3] rounded-2xl animate-pulse" />
                <div className="h-[116px] bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl animate-pulse" />
                <div className="h-[116px] bg-[#EEF2FF] border border-[#C7D2FE] rounded-2xl animate-pulse" />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 h-[360px] bg-white border border-[#F3E1D8] rounded-2xl animate-pulse" />
                <div className="lg:col-span-4 h-[360px] bg-white border border-[#F3E1D8] rounded-2xl animate-pulse" />
              </div>
            </div>
          ) : (
            <>
              {activeView === 'overview' && (
                <OverviewView
                  bakery={bakery}
                  allTransactions={transactions}
                  filteredTransactions={filteredTransactions}
                  selectedMonth={selectedMonth}
                  onAddEntry={openAddModal}
                  onEditEntry={openEditModal}
                  onDeleteEntry={setDeletingTx}
                  onOpenLedger={() => setActiveView('ledger')}
                  onLoadSampleData={handleLoadSampleData}
                  loadingSample={loadingSample}
                />
              )}

              {activeView === 'ledger' && (
                <LedgerView
                  bakery={bakery}
                  transactions={filteredTransactions}
                  selectedMonth={selectedMonth}
                  onAddEntry={openAddModal}
                  onEditEntry={openEditModal}
                  onDeleteEntry={setDeletingTx}
                />
              )}

              {activeView === 'reports' && (
                <ReportsView
                  bakery={bakery}
                  allTransactions={transactions}
                  filteredTransactions={filteredTransactions}
                  selectedMonth={selectedMonth}
                />
              )}

              {activeView === 'settings' && (
                <SettingsView
                  bakery={bakery}
                  userEmail={user.email}
                  onSaveSettings={handleSaveSettings}
                  onLoadSampleData={handleLoadSampleData}
                  loadingSample={loadingSample}
                  onSignOut={handleSignOut}
                />
              )}
            </>
          )}
        </main>
      </div>

      <TransactionModal
        open={modalOpen}
        currency={bakery?.currency ?? 'INR'}
        initialType={modalInitialType}
        editingTransaction={editingTx}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveTransaction}
      />

      <ConfirmDeleteModal
        transaction={deletingTx}
        currency={bakery?.currency ?? 'INR'}
        deleting={deleting}
        onCancel={() => setDeletingTx(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BakeryApp />
    </ErrorBoundary>
  );
}
