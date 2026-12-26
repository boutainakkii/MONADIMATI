import React, { useMemo, useState } from 'react';
import { useBudget } from '../context/BudgetContext';
import { REPORT_MONTHS, SAVINGS_MONTHS, formatMoney } from '../types';

const PALETTE = [
  '#824F61',
  '#D99BAF',
  '#F6DCE5',
  '#C4A69D',
  '#A18B93',
  '#D9C0C9',
  '#E7E2D9',
];

export const ReportsPage: React.FC = () => {
  const { profile, transactions, savingsEntries, deleteSavingsEntry } = useBudget();
  const [mode, setMode] = useState<'monthly' | 'weekly'>('monthly');

  const currency = profile.currency || 'د.ج';

  const expenses = useMemo(() => {
    const base = transactions.filter((t) => t.type === 'expense');
    if (mode === 'weekly') {
      return base.filter((t) => t.date >= '2026-12-18');
    }
    return base;
  }, [transactions, mode]);

  const categoryEntries = useMemo(() => {
    const byCat: Record<string, number> = {};
    expenses.forEach((t) => {
      byCat[t.category] = (byCat[t.category] || 0) + Number(t.amount || 0);
    });
    return Object.keys(byCat)
      .map((name) => ({ name, amount: byCat[name] }))
      .sort((a, b) => b.amount - a.amount);
  }, [expenses]);

  const totalSpent = useMemo(
    () => categoryEntries.reduce((s, e) => s + e.amount, 0),
    [categoryEntries]
  );

  const highest = categoryEntries[0] || null;

  const monthlyFlow = useMemo(() => {
    return REPORT_MONTHS.map((mk) => {
      const monthTx = transactions.filter((t) => t.date && t.date.startsWith(mk.key));
      let inc = monthTx
        .filter((t) => t.type === 'income')
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      if (mk.key === '2026-12') {
        inc += Number(profile.salary || 0);
      }
      const exp = monthTx
        .filter((t) => t.type === 'expense')
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      return { key: mk.key, label: mk.label, inc, exp };
    });
  }, [transactions, profile.salary]);

  const novExp = monthlyFlow[2]?.exp || 0;
  const decExp = monthlyFlow[3]?.exp || 0;
  const momDiff = decExp - novExp;
  const momPct = novExp > 0 ? Math.round((Math.abs(momDiff) / novExp) * 100) : 0;

  const maxFlowVal = useMemo(
    () => Math.max(0, ...monthlyFlow.map((m) => Math.max(m.inc, m.exp))),
    [monthlyFlow]
  );

  // Pie / Donut geometry
  const cx = 110;
  const cy = 110;
  const r = 82;
  const circ = 2 * Math.PI * r;
  let runningOffset = 0;

  // Savings growth cumulative series from real savingsEntries
  const currentSav = Number(profile.savingsDeposits || 0);
  const savingsPoints = useMemo(() => {
    let running = 0;
    const pts = SAVINGS_MONTHS.map((m) => {
      const monthSum = savingsEntries
        .filter((e) => e.date.startsWith(m.key))
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      running += monthSum;
      return { label: m.label, val: running };
    });
    // If user updated cumulative savings directly without individual entries
    if (savingsEntries.length === 0 && currentSav > 0) {
      pts[pts.length - 1].val = currentSav;
    }
    return pts;
  }, [savingsEntries, currentSav]);

  const maxSavVal = Math.max(currentSav, ...savingsPoints.map((p) => p.val));
  const savCoords = savingsPoints.map((p, i) => ({
    x: 35 + i * 85,
    y: maxSavVal > 0 ? 135 - Math.round((p.val / maxSavVal) * 105) : 135,
    label: p.label,
    val: p.val,
  }));
  const savPoly = savCoords.map((c) => `${c.x},${c.y}`).join(' ');
  const savArea = `35,140 ${savPoly} ${savCoords[savCoords.length - 1]?.x ?? 375},140`;

  return (
    <>
      {/* Header & Report Period Toggle */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-surface">
            الخريطة والتقارير المالية
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            افهمي عاداتك في الإنفاق من خلال رسوم بيانية واضحة بألوان وردية وبيج هادئة.
          </p>
        </div>
        <div className="inline-flex rounded-full bg-light-beige p-gutter-xs border border-outline-subtle self-start">
          <button
            type="button"
            onClick={() => setMode('monthly')}
            className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors cursor-pointer ${
              mode === 'monthly' ? 'bg-primary text-on-primary' : 'text-on-surface hover:bg-primary-container/50'
            }`}
          >
            التقرير الشهري
          </button>
          <button
            type="button"
            onClick={() => setMode('weekly')}
            className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors cursor-pointer ${
              mode === 'weekly' ? 'bg-primary text-on-primary' : 'text-on-surface hover:bg-primary-container/50'
            }`}
          >
            التقرير الأسبوعي
          </button>
        </div>
      </section>

      {/* Highlights Row: Highest Spending Category + Month-over-Month Comparison */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-stretch">
        <article className="h-full bg-gradient-to-br from-pastel-pink to-light-beige rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex items-center justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-md text-on-primary-container">
              أعلى فئة إنفاقاً
            </span>
            <h2 className="font-headline text-headline-lg text-on-surface">
              {highest ? highest.name : 'لا توجد بيانات'}
            </h2>
            <p className="font-body text-body-md text-on-surface-variant tabular-nums">
              {highest
                ? `${formatMoney(highest.amount, currency)} · ${
                    totalSpent > 0 ? Math.round((highest.amount / totalSpent) * 100) : 0
                  }% من الإنفاق`
                : 'أضيفي مصاريف لعرض أعلى فئة إنفاقاً'}
            </p>
          </div>
          <span className="w-12 h-12 rounded-full bg-surface-card text-primary inline-flex items-center justify-center shadow-sm shrink-0">
            <span className="material-symbols-outlined text-headline-md material-symbols-filled" aria-hidden="true">
              auto_awesome
            </span>
          </span>
        </article>

        <article className="h-full bg-surface-card rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex items-center justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-md text-on-surface-variant">
              مقارنة الشهر الحالي بالسابق
            </span>
            <h2 className="font-headline text-headline-lg text-on-surface tabular-nums">
              {novExp > 0 ? `${momDiff > 0 ? '+' : ''}${formatMoney(momDiff, currency)}` : formatMoney(0, currency)}
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              {novExp > 0
                ? momDiff <= 0
                  ? `إنفاق أقل بنسبة ${momPct}% مقارنة بشهر نوفمبر (${formatMoney(novExp, currency)})`
                  : `إنفاق أعلى بنسبة ${momPct}% مقارنة بشهر نوفمبر (${formatMoney(novExp, currency)})`
                : 'سيتم احتساب المقارنة تلقائياً عند توفر بيانات شهرين'}
            </p>
          </div>
          <span
            className={`w-12 h-12 rounded-full inline-flex items-center justify-center shrink-0 ${
              novExp > 0 && momDiff > 0
                ? 'bg-error-container text-on-error-container'
                : 'bg-success-container text-on-success-container'
            }`}
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              {novExp > 0 && momDiff > 0 ? 'trending_up' : 'trending_down'}
            </span>
          </span>
        </article>
      </section>

      {/* Monthly Spending Pie Chart & Category Distribution */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <article className="lg:col-span-5 bg-surface-card rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col items-center justify-between gap-gutter-md">
          <div className="w-full flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-on-surface">
              توزيع المصاريف الدائري
            </h2>
            <span className="font-label text-label-sm text-on-surface-variant">
              {mode === 'weekly' ? 'هذا الأسبوع' : 'ديسمبر 2026'}
            </span>
          </div>
          <div className="relative flex items-center justify-center my-gutter-sm">
            <svg width="220" height="220" viewBox="0 0 220 220" aria-label="مخطط دائري للإنفاق الشهري">
              {categoryEntries.length === 0 ? (
                <circle cx={cx} cy={cy} r={r} fill="none" stroke="#E7E2D9" strokeWidth="26" />
              ) : (
                categoryEntries.map((entry, idx) => {
                  const frac = totalSpent > 0 ? entry.amount / totalSpent : 0;
                  const dash = frac * circ;
                  const offset = runningOffset;
                  runningOffset += dash;
                  const color = PALETTE[idx % PALETTE.length];
                  return (
                    <circle
                      key={entry.name}
                      cx={cx}
                      cy={cy}
                      r={r}
                      fill="none"
                      stroke={color}
                      strokeWidth="26"
                      strokeDasharray={`${dash} ${circ}`}
                      strokeDashoffset={-offset}
                      transform={`rotate(-90 ${cx} ${cy})`}
                    />
                  );
                })
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="font-label text-label-sm text-on-surface-variant">الإجمالي</span>
              <span className="font-headline text-headline-sm text-on-surface tabular-nums">
                {formatMoney(totalSpent, currency)}
              </span>
            </div>
          </div>
          <p className="font-body text-body-md text-on-surface-variant text-center">
            كل توفير صغير يصنع فرقاً!
          </p>
        </article>

        <article className="lg:col-span-7 bg-surface-card rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-on-surface">
            خريطة الإنفاق حسب الفئة
          </h2>
          <div className="flex flex-col gap-gutter-md">
            {categoryEntries.length === 0 ? (
              <div className="py-gutter-xl text-center text-on-surface-variant font-body text-body-md">
                لا توجد مصاريف مسجلة في هذه الفترة لعرض توزيع الفئات.
              </div>
            ) : (
              categoryEntries.map((entry, idx) => {
                const pct = totalSpent > 0 ? Math.round((entry.amount / totalSpent) * 100) : 0;
                const color = PALETTE[idx % PALETTE.length];
                return (
                  <div key={entry.name} className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between font-label text-label-md">
                      <span className="inline-flex items-center gap-gutter-sm text-on-surface">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        {entry.name}
                      </span>
                      <span className="text-on-surface tabular-nums">
                        {formatMoney(entry.amount, currency)} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-surface-muted overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-surface-enter"
                        style={{ width: `${pct}%`, backgroundColor: color }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </article>
      </section>

      {/* Income vs Expenses & Savings Growth Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch">
        <article className="bg-surface-card rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-sm text-on-surface">
              الدخل الشهري مقابل المصاريف
            </h2>
            <div className="flex items-center gap-gutter-md font-label text-label-sm text-on-surface-variant">
              <span className="inline-flex items-center gap-gutter-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-pastel-pink border border-outline" />{' '}
                الدخل
              </span>
              <span className="inline-flex items-center gap-gutter-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" /> المصاريف
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            {maxFlowVal <= 0 ? (
              <div className="py-gutter-xl text-center text-on-surface-variant font-body text-body-md">
                أضيفي دخلاً أو مصاريف لعرض الرسم البياني.
              </div>
            ) : (
              <svg viewBox="0 0 420 180" className="w-full h-44">
                {monthlyFlow.map((m, i) => {
                  const x = 35 + i * 95;
                  const incH = Math.round((m.inc / maxFlowVal) * 120);
                  const expH = Math.round((m.exp / maxFlowVal) * 120);
                  return (
                    <g key={m.key}>
                      <rect
                        x={x}
                        y={140 - incH}
                        width="24"
                        height={incH}
                        rx="6"
                        fill="#F6DCE5"
                        stroke="#D9C0C9"
                      />
                      <rect
                        x={x + 28}
                        y={140 - expH}
                        width="24"
                        height={expH}
                        rx="6"
                        fill="#824F61"
                      />
                      <text
                        x={x + 26}
                        y="164"
                        textAnchor="middle"
                        fill="#6D5960"
                        fontSize="12"
                        fontFamily="Cairo, sans-serif"
                      >
                        {m.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </div>
        </article>

        <article className="bg-surface-card rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-sm text-on-surface">نمو المدخرات</h2>
            <span className="px-gutter-md py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums">
              {currentSav > 0 ? formatMoney(currentSav, currency) : '0%'}
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            {currentSav <= 0 && savingsEntries.length === 0 ? (
              <div className="py-gutter-xl text-center text-on-surface-variant font-body text-body-md">
                لا توجد مدخرات مسجلة بعد لعرض منحنى النمو.
              </div>
            ) : (
              <svg viewBox="0 0 420 180" className="w-full h-44">
                <polygon points={savArea} fill="#F6DCE5" opacity="0.55" />
                <polyline
                  points={savPoly}
                  fill="none"
                  stroke="#824F61"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {savCoords.map((c) => (
                  <g key={c.label}>
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r="5"
                      fill="#FFFFFF"
                      stroke="#824F61"
                      strokeWidth="2.5"
                    />
                    <text
                      x={c.x}
                      y="164"
                      textAnchor="middle"
                      fill="#6D5960"
                      fontSize="12"
                      fontFamily="Cairo, sans-serif"
                    >
                      {c.label}
                    </text>
                  </g>
                ))}
              </svg>
            )}
          </div>
        </article>
      </section>

      {/* Savings Deposits History */}
      {savingsEntries.length > 0 && (
        <section className="bg-surface-card rounded-xl border border-outline-subtle shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-on-surface">سجل إيداعات الادخار</h2>
            <span className="font-label text-label-md text-on-surface-variant">
              {savingsEntries.length} عمليات
            </span>
          </div>
          <div className="flex flex-col divide-y divide-outline-subtle">
            {savingsEntries.map((entry) => (
              <div
                key={entry.id}
                className="py-gutter-sm flex items-center justify-between gap-gutter-sm"
              >
                <div>
                  <p className="font-title text-title-md text-on-surface">
                    {entry.note || 'إيداع مدخرات'}
                  </p>
                  <p className="font-label text-label-md text-on-surface-variant">{entry.date}</p>
                </div>
                <div className="flex items-center gap-gutter-sm">
                  <span className="font-title text-title-md text-success tabular-nums">
                    +{formatMoney(entry.amount, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => void deleteSavingsEntry(entry)}
                    aria-label="حذف الإيداع"
                    className="w-8 h-8 rounded-full bg-surface-muted text-error hover:bg-error-container inline-flex items-center justify-center cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      delete
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
};
