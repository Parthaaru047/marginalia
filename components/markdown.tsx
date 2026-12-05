'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { MermaidBlock } from '@/components/mermaid-block';

export function Markdown({
  content,
  className = '',
}: {
  content: string;
  className?: string;
}) {
  return (
    <div className={`prose-notes ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          code({ node, className: cls, children, ...props }) {
            const text = String(children ?? '').replace(/\n$/, '');
            const match = /language-(\w+)/.exec(cls ?? '');
            const isBlock = text.includes('\n') || Boolean(match);
            if (isBlock && match?.[1] === 'mermaid') {
              return <MermaidBlock code={text} />;
            }
            if (!isBlock) {
              return (
                <code className={cls} {...props}>
                  {children}
                </code>
              );
            }
            return (
              <pre>
                <code className={cls}>{children}</code>
              </pre>
            );
          },
          pre({ children }) {
            // Detect mermaid blocks rendered as <pre><code class="language-mermaid">
            // or plain <pre> whose first child carries the mermaid class.
            const child: unknown = (children as { props?: { className?: string } })
              ?.valueOf();
            const cls =
              typeof child === 'object' && child !== null && 'props' in (child as Record<string, unknown>)
                ? ((child as { props?: { className?: string } }).props?.className ?? '')
                : '';
            if (/language-mermaid/.test(cls)) {
              const code = extractText(child);
              return <MermaidBlock code={code} />;
            }
            return <pre>{children}</pre>;
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

function extractText(node: unknown): string {
  if (node === null || node === undefined) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (typeof node === 'object' && 'props' in (node as Record<string, unknown>)) {
    const props = (node as { props?: { children?: unknown } }).props;
    return extractText(props?.children);
  }
  return '';
}
