import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  CurrencyCode,
  DATE_REGEX,
  PriorityLevel,
  SavingsEntry,
  Transaction,
  TxCategory,
  UpcomingCategory,
  UpcomingExpense,
  UpcomingStatus,
  UserProfile,
  getTodayIso,
  makeSafeId,
} from '../types';

const DEFAULT_PROFILE: UserProfile = {
  uid: '',
  name: '',
  email: '',
  salary: 0,
  salaryDate: '',
  currency: 'د.ج',
  savingsGoal: 0,
  spendingLimit: 0,
  savingsDeposits: 0,
};

function clampAmount(val: number, allowZero = false): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return allowZero ? 0 : 1;
  const clamped = Math.min(1_000_000_000, Math.max(allowZero ? 0 : 0.01, num));
  return Math.round(clamped * 100) / 100;
}

function clampString(val: string, maxLen: number): string {
  return String(val || '').trim().slice(0, maxLen);
}

function ensureDateString(val: string): string {
  const trimmed = String(val || '').trim();
  return DATE_REGEX.test(trimmed) ? trimmed : getTodayIso();
}

export interface TransactionInput {
  id?: string;
  title: string;
  amount: number;
  date: string;
  category: TxCategory;
  type: 'income' | 'expense';
}

export interface UpcomingInput {
  id?: string;
  name: string;
  amount: number;
  date: string;
  category: UpcomingCategory;
  priority: PriorityLevel;
  status?: UpcomingStatus;
}

export interface ProfileUpdateInput {
  name: string;
  email: string;
  salary: number;
  salaryDate: string;
  currency: CurrencyCode;
  savingsGoal: number;
  spendingLimit: number;
}

interface BudgetContextValue {
  user: User | null;
  authReady: boolean;
  dataLoading: boolean;
  profile: UserProfile;
  transactions: Transaction[];
  upcoming: UpcomingExpense[];
  savingsEntries: SavingsEntry[];
  authPromptOpen: boolean;
  authError: string | null;
  signingIn: boolean;
  openAuthPrompt: () => void;
  closeAuthPrompt: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  saveTransaction: (input: TransactionInput) => Promise<boolean>;
  deleteTransaction: (id: string) => Promise<boolean>;
  updateSalary: (salary: number) => Promise<boolean>;
  saveProfile: (input: ProfileUpdateInput) => Promise<boolean>;
  saveUpcoming: (input: UpcomingInput) => Promise<boolean>;
  toggleUpcomingStatus: (item: UpcomingExpense) => Promise<boolean>;
  deleteUpcoming: (id: string) => Promise<boolean>;
  addSavingsDeposit: (amount: number, note: string, date: string) => Promise<boolean>;
  deleteSavingsEntry: (entry: SavingsEntry) => Promise<boolean>;
}

const BudgetContext = createContext<BudgetContextValue | null>(null);

