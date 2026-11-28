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
    "A client-side itinerary planner: build multi-day trips, reorder activities with drag and drop, and share the plan as a link. Sample data only, no backend.",
  applicationName: "Sky Itinerary",
  // Share links are the product's distribution channel, so the preview card
  // carries the same promise the page does — including the sample-data caveat.
  openGraph: {
    type: "website",
    title: "Sky Itinerary",
    description:
      "Plan a multi-day trip in the browser: drag activities between days, see per-day totals, share the plan as a link. Sample data only.",
    siteName: "Sky Itinerary",
  },
  twitter: {
    card: "summary",
    title: "Sky Itinerary",
    description:
      "Plan a multi-day trip in the browser: drag activities between days, see per-day totals, share the plan as a link. Sample data only.",
  },
};

export const viewport: Viewport = {
  themeColor: "#f4f2ec",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="timetable-canvas min-h-dvh overflow-x-clip bg-ink-100 font-sans text-ink-600 antialiased">
        <a href="#main" className="skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}