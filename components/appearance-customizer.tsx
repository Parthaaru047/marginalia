'use client';

import { Droplets, Waves } from 'lucide-react';
import {
  useMarginaliaTheme,
  type GlassLevel,
  type ThemeFamily,
} from '@/components/theme';
import { cn } from '@/lib/utils';

const FAMILIES: { id: ThemeFamily; label: string; swatch: string }[] = [
  { id: 'ink', label: 'Ink & Paper', swatch: 'linear-gradient(135deg, #1F3A5F 50%, #D6A86C 50%)' },
  { id: 'sage', label: 'Sage Studio', swatch: 'linear-gradient(135deg, #2F5D50 50%, #8FC7AE 50%)' },
];

const GLASS_LEVELS: { id: GlassLevel; label: string }[] = [
  { id: 'off', label: 'Solid' },
  { id: 'soft', label: 'Soft' },
  { id: 'medium', label: 'Medium' },
  { id: 'full', label: 'Liquid' },
];

export function AppearanceCustomizer() {
  const { family, mode, glass, wash, setFamily, setMode, setGlass, setWash } =
    useMarginaliaTheme();

  return (
    <section className="glass-card mt-6 rounded-xl p-6">
      <h2 className="flex items-center gap-2 font-heading text-lg font-semibold">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
          <Droplets className="h-4 w-4 text-primary" />
        </span>
        Appearance
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Saved in this browser and applied instantly across the app.
      </p>

      {/* Theme family */}
      <div className="mt-5">
        <p className="text-sm font-medium">Theme family</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {FAMILIES.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={family === f.id}
              onClick={() => setFamily(f.id)}
              className={cn(
                'flex items-center gap-2.5 rounded-lg border px-3.5 py-2 text-sm transition-all card-lift',
                family === f.id
                  ? 'border-primary/60 bg-primary/5 font-medium ring-glow'
                  : 'border-border/60 hover:border-foreground/25'
              )}
            >
              <span
                aria-hidden
                className="h-5 w-5 rounded-full border border-black/10 shadow-sm"
                style={{ background: f.swatch }}
              />
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Light / dark */}
      <div className="mt-5">
        <p className="text-sm font-medium">Mode</p>
        <div className="mt-2 inline-flex rounded-lg border border-border/60 p-1">
          {(['light', 'dark'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={cn(
                'rounded-md px-4 py-1.5 text-sm capitalize transition-colors',
                mode === m
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Glass strength */}
      <div className="mt-5">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <Droplets className="h-3.5 w-3.5 text-primary" />
            Glass strength
          </p>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {GLASS_LEVELS.map((g) => (
            <button
              key={g.id}
              type="button"
              aria-pressed={glass === g.id}
              onClick={() => setGlass(g.id)}
              className={cn(
                'rounded-lg border px-3 py-2 text-sm transition-all',
                glass === g.id
                  ? 'border-primary/60 bg-primary/5 font-medium ring-glow'
                  : 'border-border/60 hover:border-foreground/25'
              )}
            >
              {g.label}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Liquid turns panels into frosted glass. Solid keeps everything fully
          opaque for maximum readability.
        </p>
      </div>

      {/* Ambient wash */}
      <div className="mt-6">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <Waves className="h-3.5 w-3.5 text-primary" />
            Ambient tint
          </p>
          <span className="text-xs tabular-nums text-muted-foreground">{wash}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={wash}
          aria-label="Ambient background tint intensity"
          onChange={(e) => setWash(Number(e.target.value))}
          className="bar-gradient mt-3 h-2 w-full cursor-pointer appearance-none rounded-full accent-primary"
        />
        <p className="mt-1.5 text-xs text-muted-foreground">
          Soft colored light at the edges of the page.
        </p>
      </div>
    </section>
  );
}
