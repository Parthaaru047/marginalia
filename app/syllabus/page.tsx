'use client';

import { useCallback, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Upload,
  FileText,
  Loader2,
  Check,
  Trash2,
  Plus,
  ArrowUp,
  ArrowDown,
  X,
  AlertTriangle,
  ClipboardPaste,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { RequireAuth } from '@/components/require-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/components/auth-provider';
import { useGeminiStream } from '@/hooks/use-gemini-stream';
import { parseFile } from '@/lib/parse-file';
import { getSupabase } from '@/lib/supabase/client';
import type { ExtractedTopics } from '@/lib/types';

const spring = { type: 'spring' as const, stiffness: 300, damping: 26 };

interface DraftTopic {
  id: string;
  name: string;
}
interface DraftUnit {
  id: string;
  name: string;
  topics: DraftTopic[];
}

function newId() {
  return Math.random().toString(36).slice(2, 10);
}

function SyllabusInner() {
  const router = useRouter();
  const { profile } = useAuth();
  const { run, running, rateLimited } = useGeminiStream();
  const reduce = useReducedMotion();

  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedText, setParsedText] = useState('');
  const [pasting, setPasting] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [rawJson, setRawJson] = useState('');
  const [draft, setDraft] = useState<DraftUnit[] | null>(null);
  const [subjectName, setSubjectName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    setParseError(null);
    setParsing(true);
    setDraft(null);
    try {
      const { text, fileName } = await parseFile(file);
      setParsedText(text);
      setFileName(fileName);
    } catch (err) {
      setParseError((err as Error).message);
    } finally {
      setParsing(false);
    }
  }, []);

  async function extract() {
    const source = pasting ? pasteText : parsedText;
    if (source.trim().length < 40) {
      setExtractError('There is not enough text to read yet. Upload a file or paste the syllabus.');
      return;
    }
    setExtractError(null);
    setExtracting(true);
    setDraft(null);
    const { text, error } = await run({
      mode: 'extract',
      body: { syllabusText: source },
    });
    setExtracting(false);
    if (error) {
      setExtractError(error);
      return;
    }
    applyExtraction(text);
  }

  function applyExtraction(text: string) {
    // Tolerate stray fences or prose around the JSON.
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      setExtractError('Gemini did not return readable topics. Try again — it usually works on the second run.');
      setRawJson(text);
      return;
    }
    try {
      const parsed = JSON.parse(jsonMatch[0]) as ExtractedTopics;
      const units: DraftUnit[] = (parsed.units ?? []).map((u) => ({
        id: newId(),
        name: u.name || 'Untitled unit',
        topics: (u.topics ?? []).map((t) => ({ id: newId(), name: t })),
      }));
      if (!units.length) {
        setExtractError('No units were found in that text. Make sure the syllabus includes unit headings.');
        return;
      }
      setSubjectName(parsed.subject || fileName?.replace(/\.[^.]+$/, '') || 'My subject');
      setDraft(units);
    } catch {
      setExtractError('Gemini returned topics in an unexpected shape. Try again.');
      setRawJson(text);
    }
  }

  async function saveAll() {
    if (!draft?.length) return;
    setSaving(true);
    setSaveMessage(null);
    const supabase = getSupabase();
    const { data: subject, error: subjectError } = await supabase
      .from('subjects')
      .insert({ name: subjectName.trim() || 'My subject' })
      .select()
      .single();
    if (subjectError || !subject) {
      setSaveMessage('Could not save the subject. Check your connection and try again.');
      setSaving(false);
      return;
    }
    let topicCount = 0;
    for (const [uIndex, unit] of draft.map((u, i) => [i, u] as const)) {
      const { data: savedUnit, error: unitError } = await supabase
        .from('units')
        .insert({ subject_id: subject.id, name: unit.name, position: uIndex })
        .select()
        .single();
      if (unitError || !savedUnit) continue;
      const rows = unit.topics.map((t, tIndex) => ({
        unit_id: savedUnit.id,
        name: t.name,
        position: tIndex,
      }));
      if (rows.length) {
        const { error: topicError } = await supabase.from('topics').insert(rows);
        if (!topicError) topicCount += rows.length;
      }
    }
    setSaving(false);
    router.push(`/generate?subject=${subject.id}&topics=${topicCount}`);
  }

  function moveTopic(unitId: string, topicId: string, dir: -1 | 1) {
    setDraft((prev) => {
      if (!prev) return prev;
      return prev.map((u) => {
        if (u.id !== unitId) return u;
        const idx = u.topics.findIndex((t) => t.id === topicId);
        const target = idx + dir;
        if (idx < 0 || target < 0 || target >= u.topics.length) return u;
        const topics = [...u.topics];
        [topics[idx], topics[target]] = [topics[target], topics[idx]];
        return { ...u, topics };
      });
    });
  }

  const topicTotal = draft?.reduce((n, u) => n + u.topics.length, 0) ?? 0;

  return (
    <div className="bg-wash min-h-screen">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        Add a syllabus
      </h1>
      <p className="mt-1.5 max-w-2xl text-muted-foreground">
        Upload a PDF or DOCX, or paste the text. Marginalia reads it with your
        Gemini key and pulls out every unit and topic.
      </p>

      {/* Privacy notice */}
      <div className="mt-6 flex gap-3 rounded-lg border border-amber-500/40 bg-amber-500/5 px-4 py-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
        <p className="text-sm leading-relaxed text-muted-foreground">
          On Gemini&apos;s free tier, Google may use your content to improve its
          products. Avoid uploading private or copyrighted material — paste
          only what your college has cleared you to share.
        </p>
      </div>

      {/* Step 1: source */}
      <section className="glass-card mt-8 rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-semibold">1. Add the text</h2>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Label htmlFor="paste-mode" className="text-xs">Paste instead</Label>
            <Switch
              id="paste-mode"
              checked={pasting}
              onCheckedChange={(v) => {
                setPasting(v);
                setParseError(null);
              }}
            />
          </div>
        </div>

        {pasting ? (
          <div className="mt-4 space-y-3">
            <Textarea
              rows={10}
              placeholder="Paste your full syllabus text here…"
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              {pasteText.trim().length.toLocaleString()} characters pasted
            </p>
          </div>
        ) : (
          <div className="mt-4">
            <label
              className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-6 py-10 text-center transition-colors hover:border-primary/60 hover:bg-primary/5"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) handleFile(file);
              }}
            >
              <input
                ref={fileInput}
                type="file"
                accept=".pdf,.docx"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                }}
              />
              {parsing ? (
                <>
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <span className="text-sm text-muted-foreground">Reading the file…</span>
                </>
              ) : (
                <>
                  <Upload className="h-6 w-6 text-muted-foreground" />
                  <span className="text-sm font-medium">
                    Drop your syllabus here, or click to browse
                  </span>
                  <span className="text-xs text-muted-foreground">PDF or DOCX, up to about 40 pages</span>
                </>
              )}
            </label>
            {fileName && (
              <div className="mt-3 flex items-center gap-2 text-sm">
                <FileText className="h-4 w-4 text-primary" />
                <span className="font-medium">{fileName}</span>
                <span className="text-muted-foreground">
                  · {parsedText.length.toLocaleString()} characters read
                </span>
                <button
                  className="ml-auto rounded p-1 text-muted-foreground hover:text-foreground"
                  aria-label="Remove file"
                  onClick={() => {
                    setFileName(null);
                    setParsedText('');
                    if (fileInput.current) fileInput.current.value = '';
                  }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {parseError && (
          <p className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {parseError}
          </p>
        )}

        <div className="mt-5 flex items-center gap-3">
          <Button onClick={extract} disabled={running || parsing || extracting}>
            {extracting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Extracting topics…
              </>
            ) : (
              <>
                <ClipboardPaste className="mr-2 h-4 w-4" />
                Extract topics
              </>
            )}
          </Button>
          <p className="text-xs text-muted-foreground">
            Uses one free-tier Gemini request
          </p>
        </div>

        {extractError && (
          <div className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {extractError}
            {rateLimited && (
              <Button size="sm" variant="outline" className="ml-3" onClick={extract}>
                Resume
              </Button>
            )}
          </div>
        )}
      </section>

      {/* Step 2: review */}
      {draft && (
        <section className="mt-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-semibold">
                2. Review the topics
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {topicTotal} topics in {draft.length} units. Rename, delete,
                reorder, or add anything the parser missed.
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            <Label htmlFor="subject-name">Subject name</Label>
            <Input
              id="subject-name"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              className="max-w-md"
            />
          </div>

          <div className="mt-6 space-y-6">
            {draft.map((unit, uIndex) => (
              <div key={unit.id} className="glass-card rounded-xl">
                <div className="flex items-center gap-2 border-b px-4 py-3">
                  <span className="text-xs font-medium text-muted-foreground">
                    Unit {uIndex + 1}
                  </span>
                  <input
                    className="min-w-0 flex-1 rounded border-transparent bg-transparent px-1 py-0.5 font-heading font-medium outline-none hover:border-border focus:border-primary"
                    value={unit.name}
                    aria-label="Unit name"
                    onChange={(e) => {
                      const name = e.target.value;
                      setDraft((prev) =>
                        prev!.map((u) => (u.id === unit.id ? { ...u, name } : u))
                      );
                    }}
                  />
                  <button
                    className="rounded p-1.5 text-muted-foreground hover:text-destructive"
                    aria-label="Delete unit"
                    onClick={() =>
                      setDraft((prev) => prev!.filter((u) => u.id !== unit.id))
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <ul className="px-2 py-2">
                  <AnimatePresence initial={false}>
                    {unit.topics.map((topic, tIndex) => (
                      <motion.li
                        key={topic.id}
                        layout={!reduce}
                        initial={reduce ? false : { opacity: 0, x: -28 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={reduce ? undefined : { opacity: 0, x: 28 }}
                        transition={{ ...spring, delay: reduce ? 0 : Math.min(tIndex * 0.05, 0.5) }}
                        className="group flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-secondary/60"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-primary/40 bg-primary/10">
                          <Check className="h-3 w-3 text-primary" />
                        </span>
                        <input
                          className="min-w-0 flex-1 rounded border-transparent bg-transparent px-1 py-0.5 text-sm outline-none hover:border-border focus:border-primary"
                          value={topic.name}
                          aria-label="Topic name"
                          onChange={(e) => {
                            const name = e.target.value;
                            setDraft((prev) =>
                              prev!.map((u) =>
                                u.id === unit.id
                                  ? {
                                      ...u,
                                      topics: u.topics.map((t) =>
                                        t.id === topic.id ? { ...t, name } : t
                                      ),
                                    }
                                  : u
                              )
                            );
                          }}
                        />
                        <span className="flex shrink-0 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                          <button
                            className="rounded p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
                            aria-label="Move topic up"
                            disabled={tIndex === 0}
                            onClick={() => moveTopic(unit.id, topic.id, -1)}
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            className="rounded p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
                            aria-label="Move topic down"
                            disabled={tIndex === unit.topics.length - 1}
                            onClick={() => moveTopic(unit.id, topic.id, 1)}
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            className="rounded p-1 text-muted-foreground hover:text-destructive"
                            aria-label="Delete topic"
                            onClick={() =>
                              setDraft((prev) =>
                                prev!.map((u) =>
                                  u.id === unit.id
                                    ? { ...u, topics: u.topics.filter((t) => t.id !== topic.id) }
                                    : u
                                )
                              )
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                  <li className="px-2 py-1">
                    <button
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-muted-foreground hover:text-foreground"
                      onClick={() =>
                        setDraft((prev) =>
                          prev!.map((u) =>
                            u.id === unit.id
                              ? {
                                  ...u,
                                  topics: [...u.topics, { id: newId(), name: 'New topic' }],
                                }
                              : u
                          )
                        )
                      }
                    >
                      <Plus className="h-3.5 w-3.5" /> Add topic
                    </button>
                  </li>
                </ul>
              </div>
            ))}
          </div>

          <div className="glass-card sticky bottom-4 mt-6 flex items-center justify-between gap-3 rounded-xl px-5 py-3.5 shadow-lg shadow-black/5">
            <p className="text-sm text-muted-foreground">
              Saving creates {topicTotal} topics. Generating notes happens next,
              one topic at a time.
            </p>
            <Button onClick={saveAll} disabled={saving || topicTotal === 0}>
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…
                </>
              ) : (
                'Save topics'
              )}
            </Button>
          </div>
          {saveMessage && (
            <p className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {saveMessage}
            </p>
          )}
        </section>
      )}
      </div>
    </div>
  );
}

export default function SyllabusPage() {
  return (
    <RequireAuth>
      <AppShell>
        <SyllabusInner />
      </AppShell>
    </RequireAuth>
  );
}
