'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Search,
  BookOpen,
  ChevronRight,
  Loader2,
  FileDown,
  FileText,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { RequireAuth } from '@/components/require-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useStudyData } from '@/hooks/use-study-data';
import { useAuth } from '@/components/auth-provider';
import { bulkExport, type BulkFormat } from '@/lib/export-client';
import type { Note } from '@/lib/types';

function LibraryInner() {
  const { notes, loading } = useStudyData();
  const { profile } = useAuth();
  const reduce = useReducedMotion();
  const [query, setQuery] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const isPro = profile?.plan === 'pro' &&
    profile?.pro_expires_at &&
    new Date(profile.pro_expires_at).getTime() > Date.now();

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? notes.filter(
          (n) =>
            n.title.toLowerCase().includes(q) ||
            n.subject_name.toLowerCase().includes(q) ||
            n.unit_name.toLowerCase().includes(q) ||
            n.content.toLowerCase().includes(q)
        )
      : notes;
    const bySubject = new Map<string, Map<string, Note[]>>();
    for (const note of filtered) {
      if (!bySubject.has(note.subject_name)) {
        bySubject.set(note.subject_name, new Map());
      }
      const byUnit = bySubject.get(note.subject_name)!;
      if (!byUnit.has(note.unit_name)) byUnit.set(note.unit_name, []);
      byUnit.get(note.unit_name)!.push(note);
    }
    // Sort groups by their newest note (new subjects/units first),
    // while notes inside each unit stay in syllabus topic order.
    const newest = (ns: Note[]) =>
      ns.reduce((acc, n) => (n.created_at > acc ? n.created_at : acc), '');
    const sortedBySubject = Array.from(bySubject.entries())
      .map(([subjectName, byUnit]) => {
        const sortedUnits = Array.from(byUnit.entries()).sort(
          (a, b) => newest(b[1]).localeCompare(newest(a[1]))
        );
        return [subjectName, new Map(sortedUnits)] as const;
      })
      .sort((a, b) => {
        const aNewest = newest(Array.from(a[1].values()).flat());
        const bNewest = newest(Array.from(b[1].values()).flat());
        return bNewest.localeCompare(aNewest);
      });
    return new Map(sortedBySubject);
  }, [notes, query]);

  async function runBulkExport(format: BulkFormat, groupNotes: Note[], label: string) {
    if (!isPro) return;
    setExporting(true);
    setExportError(null);
    try {
      await bulkExport(
        groupNotes.map((n) => ({
          title: n.title,
          content: n.content,
          subjectName: undefined,
          unitName: undefined,
        })),
        format,
        label
      );
    } catch (err) {
      setExportError((err as Error).message);
    } finally {
      setExporting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading notes…
      </div>
    );
  }

  return (
    <div className="bg-wash min-h-screen">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 anim-rise">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            Notes library
          </h1>
          <p className="mt-1.5 text-muted-foreground">
            {notes.length} note{notes.length === 1 ? '' : 's'}, grouped by
            subject and unit.
          </p>
        </div>
        {notes.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" disabled={exporting}>
                {exporting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <FileText className="mr-2 h-4 w-4" />
                )}
                Export all as…
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => runBulkExport('docx', notes, notes[0]?.subject_name || 'Notes')}>
                Word document (.docx)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => runBulkExport('pdf', notes, notes[0]?.subject_name || 'Notes')}>
                PDF (via print dialog)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => runBulkExport('markdown', notes, notes[0]?.subject_name || 'Notes')}>
                Markdown (.md)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {notes.length > 0 && (
        <div className="relative mt-6">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search titles, units and note text…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search notes"
          />
        </div>
      )}

      {notes.length === 0 ? (
        <div className="mt-16 flex flex-col items-center glass-card rounded-xl px-6 py-14 text-center">
          <BookOpen className="h-8 w-8 text-muted-foreground" />
          <h2 className="mt-4 font-heading text-xl font-semibold">
            No notes yet
          </h2>
          <p className="mt-2 max-w-sm text-muted-foreground">
            Upload a syllabus, review the topics, and generate your first set
            of notes. They will all live here.
          </p>
          <Button className="mt-6" asChild>
            <Link href="/syllabus">Upload a syllabus</Link>
          </Button>
        </div>
      ) : grouped.size === 0 ? (
        <p className="mt-10 text-center text-muted-foreground">
          Nothing matches “{query}”. Try a different word.
        </p>
      ) : (
        <div className="mt-8 space-y-10">
          {Array.from(grouped.entries()).map(([subjectName, byUnit]) => (
            <section key={subjectName}>
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-heading text-xl font-semibold">
                  {subjectName}
                </h2>
                {isPro && (
                  <ExportMenu
                    disabled={exporting}
                    onPick={(format) =>
                      runBulkExport(
                        format,
                        Array.from(byUnit.values()).flat(),
                        subjectName
                      )
                    }
                    label={`Export ${subjectName}`}
                  />
                )}
              </div>
              <div className="mt-4 space-y-6">
                {Array.from(byUnit.entries()).map(([unitName, unitNotes]) => (
                  <div key={unitName}>
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium text-muted-foreground">
                        {unitName}
                      </p>
                      {isPro && (
                        <ExportMenu
                          disabled={exporting}
                          onPick={(format) => runBulkExport(format, unitNotes, unitName)}
                          label={`Export ${unitName}`}
                        />
                      )}
                    </div>
                    <ul className="mt-2 space-y-1.5">
                      {unitNotes.map((note, i) => (
                        <motion.li
                          key={note.id}
                          initial={reduce ? false : { opacity: 0, x: -14 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{
                            type: 'spring',
                            stiffness: 300,
                            damping: 26,
                            delay: reduce ? 0 : Math.min(i * 0.04, 0.3),
                          }}
                        >
                          <Link
                            href={`/note/${note.id}`}
                            className="glass-card card-lift group flex items-center gap-3 rounded-2xl px-4 py-3"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-reading text-[15px] font-medium">
                                {note.title}
                              </p>
                              <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                                {note.content
                                  .replace(/[#*`>\-]/g, '')
                                  .slice(0, 120)}
                              </p>
                            </div>
                            <span className="shrink-0 text-[11px] uppercase tracking-wide text-muted-foreground">
                              {note.depth}
                            </span>
                            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                          </Link>
                        </motion.li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {exportError && (
        <p className="mt-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {exportError}
        </p>
      )}

      {!isPro && notes.length > 1 && (
        <p className="mt-10 glass-card rounded-lg px-4 py-3 text-sm text-muted-foreground">
          Pro adds DOCX export and one-click exports for a whole unit or
          subject. Free covers single notes as PDF or Markdown.{' '}
          <Link href="/pricing" className="font-medium text-primary hover:underline">
            See Pro
          </Link>
        </p>
      )}
      </div>
    </div>
  );
}

export default function LibraryPage() {
  return (
    <RequireAuth>
      <AppShell>
        <LibraryInner />
      </AppShell>
    </RequireAuth>
  );
}

function ExportMenu({
  disabled,
  onPick,
  label,
}: {
  disabled: boolean;
  onPick: (format: BulkFormat) => void;
  label: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="ghost" disabled={disabled} aria-label={label}>
          <FileText className="mr-2 h-3.5 w-3.5" />
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onPick('docx')}>
          Word document (.docx)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onPick('pdf')}>
          PDF (via print dialog)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onPick('markdown')}>
          Markdown (.md)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
