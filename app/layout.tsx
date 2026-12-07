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

const themeBoot = `(function(){try{var r=document.documentElement;var f=localStorage.getItem('marginalia-theme-family');var m=localStorage.getItem('marginalia-theme-mode');if(f!=='ink'&&f!=='sage')f='ink';if(m!=='light'&&m!=='dark')m=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';r.dataset.theme=f;if(m==='dark')r.classList.add('dark');var g=localStorage.getItem('marginalia-glass-level')||'medium';var gp={off:['0px','100'],soft:['10px','88'],medium:['18px','72'],full:['28px','58']}[g]||['18px','72'];r.style.setProperty('--glass-blur',gp[0]);r.style.setProperty('--glass-alpha',gp[1]);var w=localStorage.getItem('marginalia-wash-level');if(w===null||isNaN(Number(w))||Number(w)<0||Number(w)>100)w='70';r.style.setProperty('--wash-strength',String(Number(w)/100));}catch(e){}})();`;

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
