import { useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/AppShell';
import { BudgetProvider } from './context/BudgetContext';
import { DashboardPage } from './pages/DashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { UpcomingExpensesPage } from './pages/UpcomingExpensesPage';
import { ReportsPage } from './pages/ReportsPage';
import { PageId } from './types';

function MainApp() {
  const [activePage, setActivePage] = useState<PageId>('dashboard');

  return (
    <AppShell activePage={activePage} onNavigate={setActivePage}>
      {activePage === 'dashboard' && <DashboardPage onNavigate={setActivePage} />}
      {activePage === 'profile' && <ProfilePage />}
      {activePage === 'upcoming' && <UpcomingExpensesPage />}
      {activePage === 'reports' && <ReportsPage />}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BudgetProvider>
        <MainApp />
      </BudgetProvider>
    </ErrorBoundary>
  );
}
