import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import { getSiteUrl } from "@/lib/server/siteUrl";
import "./globals.css";

const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-sans",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: "Rebill LLM cost check",
  description:
    "Enter what you run on LLM APIs today. Rebill re-issues your monthly bill with every saving itemised, priced from published list prices.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e3e7ea" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1113" },
  ],
};

// Runs before first paint: restores a saved theme, and honours ?static and ?reduce
// (used by screenshots and by the reduced-motion check).
const BOOT = `(function(){try{var d=document.documentElement,q=new URLSearchParams(location.search);var t=localStorage.getItem('rebill.theme');if(t==='light'||t==='dark')d.dataset.theme=t;if(q.has('static'))d.dataset.static='';if(q.has('reduce')||matchMedia('(prefers-reduced-motion: reduce)').matches)d.dataset.motion='reduce';}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <header className="site-head on-desk">
          <div className="shell site-head__in">
            <Link className="wordmark" href="/" aria-label="Rebill, home">
              <span className="wordmark__name">Rebill</span>
              <span className="wordmark__by">a free check from Meterline</span>
            </Link>
            <div className="head-tools">
              <ThemeToggle />
            </div>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="site-foot on-desk">
          <div className="shell">
            <p>
              Prices are published list prices, checked 17 December 2026. Draft workloads stay in
              your browser until you create a share link, request a report email, or use plain-English
              intake.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
