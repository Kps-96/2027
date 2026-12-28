import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Calendar,
  CalendarCheck,
  CalendarRange,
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
  Sprout,
  Sun,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TreeLogo } from '../ui/TreeLogo';
import { db } from '../../database/db';
import { computeStreak, getCompletedDayDates } from '../../services/streakService';

// Plain-English one-liners shown in the phone menu, so anyone can tell
// what each section does without guessing. ("desc" = short description.)
const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', desc: 'Today at a glance', icon: LayoutDashboard },
      { to: '/calendar', label: '2027 Calendar', desc: 'See the full year, plan any day', icon: Calendar },
      { to: '/planner', label: 'Daily Planner', desc: 'Plan today, hour by hour', icon: CheckSquare },
      { to: '/schedule', label: 'Day Schedule', desc: 'Today’s hour-by-hour routine', icon: CalendarRange },
      { to: '/streak-tree', label: 'Streak Tree', desc: 'Your tree grows with your streak', icon: Sprout },
    ],
  },
  {
    label: 'Planning',
    items: [
      { to: '/vision', label: 'Annual Vision & Rules', desc: 'Your big picture for 2027', icon: Compass },
      { to: '/missions', label: 'Monthly Missions', desc: 'One main goal for each month', icon: Flag },
      { to: '/weekly-review', label: 'Weekly Review', desc: 'Look back at your week', icon: CalendarCheck },
      { to: '/goals', label: 'Goals', desc: 'Your top goals and progress', icon: Target },
      { to: '/bucket-list', label: 'Bucket List', desc: 'Things you want to do and buy', icon: ListChecks },
      { to: '/habits', label: 'Habit Tracker', desc: 'Daily habits, day by day', icon: Flame },
    ],
  },
  {
    label: 'Study & Career',
    items: [
      { to: '/exams', label: 'Government Exams', desc: 'Exams you are preparing for', icon: GraduationCap },
      { to: '/syllabus', label: 'Syllabus Tracker', desc: 'What to study, topic by topic', icon: BookOpen },
      { to: '/mock-tests', label: 'Mock Tests', desc: 'Practice tests and your scores', icon: FileCheck },
      { to: '/career', label: 'Tech & Career', desc: 'Tech skills and job plan', icon: Laptop },
      { to: '/freelancing', label: 'Freelancing', desc: 'Lo-Velora client work', icon: Briefcase },
    ],
  },
  {
    label: 'Personal',
    items: [
      { to: '/finance', label: 'Finance', desc: 'Money in, money out, savings', icon: Wallet },
      { to: '/health', label: 'Health', desc: 'Sleep, exercise and wellness', icon: HeartPulse },
      { to: '/journal', label: 'Journal', desc: 'Your daily diary and notes', icon: NotebookPen },
    ],
  },
  {
    label: 'App Settings',
    items: [
      { to: '/analytics', label: 'Analytics', desc: 'Charts: how is my year going?', icon: BarChart3 },
      { to: '/settings', label: 'Settings & Backup', desc: 'Theme, timings and backup', icon: Settings },
    ],
  },
];

// The 4 pages pinned to the phone bottom bar. Everything else lives
// behind the "More" button so nothing is ever hidden or hard to find.
const BOTTOM_NAV = [
  { to: '/', label: 'Home', icon: LayoutDashboard },
  { to: '/calendar', label: 'Calendar', icon: Calendar },
  { to: '/planner', label: 'Planner', icon: CheckSquare },
  { to: '/habits', label: 'Habits', icon: Flame },
];

