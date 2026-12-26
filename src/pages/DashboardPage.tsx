import React, { useMemo, useState } from 'react';
import { useBudget } from '../context/BudgetContext';
import {
  CATEGORY_ICONS,
  MONTH_OPTIONS,
  PageId,
  TX_CATEGORIES,
  Transaction,
  TxCategory,
  formatMoney,
  getTodayIso,
} from '../types';

interface DashboardPageProps {
  onNavigate: (page: PageId) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const {
    user,
    profile,
    transactions,
    dataLoading,
    saveTransaction,
    deleteTransaction,
    updateSalary,
    addSavingsDeposit,
    openAuthPrompt,
  } = useBudget();

  const [selectedMonth, setSelectedMonth] = useState<string>('2026-12');
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [filterDate, setFilterDate] = useState<string>('');

  // Transaction Modal state
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txEditingId, setTxEditingId] = useState<string | undefined>(undefined);
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txDate, setTxDate] = useState(getTodayIso());
  const [txCategory, setTxCategory] = useState<TxCategory>('الطعام');
  const [txSubmitting, setTxSubmitting] = useState(false);

  // Salary Modal state
  const [salaryModalOpen, setSalaryModalOpen] = useState(false);
  const [salaryInput, setSalaryInput] = useState('');
  const [salarySubmitting, setSalarySubmitting] = useState(false);

  // Savings Deposit Modal state
  const [savingsModalOpen, setSavingsModalOpen] = useState(false);
  const [savingsAmount, setSavingsAmount] = useState('');
  const [savingsNote, setSavingsNote] = useState('');
  const [savingsDate, setSavingsDate] = useState(getTodayIso());
  const [savingsSubmitting, setSavingsSubmitting] = useState(false);

  const currency = profile.currency || 'د.ج';

  const monthTransactions = useMemo(
    () => transactions.filter((t) => !selectedMonth || t.date.startsWith(selectedMonth)),
    [transactions, selectedMonth]
  );

  const extraIncome = useMemo(
    () =>
      monthTransactions
        .filter((t) => t.type === 'income')
        .reduce((sum, t) => sum + Number(t.amount || 0), 0),
    [monthTransactions]
  );

  const totalExpenses = useMemo(
    () =>
      monthTransactions
        .filter((t) => t.type === 'expense')
        .reduce((sum, t) => sum + Number(t.amount || 0), 0),
    [monthTransactions]
  );

  const totalIncome = Number(profile.salary || 0) + extraIncome;
  const totalSavings = Number(profile.savingsDeposits || 0);
  const remainingBalance = totalIncome - totalExpenses - totalSavings;
  const limit = Number(profile.spendingLimit || 0);
  const savingsGoal = Number(profile.savingsGoal || 0);
  const pct = limit > 0 ? Math.min(100, Math.round((totalExpenses / limit) * 100)) : 0;
  const leftInLimit = limit - totalExpenses;
  const maxFlow = Math.max(totalIncome, totalExpenses, totalSavings);

  const filteredTransactions = useMemo(() => {
    return monthTransactions.filter((t) => {
      const okCat = filterCategory === 'All' || t.category === filterCategory;
      const okDate = !filterDate || t.date === filterDate;
      return okCat && okDate;
    });
  }, [monthTransactions, filterCategory, filterDate]);

  const openTxModal = (type: 'income' | 'expense', existing?: Transaction) => {
    if (!user) {
      openAuthPrompt();
      return;
    }
    setTxType(existing ? existing.type : type);
    setTxEditingId(existing?.id);
    setTxTitle(existing ? existing.title : '');
    setTxAmount(existing ? String(existing.amount) : '');
    setTxDate(existing ? existing.date : `${selectedMonth}-26`.slice(0, 10));
    setTxCategory(existing ? existing.category : type === 'income' ? 'دخل' : 'الطعام');
    setTxModalOpen(true);
  };

  const handleTxSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(txAmount);
    if (!txTitle.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) return;
    setTxSubmitting(true);
    try {
      const ok = await saveTransaction({
        id: txEditingId,
        title: txTitle.trim(),
        amount: numericAmount,
        date: txDate,
        category: txCategory,
        type: txType,
      });
      if (ok) {
        setTxModalOpen(false);
      }
    } finally {
      setTxSubmitting(false);
    }
  };

  const openSalaryModal = () => {
    if (!user) {
      openAuthPrompt();
      return;
    }
    setSalaryInput(String(profile.salary || 0));
    setSalaryModalOpen(true);
  };

  const handleSalarySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(salaryInput);
    if (!Number.isFinite(num) || num < 0) return;
    setSalarySubmitting(true);
    try {
      const ok = await updateSalary(num);
      if (ok) {
        setSalaryModalOpen(false);
      }
    } finally {
      setSalarySubmitting(false);
    }
  };

  const openSavingsModal = () => {
    if (!user) {
      openAuthPrompt();
      return;
    }
    setSavingsAmount('');
    setSavingsNote('');
    setSavingsDate(`${selectedMonth}-26`);
    setSavingsModalOpen(true);
  };

  const handleSavingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(savingsAmount);
    if (!Number.isFinite(num) || num <= 0) return;
    setSavingsSubmitting(true);
    try {
      const ok = await addSavingsDeposit(num, savingsNote.trim() || 'إيداع شهري', savingsDate);
      if (ok) {
        setSavingsModalOpen(false);
      }
    } finally {
      setSavingsSubmitting(false);
    }
  };

  return (
    <>
      {/* Page Header & Quick Actions */}
      <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-xs text-primary">
            <span className="material-symbols-outlined text-title-md material-symbols-filled" aria-hidden="true">
              local_florist
            </span>
            <span className="font-label text-label-md text-on-surface-variant">
              مفكرتي المالية الشخصية
            </span>
          </div>
          <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
            {profile.name ? `مرحباً بعودتك، ${profile.name}!` : 'مرحباً بعودتك!'}
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            كل توفير صغير يصنع فرقاً! إليك ملخص ميزانيتك لهذا الشهر.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <label className="flex items-center gap-gutter-xs bg-surface-card border border-outline-subtle rounded-full px-gutter-md py-gutter-xs shadow-sm">
            <span className="material-symbols-outlined text-primary text-title-md" aria-hidden="true">
              calendar_today
            </span>
            <select
              aria-label="اختر الشهر والسنة"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent border-0 text-label-lg font-label text-on-surface focus:ring-0 focus:outline-none py-gutter-xs pl-gutter-sm cursor-pointer"
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => openTxModal('expense')}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary shadow-sm hover:bg-on-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md material-symbols-filled" aria-hidden="true">
              auto_awesome
            </span>
            <span className="font-label text-label-lg">إضافة مصروف</span>
          </button>

          <button
            type="button"
            onClick={() => openTxModal('income')}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-primary-container text-on-primary-container border border-outline hover:bg-primary-soft hover:text-on-primary-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md material-symbols-filled" aria-hidden="true">
              star
            </span>
            <span className="font-label text-label-lg">إضافة دخل</span>
          </button>
        </div>
      </section>

      {/* Monthly Salary Card + Three Summary Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch">
        {/* Monthly Salary Card */}
        <article className="h-full bg-gradient-to-br from-pastel-pink to-light-beige text-on-surface rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <header className="flex items-start justify-between gap-gutter-sm">
            <div>
              <h2 className="font-label text-label-lg text-on-primary-container">الراتب الشهري</h2>
              <p className="font-label text-label-sm text-on-surface-variant">
                {profile.salaryDate || 'لم يحدد بعد'}
              </p>
            </div>
            <span className="w-9 h-9 rounded-full bg-surface-card text-primary inline-flex items-center justify-center shadow-sm shrink-0">
              <span className="material-symbols-outlined text-title-md material-symbols-filled" aria-hidden="true">
                payments
              </span>
            </span>
          </header>
          <div>
            <p className="font-headline text-headline-lg text-on-surface tabular-nums">
              {formatMoney(profile.salary, currency)}
            </p>
          </div>
          <footer>
            <button
              type="button"
              onClick={openSalaryModal}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-surface-card text-on-surface border border-outline-subtle hover:border-primary text-label-md font-label transition-colors duration-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                edit
              </span>
              <span>تعديل الراتب</span>
            </button>
          </footer>
        </article>

        {/* Remaining Balance */}
        <article className="h-full bg-surface-card text-on-surface-card rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-lg text-on-surface-variant">الرصيد المتبقي</h2>
            <span className="w-9 h-9 rounded-full bg-primary-container text-on-primary-container inline-flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                account_balance_wallet
              </span>
            </span>
          </header>
          <div>
            <p className="font-headline text-headline-lg text-on-surface tabular-nums">
              {formatMoney(remainingBalance, currency)}
            </p>
            <p className="font-body text-body-md text-on-surface-variant">
              بعد مصاريف ومدخرات الشهر
            </p>
          </div>
        </article>

        {/* Total Expenses */}
        <article className="h-full bg-surface-card text-on-surface-card rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-lg text-on-surface-variant">إجمالي المصاريف</h2>
            <span className="w-9 h-9 rounded-full bg-surface-muted text-on-surface inline-flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                shopping_bag
              </span>
            </span>
          </header>
          <div>
            <p className="font-headline text-headline-lg text-on-surface tabular-nums">
              {formatMoney(totalExpenses, currency)}
            </p>
            <p className="font-body text-body-md text-on-surface-variant">
              {limit > 0 ? `الحد الشهري: ${formatMoney(limit, currency)}` : 'الحد الشهري: غير محدد'}
            </p>
          </div>
        </article>

        {/* Total Savings */}
        <article className="h-full bg-surface-card text-on-surface-card rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-lg text-on-surface-variant">إجمالي المدخرات</h2>
            <span className="w-9 h-9 rounded-full bg-success-container text-on-success-container inline-flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                savings
              </span>
            </span>
          </header>
          <div>
            <p className="font-headline text-headline-lg text-on-surface tabular-nums">
              {formatMoney(totalSavings, currency)}
            </p>
            <p className="font-body text-body-md text-on-surface-variant">
              {savingsGoal > 0 ? `الهدف: ${formatMoney(savingsGoal, currency)} / شهر` : 'الهدف: غير محدد'}
            </p>
          </div>
          <footer>
            <button
              type="button"
              onClick={openSavingsModal}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-success-container/70 text-on-success-container hover:bg-success-container text-label-md font-label transition-colors duration-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                add
              </span>
              <span>إضافة للادخار</span>
            </button>
          </footer>
        </article>
      </section>

      {/* Monthly Budget Progress + Visual Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        {/* Budget Progress Bar */}
        <article className="lg:col-span-7 bg-surface-card rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-sm text-on-surface">
                تقدّم الميزانية الشهرية
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                متابعة مصاريفك مقارنة بالحد الشهري المحدد
              </p>
            </div>
            <span className="px-gutter-md py-gutter-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-md tabular-nums whitespace-nowrap">
              {pct}% مستخدم
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <div className="w-full h-4 rounded-full bg-surface-muted overflow-hidden p-gutter-xs">
              <div
                className={`h-full rounded-full transition-all duration-surface-enter ${
                  pct >= 100
                    ? 'bg-error'
                    : 'bg-gradient-to-l from-dusty-rose to-primary'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-label-md font-label text-on-surface-variant tabular-nums">
              <span>المصروف: {formatMoney(totalExpenses, currency)}</span>
              <span>الحد: {formatMoney(limit, currency)}</span>
            </div>
          </div>

          <div className="rounded-lg bg-gradient-to-l from-warm-cream to-light-beige border border-outline-subtle p-gutter-md flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-primary text-title-lg material-symbols-filled shrink-0" aria-hidden="true">
                stars
              </span>
              <p className="font-body text-body-md text-on-surface">
                {limit <= 0
                  ? 'حدّدي راتبكِ وحد الإنفاق الشهري للبدء في متابعة ميزانيتكِ.'
                  : leftInLimit >= 0
                  ? `لا يزال لديك ${formatMoney(leftInLimit, currency)} ضمن حد الإنفاق المخطط له.`
                  : `لقد تجاوزت حد الإنفاق المخطط بمقدار ${formatMoney(Math.abs(leftInLimit), currency)}.`}
              </p>
            </div>
          </div>
        </article>

        {/* Visual Summary of Income, Expenses & Savings */}
        <article className="lg:col-span-5 bg-surface-card rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-sm text-on-surface">الملخص البصري الشهري</h2>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="font-label text-label-md text-primary hover:underline whitespace-nowrap cursor-pointer"
            >
              الخريطة الكاملة
            </button>
          </div>

          <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between font-label text-label-md">
                <span className="text-on-surface">الدخل</span>
                <span className="text-on-surface tabular-nums">{formatMoney(totalIncome, currency)}</span>
              </div>
              <div className="w-full h-3 rounded-full bg-surface-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary-soft transition-all duration-surface-enter"
                  style={{ width: maxFlow > 0 ? `${Math.round((totalIncome / maxFlow) * 100)}%` : '0%' }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between font-label text-label-md">
                <span className="text-on-surface">المصاريف</span>
                <span className="text-on-surface tabular-nums">{formatMoney(totalExpenses, currency)}</span>
              </div>
              <div className="w-full h-3 rounded-full bg-surface-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-surface-enter"
                  style={{ width: maxFlow > 0 ? `${Math.round((totalExpenses / maxFlow) * 100)}%` : '0%' }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between font-label text-label-md">
                <span className="text-on-surface">المدخرات</span>
                <span className="text-on-surface tabular-nums">{formatMoney(totalSavings, currency)}</span>
              </div>
              <div className="w-full h-3 rounded-full bg-surface-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-success transition-all duration-surface-enter"
                  style={{ width: maxFlow > 0 ? `${Math.round((totalSavings / maxFlow) * 100)}%` : '0%' }}
                />
              </div>
            </div>
          </div>
        </article>
      </section>

      {/* Recent Transactions with Filters */}
      <section className="bg-surface-card rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-md text-on-surface">أحدث المعاملات</h2>
            <p className="font-body text-body-md text-on-surface-variant">
              تصفية حسب الفئة أو التاريخ، مع إمكانية التعديل أو الحذف
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <select
              aria-label="تصفية حسب الفئة"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="rounded-full bg-surface border border-outline px-gutter-md py-gutter-xs font-label text-label-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none cursor-pointer"
            >
              <option value="All">كل الفئات</option>
              {TX_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <input
              type="date"
              aria-label="تصفية حسب التاريخ"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="rounded-full bg-surface border border-outline px-gutter-md py-gutter-xs font-label text-label-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />

            <button
              type="button"
              onClick={() => {
                setFilterCategory('All');
                setFilterDate('');
              }}
              className="px-gutter-md py-gutter-xs rounded-full bg-surface-muted text-on-surface-variant hover:text-on-surface font-label text-label-md cursor-pointer"
            >
              إعادة ضبط
            </button>
          </div>
        </div>

        <div className="flex flex-col divide-y divide-outline-subtle">
          {dataLoading ? (
            <div className="py-gutter-xl text-center text-on-surface-variant font-body text-body-md">
              جارٍ تحميل معاملاتكِ...
            </div>
          ) : monthTransactions.length === 0 ? (
            <div className="py-gutter-xl text-center text-on-surface-variant font-body text-body-md">
              لا توجد معاملات مسجلة بعد. ابدئي بإضافة مصروف أو دخل جديد.
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="py-gutter-xl text-center text-on-surface-variant font-body text-body-md">
              لا توجد معاملات مطابقة للتصفية الحالية.
            </div>
          ) : (
            filteredTransactions.map((t) => {
              const isIncome = t.type === 'income';
              const icon = CATEGORY_ICONS[t.category] || 'receipt';
              return (
                <div
                  key={t.id}
                  className="py-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                >
                  <div className="flex items-center gap-gutter-md">
                    <span
                      className={`w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 ${
                        isIncome
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-primary-container text-on-primary-container'
                      }`}
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        {icon}
                      </span>
                    </span>
                    <div>
                      <p className="font-title text-title-md text-on-surface">{t.title}</p>
                      <p className="font-label text-label-md text-on-surface-variant">
                        {t.category} · {t.date}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-gutter-md">
                    <span
                      className={`font-title text-title-md tabular-nums ${
                        isIncome ? 'text-success' : 'text-on-surface'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatMoney(t.amount, currency)}
                    </span>
                    <div className="flex items-center gap-gutter-xs">
                      <button
                        type="button"
                        onClick={() => openTxModal(t.type, t)}
                        aria-label="تعديل المعاملة"
                        className="w-8 h-8 rounded-full bg-surface-muted text-on-surface hover:bg-primary-container inline-flex items-center justify-center cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          edit
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteTransaction(t.id)}
                        aria-label="حذف المعاملة"
                        className="w-8 h-8 rounded-full bg-surface-muted text-error hover:bg-error-container inline-flex items-center justify-center cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Add / Edit Transaction Modal */}
      {txModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-dark-brown/40 flex items-center justify-center p-gutter-md"
        >
          <div className="bg-surface-card rounded-xl border border-outline-subtle shadow-lg w-full max-w-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-headline-md text-on-surface">
                {txEditingId
                  ? 'تعديل المعاملة'
                  : txType === 'income'
                  ? 'إضافة دخل'
                  : 'إضافة مصروف'}
              </h3>
              <button
                type="button"
                onClick={() => setTxModalOpen(false)}
                aria-label="إغلاق النافذة"
                className="w-9 h-9 rounded-full bg-surface-muted text-on-surface inline-flex items-center justify-center hover:bg-primary-container cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <form onSubmit={(e) => void handleTxSubmit(e)} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">الوصف</span>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={txTitle}
                  onChange={(e) => setTxTitle(e.target.value)}
                  placeholder="مثال: تسوق البقالة الأسبوعي"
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
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    placeholder="2500"
                    className="w-full rounded-md bg-surface text-on-surface border border-outline px-gutter-md py-gutter-sm text-body-md tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">التاريخ</span>
                  <input
                    type="date"
                    required
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    className="w-full rounded-md bg-surface text-on-surface border border-outline px-gutter-md py-gutter-sm text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">الفئة</span>
                <select
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value as TxCategory)}
                  className="w-full rounded-md bg-surface text-on-surface border border-outline px-gutter-md py-gutter-sm text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                >
                  {TX_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm">
                <button
                  type="button"
                  onClick={() => setTxModalOpen(false)}
                  className="px-gutter-lg py-gutter-sm rounded-full bg-surface-muted text-on-surface font-label text-label-lg cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={txSubmitting}
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-lg shadow-sm hover:bg-on-primary-container disabled:opacity-60 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md material-symbols-filled" aria-hidden="true">
                    auto_awesome
                  </span>
                  <span>{txSubmitting ? 'جارٍ الحفظ...' : 'حفظ المعاملة'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Salary Modal */}
      {salaryModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-dark-brown/40 flex items-center justify-center p-gutter-md"
        >
          <div className="bg-surface-card rounded-xl border border-outline-subtle shadow-lg w-full max-w-sm p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-headline-md text-on-surface">تعديل الراتب الشهري</h3>
              <button
                type="button"
                onClick={() => setSalaryModalOpen(false)}
                aria-label="إغلاق نافذة الراتب"
                className="w-9 h-9 rounded-full bg-surface-muted text-on-surface inline-flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <form onSubmit={(e) => void handleSalarySubmit(e)} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  الراتب الشهري ({currency})
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={salaryInput}
                  onChange={(e) => setSalaryInput(e.target.value)}
                  className="w-full rounded-md bg-surface text-on-surface border border-outline px-gutter-md py-gutter-sm text-body-md tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>
              <div className="flex items-center justify-end gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setSalaryModalOpen(false)}
                  className="px-gutter-lg py-gutter-sm rounded-full bg-surface-muted text-on-surface font-label text-label-lg cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={salarySubmitting}
                  className="px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-lg shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  {salarySubmitting ? 'جارٍ الحفظ...' : 'حفظ الراتب'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Savings Deposit Modal */}
      {savingsModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-dark-brown/40 flex items-center justify-center p-gutter-md"
        >
          <div className="bg-surface-card rounded-xl border border-outline-subtle shadow-lg w-full max-w-sm p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-headline-md text-on-surface">إيداع مبلغ في المدخرات</h3>
              <button
                type="button"
                onClick={() => setSavingsModalOpen(false)}
                aria-label="إغلاق نافذة الادخار"
                className="w-9 h-9 rounded-full bg-surface-muted text-on-surface inline-flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <form onSubmit={(e) => void handleSavingsSubmit(e)} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  المبلغ المدخر ({currency})
                </span>
                <input
                  type="number"
                  min="1"
                  step="any"
                  required
                  value={savingsAmount}
                  onChange={(e) => setSavingsAmount(e.target.value)}
                  placeholder="5000"
                  className="w-full rounded-md bg-surface text-on-surface border border-outline px-gutter-md py-gutter-sm text-body-md tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">التاريخ</span>
                <input
                  type="date"
                  required
                  value={savingsDate}
                  onChange={(e) => setSavingsDate(e.target.value)}
                  className="w-full rounded-md bg-surface text-on-surface border border-outline px-gutter-md py-gutter-sm text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">ملاحظة</span>
                <input
                  type="text"
                  maxLength={160}
                  value={savingsNote}
                  onChange={(e) => setSavingsNote(e.target.value)}
                  placeholder="مثال: ادخار الطوارئ"
                  className="w-full rounded-md bg-surface text-on-surface border border-outline px-gutter-md py-gutter-sm text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>
              <div className="flex items-center justify-end gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setSavingsModalOpen(false)}
                  className="px-gutter-lg py-gutter-sm rounded-full bg-surface-muted text-on-surface font-label text-label-lg cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingsSubmitting}
                  className="px-gutter-lg py-gutter-sm rounded-full bg-success text-on-success font-label text-label-lg shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  {savingsSubmitting ? 'جارٍ الحفظ...' : 'حفظ الإيداع'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
