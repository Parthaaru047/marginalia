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
