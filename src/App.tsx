import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { AppLayout } from './components/layout/AppLayout';
import { TreeLogo } from './components/ui/TreeLogo';
import { DashboardPage } from './pages/DashboardPage';
import { CalendarPage } from './pages/CalendarPage';
import { DailyPlannerPage } from './pages/DailyPlannerPage';
import { VisionPage } from './pages/VisionPage';
import { MissionsPage } from './pages/MissionsPage';
import { GoalsPage } from './pages/GoalsPage';
import { BucketListPage } from './pages/BucketListPage';
import { HabitsPage } from './pages/HabitsPage';
import { SettingsPage } from './pages/SettingsPage';
import { ExamsPage } from './pages/ExamsPage';
import { SyllabusPage } from './pages/SyllabusPage';
import { MockTestsPage } from './pages/MockTestsPage';
import { TechCareerPage } from './pages/TechCareerPage';
import { WeeklyReviewPage } from './pages/WeeklyReviewPage';
import { FinancePage } from './pages/FinancePage';
import { FreelancePage } from './pages/FreelancePage';
import { HealthPage } from './pages/HealthPage';
import { JournalPage } from './pages/JournalPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { StreakTreePage } from './pages/StreakTreePage';
import { SchedulePage } from './pages/SchedulePage';

const AppRoutes: React.FC = () => {
  const { isReady } = useApp();

  if (!isReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[var(--bg-app)] text-sm text-[var(--text-muted)]">
        <TreeLogo className="h-16 w-auto" />
        Initializing Stream Maintainer 2027...
      </div>
    );
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/planner" element={<DailyPlannerPage />} />
        <Route path="/planner/:date" element={<DailyPlannerPage />} />
        <Route path="/schedule" element={<SchedulePage />} />
        <Route path="/streak-tree" element={<StreakTreePage />} />
        <Route path="/vision" element={<VisionPage />} />
        <Route path="/missions" element={<MissionsPage />} />
        <Route path="/goals" element={<GoalsPage />} />
        <Route path="/bucket-list" element={<BucketListPage />} />
        <Route path="/habits" element={<HabitsPage />} />
        <Route path="/weekly-review" element={<WeeklyReviewPage />} />
        <Route path="/exams" element={<ExamsPage />} />
        <Route path="/syllabus" element={<SyllabusPage />} />
        <Route path="/mock-tests" element={<MockTestsPage />} />
        <Route path="/career" element={<TechCareerPage />} />
        <Route path="/freelancing" element={<FreelancePage />} />
        <Route path="/finance" element={<FinancePage />} />
        <Route path="/health" element={<HealthPage />} />
        <Route path="/journal" element={<JournalPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;
