'use client';

import { use, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Loader2,
  Pencil,
  Trash2,
  FileDown,
  FileText,
  Printer,
  Check,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { RequireAuth } from '@/components/require-auth';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Markdown } from '@/components/markdown';
import { useAuth } from '@/components/auth-provider';
import { getSupabase } from '@/lib/supabase/client';
import { exportDocx, exportMarkdown, printNote } from '@/lib/export-client';

function NoteInner({ id }: { id: string }) {
  const router = useRouter();
  const { profile } = useAuth();
  const [note, setNote] = useState<{
    id: string;
    title: string;
    content: string;
    subject_name: string;
    unit_name: string;
    depth: string;
    tone: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    (async () => {
      const { data, error } = await getSupabase()
        .from('notes')
        .select('id, title, content, subject_name, unit_name, depth, tone')
        .eq('id', id)
        .maybeSingle();
      if (error || !data) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setNote(data);
      setLoading(false);
    })();
  }, [id]);

  const isPro = profile?.plan === 'pro' &&
    profile?.pro_expires_at &&
    new Date(profile.pro_expires_at).getTime() > Date.now();

  async function save() {
    if (!note) return;
    setSaving(true);
    const { error } = await getSupabase()
      .from('notes')
      .update({ content: draft, updated_at: new Date().toISOString() })
      .eq('id', note.id);
    setSaving(false);
    if (!error) {
      setNote({ ...note, content: draft });
      setEditing(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  }

  async function remove() {
    if (!note) return;
    await getSupabase().from('notes').delete().eq('id', note.id);
    router.push('/library');
  }

  async function docx() {
    if (!note) return;
    setExporting(true);
    try {
      await exportDocx(
        note.content,
        note.title,
        `${note.subject_name} · ${note.unit_name}`
      );
    } finally {
      setExporting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading note…
      </div>
    );
  }
  if (notFound || !note) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-heading text-2xl font-semibold">Note not found</h1>
        <p className="mt-2 text-muted-foreground">
          It may have been deleted. Your library has everything that is saved.
        </p>
        <Button className="mt-6" asChild>
          <Link href="/library">Back to library</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-wash min-h-screen">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8">
      <div className="flex items-center justify-between gap-3 no-print">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/library">
            <ArrowLeft className="mr-2 h-4 w-4" /> Library
          </Link>
        </Button>
        <div className="flex items-center gap-1.5">
          {saved && (
            <span className="mr-1 flex items-center gap-1 text-xs text-[hsl(var(--success))]">
              <Check className="h-3.5 w-3.5" /> Saved
            </span>
          )}
          <Button variant="ghost" size="sm" onClick={() => exportMarkdown(note.content, note.title)}>
            <FileDown className="mr-2 h-4 w-4" /> Markdown
          </Button>
          <Button variant="ghost" size="sm" onClick={() => printNote(note.title)}>
            <Printer className="mr-2 h-4 w-4" /> PDF
          </Button>
          {isPro && (
            <Button variant="ghost" size="sm" onClick={docx} disabled={exporting}>
              {exporting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileText className="mr-2 h-4 w-4" />
              )}
              DOCX
            </Button>
          )}
          <span className="mx-1 h-5 w-px bg-border" />
          {editing ? (
            <>
              <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                <X className="mr-2 h-4 w-4" /> Cancel
              </Button>
              <Button size="sm" onClick={save} disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save changes
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (window.confirm('Delete this note? This cannot be undone.')) remove();
                }}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" /> Delete
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setDraft(note.content);
                  setEditing(true);
                }}
              >
                <Pencil className="mr-2 h-4 w-4" /> Edit
              </Button>
            </>
          )}
        </div>
      </div>

      <header className="mt-6 border-b pb-6">
        <p className="text-sm text-muted-foreground">
          {note.subject_name} · {note.unit_name}
        </p>
        <h1 className="mt-1.5 font-heading text-3xl font-semibold tracking-tight">
          {note.title}
        </h1>
        <div className="mt-3 flex items-center gap-3">
          <span className="h-1 w-10 rounded-full bar-gradient" />
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            {note.depth} depth · {note.tone === 'exam' ? 'exam-focused' : 'simple'} tone
          </p>
        </div>
      </header>

      {editing ? (
        <div className="mt-6">
          <Textarea
            rows={28}
            className="font-mono text-sm"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label="Edit note markdown"
          />
          <p className="mt-2 text-xs text-muted-foreground">
            Markdown. Headings with ##, bullets with -, bold with **.
          </p>
        </div>
      ) : (
        <article className="mt-8">
          <Markdown content={note.content} />
        </article>
      )}

      {!isPro && (
        <div className="mt-12 glass-card rounded-lg px-4 py-3 text-sm text-muted-foreground no-print">
          Pro adds DOCX export, bulk exports, flashcards and quizzes.{' '}
          <Link href="/pricing" className="font-medium text-primary hover:underline">
            See Pro
          </Link>
        </div>
      )}
      </div>
    </div>
  );
}

function NotePage({ params }: { params: { id: string } }) {
  const { id } = params;
  return (
    <RequireAuth>
      <AppShell>
        <NoteInner id={id} />
      </AppShell>
    </RequireAuth>
  );
}

export default NotePage;
