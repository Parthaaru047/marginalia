'use client';

import { Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Loader2,
  Play,
  Pause,
  Check,
  Sparkles,
  AlertTriangle,
  BookOpen,
  RotateCcw,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { RequireAuth } from '@/components/require-auth';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/components/auth-provider';
import { useStudyData } from '@/hooks/use-study-data';
import { useGeminiStream } from '@/hooks/use-gemini-stream';
import { getSupabase } from '@/lib/supabase/client';
import { Markdown } from '@/components/markdown';
import type { Topic, Unit, Subject } from '@/lib/types';

type Depth = 'brief' | 'standard' | 'detailed';
type Tone = 'simple' | 'exam';
type GenResult = 'ok' | 'failed' | 'quota';

interface QueueItem {
  topic: Topic;
  unit: Unit;
  subject: Subject;
}

function statusFor(
  item: QueueItem,
  currentId: string | null,
  doneIds: Set<string>,
  failedIds: Set<string>
): 'pending' | 'running' | 'done' | 'failed' {
  if (doneIds.has(item.topic.id)) return 'done';
  if (failedIds.has(item.topic.id)) return 'failed';
  if (currentId === item.topic.id) return 'running';
  return 'pending';
}

function GenerateInner() {
  const params = useSearchParams();
  const { profile } = useAuth();
  const { subjects, units, topics, notes, loading } = useStudyData();
  const { run, rateLimited } = useGeminiStream();
  const reduce = useReducedMotion();

  const [depth, setDepth] = useState<Depth>('standard');
  const [tone, setTone] = useState<Tone>('simple');
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [doneIds, setDoneIds] = useState<Set<string>>(new Set());
  const [failedIds, setFailedIds] = useState<Set<string>>(new Set());
  const [streamText, setStreamText] = useState('');
  const [paused, setPaused] = useState(false);
  const [quotaError, setQuotaError] = useState<string | null>(null);

  // A ref so Pause takes effect inside an already-running loop.
  const pausedRef = useRef(false);

  const queue: QueueItem[] = useMemo(() => {
    const subjectFilter = params.get('subject');
    return topics
      .map((topic) => {
        const unit = units.find((u) => u.id === topic.unit_id);
        const subject = unit
          ? subjects.find((s) => s.id === unit.subject_id)
          : undefined;
        if (!unit || !subject) return null;
        if (subjectFilter && subject.id !== subjectFilter) return null;
        if (notes.some((n) => n.topic_id === topic.id)) return null;
        return { topic, unit, subject };
      })
      .filter((x): x is QueueItem => x !== null);
  }, [topics, units, subjects, notes, params]);

  const generateOne = useCallback(
    async (item: QueueItem): Promise<GenResult> => {
      const res = await run({
        mode: 'note',
        body: {
          subject: item.subject.name,
          unit: item.unit.name,
          topic: item.topic.name,
          depth,
          tone,
          course: profile?.course ?? '',
          semester: profile?.semester ?? '',
        },
        onChunk: (chunk: string) => setStreamText((prev) => prev + chunk),
      });
      setStreamText('');

      const text: string = res.text ?? '';
      const error = res.error;
      const errText = error ? String(error) : '';

      // Detect quota / rate-limit rejections without depending on hook state.
      const limitedFlag =
        (res as unknown as { rateLimited?: boolean }).rateLimited === true;
      if (limitedFlag || /quota|limit|429/i.test(errText)) {
        if (!text) return 'quota';
      }

      // A stream that ended with an error marker produced a truncated note.
      // Never save it as complete — surface the failure instead.
      const streamError = /\n\n\[\[error:(.+?)\]\]/.exec(text);
      if (streamError) {
        return 'failed';
      }

      if (error && !text) return 'failed';

      const supabase = getSupabase();
      const clean = text.trim();
      if (clean.length < 40) return 'failed';

      const { data: saved, error: saveError } = await supabase
        .from('notes')
        .insert({
          topic_id: item.topic.id,
          title: item.topic.name,
          content: clean,
          subject_name: item.subject.name,
          unit_name: item.unit.name,
          topic_name: item.topic.name,
          depth,
          tone,
        })
        .select()
        .single();
      if (saveError || !saved) return 'failed';

      await supabase.from('topics').update({ done: true }).eq('id', item.topic.id);
      return 'ok';
    },
    [run, depth, tone, profile]
  );

  const runQueue = useCallback(
    async (retryFailed = false) => {
      setQuotaError(null);
      pausedRef.current = false;
      setPaused(false);

      const skip = retryFailed ? new Set<string>() : failedIds;
      if (retryFailed) setFailedIds(new Set());

      for (const item of queue) {
        if (doneIds.has(item.topic.id) || skip.has(item.topic.id)) continue;
        if (pausedRef.current) break;

        setCurrentId(item.topic.id);
        setStreamText('');
        const result = await generateOne(item);

        if (result === 'ok') {
          setDoneIds((prev) => new Set(prev).add(item.topic.id));
        } else {
          setFailedIds((prev) => new Set(prev).add(item.topic.id));
          if (result === 'quota') {
            setQuotaError(
              'Your free monthly limit was reached. Upgrade to Pro in Pricing to keep going, or wait until next month.'
            );
            setCurrentId(null);
            return;
          }
        }
        setCurrentId(null);
      }
      setCurrentId(null);
    },
    [queue, doneIds, failedIds, generateOne]
  );

  const running = currentId !== null;
  const finished = queue.length > 0 && doneIds.size === queue.length;
  const allSettled =
    queue.length > 0 && doneIds.size + failedIds.size === queue.length;
  const started = doneIds.size + failedIds.size > 0;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading topics…
      </div>
    );
  }

  if (!queue.length && !finished) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-8">
        <BookOpen className="mx-auto h-8 w-8 text-muted-foreground" />
        <h1 className="mt-4 font-heading text-2xl font-semibold">
          Nothing queued
        </h1>
        <p className="mt-2 text-muted-foreground">
          Every topic from this subject already has a note, or there are no
          topics yet. Upload a syllabus to add more.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild>
            <a href="/syllabus">Upload syllabus</a>
          </Button>
          <Button variant="outline" asChild>
            <a href="/library">Open library</a>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-wash min-h-screen">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Generate notes
        </h1>
        <p className="mt-1.5 text-muted-foreground">
          One topic per request, in order. Your free-tier limits are respected
          automatically.
        </p>

        {/* Controls */}
        <div className="glass-card mt-6 flex flex-wrap items-end gap-4 p-5">
          <div className="space-y-1.5">
            <Label>Depth</Label>
            <Select value={depth} onValueChange={(v) => setDepth(v as Depth)}>
              <SelectTrigger className="w-[170px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="brief">Brief</SelectItem>
                <SelectItem value="standard">Standard</SelectItem>
                <SelectItem value="detailed">Detailed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Tone</Label>
            <Select value={tone} onValueChange={(v) => setTone(v as Tone)}>
              <SelectTrigger className="w-[170px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="simple">Simple</SelectItem>
                <SelectItem value="exam">Exam-focused</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {running ? (
              <Button
                variant="outline"
                onClick={() => {
                  pausedRef.current = true;
                  setPaused(true);
                }}
                disabled={paused}
              >
                <Pause className="mr-2 h-4 w-4" />
                {paused ? 'Pausing…' : 'Pause'}
              </Button>
            ) : finished ? null : allSettled && failedIds.size > 0 ? (
              <Button onClick={() => runQueue(true)}>
                <RotateCcw className="mr-2 h-4 w-4" />
                Retry failed
              </Button>
            ) : started ? (
              <Button onClick={() => runQueue()}>
                <Play className="mr-2 h-4 w-4" />
                Resume
              </Button>
            ) : (
              <Button onClick={() => runQueue()}>
                <Sparkles className="mr-2 h-4 w-4" />
                Generate notes
              </Button>
            )}
          </div>
        </div>

        {quotaError && (
          <div className="mt-4 flex items-center gap-3 rounded-lg border border-amber-500/40 bg-amber-500/5 px-4 py-3">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
            <p className="text-sm">{quotaError}</p>
            <Button size="sm" variant="outline" className="ml-auto" asChild>
              <a href="/pricing">See Pro</a>
            </Button>
          </div>
        )}

        {rateLimited && (
          <p className="glass-card mt-4 rounded-lg px-4 py-3 text-sm text-muted-foreground">
            Slowing down to stay within free limits. Press Resume when you are
            ready — nothing is lost.
          </p>
        )}

        {/* Queue */}
        <ul className="mt-6 space-y-2">
          {queue.map((item, i) => {
            const status = statusFor(item, currentId, doneIds, failedIds);
            return (
              <motion.li
                key={item.topic.id}
                initial={reduce ? false : { opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 300,
                  damping: 26,
                  delay: reduce ? 0 : Math.min(i * 0.05, 0.4),
                }}
                className="glass-card flex items-center gap-3 rounded-lg px-4 py-3"
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                    status === 'done'
                      ? 'border-transparent bg-[hsl(var(--success))]/25 text-[hsl(var(--success))]'
                      : status === 'running'
                        ? 'border-primary text-primary'
                        : status === 'failed'
                          ? 'border-destructive/50 text-destructive'
                          : 'text-muted-foreground'
                  }`}
                >
                  {status === 'done' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : status === 'running' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : status === 'failed' ? (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  ) : (
                    <span className="text-[11px]">{i + 1}</span>
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate text-sm ${
                      status === 'pending' ? 'text-muted-foreground' : 'font-medium'
                    }`}
                  >
                    {item.topic.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {item.subject.name} · {item.unit.name}
                  </p>
                </div>
                {status === 'done' && (
                  <Button size="sm" variant="ghost" asChild>
                    <a href="/library">Read</a>
                  </Button>
                )}
              </motion.li>
            );
          })}
        </ul>

        {/* Live streaming preview */}
        {currentId && streamText && (
          <div className="glass-card mt-6 rounded-xl p-6">
            <p className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" /> Writing now
            </p>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="max-h-[420px] overflow-y-auto"
            >
              <Markdown content={streamText} />
            </motion.div>
          </div>
        )}

        {finished && (
          <div className="mt-6 flex flex-col items-center gap-3 rounded-xl border border-[hsl(var(--success))]/50 bg-[hsl(var(--success))]/10 px-6 py-8 text-center">
            <Check className="h-6 w-6 text-[hsl(var(--success))]" />
            <p className="font-heading text-lg font-semibold">
              All topics written
            </p>
            <p className="max-w-md text-sm text-muted-foreground">
              Your notes are saved to the library, grouped by subject and unit.
            </p>
            <Button asChild>
              <a href="/library">Open notes library</a>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function GeneratePage() {
  return (
    <RequireAuth>
      <AppShell>
        <Suspense fallback={null}>
          <GenerateInner />
        </Suspense>
      </AppShell>
    </RequireAuth>
  );
}