export const AppLayout: React.FC = () => {
  const { settings, setTheme, todayStr } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Live streak for the header chip and sidebar line. Derived only from
  // real planner records (Main Priority + a completed Top-3 task).
  const allPlans = useLiveQuery(() => db.dailyPlans.toArray(), []) ?? [];
  const allTasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const streak = useMemo(
    () => computeStreak(getCompletedDayDates(allPlans, allTasks), todayStr),
    [allPlans, allTasks, todayStr]
  );

  // New page = back to the top, like any phone app. Menu closes too.
  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  const toggleTheme = () => {
    const next = settings.theme === 'dark' ? 'light' : 'dark';
    void setTheme(next);
  };

  // `expanded` controls whether labels show. The phone menu always shows
  // labels + descriptions, even if the laptop sidebar is collapsed.
  const navContent = (
    expanded: boolean,
    showDescriptions: boolean,
    onNavigate?: () => void,
    showBranding = true
  ) => (
    <div className="flex h-full flex-col">
      {showBranding && (
      <div
        className={`border-b border-[var(--border-color)] px-4 py-4 ${
          expanded ? 'flex items-center justify-between gap-2' : 'flex flex-col items-center gap-2'
        }`}
      >
        {expanded ? (
          <div className="flex min-w-0 items-center gap-2.5">
            <TreeLogo className="h-10 w-auto shrink-0" />
            <div className="min-w-0">
              <div className="text-[15px] font-bold leading-tight tracking-tight text-[var(--text-primary)]">
                {settings.appName}
              </div>
              <div className="truncate text-xs font-medium text-[#5146C7] dark:text-[#8E82F0]">
                My 2027 plan
              </div>
              <div className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {streak.currentStreak} · best {streak.longestStreak}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <>
            <TreeLogo className="h-8 w-auto" />
            <span className="sr-only">{settings.appName}</span>
          </>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] lg:inline-flex"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>
      )}

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {expanded && (
              <div className="mb-1.5 px-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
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
                      `flex min-h-[48px] items-center gap-3 rounded-xl px-3 py-2.5 transition-colors lg:min-h-0 lg:py-2 ${
                        isActive
                          ? 'bg-[#5146C7] text-white shadow-sm'
                          : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                      }`
                    }
                    title={expanded ? undefined : item.label}
                  >
                    <Icon className="h-5 w-5 shrink-0 lg:h-4 lg:w-4" />
                    {expanded && (
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-medium leading-tight lg:text-sm">
                          {item.label}
                        </span>
                        {showDescriptions && (
                          <span className="block truncate text-xs font-normal opacity-80">{item.desc}</span>
                        )}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-[var(--border-color)] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={toggleTheme}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] lg:min-h-0 lg:py-2 lg:text-xs"
        >
          {settings.theme === 'dark' ? (
            <>
              <Sun className="h-5 w-5 text-amber-400 lg:h-4 lg:w-4" />
              {expanded && <span>{showDescriptions ? 'Switch to light' : 'Light Mode'}</span>}
            </>
          ) : (
            <>
              <Moon className="h-5 w-5 text-[#5146C7] lg:h-4 lg:w-4" />
              {expanded && <span>{showDescriptions ? 'Switch to dark' : 'Dark Mode'}</span>}
            </>
          )}
        </button>
      </div>
    </div>
  );

  const onBottomNavPage = BOTTOM_NAV.some(
    (item) => item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Laptop Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col border-r border-[var(--border-color)] bg-[var(--bg-surface)] transition-all duration-200 lg:flex ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {navContent(!collapsed, false)}
      </aside>

      {/* Phone Menu (opens from the top bar "Menu" button and bottom "More") */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true" aria-label="All sections">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-50 flex w-[85vw] max-w-[320px] flex-col bg-[var(--bg-surface)] shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <TreeLogo className="h-8 w-auto shrink-0" />
                <div>
                  <div className="text-[15px] font-bold">All sections</div>
                  <div className="text-xs text-[var(--text-muted)]">Tap a section to open it</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1">{navContent(true, true, () => setMobileOpen(false), false)}</div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-0">
        {/* Phone Top Bar: three-line menu icon only (keeps the header compact) */}
        <header className="sticky top-0 z-30 flex items-center gap-1.5 border-b border-[var(--border-color)] bg-[var(--bg-surface)]/95 px-2.5 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            aria-label="Open menu — all sections"
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="min-w-0 flex-1 px-0.5">
            <div className="truncate text-sm font-bold leading-tight">{settings.appName}</div>
            <div className="hidden truncate text-[11px] leading-tight text-[var(--text-muted)] min-[400px]:block">2027 · My year plan</div>
          </div>
          {/* Streak chip + tree logo sit just left of the dark/light button */}
          <NavLink
            to="/streak-tree"
            className="flex min-h-[44px] shrink-0 items-center gap-0.5 rounded-full bg-amber-500/10 px-2 text-amber-600 dark:text-amber-400"
            aria-label={`Your streak: ${streak.currentStreak} days. Open Streak Tree`}
            title="Your streak — tap to open Streak Tree"
          >
            <Flame className="h-4 w-4" aria-hidden="true" />
            <span className="text-sm font-extrabold">{streak.currentStreak}</span>
          </NavLink>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
            aria-label={settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {settings.theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* Phone Bottom Bar: 4 daily pages + More (everything else) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex items-stretch justify-around border-t border-[var(--border-color)] bg-[var(--bg-surface)] shadow-[0_-2px_12px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="Quick navigation"
      >
        {BOTTOM_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex min-h-[60px] flex-1 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-semibold ${
                  isActive ? 'text-[#5146C7] dark:text-[#8E82F0]' : 'text-[var(--text-muted)]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex items-center justify-center rounded-full px-3.5 py-1 ${
                      isActive ? 'bg-[#5146C7]/10' : ''
                    }`}
                  >
                    <Icon className="h-[22px] w-[22px]" />
                  </span>
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className={`flex min-h-[60px] flex-1 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-semibold ${
            onBottomNavPage ? 'text-[var(--text-muted)]' : 'text-[#5146C7] dark:text-[#8E82F0]'
          }`}
          aria-label="Open menu — all sections"
        >
          <span
            className={`flex items-center justify-center rounded-full px-3.5 py-1 ${
              onBottomNavPage ? '' : 'bg-[#5146C7]/10'
            }`}
          >
            <Menu className="h-[22px] w-[22px]" />
          </span>
          <span>More</span>
        </button>
      </nav>
    </div>
  );
};
