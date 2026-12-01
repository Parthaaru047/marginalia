'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Upload,
  ListChecks,
  BookOpen,
  FileDown,
  ShieldCheck,
  KeyRound,
  Sparkles,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/components/auth-provider';

const spring = { type: 'spring' as const, stiffness: 260, damping: 24 };

const demoTopics = [
  'Operating system overview',
  'Process scheduling',
  'Deadlocks and avoidance',
  'Memory management',
  'File systems',
];

function DemoUnspool() {
  const reduce = useReducedMotion();
  return (
    <div className="border-gradient rounded-2xl p-6 shadow-xl shadow-ink/10 sm:p-8">
      <div className="mb-5 flex items-center gap-2 text-sm text-muted-foreground">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
          <Upload className="h-3.5 w-3.5 text-primary" />
        </span>
        <span className="font-medium text-foreground">syllabus-cs301.pdf</span>
        <span className="ml-auto rounded-full border border-[hsl(var(--success))]/40 bg-[hsl(var(--success))]/10 px-2.5 py-0.5 text-xs font-medium text-[hsl(var(--success))]">
          5 topics found
        </span>
      </div>
      <div className="space-y-2.5">
        {demoTopics.map((topic, i) => (
          <motion.div
            key={topic}
            initial={reduce ? false : { opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ ...spring, delay: reduce ? 0 : 0.35 + i * 0.22 }}
            className="flex items-center gap-3 rounded-xl border bg-background px-4 py-3"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bar-gradient">
              <Check className="h-3 w-3 on-gradient" />
            </span>
            <span className="font-reading text-[15px]">{topic}</span>
            <motion.span
              initial={reduce ? false : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ ...spring, delay: reduce ? 0 : 0.8 + i * 0.22 }}
              className="ml-auto h-1 w-16 origin-left rounded-full bar-gradient"
            />
          </motion.div>
        ))}
      </div>
      <motion.p
        initial={reduce ? false : { opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ delay: reduce ? 0 : 1.8 }}
        className="mt-5 flex items-center gap-2 text-sm text-muted-foreground"
      >
        <Sparkles className="h-4 w-4 text-primary" />
        Notes stream in line by line, like a textbook being typeset for you.
      </motion.p>
    </div>
  );
}

const steps = [
  {
    icon: KeyRound,
    title: 'Bring your free Gemini key',
    body: 'Create a free key at Google AI Studio in about a minute. It lives in your browser only — we never store it.',
  },
  {
    icon: Upload,
    title: 'Upload your syllabus',
    body: 'PDF, DOCX, or paste the text. Marginalia reads it and pulls out every unit and topic as an editable checklist.',
  },
  {
    icon: ListChecks,
    title: 'Pick what to study',
    body: 'Rename, add, or remove topics. Choose brief, standard, or detailed depth and a simple or exam-focused tone.',
  },
  {
    icon: BookOpen,
    title: 'Read, revise, export',
    body: 'Notes stream in like a typeset textbook page. Export any note, unit, or whole subject as PDF or DOCX.',
  },
];

const pricing = [
  {
    name: 'Free',
    price: '₹0',
    tagline: 'Everything you need to start',
    features: [
      '10 generated topics every month',
      'Unlimited reading and editing',
      'Watermark-free PDF and Markdown export of single notes',
      'Your Gemini key stays in your browser',
    ],
    cta: 'Start free',
    href: '/auth?mode=signup',
    highlight: false,
  },
  {
    name: 'Pro',
    price: '₹199',
    period: '/month',
    tagline: 'For full-semester coverage',
    features: [
      'Unlimited generated topics',
      'DOCX export and bulk export by unit or subject',
      'Flashcards and quizzes from your notes',
      'Saved generation history',
    ],
    cta: 'Go Pro',
    href: '/pricing',
    highlight: true,
  },
];

