import Link from 'next/link';
import { Sparkles } from 'lucide-react';

export const metadata = {
  title: 'Privacy — Marginalia',
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <span className="font-heading text-lg font-semibold">Marginalia</span>
          </Link>
          <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
            Home
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Privacy notice
        </h1>
        <div className="prose-notes mt-8">
          <h2>Your Gemini API key</h2>
          <p>
            Marginalia runs on your own free Gemini API key. The key is stored
            only in your browser (in local storage on your device). When you
            generate notes, the key is sent with that single request to our
            server, which forwards it straight to Google&apos;s Gemini API. We
            never store the key, never write it to a database, and never log
            it. Removing the key in Settings deletes it from your browser
            immediately.
          </p>

          <h2>Your syllabus and notes</h2>
          <p>
            Your profile, subjects, topics and notes are stored in our
            database, protected so that only your signed-in account can read
            or change them. Your syllabus text itself is not stored: it is
            parsed in your browser, sent once for topic extraction, and then
            discarded.
          </p>

          <h2>What Gemini sees</h2>
          <p>
            Note generation happens through Google&apos;s Gemini API using your
            key. <strong>On Gemini&apos;s free tier, Google may use the content
            you send to improve its products.</strong> For that reason, avoid
            uploading private, personal or copyrighted material — use
            syllabi and course material you have permission to share. Paid
            Gemini tiers are treated differently by Google; review{' '}
            <a
              href="https://ai.google.dev/gemini-api/terms"
              target="_blank"
              rel="noopener noreferrer"
            >
              Google&apos;s API terms
            </a>{' '}
            for details.
          </p>

          <h2>Account data</h2>
          <p>
            We store your email address, your study profile (name, college,
            course, semester) and your plan status. If you sign up with
            Google, we receive your name and email from Google. You can edit
            your profile any time in Settings. Deleting your account removes
            your data.
          </p>

          <h2>Payments</h2>
          <p>
            Upgrades are processed by Razorpay. We never see your card or
            banking details — only a payment identifier and your order id, so
            we can activate your plan.
          </p>

          <h2>What we do not do</h2>
          <ul>
            <li>We do not sell your data.</li>
            <li>We do not run advertising trackers.</li>
            <li>We do not read your notes or your syllabus.</li>
            <li>We do not store or log your Gemini key.</li>
          </ul>
        </div>
      </main>
    </div>
  );
}
