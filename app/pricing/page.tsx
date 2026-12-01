'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Check, Loader2, Sparkles, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/components/auth-provider';
import { getSupabase } from '@/lib/supabase/client';
import { FREE_MONTHLY_LIMIT } from '@/lib/types';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const plans = [
  {
    name: 'Free',
    price: '₹0',
    period: '',
    tagline: 'Everything to start studying tonight',
    features: [
      `${FREE_MONTHLY_LIMIT} generated topics every month`,
      'Unlimited reading and editing of saved notes',
      'Watermark-free PDF export (print) of single notes',
      'Markdown export of single notes',
      'Your Gemini key stays in your browser',
    ],
    highlight: false,
  },
  {
    name: 'Pro',
    price: '₹199',
    period: '/month',
    tagline: 'For full-semester coverage',
    features: [
      'Unlimited generated topics',
      'DOCX export of any note',
      'Bulk export: a whole unit or subject in one file',
      'Flashcards and quizzes generated from your notes',
      'Saved generation history',
      'Priority help when free-tier limits slow you down',
    ],
    highlight: true,
  },
];

export default function PricingPage() {
  const { user, profile, refreshProfile } = useAuth();
  const router = useRouter();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startCheckout() {
    if (!user) {
      router.push('/auth?mode=signup');
      return;
    }
    setError(null);
    setStarting(true);
    try {
      const supabase = getSupabase();
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setError('Your session expired. Log in again and retry.');
        setStarting(false);
        return;
      }
      const res = await fetch('/api/razorpay', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Could not start the payment. Try again shortly.');
        setStarting(false);
        return;
      }
      if (!window.Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://checkout.razorpay.com/v1/checkout.js';
          script.onload = () => resolve();
          script.onerror = () => reject();
          document.body.appendChild(script);
        }).catch(() => {
          setError('Could not load the payment window. Check your connection and retry.');
        });
      }
      if (!window.Razorpay) {
        setStarting(false);
        return;
      }
      const checkout = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: 'Marginalia Pro',
        description: 'Monthly subscription — unlimited notes, bulk export, flashcards',
        order_id: data.orderId,
        prefill: { email: user.email ?? '' },
        theme: { color: '#2F5D8A' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verify = await fetch('/api/razorpay', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              action: 'verify',
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            }),
          });
          const verifyData = await verify.json();
          if (verify.ok && verifyData.ok) {
            await refreshProfile();
            router.push('/settings');
          } else {
            setError(verifyData.error ?? 'Payment succeeded but activation needs a moment. Refresh in a minute.');
          }
          setStarting(false);
        },
        modal: {
          ondismiss: () => setStarting(false),
        },
      });
      checkout.open();
    } catch {
      setError('Something went wrong starting the payment. Try again shortly.');
      setStarting(false);
    }
  }

  return (
    <div className="bg-wash min-h-screen">
      <header className="border-b border-border/60 glass sticky top-0 z-40">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bar-gradient shadow-md shadow-primary/30">
              <Sparkles className="h-4 w-4 on-gradient" />
            </span>
            <span className="font-heading text-lg font-semibold">Marginalia</span>
          </Link>
          <Button variant="ghost" size="sm" asChild>
            <Link href={user ? '/dashboard' : '/auth'}>Back to app</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-balance font-heading text-4xl font-semibold tracking-tight">
            Pay for the <span className="text-gradient-primary">study workflow</span>, never for API access
          </h1>
          <p className="mt-3 text-muted-foreground">
            Marginalia runs on your own free Gemini key. Pro unlocks unlimited
            generation, every export format and revision tools.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 240, damping: 26, delay: i * 0.08 }}
              className={`card-lift rounded-2xl border bg-card p-6 sm:p-8 ${
                plan.highlight ? 'border-gradient ring-glow' : ''
              }`}
            >
              <div className="flex items-baseline justify-between">
                <h2 className="font-heading text-xl font-semibold">{plan.name}</h2>
                <p className="font-heading text-3xl font-semibold">
                  {plan.price}
                  <span className="text-base font-normal text-muted-foreground">
                    {plan.period}
                  </span>
                </p>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{plan.tagline}</p>
              <ul className="mt-6 space-y-2.5">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--success))]/20">
                      <Check className="h-3 w-3 text-[hsl(var(--success))]" />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
              {plan.highlight ? (
                <>
                  <Button className="btn-gradient mt-7 w-full rounded-lg" onClick={startCheckout} disabled={starting}>
                    {starting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {profile?.plan === 'pro' ? 'You are on Pro' : user ? 'Upgrade with Razorpay' : 'Sign up, then upgrade'}
                  </Button>
                  <p className="mt-2 text-center text-xs text-muted-foreground">
                    Secure checkout by Razorpay. UPI, cards and net banking. Cancel anytime.
                  </p>
                </>
              ) : (
                <Button variant="outline" className="mt-7 w-full" asChild>
                  <Link href={user ? '/dashboard' : '/auth?mode=signup'}>
                    {user ? 'Go to app' : 'Start free'}
                  </Link>
                </Button>
              )}
            </motion.div>
          ))}
        </div>

        {error && (
          <div className="mx-auto mt-8 flex max-w-xl items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <p className="mx-auto mt-10 max-w-2xl text-center text-sm text-muted-foreground">
          Free-tier Gemini limits still apply to your own key — Pro removes
          Marginalia&apos;s monthly generation cap and adds revision and export
          tools.
        </p>
      </main>
    </div>
  );
}