export default function LandingPage() {
  const { user, loading } = useAuth();
  const dashboardHref = user ? '/dashboard' : '/auth?mode=signup';

  return (
    <div className="bg-wash min-h-screen">
      <header className="sticky top-0 z-40 border-b border-border/60 glass">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bar-gradient shadow-md shadow-primary/30">
              <Sparkles className="h-4 w-4 on-gradient" />
            </span>
            <span className="font-heading text-lg font-semibold">Marginalia</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#how" className="transition-colors hover:text-foreground">How it works</a>
            <a href="#pricing" className="transition-colors hover:text-foreground">Pricing</a>
            <Link href="/privacy" className="transition-colors hover:text-foreground">Privacy</Link>
          </nav>
          <div className="flex items-center gap-2">
            {loading ? null : user ? (
              <Button className="btn-gradient rounded-lg" asChild>
                <Link href="/dashboard">Open app</Link>
              </Button>
            ) : (
              <>
                <Button variant="ghost" className="rounded-lg" asChild>
                  <Link href="/auth">Log in</Link>
                </Button>
                <Button className="btn-gradient rounded-lg" asChild>
                  <Link href="/auth?mode=signup">Get started</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
          <div className="grid items-center gap-14 lg:grid-cols-2">
            <div>
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={spring}
                className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/5 px-3.5 py-1.5 text-xs font-medium text-foreground"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[hsl(var(--success))]" />
                Your Gemini key never leaves your browser
              </motion.p>
              <motion.h1
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...spring, delay: 0.05 }}
                className="text-balance font-heading text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]"
              >
                Turn your syllabus into{' '}
                <span className="text-gradient-primary">study notes worth reading</span>.
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...spring, delay: 0.12 }}
                className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground"
              >
                Upload a syllabus once. Marginalia pulls out every unit and
                topic, then writes exam-ready notes for each one — with
                examples, formulas, likely questions and a quick revision
                sheet.
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...spring, delay: 0.2 }}
                className="mt-9 flex flex-wrap items-center gap-3"
              >
                <Button size="lg" className="btn-gradient rounded-xl px-6" asChild>
                  <Link href={dashboardHref}>
                    Start with your syllabus
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" className="rounded-xl" asChild>
                  <Link href="/pricing">See pricing</Link>
                </Button>
              </motion.div>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="mt-5 text-sm text-muted-foreground"
              >
                Free plan includes 10 topics a month. You bring your own free
                Gemini key — the app sells the study workflow, not API access.
              </motion.p>
            </div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...spring, delay: 0.15 }}
            >
              <DemoUnspool />
            </motion.div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="border-t border-border/60 bg-card/40">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className="font-heading text-3xl font-semibold tracking-tight">
              How it works
            </h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Four steps from a raw syllabus PDF to a full semester of notes.
            </p>
            <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, i) => (
                <motion.div
                  key={step.title}
                  initial={reduceMotion() ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ ...spring, delay: i * 0.08 }}
                  className="card-lift rounded-2xl border bg-card p-6"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                    <step.icon className="h-5 w-5 text-primary" />
                  </div>
                  <p className="mt-4 font-heading font-medium">
                    <span className="mr-1.5 text-gradient-primary">{i + 1}.</span>
                    {step.title}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {step.body}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing preview */}
        <section id="pricing" className="border-t border-border/60">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-heading text-3xl font-semibold tracking-tight">
                  Simple pricing
                </h2>
                <p className="mt-3 max-w-xl text-muted-foreground">
                  You always use your own free Gemini key. Pro pays for the
                  study workflow around it.
                </p>
              </div>
              <Button variant="outline" className="rounded-lg" asChild>
                <Link href="/pricing">
                  Full comparison
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="mt-12 grid gap-6 md:grid-cols-2">
              {pricing.map((plan) => (
                <div
                  key={plan.name}
                  className={`card-lift rounded-2xl border bg-card p-6 sm:p-8 ${
                    plan.highlight ? 'border-gradient ring-glow' : ''
                  }`}
                >
                  <div className="flex items-baseline justify-between">
                    <h3 className="font-heading text-xl font-semibold">{plan.name}</h3>
                    <p className="font-heading text-3xl font-semibold">
                      {plan.price}
                      {plan.period && (
                        <span className="text-base font-normal text-muted-foreground">
                          {plan.period}
                        </span>
                      )}
                    </p>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{plan.tagline}</p>
                  <ul className="mt-6 space-y-2.5">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5 text-sm">
                        <span className="mt-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[hsl(var(--success))]/20">
                          <Check className="h-3 w-3 text-[hsl(var(--success))]" />
                        </span>
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Button
                    className={`mt-7 w-full rounded-lg ${plan.highlight ? 'btn-gradient' : ''}`}
                    variant={plan.highlight ? 'default' : 'outline'}
                    asChild
                  >
                    <Link href={plan.href}>{plan.cta}</Link>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Export strip */}
        <section className="border-t border-border/60 bg-card/40">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-16 sm:flex-row sm:items-center sm:px-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bar-gradient shadow-lg shadow-primary/25">
              <FileDown className="h-5 w-5 on-gradient" />
            </div>
            <div className="flex-1">
              <h2 className="font-heading text-xl font-semibold">
                Export that fits how you study
              </h2>
              <p className="mt-1 max-w-2xl text-muted-foreground">
                Print any note to PDF with a clean textbook layout. Pro adds
                DOCX and one-click bulk exports for a whole unit or subject.
              </p>
            </div>
            <Button className="btn-gradient rounded-lg" asChild>
              <Link href={dashboardHref}>Try it now</Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>Marginalia. Study notes from your own syllabus.</p>
          <div className="flex gap-5">
            <Link href="/privacy" className="transition-colors hover:text-foreground">Privacy</Link>
            <Link href="/terms" className="transition-colors hover:text-foreground">Terms</Link>
            <Link href="/pricing" className="transition-colors hover:text-foreground">Pricing</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function reduceMotion() {
  return typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
