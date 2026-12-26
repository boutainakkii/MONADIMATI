import React, { useMemo, useState } from 'react';
import { useBudget } from '../context/BudgetContext';
import {
  PRIORITIES,
  PriorityLevel,
  UPCOMING_CATEGORIES,
  UpcomingCategory,
  UpcomingExpense,
  formatMoney,
} from '../types';

const CALENDAR_MONTHS = [
  { key: '2026-10', label: 'أكتوبر 2026', days: 31, startOffset: 3 },
  { key: '2026-11', label: 'نوفمبر 2026', days: 30, startOffset: 6 },
  { key: '2026-12', label: 'ديسمبر 2026', days: 31, startOffset: 1 },
  { key: '2027-01', label: 'يناير 2027', days: 31, startOffset: 4 },
];

export const UpcomingExpensesPage: React.FC = () => {
  const {
    user,
    profile,
    transactions,
    upcoming,
    saveUpcoming,
    toggleUpcomingStatus,
    deleteUpcoming,
    openAuthPrompt,
  } = useBudget();

  const [monthIdx, setMonthIdx] = useState(2); // December 2026
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<UpcomingExpense | null>(null);

  const [upName, setUpName] = useState('');
  const [upAmount, setUpAmount] = useState('');
  const [upDate, setUpDate] = useState('2026-12-29');
  const [upCategory, setUpCategory] = useState<UpcomingCategory>('الفواتير');
  const [upPriority, setUpPriority] = useState<PriorityLevel>('متوسطة');
  const [submitting, setSubmitting] = useState(false);

  const currency = profile.currency || 'د.ج';
  const activeMonth = CALENDAR_MONTHS[monthIdx];

  const totalExpenses = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'expense')
        .reduce((s, t) => s + Number(t.amount || 0), 0),
    [transactions]
  );

  const extraIncome = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'income')
        .reduce((s, t) => s + Number(t.amount || 0), 0),
    [transactions]
  );

  const currentAvailable =
    Number(profile.salary || 0) + extraIncome - totalExpenses - Number(profile.savingsDeposits || 0);

  const unpaid = useMemo(() => upcoming.filter((u) => u.status === 'غير مدفوع'), [upcoming]);
  const paid = useMemo(() => upcoming.filter((u) => u.status === 'مدفوع'), [upcoming]);

  const expectedSum = useMemo(
    () => unpaid.reduce((s, u) => s + Number(u.amount || 0), 0),
    [unpaid]
  );
  const paidSum = useMemo(
    () => paid.reduce((s, u) => s + Number(u.amount || 0), 0),
    [paid]
  );

  const dueDays = useMemo(() => {
    const map: Record<number, number> = {};
    upcoming.forEach((item) => {
      if (item.date.startsWith(`${activeMonth.key}-`) && item.status === 'غير مدفوع') {
        const day = parseInt(item.date.slice(8, 10), 10);
        if (day >= 1 && day <= activeMonth.days) {
          map[day] = (map[day] || 0) + 1;
        }
      }
    });
    return map;
  }, [upcoming, activeMonth]);

  const displayedUpcoming = useMemo(() => {
    if (selectedDay === null) return upcoming;
    const prefix = `${activeMonth.key}-${String(selectedDay).padStart(2, '0')}`;
    return upcoming.filter((u) => u.date === prefix);
  }, [upcoming, selectedDay, activeMonth]);

  const openModal = (existing?: UpcomingExpense) => {
    if (!user) {
      openAuthPrompt();
      return;
    }
    if (existing) {
      setEditingItem(existing);
      setUpName(existing.name);
      setUpAmount(String(existing.amount));
      setUpDate(existing.date);
      setUpCategory(existing.category);
      setUpPriority(existing.priority);
    } else {
      setEditingItem(null);
      setUpName('');
      setUpAmount('');
      setUpDate(
        selectedDay
          ? `${activeMonth.key}-${String(selectedDay).padStart(2, '0')}`
          : '2026-12-29'
      );
      setUpCategory('الفواتير');
      setUpPriority('متوسطة');
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(upAmount);
    if (!upName.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) return;
    setSubmitting(true);
    try {
      const ok = await saveUpcoming({
        id: editingItem?.id,
        name: upName.trim(),
        amount: numericAmount,
        date: upDate,
        category: upCategory,
        priority: upPriority,
        status: editingItem?.status,
      });
      if (ok) {
        setModalOpen(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-surface">
            المصاريف القادمة
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            خطّطي لالتزاماتك المستقبلية بهدوء وتعرّفي على الرصيد المتاح بعدها.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary shadow-sm hover:bg-on-primary-container transition-colors duration-state-change whitespace-nowrap cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-md material-symbols-filled" aria-hidden="true">
            auto_awesome
          </span>
          <span className="font-label text-label-lg">إضافة مصروف قادم</span>
        </button>
      </section>

      {/* Approaching Payment Notification Banner */}
      {unpaid.length > 0 && (
        <section className="rounded-xl bg-warning-container text-on-warning-container border border-outline-subtle p-gutter-md flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-title-lg material-symbols-filled shrink-0" aria-hidden="true">
              notifications_active
            </span>
            <p className="font-body text-body-md">
              تنبيه: لديك {unpaid.length} مصاريف غير مدفوعة قادمة:{' '}
              {unpaid
                .slice(0, 2)
                .map((u) => u.name)
                .join('، ')}
              .
            </p>
          </div>
        </section>
      )}

      {/* Summary Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch">
        <article className="h-full bg-surface-card rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between">
            <h2 className="font-label text-label-lg text-on-surface-variant">
              إجمالي المصاريف المتوقعة
            </h2>
            <span className="w-9 h-9 rounded-full bg-primary-container text-on-primary-container inline-flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                event_upcoming
              </span>
            </span>
          </header>
          <p className="font-headline text-headline-lg text-on-surface tabular-nums">
            {formatMoney(expectedSum, currency)}
          </p>
          <p className="font-body text-body-md text-on-surface-variant">
            {unpaid.length} مصاريف غير مدفوعة
          </p>
        </article>

        <article className="h-full bg-gradient-to-br from-pastel-pink to-light-beige rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between">
            <h2 className="font-label text-label-lg text-on-primary-container">
              المتبقي بعد المصاريف المخططة
            </h2>
            <span className="w-9 h-9 rounded-full bg-surface-card text-primary inline-flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                account_balance_wallet
              </span>
            </span>
          </header>
          <p className="font-headline text-headline-lg text-on-surface tabular-nums">
            {formatMoney(currentAvailable - expectedSum, currency)}
          </p>
          <p className="font-body text-body-md text-on-surface-variant">
            الرصيد المتاح بعد خصم الفواتير القادمة
          </p>
        </article>

        <article className="h-full bg-surface-card rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between">
            <h2 className="font-label text-label-lg text-on-surface-variant">
              تم دفعه هذا الشهر
            </h2>
            <span className="w-9 h-9 rounded-full bg-success-container text-on-success-container inline-flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                check_circle
              </span>
            </span>
          </header>
          <p className="font-headline text-headline-lg text-on-surface tabular-nums">
            {formatMoney(paidSum, currency)}
          </p>
          <p className="font-body text-body-md text-on-surface-variant">مصاريف مسددة</p>
        </article>
      </section>

      {/* Calendar + Planned List */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Upcoming Payment Calendar */}
        <article className="lg:col-span-5 bg-surface-card rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-on-surface">
              تقويم الدفعات القادمة
            </h2>
            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                aria-label="الشهر السابق"
                disabled={monthIdx === 0}
                onClick={() => {
                  setMonthIdx((i) => Math.max(0, i - 1));
                  setSelectedDay(null);
                }}
                className="w-7 h-7 rounded-full bg-surface-muted text-on-surface disabled:opacity-40 inline-flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  chevron_right
                </span>
              </button>
              <span className="font-label text-label-md text-on-surface-variant min-w-[82px] text-center">
                {activeMonth.label}
              </span>
              <button
                type="button"
                aria-label="الشهر التالي"
                disabled={monthIdx === CALENDAR_MONTHS.length - 1}
                onClick={() => {
                  setMonthIdx((i) => Math.min(CALENDAR_MONTHS.length - 1, i + 1));
                  setSelectedDay(null);
                }}
                className="w-7 h-7 rounded-full bg-surface-muted text-on-surface disabled:opacity-40 inline-flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  chevron_left
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-gutter-xs text-center font-label text-label-sm text-on-surface-variant">
            <span>ن</span>
            <span>ث</span>
            <span>ر</span>
            <span>خ</span>
            <span>ج</span>
            <span>س</span>
            <span>ح</span>
          </div>

          <div className="grid grid-cols-7 gap-gutter-xs text-center">
            {Array.from({ length: activeMonth.startOffset }).map((_, i) => (
              <span key={`empty-${i}`} />
            ))}
            {Array.from({ length: activeMonth.days }).map((_, i) => {
              const day = i + 1;
              const isToday = activeMonth.key === '2026-12' && day === 26;
              const isDue = !!dueDays[day];
              const isSelected = selectedDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay((prev) => (prev === day ? null : day))}
                  className={`h-9 rounded-lg flex flex-col items-center justify-center font-label text-label-md tabular-nums transition-colors cursor-pointer ${
                    isDue
                      ? 'bg-primary text-on-primary shadow-sm'
                      : isToday
                      ? 'bg-pastel-pink text-on-primary-container border border-outline'
                      : 'text-on-surface hover:bg-surface-muted'
                  } ${isSelected ? 'ring-2 ring-primary ring-offset-1' : ''}`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-gutter-sm text-label-sm font-label text-on-surface-variant pt-gutter-xs border-t border-outline-subtle">
            <div className="flex items-center gap-gutter-md">
              <span className="inline-flex items-center gap-gutter-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" /> موعد استحقاق
              </span>
              <span className="inline-flex items-center gap-gutter-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-pastel-pink border border-outline" />{' '}
                اليوم (26)
              </span>
            </div>
            {selectedDay !== null && (
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="text-primary hover:underline cursor-pointer"
              >
                عرض الكل
              </button>
            )}
          </div>
        </article>

        {/* Planned Expenses List */}
        <article className="lg:col-span-7 bg-surface-card rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-on-surface">
              قائمة المصاريف المخططة
              {selectedDay !== null ? ` — ${selectedDay} ${activeMonth.label}` : ''}
            </h2>
            <span className="font-label text-label-md text-on-surface-variant">
              {displayedUpcoming.length} بنود
            </span>
          </div>

          <div className="flex flex-col divide-y divide-outline-subtle">
            {upcoming.length === 0 ? (
              <div className="py-gutter-xl text-center text-on-surface-variant font-body text-body-md">
                لا توجد مصاريف قادمة مخططة بعد. أضيفي التزاماتكِ القادمة لتنظيم ميزانيتكِ.
              </div>
            ) : displayedUpcoming.length === 0 ? (
              <div className="py-gutter-xl text-center text-on-surface-variant font-body text-body-md">
                لا توجد مصاريف مستحقة في هذا اليوم.
              </div>
            ) : (
              displayedUpcoming.map((u) => {
                const isPaid = u.status === 'مدفوع';
                const prioBadge =
                  u.priority === 'عالية'
                    ? 'bg-error-container text-on-error-container'
                    : u.priority === 'متوسطة'
                    ? 'bg-warning-container text-on-warning-container'
                    : 'bg-surface-muted text-on-surface-variant';
                const statusBadge = isPaid
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-primary-container text-on-primary-container';
                return (
                  <div
                    key={u.id}
                    className="py-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                  >
                    <div className="flex flex-col gap-gutter-xs">
                      <div className="flex flex-wrap items-center gap-gutter-xs">
                        <span className={`font-title text-title-md text-on-surface ${isPaid ? 'line-through opacity-70' : ''}`}>
                          {u.name}
                        </span>
                        <span className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${prioBadge}`}>
                          {u.priority}
                        </span>
                      </div>
                      <span className="font-label text-label-md text-on-surface-variant">
                        {u.category} · الاستحقاق {u.date}
                      </span>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-gutter-sm">
                      <span className="font-title text-title-md text-on-surface tabular-nums">
                        {formatMoney(u.amount, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => void toggleUpcomingStatus(u)}
                        className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-sm cursor-pointer transition-opacity hover:opacity-85 ${statusBadge}`}
                      >
                        {u.status}
                      </button>
                      <button
                        type="button"
                        onClick={() => openModal(u)}
                        aria-label="تعديل المصروف المخطط"
                        className="w-8 h-8 rounded-full bg-surface-muted text-on-surface hover:bg-primary-container inline-flex items-center justify-center cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          edit
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteUpcoming(u.id)}
                        aria-label="حذف المصروف المخطط"
                        className="w-8 h-8 rounded-full bg-surface-muted text-error hover:bg-error-container inline-flex items-center justify-center cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </article>
      </section>

      {/* Add / Edit Upcoming Expense Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-dark-brown/40 flex items-center justify-center p-gutter-md"
        >
          <div className="bg-surface-card rounded-xl border border-outline-subtle shadow-lg w-full max-w-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-headline-md text-on-surface">
                {editingItem ? 'تعديل مصروف قادم' : 'تخطيط مصروف قادم'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="إغلاق النافذة"
                className="w-9 h-9 rounded-full bg-surface-muted text-on-surface inline-flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">اسم المصروف</span>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={upName}
                  onChange={(e) => setUpName(e.target.value)}
                  placeholder="مثال: اشتراك الإنترنت"
                  className="w-full rounded-md bg-surface text-on-surface border border-outline px-gutter-md py-gutter-sm text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>
              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    المبلغ ({currency})
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={upAmount}
                    onChange={(e) => setUpAmount(e.target.value)}
                    placeholder="3500"
                    className="w-full rounded-md bg-surface text-on-surface border border-outline px-gutter-md py-gutter-sm text-body-md tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    تاريخ الدفع المتوقع
                  </span>
                  <input
                    type="date"
                    required
                    value={upDate}
                    onChange={(e) => setUpDate(e.target.value)}
                    className="w-full rounded-md bg-surface text-on-surface border border-outline px-gutter-md py-gutter-sm text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">الفئة</span>
                  <select
                    value={upCategory}
                    onChange={(e) => setUpCategory(e.target.value as UpcomingCategory)}
                    className="w-full rounded-md bg-surface text-on-surface border border-outline px-gutter-md py-gutter-sm text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  >
                    {UPCOMING_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">الأولوية</span>
                  <select
                    value={upPriority}
                    onChange={(e) => setUpPriority(e.target.value as PriorityLevel)}
                    className="w-full rounded-md bg-surface text-on-surface border border-outline px-gutter-md py-gutter-sm text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-gutter-lg py-gutter-sm rounded-full bg-surface-muted text-on-surface font-label text-label-lg cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-lg shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'جارٍ الحفظ...' : editingItem ? 'حفظ التعديل' : 'إضافة للخطة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
