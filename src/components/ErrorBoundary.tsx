import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'حدث خطأ غير متوقع في التطبيق.',
    };
  }

  override componentDidCatch(error: Error): void {
    console.error('Application Error:', error);
  }

  override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-surface-card border border-outline-subtle rounded-xl shadow-sm p-6 flex flex-col gap-4 text-center">
            <span className="w-12 h-12 mx-auto rounded-full bg-error-container text-on-error-container inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                error
              </span>
            </span>
            <h1 className="font-headline text-headline-md text-on-surface">
              عذراً، حدث خطأ غير متوقع
            </h1>
            <p className="font-body text-body-md text-on-surface-variant break-words">
              {this.state.message.startsWith('{')
                ? 'تعذر إكمال العملية في قاعدة البيانات. يرجى المحاولة مرة أخرى أو إعادة تحميل الصفحة.'
                : this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mx-auto px-6 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
