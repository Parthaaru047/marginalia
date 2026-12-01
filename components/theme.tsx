'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

export type ThemeFamily = 'ink' | 'sage';
export type ThemeMode = 'light' | 'dark';

const FAMILY_KEY = 'marginalia-theme-family';
const MODE_KEY = 'marginalia-theme-mode';

interface ThemeContextValue {
  family: ThemeFamily;
  mode: ThemeMode;
  setFamily: (family: ThemeFamily) => void;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyToDocument(family: ThemeFamily, mode: ThemeMode) {
  const root = document.documentElement;
  root.dataset.theme = family;
  root.classList.toggle('dark', mode === 'dark');
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [family, setFamilyState] = useState<ThemeFamily>('ink');
  const [mode, setModeState] = useState<ThemeMode>('light');

  useEffect(() => {
    let nextFamily: ThemeFamily = 'ink';
    let nextMode: ThemeMode = 'light';

    const storedFamily = localStorage.getItem(FAMILY_KEY);
    if (storedFamily === 'ink' || storedFamily === 'sage') {
      nextFamily = storedFamily;
    }
    const storedMode = localStorage.getItem(MODE_KEY);
    if (storedMode === 'light' || storedMode === 'dark') {
      nextMode = storedMode;
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      nextMode = 'dark';
    }

    setFamilyState(nextFamily);
    setModeState(nextMode);
    applyToDocument(nextFamily, nextMode);
  }, []);

  useEffect(() => {
    applyToDocument(family, mode);
  }, [family, mode]);

  const setFamily = useCallback((next: ThemeFamily) => {
    setFamilyState(next);
    try {
      localStorage.setItem(FAMILY_KEY, next);
    } catch {}
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    try {
      localStorage.setItem(MODE_KEY, next);
    } catch {}
  }, []);

  const value = useMemo(
    () => ({ family, mode, setFamily, setMode }),
    [family, mode, setFamily, setMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useMarginaliaTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useMarginaliaTheme must be used within ThemeProvider');
  }
  return ctx;
}
