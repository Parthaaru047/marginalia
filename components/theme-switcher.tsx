'use client';

import { Moon, Sun } from 'lucide-react';
import { useMarginaliaTheme, type ThemeFamily } from '@/components/theme';

const FAMILIES: { id: ThemeFamily; label: string; light: string; dark: string }[] = [
  { id: 'ink', label: 'Ink & Paper', light: '#1F3A5F', dark: '#D6A86C' },
  { id: 'sage', label: 'Sage Studio', light: '#2F5D50', dark: '#8FC7AE' },
];

export function ThemeSwitcher() {
  const { family, mode, setFamily, setMode } = useMarginaliaTheme();
  const dark = mode === 'dark';

  return (
    <div className="flex items-center gap-1 rounded-full border border-border/60 bg-secondary/60 px-1.5 py-1">
      {FAMILIES.map((f) => (
        <button
          key={f.id}
          type="button"
          aria-label={`Use ${f.label} theme`}
          aria-pressed={family === f.id}
          title={f.label}
          onClick={() => setFamily(f.id)}
          className={`h-5 w-5 rounded-full border transition-all duration-150 ${
            family === f.id
              ? 'scale-110 border-foreground/50 shadow-sm'
              : 'border-transparent opacity-60 hover:opacity-100'
          }`}
          style={{ background: dark ? f.dark : f.light }}
        />
      ))}
      <span className="mx-0.5 h-4 w-px bg-border" />
      <button
        type="button"
        aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        onClick={() => setMode(dark ? 'light' : 'dark')}
        className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
      >
        {dark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}
