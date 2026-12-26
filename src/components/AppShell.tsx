import React from 'react';
import { PageId } from '../types';
import { useBudget } from '../context/BudgetContext';
import { UserAvatar } from './UserAvatar';

interface AppShellProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: PageId; label: string; mobileLabel: string; icon: string }[] = [
  { id: 'dashboard', label: 'لوحة القيادة', mobileLabel: 'الرئيسية', icon: 'dashboard' },
  { id: 'profile', label: 'معلوماتي الشخصية', mobileLabel: 'حسابي', icon: 'person' },
  { id: 'upcoming', label: 'المصاريف القادمة', mobileLabel: 'القادمة', icon: 'calendar_month' },
  { id: 'reports', label: 'الخريطة والتقارير', mobileLabel: 'التقارير', icon: 'pie_chart' },
];

const StarLogo: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
  </svg>
);

export const AppShell: React.FC<AppShellProps> = ({ activePage, onNavigate, children }) => {
  const {
    user,
    profile,
    authReady,
    authPromptOpen,
    authError,
    signingIn,
    openAuthPrompt,
    closeAuthPrompt,
    signInWithGoogle,
  } = useBudget();

  const displayName = profile.name || user?.displayName || 'حسابي الشخصي';
  const currencyLabel = `العملة: ${profile.currency || 'د.ج'}`;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface text-on-surface">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 bg-light-beige border-l border-outline-subtle min-h-screen flex-col justify-between p-gutter-lg sticky top-0 h-screen">
        <div className="flex flex-col gap-gutter-xl">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-gutter-sm text-on-surface text-right cursor-pointer"
          >
            <span className="w-10 h-10 rounded-full bg-gradient-to-br from-pastel-pink to-dusty-rose text-on-primary-soft inline-flex items-center justify-center shadow-sm shrink-0">
              <StarLogo size={20} />
            </span>
            <span className="min-w-0">
              <span className="font-headline text-headline-sm text-on-surface block leading-tight">
                ميزانيتي الوردية
              </span>
              <span className="font-label text-label-sm text-on-surface-variant block">
                مفكرة مالية شخصية
              </span>
            </span>
          </button>

          <nav aria-label="التنقل الرئيسي" className="flex flex-col gap-gutter-xs">
            {NAV_ITEMS.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onNavigate(item.id)}
                  className={`flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full transition-colors duration-state-change text-right w-full cursor-pointer ${
                    isActive
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface hover:bg-primary-container hover:text-on-primary-container'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-title-md ${isActive ? 'material-symbols-filled' : ''}`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span className="font-label text-label-lg whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-gutter-md">
          <div className="rounded-xl bg-gradient-to-br from-pastel-pink to-warm-cream border border-outline-subtle p-gutter-md">
            <div className="flex items-center gap-gutter-xs text-primary mb-gutter-xs">
              <span className="material-symbols-outlined text-title-md material-symbols-filled" aria-hidden="true">
                auto_awesome
              </span>
              <span className="font-label text-label-sm">رسالة تحفيزية</span>
            </div>
            <p className="font-body text-body-md text-on-surface text-pretty">
              كل توفير صغير يصنع فرقاً!
            </p>
          </div>

          {authReady && !user ? (
            <button
              type="button"
              onClick={openAuthPrompt}
              className="flex items-center justify-center gap-gutter-sm p-gutter-sm rounded-xl bg-surface-card border border-outline hover:border-primary hover:bg-primary-container/40 text-on-surface transition-colors duration-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">
                login
              </span>
              <span className="font-label text-label-lg">تسجيل الدخول وحفظ البيانات</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="flex items-center gap-gutter-sm p-gutter-sm rounded-xl bg-surface-card border border-outline-subtle hover:border-primary-soft transition-colors duration-state-change text-right w-full cursor-pointer"
            >
              <UserAvatar src={user?.photoURL} className="w-10 h-10 rounded-full object-cover shrink-0" />
              <div className="min-w-0">
                <p className="font-label text-label-lg text-on-surface truncate">{displayName}</p>
                <p className="font-label text-label-sm text-on-surface-variant truncate">{currencyLabel}</p>
              </div>
            </button>
          )}
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="lg:hidden bg-surface-card border-b border-outline-subtle px-gutter-md py-gutter-sm flex items-center justify-between sticky top-0 z-30">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-gutter-sm"
          >
            <span className="w-8 h-8 rounded-full bg-gradient-to-br from-pastel-pink to-dusty-rose text-on-primary-soft inline-flex items-center justify-center">
              <StarLogo size={16} />
            </span>
            <span className="font-headline text-headline-sm text-on-surface">ميزانيتي الوردية</span>
          </button>

          {authReady && !user ? (
            <button
              type="button"
              onClick={openAuthPrompt}
              className="px-gutter-md py-gutter-xs rounded-full bg-primary text-on-primary font-label text-label-md whitespace-nowrap"
            >
              دخول
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              aria-label="معلوماتي الشخصية"
              className="rounded-full"
            >
              <UserAvatar
                src={user?.photoURL}
                className="w-8 h-8 rounded-full object-cover border border-outline"
              />
            </button>
          )}
        </header>

        <main
          className={`flex-1 w-full mx-auto px-gutter-md py-gutter-lg lg:px-gutter-xl lg:py-gutter-xl pb-24 lg:pb-gutter-xl flex flex-col gap-gutter-lg ${
            activePage === 'profile' ? 'max-w-4xl' : 'max-w-6xl'
          }`}
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="التنقل على الجوال"
        className="fixed bottom-0 inset-x-0 z-40 bg-surface-card border-t border-outline-subtle px-gutter-sm py-gutter-xs flex items-center justify-around lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-lg transition-colors min-w-[64px] ${
                isActive ? 'text-primary' : 'text-on-surface-variant'
              }`}
            >
              <span
                className={`material-symbols-outlined text-title-lg ${isActive ? 'material-symbols-filled' : ''}`}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span className="font-label text-label-sm whitespace-nowrap">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Google Sign-In Modal */}
      {authPromptOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          className="fixed inset-0 z-50 bg-dark-brown/40 flex items-center justify-center p-gutter-md"
        >
          <div className="bg-surface-card rounded-xl border border-outline-subtle shadow-lg w-full max-w-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-10 h-10 rounded-full bg-gradient-to-br from-pastel-pink to-dusty-rose text-on-primary-soft inline-flex items-center justify-center shrink-0">
                  <StarLogo size={18} />
                </span>
                <div>
                  <h2 id="auth-modal-title" className="font-headline text-headline-md text-on-surface">
                    احفظي ميزانيتكِ بأمان
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant">
                    سجّلي الدخول لمزامنة بياناتكِ المالية وحفظها بشكل خاص.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeAuthPrompt}
                aria-label="إغلاق نافذة تسجيل الدخول"
                className="w-9 h-9 rounded-full bg-surface-muted text-on-surface inline-flex items-center justify-center hover:bg-primary-container shrink-0"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {authError && (
              <div className="rounded-lg bg-error-container text-on-error-container px-gutter-md py-gutter-sm font-body text-body-md">
                {authError}
              </div>
            )}

            <button
              type="button"
              disabled={signingIn}
              onClick={() => void signInWithGoogle()}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary shadow-sm hover:bg-on-primary-container transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md material-symbols-filled" aria-hidden="true">
                auto_awesome
              </span>
              <span className="font-label text-label-lg">
                {signingIn ? 'جارٍ تسجيل الدخول...' : 'المتابعة بحساب Google'}
              </span>
            </button>

            <button
              type="button"
              onClick={closeAuthPrompt}
              className="w-full px-gutter-lg py-gutter-sm rounded-full bg-surface-muted text-on-surface font-label text-label-lg hover:bg-primary-container/50 transition-colors cursor-pointer"
            >
              متابعة التصفح فقط
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
