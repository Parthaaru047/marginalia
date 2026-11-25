import Link from 'next/link';
import { Sparkles } from 'lucide-react';

export const metadata = {
  title: 'Terms — Marginalia',
};

export default function TermsPage() {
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
          Terms of use
        </h1>
        <div className="prose-notes mt-8">
          <h2>Using Marginalia</h2>
          <p>
            Marginalia helps you turn your course syllabus into study notes.
            You need your own Gemini API key from Google, used under{' '}
            <a
              href="https://ai.google.dev/gemini-api/terms"
              target="_blank"
              rel="noopener noreferrer"
            >
              Google&apos;s terms
            </a>
            . You are responsible for how you use that key and for the
            material you upload.
          </p>

          <h2>Academic honesty</h2>
          <p>
            Notes generated here are study aids. Follow your institution&apos;s
            rules on AI assistance and citations. You are responsible for
            verifying accuracy before relying on generated content in exams
            or assignments.
          </p>

          <h2>Plans and billing</h2>
          <p>
            The free plan includes 10 generated topics per month and single-note
            exports. Pro (₹199/month, billed in India through Razorpay)
            removes the generation cap and adds DOCX and bulk export,
            flashcards and quizzes. You can cancel any time; access continues
            until the end of the paid month. We sell the app&apos;s study
            workflow, not API access — Gemini usage always runs on your own
            key under your own Google account.
          </p>

          <h2>Content and availability</h2>
          <p>
            Generated notes may contain mistakes. Marginalia is provided as-is
            without warranties. We are not liable for exam outcomes, data
            loss on Google&apos;s side, or changes to Gemini&apos;s free-tier
            limits, which Google controls.
          </p>

          <h2>Acceptable use</h2>
          <ul>
            <li>Do not upload material you have no permission to share.</li>
            <li>Do not use the service to break your institution&apos;s policies.</li>
            <li>Do not attempt to access other users&apos; data.</li>
          </ul>

          <h2>Contact</h2>
          <p>
            Questions about these terms or privacy: reach us through the app
            or at the address listed on the pricing page footer.
          </p>
        </div>
      </main>
    </div>
  );
}
