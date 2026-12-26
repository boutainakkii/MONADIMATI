import React, { useEffect, useRef, useState } from 'react';
import { useBudget } from '../context/BudgetContext';
import { CURRENCIES, CurrencyCode } from '../types';
import { UserAvatar } from '../components/UserAvatar';

export const ProfilePage: React.FC = () => {
  const { user, profile, saveProfile, signOutUser, openAuthPrompt } = useBudget();
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [salary, setSalary] = useState('');
  const [salaryDate, setSalaryDate] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('د.ج');
  const [savingsGoal, setSavingsGoal] = useState('');
  const [spendingLimit, setSpendingLimit] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setName(profile.name || user?.displayName || '');
    setEmail(profile.email || user?.email || '');
    setSalary(profile.salary ? String(profile.salary) : '');
    setSalaryDate(profile.salaryDate || '');
    setCurrency(profile.currency || 'د.ج');
    setSavingsGoal(profile.savingsGoal ? String(profile.savingsGoal) : '');
    setSpendingLimit(profile.spendingLimit ? String(profile.spendingLimit) : '');
  }, [profile, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthPrompt();
      return;
    }
    setSaving(true);
    try {
      const ok = await saveProfile({
        name: name.trim(),
        email: email.trim(),
        salary: Number(salary || 0),
        salaryDate: salaryDate.trim(),
        currency,
        savingsGoal: Number(savingsGoal || 0),
        spendingLimit: Number(spendingLimit || 0),
      });
      if (ok) {
        setSavedToast(true);
        setTimeout(() => setSavedToast(false), 2500);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-surface">
            معلوماتي الشخصية
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            إدارة بيانات حسابك، الراتب الشهري، وأهداف الادخار والإنفاق.
          </p>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => nameInputRef.current?.focus()}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-primary-container text-on-primary-container border border-outline hover:bg-primary-soft hover:text-on-primary-soft transition-colors duration-state-change whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              edit
            </span>
            <span className="font-label text-label-lg">تعديل الملف الشخصي</span>
          </button>
          {user && (
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-surface-muted text-on-surface-variant hover:text-error hover:bg-error-container/50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                logout
              </span>
              <span className="font-label text-label-md">خروج</span>
            </button>
          )}
        </div>
      </section>

      {/* Profile Identity Banner */}
      <section className="bg-gradient-to-br from-pastel-pink to-light-beige rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col sm:flex-row items-center gap-gutter-lg">
        <UserAvatar
          src={user?.photoURL}
          className="w-24 h-24 rounded-full object-cover border-2 border-soft-white shadow-sm shrink-0"
        />
        <div className="flex-1 text-center sm:text-right flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-md text-on-surface">
            {profile.name || user?.displayName || 'أهلاً بكِ في مفكرتكِ'}
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            {profile.email || user?.email || 'أضيفي بريدكِ الإلكتروني وإعداداتكِ المالية'}
          </p>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-gutter-sm pt-gutter-xs">
            <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-card text-on-surface font-label text-label-md border border-outline-subtle">
              العملة الافتراضية: {profile.currency || 'د.ج'}
            </span>
            <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-card text-on-primary-container font-label text-label-md border border-outline-subtle">
              كل توفير صغير يصنع فرقاً!
            </span>
          </div>
        </div>
      </section>

      {/* Profile & Financial Settings Form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="bg-surface-card rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col gap-gutter-lg"
      >
        <div className="flex items-center justify-between border-b border-outline-subtle pb-gutter-md">
          <h3 className="font-headline text-headline-sm text-on-surface">
            الإعدادات الشخصية والمالية
          </h3>
          {savedToast && (
            <span className="px-gutter-md py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md">
              تم حفظ التغييرات!
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">الاسم الكامل</span>
            <input
              ref={nameInputRef}
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="أدخلي اسمك الكامل"
              className="w-full rounded-md bg-surface text-on-surface border border-outline px-gutter-md py-gutter-sm text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">البريد الإلكتروني</span>
            <div className="relative flex items-center">
              <span
                className="material-symbols-outlined text-on-surface-variant text-title-md absolute right-3 pointer-events-none"
                aria-hidden="true"
              >
                mail
              </span>
              <input
                type="email"
                required
                maxLength={150}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-md bg-surface text-on-surface border border-outline pr-10 pl-gutter-md py-gutter-sm text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">الراتب الشهري</span>
            <input
              type="number"
              min="0"
              step="any"
              required
              value={salary}
              onChange={(e) => setSalary(e.target.value)}
              placeholder="0"
              className="w-full rounded-md bg-surface text-on-surface border border-outline px-gutter-md py-gutter-sm text-body-md tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">تاريخ استلام الراتب</span>
            <input
              type="text"
              required
              maxLength={100}
              value={salaryDate}
              onChange={(e) => setSalaryDate(e.target.value)}
              placeholder="مثال: اليوم 25 من كل شهر"
              className="w-full rounded-md bg-surface text-on-surface border border-outline px-gutter-md py-gutter-sm text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">اختيار العملة</span>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full rounded-md bg-surface text-on-surface border border-outline px-gutter-md py-gutter-sm text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            >
              {CURRENCIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">هدف الادخار الشهري</span>
            <input
              type="number"
              min="0"
              step="any"
              required
              value={savingsGoal}
              onChange={(e) => setSavingsGoal(e.target.value)}
              placeholder="0"
              className="w-full rounded-md bg-surface text-on-surface border border-outline px-gutter-md py-gutter-sm text-body-md tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs md:col-span-2">
            <span className="font-label text-label-md text-on-surface">
              الحد الأقصى للإنفاق الشهري
            </span>
            <input
              type="number"
              min="0"
              step="any"
              required
              value={spendingLimit}
              onChange={(e) => setSpendingLimit(e.target.value)}
              placeholder="0"
              className="w-full rounded-md bg-surface text-on-surface border border-outline px-gutter-md py-gutter-sm text-body-md tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>
        </div>

        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-outline-subtle">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary shadow-sm hover:bg-on-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change disabled:opacity-60 cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md material-symbols-filled" aria-hidden="true">
              auto_awesome
            </span>
            <span className="font-label text-label-lg">
              {saving ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}
            </span>
          </button>
        </div>
      </form>
    </>
  );
};
