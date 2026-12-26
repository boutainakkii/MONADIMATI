export type PageId = 'dashboard' | 'profile' | 'upcoming' | 'reports';

export type CurrencyCode = 'د.ج' | 'EUR' | 'USD';

export const CURRENCIES: readonly { value: CurrencyCode; label: string }[] = [
  { value: 'د.ج', label: 'DZD — دينار جزائري' },
  { value: 'EUR', label: 'EUR — يورو' },
  { value: 'USD', label: 'USD — دولار أمريكي' },
] as const;

export const TX_CATEGORIES = [
  'الطعام',
  'الإيجار',
  'المواصلات',
  'التسوق',
  'التعليم',
  'الصحة',
  'الفواتير',
  'الترفيه',
  'أخرى',
  'دخل',
] as const;

export type TxCategory = (typeof TX_CATEGORIES)[number];

export const UPCOMING_CATEGORIES = [
  'الفواتير',
  'الإيجار',
  'الطعام',
  'المواصلات',
  'التسوق',
  'التعليم',
  'الصحة',
  'الترفيه',
  'أخرى',
] as const;

export type UpcomingCategory = (typeof UPCOMING_CATEGORIES)[number];

export const PRIORITIES = ['عالية', 'متوسطة', 'منخفضة'] as const;
export type PriorityLevel = (typeof PRIORITIES)[number];

export const UPCOMING_STATUSES = ['مدفوع', 'غير مدفوع'] as const;
export type UpcomingStatus = (typeof UPCOMING_STATUSES)[number];

export const CATEGORY_ICONS: Record<TxCategory, string> = {
  الإيجار: 'home',
  الطعام: 'restaurant',
  المواصلات: 'directions_car',
  التسوق: 'shopping_bag',
  التعليم: 'school',
  الصحة: 'favorite',
  الفواتير: 'receipt_long',
  الترفيه: 'movie',
  أخرى: 'category',
  دخل: 'star',
};

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  salary: number;
  salaryDate: string;
  currency: CurrencyCode;
  savingsGoal: number;
  spendingLimit: number;
  savingsDeposits: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Transaction {
  id: string;
  ownerId: string;
  title: string;
  amount: number;
  date: string; // YYYY-MM-DD
  category: TxCategory;
  type: 'income' | 'expense';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UpcomingExpense {
  id: string;
  ownerId: string;
  name: string;
  amount: number;
  date: string; // YYYY-MM-DD
  category: UpcomingCategory;
  priority: PriorityLevel;
  status: UpcomingStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavingsEntry {
  id: string;
  ownerId: string;
  amount: number;
  note: string;
  date: string; // YYYY-MM-DD
  createdAt?: unknown;
}

export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const VALID_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

export const PROFILE_AVATAR_URL = '/src/assets/images/profile_avatar_1798282223400.jpg';

export const MONTH_OPTIONS = [
  { key: '2026-12', label: 'ديسمبر 2026', shortLabel: 'ديسمبر' },
  { key: '2026-11', label: 'نوفمبر 2026', shortLabel: 'نوفمبر' },
  { key: '2026-10', label: 'أكتوبر 2026', shortLabel: 'أكتوبر' },
  { key: '2026-09', label: 'سبتمبر 2026', shortLabel: 'سبتمبر' },
] as const;

export const REPORT_MONTHS = [
  { key: '2026-09', label: 'سبتمبر' },
  { key: '2026-10', label: 'أكتوبر' },
  { key: '2026-11', label: 'نوفمبر' },
  { key: '2026-12', label: 'ديسمبر' },
] as const;

export const SAVINGS_MONTHS = [
  { key: '2026-08', label: 'أغسطس' },
  { key: '2026-09', label: 'سبتمبر' },
  { key: '2026-10', label: 'أكتوبر' },
  { key: '2026-11', label: 'نوفمبر' },
  { key: '2026-12', label: 'ديسمبر' },
] as const;

export function formatMoney(amount: number, currency: CurrencyCode = 'د.ج'): string {
  const safeNum = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  return `${safeNum.toLocaleString('en-US')} ${currency}`;
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function makeSafeId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${randomPart}`;
}
