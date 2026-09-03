# Sky Itinerary

A modern, client-side interactive travel planner and booking agency dashboard. Build multi-day itineraries, organize activities with desktop drag-and-drop, track multi-currency budgets, and synchronize across devices without databases or user accounts.

Live Demo: [sky-itinerary.vercel.app](https://sky-itinerary.vercel.app)

---

## Features

- **Multi-Tier Drag-and-Drop (Desktop)**: Reorder entire trip days and move activities within or across day columns using `@dnd-kit`.
- **Mobile-Optimized UX**: Responsive tabbed day switcher, dedicated "Move to Day" dialog, and natural vertical touch scrolling without drag handle clutter.
- **Zero-Backend Cross-Device Sync**: Serialize and compress itinerary state into a URL hash via `lz-string`. Includes an instant scannable QR code for desktop-to-mobile handoff.
- **Custom Currency System**: Support for standard ISO currencies and custom defined tokens (e.g., points, custom family currencies) with dynamic non-throwing formatting.
- **Dynamic Budget Tracker**: Real-time spending calculations broken down per day and aggregated globally across all active currencies in the header.
- **Editable Trip Metadata**: Click-to-edit trip title, destination, and start date with automatic sequential date recalculation across all days.
- **Local Persistence**: Offline-ready state storage using Zustand's `persist` middleware with LocalStorage backup.
- **Accessible & Responsive Design**: Accessible modals, focus management, high-contrast typography, and a modern sky-blue agency aesthetic.

---

## Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router, Static Export)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Drag-and-Drop**: [@dnd-kit/core](https://dndkit.com/), `@dnd-kit/sortable`, `@dnd-kit/utilities`
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **State Compression & Sync**: [lz-string](https://github.com/pieroxy/lz-string)
- **QR Code Generation**: [qrcode.react](https://github.com/zpao/qrcode.react)
- **Date Utilities**: [date-fns](https://date-fns.org/)
- **Iconography**: [lucide-react](https://lucide.dev/)

---

## Getting Started

### Prerequisites

- Node.js >= 20.9.0
- pnpm (or npm / yarn)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/sky-itinerary.git
   cd sky-itinerary
   ```

2. Install dependencies:
   ```bash
   pnpm install
   ```

3. Run the development server:
   ```bash
   pnpm dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Production Build

To build the project as a static export:

```bash
pnpm build
```

The output files will be generated in the `out/` directory.

---

## How Cross-Device Sync Works

1. **Serialization & Compression**: When you click "Sync & Share", the store snapshot (`metadata`, `days`, `customCurrencies`) is stripped of empty fields, JSON-serialized, and compressed using `LZString.compressToEncodedURIComponent()`.
2. **URL Handoff**: The compressed string is appended as `#plan=[encoded_string]` to the URL.
3. **QR Generation**: A scannable QR code is rendered via SVG for instant phone camera transfer.
4. **Hydration**: When opened on a new device, `useHashItinerary` intercepts the hash, validates the payload using Zod schemas, hydrates the Zustand store, and clears the URL hash.

---

## License

MIT License. Free to use and customize for personal or commercial projects.
