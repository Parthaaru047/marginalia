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
export type GlassLevel = 'off' | 'soft' | 'medium' | 'full';

const FAMILY_KEY = 'marginalia-theme-family';
const MODE_KEY = 'marginalia-theme-mode';
const GLASS_KEY = 'marginalia-glass-level';
const WASH_KEY = 'marginalia-wash-level';

const GLASS_PRESETS: Record<GlassLevel, { blur: string; alpha: string }> = {
  off: { blur: '0px', alpha: '100' },
  soft: { blur: '10px', alpha: '88' },
  medium: { blur: '18px', alpha: '72' },
  full: { blur: '28px', alpha: '58' },
};

interface ThemeContextValue {
  family: ThemeFamily;
  mode: ThemeMode;
  glass: GlassLevel;
  wash: number; // 0–100 ambient background intensity
  setFamily: (family: ThemeFamily) => void;
  setMode: (mode: ThemeMode) => void;
  setGlass: (level: GlassLevel) => void;
  setWash: (level: number) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyToDocument(
  family: ThemeFamily,
  mode: ThemeMode,
  glass: GlassLevel,
  wash: number
) {
  const root = document.documentElement;
  root.dataset.theme = family;
  root.classList.toggle('dark', mode === 'dark');
  const preset = GLASS_PRESETS[glass];
  root.style.setProperty('--glass-blur', preset.blur);
  root.style.setProperty('--glass-alpha', preset.alpha);
  root.style.setProperty('--wash-strength', String(wash / 100));
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [family, setFamilyState] = useState<ThemeFamily>('ink');
  const [mode, setModeState] = useState<ThemeMode>('light');
  const [glass, setGlassState] = useState<GlassLevel>('medium');
  const [wash, setWashState] = useState(70);

  useEffect(() => {
    let nextFamily: ThemeFamily = 'ink';
    let nextMode: ThemeMode = 'light';
    let nextGlass: GlassLevel = 'medium';
    let nextWash = 70;

    try {
      const storedFamily = localStorage.getItem(FAMILY_KEY);
      if (storedFamily === 'ink' || storedFamily === 'sage') nextFamily = storedFamily;
      const storedMode = localStorage.getItem(MODE_KEY);
      if (storedMode === 'light' || storedMode === 'dark') nextMode = storedMode;
      else if (window.matchMedia('(prefers-color-scheme: dark)').matches) nextMode = 'dark';
      const storedGlass = localStorage.getItem(GLASS_KEY);
      if (storedGlass && storedGlass in GLASS_PRESETS) nextGlass = storedGlass as GlassLevel;
      const storedWash = localStorage.getItem(WASH_KEY);
      if (storedWash !== null) {
        const n = Number(storedWash);
        if (Number.isFinite(n) && n >= 0 && n <= 100) nextWash = n;
      }
    } catch {}

    setFamilyState(nextFamily);
    setModeState(nextMode);
    setGlassState(nextGlass);
    setWashState(nextWash);
    applyToDocument(nextFamily, nextMode, nextGlass, nextWash);
  }, []);

  useEffect(() => {
    applyToDocument(family, mode, glass, wash);
  }, [family, mode, glass, wash]);

  const setFamily = useCallback((next: ThemeFamily) => {
    setFamilyState(next);
    try { localStorage.setItem(FAMILY_KEY, next); } catch {}
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    try { localStorage.setItem(MODE_KEY, next); } catch {}
  }, []);

  const setGlass = useCallback((next: GlassLevel) => {
    setGlassState(next);
    try { localStorage.setItem(GLASS_KEY, next); } catch {}
  }, []);

  const setWash = useCallback((next: number) => {
    setWashState(next);
    try { localStorage.setItem(WASH_KEY, String(next)); } catch {}
  }, []);

  const value = useMemo(
    () => ({ family, mode, glass, wash, setFamily, setMode, setGlass, setWash }),
    [family, mode, glass, wash, setFamily, setMode, setGlass, setWash]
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
