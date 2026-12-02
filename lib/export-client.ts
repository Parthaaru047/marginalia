'use client';

import { markdownToDocxBlob } from './export-docx';
import { cleanMarkdown, demoteHeadings } from './clean-markdown';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60);
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportMarkdown(markdown: string, title: string) {
  download(new Blob([markdown], { type: 'text/markdown' }), `${slugify(title)}.md`);
}

export function printNote(title?: string, subtitle?: string) {
  if (title) document.title = title;
  // The note page wraps its content in .print-area; everything else is .no-print.
  window.print();
  if (title) document.title = 'Marginalia';
}

export async function exportDocx(
  markdown: string,
  title: string,
  subtitle?: string
) {
  const blob = await markdownToDocxBlob(markdown, title, subtitle);
  download(blob, `${slugify(title)}.docx`);
}

/** Open a new window with a clean print stylesheet and open the print dialog. */
export async function exportPdf(
  markdown: string,
  title: string,
  subtitle?: string
) {
  const cleaned = cleanMarkdown(markdown);
  const { marked } = await import('marked');
  const { default: katexStyle } = (await import('katex/dist/katex.min.css?inline')) as {
    default: string;
  };
  const bodyHtml = marked.parse(cleaned, { async: false }) as string;
  const win = window.open('', '_blank', 'width=840,height=1000');
  if (!win) {
    throw new Error('The browser blocked the export window. Allow pop-ups for this site and try again.');
  }
  win.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>${title.replace(/[<>&]/g, '')}</title>
<style>${katexStyle}</style>
<style>
  body {
    font-family: Georgia, 'Times New Roman', serif;
    color: #1c1917;
    max-width: 46rem;
    margin: 2.5rem auto;
    padding: 0 1.5rem;
    line-height: 1.75;
  }
  h1, h2, h3, h4 {
    font-family: 'Bricolage Grotesque', Georgia, serif;
    line-height: 1.2;
    letter-spacing: -0.01em;
  }
  h1 { font-size: 1.9rem; border-bottom: 1px solid #ded5c6; padding-bottom: 0.35rem; }
  h2 { font-size: 1.4rem; }
  h3 { font-size: 1.15rem; }
  .subtitle { color: #6b6259; font-style: italic; margin-top: -0.75rem; }
  pre {
    background: #f4f1ea;
    border: 1px solid #ded5c6;
    border-radius: 8px;
    padding: 0.9em 1.1em;
    overflow-x: auto;
    font-size: 0.85em;
  }
  code { font-family: Consolas, Menlo, monospace; font-size: 0.88em; }
  table { border-collapse: collapse; width: 100%; margin: 1.1em 0; }
  th, td { border: 1px solid #ded5c6; padding: 0.5em 0.75em; text-align: left; }
  th { background: #f4f1ea; }
  blockquote {
    border-left: 3px solid #b4442e;
    margin: 1.1em 0;
    padding-left: 1em;
    color: #6b6259;
    font-style: italic;
  }
  @media print { body { max-width: none; margin: 0; } }
</style>
</head>
<body>
<h1>${title.replace(/[<>&]/g, '')}</h1>
${subtitle ? `<p class="subtitle">${subtitle.replace(/[<>&]/g, '')}</p>` : ''}
${bodyHtml}
<script>
  window.onload = function () {
    setTimeout(function () { window.print(); }, 300);
  };
</script>
</body>
</html>`);
  win.document.close();
}

export type BulkFormat = 'docx' | 'pdf' | 'markdown';

/** Export a set of notes as one combined document in the chosen format. */
export async function bulkExport(
  notes: { title: string; content: string; subjectName?: string; unitName?: string }[],
  format: BulkFormat,
  label: string,
  subtitle?: string
) {
  const combined = combineNotes(notes);
  if (format === 'docx') {
    await exportDocx(combined.markdown, label, subtitle);
  } else if (format === 'pdf') {
    await exportPdf(combined.markdown, label, subtitle);
  } else {
    exportMarkdown(combined.markdown, label);
  }
}

/** Combine many notes into one document for bulk export. */
export function combineNotes(
  notes: { title: string; content: string; subjectName?: string; unitName?: string }[]
): { markdown: string; title: string } {
  const parts: string[] = [];
  let currentSubject = '';
  let currentUnit = '';
  for (const n of notes) {
    if (n.subjectName && n.subjectName !== currentSubject) {
      currentSubject = n.subjectName;
      currentUnit = '';
      parts.push(`\n\n# ${currentSubject}\n\n---\n`);
    }
    if (n.unitName && n.unitName !== currentUnit) {
      currentUnit = n.unitName;
      parts.push(`\n## ${currentUnit}\n`);
    }
    parts.push(`\n### ${n.title}\n\n${demoteHeadings(cleanMarkdown(n.content), 2)}\n`);
  }
  return {
    markdown: parts.join(''),
    title: notes.length === 1 ? notes[0].title : 'Marginalia notes export',
  };
}
