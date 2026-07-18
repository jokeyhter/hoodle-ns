import type { Metadata, Viewport } from 'next';
import { Sora, IBM_Plex_Mono, Manrope } from 'next/font/google';
import './globals.css';

import AppKitProvider from '@/context';
import Backdrop from '@/components/Backdrop';
import SmoothScroll from '@/components/SmoothScroll';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import CommandPalette from '@/components/CommandPalette';
import Cursor from '@/components/Cursor';
import GsapFx from '@/components/GsapFx';
import { ScrollProgress } from '@/components/ui/scroll-progress';

const display = Sora({
  subsets: ['latin'],
  variable: '--font-sora',
  display: 'swap',
});
const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-plex-mono',
  display: 'swap',
});
const sans = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'HOODLE · Hoodle NS — Namespace Protocol for AI Agents on Robinhood Chain',
  description:
    'Hoodle NS assigns persistent, human-readable identities to AI agents on Robinhood Chain. Claim name.agent handles as ERC-721 names, mint an AgentCard, and get discovered by capability.',
  icons: { icon: '/logo.svg' },
  metadataBase: new URL('https://hoodle.name'),
};

export const viewport: Viewport = {
  themeColor: '#0a0f10',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable} ${sans.variable}`}>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var t=localStorage.getItem('hoodle-theme');if(t==='light')document.documentElement.setAttribute('data-theme','light');}catch(e){}})();",
          }}
        />
        <AppKitProvider>
          <Backdrop />
          <SmoothScroll />
          <CommandPalette />
          <Cursor />
          <GsapFx />
          <ScrollProgress className="h-[2px] bg-linear-to-r from-[#14758f] via-[#4cb8cd] to-[#85cad1]" />
          <Nav />
          <main style={{ position: 'relative', zIndex: 1, paddingTop: 98, minHeight: '70vh' }}>
            {children}
          </main>
          <Footer />
        </AppKitProvider>
      </body>
    </html>
  );
}
