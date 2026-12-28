import React, { createContext, useContext, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../database/db';
import {
  DEFAULT_SETTINGS,
  applySaturdayRuleMigration,
  seedDatabaseIfNeeded,
  seedGovtHolidays2027IfNeeded,
  seedPhase2To4IfNeeded,
} from '../database/seed';
import type { AppSettings, ThemePreference } from '../types';
import { getDefault2027Date, getTodayInTimezone } from '../utils/dateUtils';

interface AppContextValue {
  settings: AppSettings;
  isReady: boolean;
  todayStr: string;
  activePlanningDate: string;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  setTheme: (theme: ThemePreference) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    seedDatabaseIfNeeded()
      .then(() => seedPhase2To4IfNeeded())
      .then(() => seedGovtHolidays2027IfNeeded())
      .then(() => applySaturdayRuleMigration())
      .then(() => setIsReady(true))
      .catch((err) => {
        console.error('Database initialization failed:', err);
        setIsReady(true);
      });
  }, []);

  const liveSettings = useLiveQuery(() => db.settings.get('default'), []);
  const settings = liveSettings ?? DEFAULT_SETTINGS;

  useEffect(() => {
    const root = document.documentElement;
    const apply = (mode: 'light' | 'dark') => {
      if (mode === 'dark') root.classList.add('dark');
      else root.classList.remove('dark');
    };

    if (settings.theme === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      apply(media.matches ? 'dark' : 'light');
      const listener = (e: MediaQueryListEvent) => apply(e.matches ? 'dark' : 'light');
      media.addEventListener('change', listener);
      return () => media.removeEventListener('change', listener);
    } else {
      apply(settings.theme);
    }
  }, [settings.theme]);

  const updateSettings = async (patch: Partial<AppSettings>) => {
    await db.settings.update('default', {
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  };

  const setTheme = async (theme: ThemePreference) => {
    await updateSettings({ theme });
  };

  const todayStr = getTodayInTimezone(settings.timezone);
  const activePlanningDate = getDefault2027Date(settings.timezone);

  return (
    <AppContext.Provider
      value={{
        settings,
        isReady,
        todayStr,
        activePlanningDate,
        updateSettings,
        setTheme,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
