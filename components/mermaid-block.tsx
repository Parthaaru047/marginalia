'use client';

import { useEffect, useRef, useState } from 'react';
import { useMarginaliaTheme } from '@/components/theme';

// Mermaid is large; loaded on first diagram render only.
let mermaidModule: Promise<typeof import('mermaid')> | null = null;

function loadMermaid() {
  if (!mermaidModule) {
    mermaidModule = import('mermaid');
  }
  return mermaidModule;
}

export function MermaidBlock({ code }: { code: string }) {
  const { mode } = useMarginaliaTheme();
  const [svg, setSvg] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showSource, setShowSource] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mermaid = (await loadMermaid()).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: mode === 'dark' ? 'dark' : 'neutral',
          securityLevel: 'strict',
          fontFamily: 'Georgia, serif',
        });
        const { svg: rendered } = await mermaid.render(
          `mmd-${Math.random().toString(36).slice(2)}`,
          code
        );
        if (!cancelled) {
          setSvg(rendered);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError((err as Error).message?.split('\n')[0] ?? 'Diagram could not be rendered.');
          setSvg('');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code, mode]);

  return (
    <figure
      className="my-6 overflow-hidden rounded-xl border bg-card"
      data-testid="mermaid-block"
    >
      <div className="flex items-center justify-between border-b px-3 py-1.5">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Diagram
        </span>
        <button
          type="button"
          className="rounded px-2 py-0.5 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground"
          onClick={() => setShowSource((v) => !v)}
        >
          {showSource ? 'View diagram' : 'View source'}
        </button>
      </div>
      {showSource ? (
        <pre className="overflow-x-auto p-4 text-xs leading-relaxed">
          <code>{code}</code>
        </pre>
      ) : error ? (
        <div className="p-4">
          <p className="text-sm text-destructive">{error}</p>
          <pre className="mt-2 overflow-x-auto rounded bg-muted p-3 text-xs">
            <code>{code}</code>
          </pre>
        </div>
      ) : svg ? (
        <div
          className="flex justify-center p-4 [&_svg]:h-auto [&_svg]:max-w-full"
          role="img"
          aria-label="Diagram generated from note content"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div className="flex h-32 items-center justify-center p-4 text-sm text-muted-foreground">
          Drawing diagram…
        </div>
      )}
    </figure>
  );
}
