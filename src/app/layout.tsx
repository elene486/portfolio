import type { Metadata, Viewport } from "next";
import { Google_Sans } from "next/font/google";
import { Menu } from "@/components/Menu";
import { PageTransition } from "@/components/PageTransition";
import { StaticSky } from "@/components/StaticSky";
import { Space } from "@/components/space/Space";
import { profile } from "@/config/content";
import "./globals.css";

const googleSans = Google_Sans({
  subsets: ["latin", "georgian"],
  variable: "--font-google-sans",
  display: "swap",
  // Next has no size data for this font, so it can't build a matching fallback.
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: { default: `${profile.name}, software and AI engineering student`, template: `%s | ${profile.name}` },
  description: profile.role,
  // What people see when the link is shared. The picture is opengraph-image.png.
  openGraph: { type: "website", siteName: profile.name },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#060c1f", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // data-scroll-behavior: menu jumps may glide, but a new page starts at once.
    <html lang="en" data-scroll-behavior="smooth" className={googleSans.variable}>
      <body>
        <a
          href="#main"
          className="fixed left-4 top-4 z-50 -translate-y-24 rounded-full bg-gold px-5 py-3 font-medium text-navy-950 focus:translate-y-0"
        >
          Skip to content
        </a>
        <Space>
          <StaticSky />
        </Space>
        <Menu />
        <main id="main" tabIndex={-1} className="overflow-x-clip outline-none">
          <PageTransition>{children}</PageTransition>
        </main>
      </body>
    </html>
  );
}