export const BudgetProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [upcoming, setUpcoming] = useState<UpcomingExpense[]>([]);
  const [savingsEntries, setSavingsEntries] = useState<SavingsEntry[]>([]);
  const [authPromptOpen, setAuthPromptOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(DEFAULT_PROFILE);
        setTransactions([]);
        setUpcoming([]);
        setSavingsEntries([]);
        setDataLoading(false);
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady || !uid || !user) return;
    let active = true;
    setDataLoading(true);

    const userDocRef = doc(db, 'users', uid);

    const ensureProfileDoc = async () => {
      try {
        const snap = await getDoc(userDocRef);
        if (!snap.exists() && active) {
          const initialName = clampString(user.displayName || '', 100);
          const initialEmail = clampString(user.email || '', 150);
          await setDoc(userDocRef, {
            uid,
            name: initialName,
            email: initialEmail,
            salary: 0,
            salaryDate: '',
            currency: 'د.ج' as CurrencyCode,
            savingsGoal: 0,
            spendingLimit: 0,
            savingsDeposits: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }
    };

    void ensureProfileDoc();

    const unsubProfile = onSnapshot(
      userDocRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setProfile({
            uid: String(data.uid || uid),
            name: String(data.name || ''),
            email: String(data.email || ''),
            salary: Number(data.salary || 0),
            salaryDate: String(data.salaryDate || ''),
            currency: (data.currency === 'EUR' || data.currency === 'USD' ? data.currency : 'د.ج') as CurrencyCode,
            savingsGoal: Number(data.savingsGoal || 0),
            spendingLimit: Number(data.spendingLimit || 0),
            savingsDeposits: Number(data.savingsDeposits || 0),
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          });
        }
        setDataLoading(false);
      },
      (err) => {
        setDataLoading(false);
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }
    );

    const txPath = `users/${uid}/transactions`;
    const txQuery = query(collection(db, txPath), where('ownerId', '==', uid), limit(200));
    const unsubTx = onSnapshot(
      txQuery,
      (snapshot) => {
        const items: Transaction[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || uid),
            title: String(data.title || ''),
            amount: Number(data.amount || 0),
            date: String(data.date || ''),
            category: data.category as TxCategory,
            type: data.type === 'income' ? 'income' : 'expense',
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        });
        items.sort((a, b) => b.date.localeCompare(a.date));
        setTransactions(items);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, txPath);
      }
    );

    const upPath = `users/${uid}/upcoming`;
    const upQuery = query(collection(db, upPath), where('ownerId', '==', uid), limit(200));
    const unsubUp = onSnapshot(
      upQuery,
      (snapshot) => {
        const items: UpcomingExpense[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || uid),
            name: String(data.name || ''),
            amount: Number(data.amount || 0),
            date: String(data.date || ''),
            category: data.category as UpcomingCategory,
            priority: data.priority as PriorityLevel,
            status: data.status === 'مدفوع' ? 'مدفوع' : 'غير مدفوع',
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        });
        items.sort((a, b) => a.date.localeCompare(b.date));
        setUpcoming(items);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, upPath);
      }
    );

    const savPath = `users/${uid}/savingsEntries`;
    const savQuery = query(collection(db, savPath), where('ownerId', '==', uid), limit(100));
    const unsubSav = onSnapshot(
      savQuery,
      (snapshot) => {
        const items: SavingsEntry[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || uid),
            amount: Number(data.amount || 0),
            note: String(data.note || ''),
            date: String(data.date || ''),
            createdAt: data.createdAt,
          };
        });
        items.sort((a, b) => a.date.localeCompare(b.date));
        setSavingsEntries(items);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, savPath);
      }
    );

    return () => {
      active = false;
      unsubProfile();
      unsubTx();
      unsubUp();
      unsubSav();
    };
  }, [authReady, uid, user]);

  const requireAuth = useCallback((): string | null => {
    if (!auth.currentUser?.uid) {
      setAuthPromptOpen(true);
      return null;
    }
    return auth.currentUser.uid;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthPromptOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر تسجيل الدخول.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('تعذر إتمام تسجيل الدخول بحساب Google. يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const saveTransaction = useCallback(
    async (input: TransactionInput): Promise<boolean> => {
      const ownerId = requireAuth();
      if (!ownerId) return false;
      const docId = input.id || makeSafeId('t');
      const path = `users/${ownerId}/transactions/${docId}`;
      const payload = {
        title: clampString(input.title, 160),
        amount: clampAmount(input.amount, false),
        date: ensureDateString(input.date),
        category: input.category,
        type: input.type,
      };
      if (!payload.title) return false;

      try {
        const ref = doc(db, 'users', ownerId, 'transactions', docId);
        if (input.id) {
          await updateDoc(ref, {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ownerId,
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return true;
      } catch (err) {
        handleFirestoreError(
          err,
          input.id ? OperationType.UPDATE : OperationType.CREATE,
          path
        );
      }
    },
    [requireAuth]
  );

  const deleteTransaction = useCallback(
    async (id: string): Promise<boolean> => {
      const ownerId = requireAuth();
      if (!ownerId) return false;
      const path = `users/${ownerId}/transactions/${id}`;
      try {
        await deleteDoc(doc(db, 'users', ownerId, 'transactions', id));
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [requireAuth]
  );

  const updateSalary = useCallback(
    async (salary: number): Promise<boolean> => {
      const ownerId = requireAuth();
      if (!ownerId) return false;
      const path = `users/${ownerId}`;
      try {
        await updateDoc(doc(db, 'users', ownerId), {
          salary: clampAmount(salary, true),
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [requireAuth]
  );

  const saveProfile = useCallback(
    async (input: ProfileUpdateInput): Promise<boolean> => {
      const ownerId = requireAuth();
      if (!ownerId) return false;
      const path = `users/${ownerId}`;
      try {
        await updateDoc(doc(db, 'users', ownerId), {
          name: clampString(input.name, 100),
          email: clampString(input.email, 150),
          salary: clampAmount(input.salary, true),
          salaryDate: clampString(input.salaryDate, 100),
          currency: input.currency,
          savingsGoal: clampAmount(input.savingsGoal, true),
          spendingLimit: clampAmount(input.spendingLimit, true),
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [requireAuth]
  );

  const saveUpcoming = useCallback(
    async (input: UpcomingInput): Promise<boolean> => {
      const ownerId = requireAuth();
      if (!ownerId) return false;
      const docId = input.id || makeSafeId('u');
      const path = `users/${ownerId}/upcoming/${docId}`;
      const name = clampString(input.name, 160);
      if (!name) return false;

      try {
        const ref = doc(db, 'users', ownerId, 'upcoming', docId);
        if (input.id) {
          await updateDoc(ref, {
            name,
            amount: clampAmount(input.amount, false),
            date: ensureDateString(input.date),
            category: input.category,
            priority: input.priority,
            status: input.status || 'غير مدفوع',
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ownerId,
            name,
            amount: clampAmount(input.amount, false),
            date: ensureDateString(input.date),
            category: input.category,
            priority: input.priority,
            status: 'غير مدفوع',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return true;
      } catch (err) {
        handleFirestoreError(
          err,
          input.id ? OperationType.UPDATE : OperationType.CREATE,
          path
        );
      }
    },
    [requireAuth]
  );

  const toggleUpcomingStatus = useCallback(
    async (item: UpcomingExpense): Promise<boolean> => {
      const ownerId = requireAuth();
      if (!ownerId) return false;
      const nextStatus: UpcomingStatus = item.status === 'مدفوع' ? 'غير مدفوع' : 'مدفوع';
      const path = `users/${ownerId}/upcoming/${item.id}`;
      try {
        await updateDoc(doc(db, 'users', ownerId, 'upcoming', item.id), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [requireAuth]
  );

  const deleteUpcoming = useCallback(
    async (id: string): Promise<boolean> => {
      const ownerId = requireAuth();
      if (!ownerId) return false;
      const path = `users/${ownerId}/upcoming/${id}`;
      try {
        await deleteDoc(doc(db, 'users', ownerId, 'upcoming', id));
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [requireAuth]
  );

  const addSavingsDeposit = useCallback(
    async (amount: number, note: string, date: string): Promise<boolean> => {
      const ownerId = requireAuth();
      if (!ownerId) return false;
      const safeAmount = clampAmount(amount, false);
      const entryId = makeSafeId('s');
      const path = `users/${ownerId}/savingsEntries/${entryId}`;
      const nextTotal = clampAmount((profile.savingsDeposits || 0) + safeAmount, true);

      try {
        const batch = writeBatch(db);
        const userRef = doc(db, 'users', ownerId);
        const entryRef = doc(db, 'users', ownerId, 'savingsEntries', entryId);
        batch.set(entryRef, {
          ownerId,
          amount: safeAmount,
          note: clampString(note, 160),
          date: ensureDateString(date),
          createdAt: serverTimestamp(),
        });
        batch.update(userRef, {
          savingsDeposits: nextTotal,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [requireAuth, profile.savingsDeposits]
  );

  const deleteSavingsEntry = useCallback(
    async (entry: SavingsEntry): Promise<boolean> => {
      const ownerId = requireAuth();
      if (!ownerId) return false;
      const path = `users/${ownerId}/savingsEntries/${entry.id}`;
      const nextTotal = clampAmount(Math.max(0, (profile.savingsDeposits || 0) - entry.amount), true);

      try {
        const batch = writeBatch(db);
        const userRef = doc(db, 'users', ownerId);
        const entryRef = doc(db, 'users', ownerId, 'savingsEntries', entry.id);
        batch.delete(entryRef);
        batch.update(userRef, {
          savingsDeposits: nextTotal,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [requireAuth, profile.savingsDeposits]
  );

  const value = useMemo<BudgetContextValue>(
    () => ({
      user,
      authReady,
      dataLoading,
      profile,
      transactions,
      upcoming,
      savingsEntries,
      authPromptOpen,
      authError,
      signingIn,
      openAuthPrompt: () => setAuthPromptOpen(true),
      closeAuthPrompt: () => {
        setAuthError(null);
        setAuthPromptOpen(false);
      },
      signInWithGoogle,
      signOutUser,
      saveTransaction,
      deleteTransaction,
      updateSalary,
      saveProfile,
      saveUpcoming,
      toggleUpcomingStatus,
      deleteUpcoming,
      addSavingsDeposit,
      deleteSavingsEntry,
    }),
    [
      user,
      authReady,
      dataLoading,
      profile,
      transactions,
      upcoming,
      savingsEntries,
      authPromptOpen,
      authError,
      signingIn,
      signInWithGoogle,
      signOutUser,
      saveTransaction,
      deleteTransaction,
      updateSalary,
      saveProfile,
      saveUpcoming,
      toggleUpcomingStatus,
      deleteUpcoming,
      addSavingsDeposit,
      deleteSavingsEntry,
    ]
  );

  return <BudgetContext.Provider value={value}>{children}</BudgetContext.Provider>;
};

export function useBudget(): BudgetContextValue {
  const ctx = useContext(BudgetContext);
  if (!ctx) throw new Error('useBudget must be used inside BudgetProvider');
  return ctx;
}
