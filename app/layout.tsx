import 'katex/dist/katex.min.css';
import './globals.css';
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { ThemeProvider } from 'next-themes';
import { AuthProvider } from '@/components/auth-provider';
import { Toaster } from '@/components/ui/sonner';

const inter = localFont({
  src: './fonts/inter-latin.woff2',
  weight: '100 900',
  display: 'swap',
  variable: '--font-inter',
});
const bricolage = localFont({
  src: './fonts/bricolage-grotesque-latin.woff2',
  weight: '200 800',
  display: 'swap',
  variable: '--font-bricolage',
});
const newsreader = localFont({
  src: [
    { path: './fonts/newsreader-latin.woff2', weight: '200 800', style: 'normal' },
    { path: './fonts/newsreader-latin-italic.woff2', weight: '200 800', style: 'italic' },
  ],
  display: 'swap',
  adjustFontFallback: 'Times New Roman',
  variable: '--font-newsreader',
});

export const metadata: Metadata = {
  title: 'Marginalia — turn your syllabus into study notes',
  description:
    'Upload your syllabus and get detailed, textbook-quality study notes for every topic. Bring your own free Gemini API key.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${bricolage.variable} ${newsreader.variable} font-sans`}
      >
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <AuthProvider>
            {children}
            <Toaster />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
