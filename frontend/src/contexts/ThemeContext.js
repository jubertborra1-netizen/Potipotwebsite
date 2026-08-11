import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';

const ThemeContext = createContext(null);
const STORAGE_KEY = 'potipot_theme_mode';

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
};

// Philippine wall-clock helper (kept for clock displays only; theme no longer auto-switches).
const getPhilippineTime = () => {
  const parts = new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const hour = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10);
  const minute = parseInt(parts.find((p) => p.type === 'minute')?.value || '0', 10);
  const second = parseInt(parts.find((p) => p.type === 'second')?.value || '0', 10);
  const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  const ampm = hour >= 12 ? 'PM' : 'AM';
  return {
    hour, minute, second, displayHour, ampm,
    isNight: hour >= 18 || hour < 6,
    hhmm: `${String(displayHour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  };
};

export const ThemeProvider = ({ children }) => {
  // mode: 'light' | 'dark' — static, no auto.
  const [mode, setModeState] = useState(() => {
    if (typeof window === 'undefined') return 'light';
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return 'light'; // default to light for maximum readability
  });

  const [phTime, setPhTime] = useState(() => getPhilippineTime());

  const setMode = useCallback((next) => {
    const safe = next === 'dark' ? 'dark' : 'light'; // ignore any legacy 'auto'
    setModeState(safe);
    try { window.localStorage.setItem(STORAGE_KEY, safe); } catch { /* ignore */ }
  }, []);

  const isDark = mode === 'dark';

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [isDark]);

  useEffect(() => {
    const interval = setInterval(() => setPhTime(getPhilippineTime()), 1000);
    return () => clearInterval(interval);
  }, []);

  const value = useMemo(() => ({
    mode,           // 'light' | 'dark'
    setMode,
    toggle: () => setMode(isDark ? 'light' : 'dark'),
    theme: isDark ? 'dark' : 'light',
    isDark,
    phTime,
  }), [mode, isDark, phTime, setMode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
