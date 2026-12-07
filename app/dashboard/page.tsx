'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Upload,
  BookOpen,
  ArrowRight,
  KeyRound,
  Loader2,
  Crown,
  CalendarClock,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { RequireAuth } from '@/components/require-auth';
import { Button } from '@/components/ui/button';
import { useAuth, getGeminiKey } from '@/components/auth-provider';
import { useStudyData } from '@/hooks/use-study-data';
import { FREE_MONTHLY_LIMIT } from '@/lib/types';
import { getSupabase } from '@/lib/supabase/client';

function DashboardInner() {
  const { profile, user } = useAuth();
  const { subjects, topics, notes, loading } = useStudyData();
  const [hasKey, setHasKey] = useState(false);
  const [usedThisMonth, setUsedThisMonth] = useState<number | null>(null);

  useEffect(() => {
    setHasKey(Boolean(getGeminiKey()));
  }, []);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);
      const { data } = await getSupabase()
        .from('usage_events')
        .select('created_at')
        .gte('created_at', startOfMonth.toISOString());
      setUsedThisMonth(data?.length ?? 0);
    })();
  }, [user]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading your library…
      </div>
    );
  }

  const doneCount = topics.filter((t) => t.done).length;
  const isPro = profile?.plan === 'pro';
  const proDays = isPro && profile?.pro_expires_at
    ? Math.ceil((new Date(profile.pro_expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;
  const proActive = isPro && proDays !== null && proDays >= 0;
  const remaining =
    proActive
      ? null
      : Math.max(0, FREE_MONTHLY_LIMIT - (usedThisMonth ?? 0));

  const stats = [
    { label: 'Subjects', value: subjects.length, href: '/syllabus' },
    { label: 'Topics', value: topics.length, href: '/syllabus' },
    { label: 'Notes saved', value: notes.length, href: '/library' },
    {
      label: 'Topics completed',
      value: `${doneCount}/${topics.length}`,
      href: '/syllabus',
    },
  ];

  return (
    <div className="bg-wash min-h-screen">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 anim-rise">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 240, damping: 26 }}
      >
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          {profile?.display_name
            ? `Hello, ${profile.display_name.split(' ')[0]}`
            : 'Hello'}
        </h1>
        <div className="mt-2 h-1 w-14 rounded-full bar-gradient" />
        <p className="mt-3 text-muted-foreground">
          {profile?.course
            ? `${profile.course}${profile.semester ? ` · ${profile.semester}` : ''}`
            : 'Your study dashboard'}
        </p>
      </motion.div>

      <div className="mt-8 space-y-3">
        {!hasKey && (
          <SetupRow
            icon={KeyRound}
            title="Add your free Gemini API key"
            body="Marginalia writes notes with your own free key from Google AI Studio. It is stored only in this browser."
            href="/settings"
            cta="Add key"
          />
        )}
        {subjects.length === 0 && (
          <SetupRow
            icon={Upload}
            title="Upload your first syllabus"
            body="Drop in a PDF or DOCX and Marginalia extracts every unit and topic as an editable checklist."
            href="/syllabus"
            cta="Upload syllabus"
          />
        )}
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="glass-card card-lift rounded-2xl px-4 py-4"
          >
            <p className="text-gradient-primary font-heading text-2xl font-semibold">{s.value}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{s.label}</p>
          </Link>
        ))}
      </div>

      <div className="glass-card mt-8 rounded-2xl p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${proActive ? 'bar-gradient' : 'border bg-background'}`}>
              {proActive ? (
                <Crown className="h-5 w-5 on-gradient" />
              ) : (
                <BookOpen className="h-4 w-4 text-primary" />
              )}
            </span>
            <div>
              <p className="font-medium">
                {proActive ? 'Pro plan' : 'Free plan'}
                {remaining !== null && (
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    {remaining} of {FREE_MONTHLY_LIMIT} generations left this month
                  </span>
                )}
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {proActive
                  ? 'Unlimited topics, DOCX and bulk export, flashcards and quizzes.'
                  : 'Upgrade for unlimited topics, DOCX and bulk export.'}
              </p>
              {proActive && proDays !== null && (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarClock className="h-3 w-3 text-primary" />
                  {proDays > 0
                    ? `${proDays} ${proDays === 1 ? 'day' : 'days'} left in your Pro membership`
                    : 'Pro expires today'}
                </p>
              )}
              {isPro && !proActive && (
                <p className="mt-1 text-xs text-destructive">
                  Your Pro membership has expired.
                </p>
              )}
            </div>
          </div>
          {(!proActive) && (
            <Button variant="outline" asChild>
              <Link href="/pricing">{isPro ? 'Re-activate' : 'Upgrade'}</Link>
            </Button>
          )}
        </div>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <Link
          href="/syllabus"
          className="glass-card card-lift group flex items-center gap-4 rounded-2xl p-5"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-lg border bg-background">
            <Upload className="h-4 w-4 text-primary" />
          </span>
          <span>
            <span className="font-medium">Add a syllabus</span>
            <span className="block text-sm text-muted-foreground">
              Extract units and topics from PDF or DOCX
            </span>
          </span>
          <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
        </Link>
        <Link
          href="/library"
          className="glass-card card-lift group flex items-center gap-4 rounded-2xl p-5"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-lg border bg-background">
            <BookOpen className="h-4 w-4 text-primary" />
          </span>
          <span>
            <span className="font-medium">Open notes library</span>
            <span className="block text-sm text-muted-foreground">
              Read, edit and export your saved notes
            </span>
          </span>
          <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
      </div>
    </div>
  );
}

function SetupRow(props: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
  href: string;
  cta: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-5 sm:flex-row sm:items-center"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-background">
        <props.icon className="h-4 w-4 text-primary" />
      </span>
      <div className="flex-1">
        <p className="font-medium">{props.title}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{props.body}</p>
      </div>
      <Button asChild>
        <Link href={props.href}>{props.cta}</Link>
      </Button>
    </motion.div>
  );
}

export default function DashboardPage() {
  return (
    <RequireAuth>
      <AppShell>
        <DashboardInner />
      </AppShell>
    </RequireAuth>
  );
}
