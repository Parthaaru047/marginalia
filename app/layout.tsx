import 'katex/dist/katex.min.css';
import './globals.css';
import type { Metadata } from 'next';
import { Inter, Bricolage_Grotesque, Newsreader } from 'next/font/google';
import { ThemeProvider } from '@/components/theme';
import { AuthProvider } from '@/components/auth-provider';
import { Toaster } from '@/components/ui/sonner';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-bricolage',
});
const newsreader = Newsreader({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-newsreader',
});

export const metadata: Metadata = {
  title: 'Marginalia — turn your syllabus into study notes',
  description:
    'Upload your syllabus and get detailed, textbook-quality study notes for every topic. Bring your own free Gemini API key.',
};

const themeBoot = `(function(){try{var f=localStorage.getItem('marginalia-theme-family');var m=localStorage.getItem('marginalia-theme-mode');if(f!=='ink'&&f!=='sage')f='ink';if(m!=='light'&&m!=='dark')m=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';var r=document.documentElement;r.dataset.theme=f;if(m==='dark')r.classList.add('dark');}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning data-theme="ink">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body
        className={`${inter.variable} ${bricolage.variable} ${newsreader.variable} font-sans`}
      >
        <ThemeProvider>
          <AuthProvider>
            {children}
            <Toaster />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
