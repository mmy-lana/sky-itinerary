import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: {
    default: "Sky Itinerary",
    template: "%s — Sky Itinerary",
  },
  description:
    "A client-side interactive travel planner and booking agency dashboard. Build multi-day itineraries, reorder with drag-and-drop, and sync between devices with a shareable link.",
};

export const viewport: Viewport = {
  themeColor: "#F8FAFC",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-dvh overflow-x-clip bg-slate-50 font-sans text-slate-600 antialiased">
        <a href="#main" className="skip-link">
          Skip to Main Content
        </a>
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-sky-100/60 blur-3xl" />
          <div className="absolute -right-32 top-1/3 h-[28rem] w-[28rem] rounded-full bg-indigo-100/40 blur-3xl" />
        </div>
        {children}
      </body>
    </html>
  );
}