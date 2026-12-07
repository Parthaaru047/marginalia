'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Loader2,
  Check,
  KeyRound,
  ExternalLink,
  ShieldCheck,
  Trash2,
  Crown,
  CalendarClock,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { RequireAuth } from '@/components/require-auth';
import { AppearanceCustomizer } from '@/components/appearance-customizer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth, getGeminiKey, setGeminiKey, removeGeminiKey } from '@/components/auth-provider';
import { getSupabase } from '@/lib/supabase/client';
import { FREE_MONTHLY_LIMIT } from '@/lib/types';

function daysUntil(iso: string | null): number | null {
  if (!iso) return null;
  const diff = new Date(iso).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function formatDate(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function SettingsInner() {
  const { profile, user, refreshProfile } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [college, setCollege] = useState('');
  const [course, setCourse] = useState('');
  const [semester, setSemester] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  const [keyInput, setKeyInput] = useState('');
  const [hasKey, setHasKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name);
      setCollege(profile.college);
      setCourse(profile.course);
      setSemester(profile.semester);
    }
  }, [profile]);

  useEffect(() => {
    setHasKey(Boolean(getGeminiKey()));
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    await getSupabase()
      .from('profiles')
      .upsert({
        id: user.id,
        display_name: displayName.trim(),
        college: college.trim(),
        course: course.trim(),
        semester: semester.trim(),
        updated_at: new Date().toISOString(),
      });
    await refreshProfile();
    setSavingProfile(false);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  }

  async function testKey() {
    const key = keyInput.trim() || getGeminiKey();
    if (!key) {
      setTestResult({ ok: false, message: 'Paste a key first.' });
      return;
    }
    if (key.length < 20) {
      setTestResult({
        ok: false,
        message: 'That does not look like a full key. Paste the whole key from aistudio.google.com.',
      });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/test-key', {
        method: 'POST',
        headers: { 'x-gemini-key': key },
      });
      const data = await res.json();
      setTestResult({
        ok: Boolean(data.ok),
        message:
          data.message ??
          (res.ok
            ? 'Key works. You are set.'
            : 'The key was rejected. Copy the whole key from aistudio.google.com and try again.'),
      });
      if (data.ok && keyInput.trim()) {
        setGeminiKey(keyInput);
        setHasKey(true);
        setKeyInput('');
      }
    } catch {
      setTestResult({
        ok: false,
        message: 'Could not reach the test endpoint. Check your internet and try again.',
      });
    }
    setTesting(false);
  }

  const isPro = profile?.plan === 'pro';
  const proDays = isPro ? daysUntil(profile?.pro_expires_at ?? null) : null;
  const proExpired = isPro && proDays !== null && proDays < 0;

  return (
    <div className="bg-wash min-h-screen">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-8 anim-rise">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Settings</h1>
      <div className="mt-2 h-1 w-14 rounded-full bar-gradient" />

      {/* Appearance */}
      <AppearanceCustomizer />

      {/* Profile */}
      <section className="border-gradient mt-8 rounded-xl p-6">
        <h2 className="font-heading text-lg font-semibold">Profile</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Used to tailor generated notes to your course and semester.
        </p>
        <form onSubmit={saveProfile} className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="s-name">Name</Label>
            <Input id="s-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="s-college">College</Label>
              <Input id="s-college" value={college} onChange={(e) => setCollege(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-semester">Semester</Label>
              <Input id="s-semester" value={semester} onChange={(e) => setSemester(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-course">Course or degree</Label>
            <Input id="s-course" value={course} onChange={(e) => setCourse(e.target.value)} />
          </div>
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={savingProfile}>
              {savingProfile && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save profile
            </Button>
            {profileSaved && (
              <span className="flex items-center gap-1 text-sm text-[hsl(var(--success))]">
                <Check className="h-4 w-4" /> Saved
              </span>
            )}
          </div>
        </form>
      </section>

      {/* API key */}
      <section className="glass-card mt-6 rounded-xl p-6">
        <h2 className="flex items-center gap-2 font-heading text-lg font-semibold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
            <KeyRound className="h-4 w-4 text-primary" />
          </span>
          Gemini API key
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Marginalia writes notes with your own free Gemini key. Get one in
          about a minute at{' '}
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary hover:underline"
          >
            aistudio.google.com
            <ExternalLink className="ml-1 inline h-3 w-3" />
          </a>
          .
        </p>
        <div className="mt-4 space-y-2 rounded-lg border bg-background/50 p-4">
          <p className="flex items-start gap-2 text-sm">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--success))]" />
            <span>
              The key is stored <strong>only in this browser</strong> (local
              storage). It is sent with each note request to our server and
              passed straight to Google — it is never saved on our servers and
              never logged.
            </span>
          </p>
        </div>

        {hasKey ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-2 rounded-md border border-[hsl(var(--success))]/50 bg-[hsl(var(--success))]/10 px-3 py-1.5 text-sm text-[hsl(var(--success))]">
              <Check className="h-4 w-4" /> Key added in this browser
            </span>
            <Button variant="outline" onClick={testKey} disabled={testing}>
              {testing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Test key
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                removeGeminiKey();
                setHasKey(false);
                setTestResult(null);
              }}
            >
              <Trash2 className="mr-2 h-4 w-4" /> Remove key
            </Button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="password"
                className="max-w-md"
                placeholder="Paste your Gemini API key"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                aria-label="Gemini API key"
              />
              <Button
                variant="outline"
                onClick={() => {
                  if (keyInput.trim().length < 20) {
                    setTestResult({
                      ok: false,
                      message: 'That does not look like a full key. Paste the whole key from aistudio.google.com.',
                    });
                    return;
                  }
                  setGeminiKey(keyInput);
                  setHasKey(true);
                  setKeyInput('');
                  setTestResult({ ok: true, message: 'Key saved in this browser. Use Test key to verify it works.' });
                }}
              >
                Save key
              </Button>
              <Button variant="ghost" onClick={testKey} disabled={testing}>
                {testing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Test key
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Test key sends one tiny request to Gemini to confirm the key works.
            </p>
          </div>
        )}
        {testResult && (
          <p
            className={`mt-3 rounded-md border px-3 py-2 text-sm ${
              testResult.ok
                ? 'border-[hsl(var(--success))]/50 bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]'
                : 'border-destructive/40 bg-destructive/10 text-destructive'
            }`}
          >
            {testResult.message}
          </p>
        )}
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          Reminder: on Gemini&apos;s free tier, Google may use your content to
          improve its products. Avoid putting private material in syllabi or
          notes.
        </p>
      </section>

      {/* Plan */}
      <section className="glass-card mt-6 rounded-xl p-6">
        <h2 className="flex items-center gap-2 font-heading text-lg font-semibold">
          <Crown className="h-4 w-4 text-primary" />
          Plan
        </h2>

        {isPro && !proExpired ? (
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bar-gradient">
                <Crown className="h-5 w-5 on-gradient" />
              </span>
              <div className="flex-1">
                <p className="font-medium text-foreground">Pro plan active</p>
                <p className="text-sm text-muted-foreground">
                  Unlimited topics, DOCX and bulk export, flashcards and quizzes.
                </p>
              </div>
            </div>
            {proDays !== null && (
              <div className="flex items-center gap-2 rounded-lg border bg-background/50 px-4 py-3 text-sm">
                <CalendarClock className="h-4 w-4 shrink-0 text-primary" />
                <span className="text-muted-foreground">
                  {proDays > 0
                    ? <>Your Pro membership is valid for <strong className="text-foreground">{proDays} more {proDays === 1 ? 'day' : 'days'}</strong>.</>
                    : <>Your Pro membership expires today.</>}
                  {profile?.pro_expires_at && (
                    <span className="ml-1 text-muted-foreground">
                      {' '}Renews or ends on {formatDate(profile.pro_expires_at)}.
                    </span>
                  )}
                </span>
              </div>
            )}
            <Button variant="outline" asChild>
              <Link href="/pricing">Extend Pro</Link>
            </Button>
          </div>
        ) : isPro && proExpired ? (
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
              <span className="text-sm text-muted-foreground">
                Your Pro membership has expired. Re-activate to restore unlimited
                generation, DOCX export and revision tools.
              </span>
            </div>
            <Button asChild>
              <Link href="/pricing">Re-activate Pro</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-muted-foreground">
              Free plan: {FREE_MONTHLY_LIMIT} generated topics per month, PDF
              and Markdown export of single notes.
            </p>
            <Button asChild>
              <Link href="/pricing">Upgrade to Pro</Link>
            </Button>
          </div>
        )}
      </section>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <RequireAuth>
      <AppShell>
        <SettingsInner />
      </AppShell>
    </RequireAuth>
  );
}
