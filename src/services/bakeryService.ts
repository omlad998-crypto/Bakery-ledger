import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_BAKERY_NAME,
  DEFAULT_CURRENCY,
  DEFAULT_MONTHLY_BUDGET_CENTS,
  STARTER_SAMPLE_ENTRIES,
  VALIDATION_LIMITS,
} from '../lib/constants';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { getDateWithOffset } from '../lib/format';
import type {
  BakeryProfile,
  BakeryTransaction,
  CurrencyCode,
  PaymentMethod,
  TransactionCategory,
  TransactionType,
} from '../types';

export interface TransactionInputPayload {
  type: TransactionType;
  title: string;
  category: TransactionCategory;
  amountCents: number;
  date: string;
  paymentMethod: PaymentMethod;
  notes: string;
}

export interface BakerySettingsUpdate {
  name: string;
  currency: CurrencyCode;
  monthlyExpenseBudgetCents: number;
}

function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export async function ensureBakeryProfile(ownerId: string): Promise<BakeryProfile> {
  const path = `bakeries/${ownerId}`;
  const bakeryRef = doc(db, 'bakeries', ownerId);

  try {
    const snapshot = await getDoc(bakeryRef);
    if (snapshot.exists()) {
      return snapshot.data() as BakeryProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const initialData = {
    ownerId,
    name: DEFAULT_BAKERY_NAME,
    currency: DEFAULT_CURRENCY,
    monthlyExpenseBudgetCents: DEFAULT_MONTHLY_BUDGET_CENTS,
    sampleLoaded: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(bakeryRef, initialData);
    return {
      ownerId,
      name: initialData.name,
      currency: initialData.currency,
      monthlyExpenseBudgetCents: initialData.monthlyExpenseBudgetCents,
      sampleLoaded: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBakerySettings(
  ownerId: string,
  updates: BakerySettingsUpdate
): Promise<BakerySettingsUpdate> {
  const cleanName = sanitizeText(updates.name, VALIDATION_LIMITS.bakeryNameMax);
  const cleanBudget = Math.min(
    Math.max(Math.round(updates.monthlyExpenseBudgetCents), VALIDATION_LIMITS.budgetCentsMin),
    VALIDATION_LIMITS.budgetCentsMax
  );

  const path = `bakeries/${ownerId}`;
  const bakeryRef = doc(db, 'bakeries', ownerId);

  try {
    await updateDoc(bakeryRef, {
      name: cleanName,
      currency: updates.currency,
      monthlyExpenseBudgetCents: cleanBudget,
      updatedAt: serverTimestamp(),
    });
    return {
      name: cleanName,
      currency: updates.currency,
      monthlyExpenseBudgetCents: cleanBudget,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchTransactions(ownerId: string): Promise<BakeryTransaction[]> {
  const path = `bakeries/${ownerId}/transactions`;
  try {
    const q = query(
      collection(db, 'bakeries', ownerId, 'transactions'),
      where('ownerId', '==', ownerId),
      limit(200)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<BakeryTransaction, 'id'>),
      }))
      .sort((a, b) => b.date.localeCompare(a.date));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createTransaction(
  ownerId: string,
  payload: TransactionInputPayload
): Promise<BakeryTransaction> {
  const txCol = collection(db, 'bakeries', ownerId, 'transactions');
  const newDocRef = doc(txCol);
  const path = `bakeries/${ownerId}/transactions/${newDocRef.id}`;

  const cleanPayload = {
    ownerId,
    type: payload.type,
    title: sanitizeText(payload.title, VALIDATION_LIMITS.titleMax),
    category: payload.category,
    amountCents: Math.min(
      Math.max(Math.round(payload.amountCents), VALIDATION_LIMITS.amountCentsMin),
      VALIDATION_LIMITS.amountCentsMax
    ),
    date: payload.date.trim(),
    paymentMethod: payload.paymentMethod,
    notes: sanitizeText(payload.notes, VALIDATION_LIMITS.notesMax),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(newDocRef, cleanPayload);
    return {
      id: newDocRef.id,
      ownerId: cleanPayload.ownerId,
      type: cleanPayload.type,
      title: cleanPayload.title,
      category: cleanPayload.category,
      amountCents: cleanPayload.amountCents,
      date: cleanPayload.date,
      paymentMethod: cleanPayload.paymentMethod,
      notes: cleanPayload.notes,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTransaction(
  ownerId: string,
  transactionId: string,
  payload: TransactionInputPayload
): Promise<void> {
  const path = `bakeries/${ownerId}/transactions/${transactionId}`;
  const docRef = doc(db, 'bakeries', ownerId, 'transactions', transactionId);

  try {
    await updateDoc(docRef, {
      type: payload.type,
      title: sanitizeText(payload.title, VALIDATION_LIMITS.titleMax),
      category: payload.category,
      amountCents: Math.min(
        Math.max(Math.round(payload.amountCents), VALIDATION_LIMITS.amountCentsMin),
        VALIDATION_LIMITS.amountCentsMax
      ),
      date: payload.date.trim(),
      paymentMethod: payload.paymentMethod,
      notes: sanitizeText(payload.notes, VALIDATION_LIMITS.notesMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTransaction(
  ownerId: string,
  transactionId: string
): Promise<void> {
  const path = `bakeries/${ownerId}/transactions/${transactionId}`;
  const docRef = doc(db, 'bakeries', ownerId, 'transactions', transactionId);

  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadSampleEntriesOnce(ownerId: string): Promise<BakeryTransaction[]> {
  const bakeryRef = doc(db, 'bakeries', ownerId);
  const path = `bakeries/${ownerId}/transactions`;

  try {
    const batch = writeBatch(db);
    const created: BakeryTransaction[] = [];

    batch.update(bakeryRef, {
      sampleLoaded: true,
      updatedAt: serverTimestamp(),
    });

    const txCol = collection(db, 'bakeries', ownerId, 'transactions');
    for (const seed of STARTER_SAMPLE_ENTRIES) {
      const ref = doc(txCol);
      const dateStr = getDateWithOffset(seed.dayOffset);
      batch.set(ref, {
        ownerId,
        type: seed.type,
        title: seed.title,
        category: seed.category,
        amountCents: seed.amountCents,
        date: dateStr,
        paymentMethod: seed.paymentMethod,
        notes: seed.notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created.push({
        id: ref.id,
        ownerId,
        type: seed.type,
        title: seed.title,
        category: seed.category,
        amountCents: seed.amountCents,
        date: dateStr,
        paymentMethod: seed.paymentMethod,
        notes: seed.notes,
      });
    }

    await batch.commit();
    return created.sort((a, b) => b.date.localeCompare(a.date));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
