import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Calendar,
  CalendarCheck,
  CheckSquare,
  Compass,
  FileCheck,
  Flag,
  Flame,
  GraduationCap,
  HeartPulse,
  Laptop,
  LayoutDashboard,
  ListChecks,
  Menu,
  Moon,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sun,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/calendar', label: '2027 Calendar', icon: Calendar },
      { to: '/planner', label: 'Daily Planner', icon: CheckSquare },
    ],
  },
  {
    label: 'Planning',
    items: [
      { to: '/vision', label: 'Annual Vision & Rules', icon: Compass },
      { to: '/missions', label: 'Monthly Missions', icon: Flag },
      { to: '/weekly-review', label: 'Weekly Review', icon: CalendarCheck },
      { to: '/goals', label: 'Goals', icon: Target },
      { to: '/bucket-list', label: 'Bucket List', icon: ListChecks },
      { to: '/habits', label: 'Habit Tracker', icon: Flame },
    ],
  },
  {
    label: 'Development',
    items: [
      { to: '/exams', label: 'Gov Exams', icon: GraduationCap },
      { to: '/syllabus', label: 'Syllabus Tracker', icon: BookOpen },
      { to: '/mock-tests', label: 'Mock Tests', icon: FileCheck },
      { to: '/career', label: 'Tech & Career', icon: Laptop },
      { to: '/freelancing', label: 'Freelancing', icon: Briefcase },
    ],
  },
  {
    label: 'Personal',
    items: [
      { to: '/finance', label: 'Finance', icon: Wallet },
      { to: '/health', label: 'Health', icon: HeartPulse },
      { to: '/journal', label: 'Journal', icon: NotebookPen },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
      { to: '/settings', label: 'Settings & Backup', icon: Settings },
    ],
  },
];

export const AppLayout: React.FC = () => {
  const { settings, setTheme } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleTheme = () => {
    const next = settings.theme === 'dark' ? 'light' : 'dark';
    void setTheme(next);
  };

  const navContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[var(--border-color)] px-4 py-4">
        {!collapsed && (
          <div className="min-w-0">
            <div className="truncate text-sm font-bold tracking-tight text-[var(--text-primary)]">
              {settings.appName}
            </div>
            <div className="truncate text-[11px] font-medium text-[#5146C7] dark:text-[#8E82F0]">
              2027 Transformation
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:inline-flex rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <div className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {group.label}
              </div>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-[#5146C7] text-white shadow-sm'
                          : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                      }`
                    }
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-[var(--border-color)] p-3">
        <button
          type="button"
          onClick={toggleTheme}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
        >
          {settings.theme === 'dark' ? (
            <>
              <Sun className="h-4 w-4 text-amber-400" />
              {!collapsed && <span>Light Mode</span>}
            </>
          ) : (
            <>
              <Moon className="h-4 w-4 text-[#5146C7]" />
              {!collapsed && <span>Dark Mode</span>}
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-[var(--border-color)] bg-[var(--bg-surface)] transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {navContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-50 flex w-64 flex-col bg-[var(--bg-surface)] shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
            {navContent(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col pb-16 lg:pb-0">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-surface)]/95 px-4 py-3 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-1.5 text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold">{settings.appName}</span>
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
            aria-label="Toggle theme"
          >
            {settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-[var(--border-color)] bg-[var(--bg-surface)] py-2 lg:hidden"
        aria-label="Mobile quick navigation"
      >
        {[
          { to: '/', label: 'Home', icon: LayoutDashboard },
          { to: '/calendar', label: 'Calendar', icon: Calendar },
          { to: '/planner', label: 'Planner', icon: CheckSquare },
          { to: '/habits', label: 'Habits', icon: Flame },
          { to: '/goals', label: 'Goals', icon: Target },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium ${
                  isActive ? 'text-[#5146C7] dark:text-[#8E82F0]' : 'text-[var(--text-muted)]'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};
