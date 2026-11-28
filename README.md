# sky-itinerary

A multi-day trip planner that runs entirely in the browser. Build days, add timed
activities, reorder them by drag or keyboard, see per-day and per-currency
totals, and share the whole plan as a link or QR code — no account, no backend,
no server round trip.

**Live demo:** [sky-itinerary.vercel.app](https://sky-itinerary.vercel.app)

The itinerary that ships with the app is a **fictional sample**: the venues,
the carrier, the flight numbers and every price are invented. Only the
geography is real. The header says so on screen, and the Settings pane repeats
it next to the reset button.

![stack](https://img.shields.io/badge/Next.js-16.4.6-1c1b16) ![react](https://img.shields.io/badge/React-19.2.8-1c1b16) ![tailwind](https://img.shields.io/badge/Tailwind-3.4.19-1c1b16)

## What it does

| Capability | Detail |
|---|---|
| Trip header | Editable title, destination, date range, day/activity counters, per-currency totals |
| Days | Add a day, remove a day (with confirmation), drag days to reorder, per-day subtotal |
| Activities | Title, category, wall-clock start/end, location, notes, cost + currency |
| Durations | Derived from the two times in pure integer arithmetic; an end time before the start wraps past midnight (23:00 → 00:30 = `1h 30m`) |
| Reorder | Pointer drag, touch drag, and a keyboard sensor (Space to pick up, arrows to move, Space to drop) with a live announcement |
| Move | Move an activity to another day without dragging |
| Share | The plan is compressed into `#plan=…`; the dialog offers the link, a copy button, and a QR code |
| Persistence | `localStorage` under `sky-itinerary-v1`; a shared link takes precedence over stored state |
| Settings | Custom currencies (code, label, symbol), restore-the-sample reset |

## Sample data is fictional, and the totals are not converted

Three days, twelve activities, two currencies. `Kiriya Hotel`, `Aoyama Hoshi`,
`Kaze Sushi`, `Tsuruoka` and the private transfer operator are invented names;
`NRT`, `JFK`, Otemachi and Roppongi are real places used as ordinary
destinations. Prices are illustrative.

The header's two pills are **independent subtotals** — `JPY 1,237,300` and
`USD 420.00` are summed separately and never converted into one another. There
is no exchange rate anywhere in the codebase, so the app never implies one.

## Design system

`tailwind.config.ts` **replaces** `theme.colors` instead of extending it. Stock
Tailwind hues cannot compile in this project, so a stray `text-slate-500` or
`bg-sky-100` fails the build rather than quietly reintroducing a default
palette.

* **Warm ink neutrals** (`ink-50 … ink-950`) for every surface, border and text
  level; paper `#fbfaf7`, canvas `#f4f2ec`, body ink `#1c1b16`.
* **One interactive family** — jade. Buttons, focus rings, active tabs and the
  timeline rail all come from it.
* **Four semantic category families** — plum (lodging), brass (food), pine
  (sightseeing), steel (transport) — plus jade for flights and ink for
  meetings, used only as tint + text pairs on activity chips.
* **Brick** is reserved for destructive actions.

Foreground/background pairs measured with the same alpha-compositing walk the
probe uses (ratio, not eyeballing):

| Text token | on white | on `ink-50` | on `ink-100` |
|---|---:|---:|---:|
| `ink-900` | 17.25 | 16.52 | 15.40 |
| `ink-700` | 11.88 | 11.38 | 10.61 |
| `ink-600` | 9.41 | 9.01 | 8.40 |
| `ink-500` | 7.11 | 6.81 | 6.35 |
| `ink-400` | 5.81 | 5.57 | 5.19 |

| Pair | Ratio |
|---|---:|
| `white` on `jade-600` (primary button) | 6.36 |
| `white` on `jade-700` (hover) | 8.67 |
| `jade-600` on `ink-100` (link/interactive on canvas) | 5.68 |
| `jade-100` on `jade-600` (dimmed text on active tab) | 5.13 |
| `brick-700` on `brick-50` | 7.51 |
| `brass-700` on `brass-50` | 5.77 |
| `plum-700` on `plum-50` | 7.64 |
| `pine-700` on `pine-50` | 6.77 |
| `steel-700` on `steel-50` | 8.29 |

The lowest text pair anywhere in the running UI measured **5.13:1** (dimmed
dates inside the selected day tab), comfortably over the 4.5:1 floor for body
text.

## Accessibility

* Skip link as the first tab stop; it moves focus into `<main id="main">`,
  which is focusable for exactly that purpose.
* `:focus-visible` rings are 2px jade with a 2px offset, on ink surfaces.
* Every interactive target is at least 24×24 CSS px — enforced by the probe at
  nine viewport widths, including the 320px one.
* Day tabs are real `role="tablist"`/`role="tab"` widgets with arrow-key,
  Home and End navigation; the panel is labelled by its tab.
* Modals trap focus, close on Escape and backdrop click, and pin their primary
  action to a sticky footer so a long form never hides the save button.
* Drag and drop is announced in a polite live region when driven by keyboard.
* `prefers-reduced-motion` disables the modal and card animations.

## Verification

Everything below was executed in this repository; the numbers are output, not
estimates.

| Command | Result |
|---|---|
| `npm run typecheck` | clean |
| `npm run lint` | clean |
| `npm test` | **37/37** across 13 suites (duration, overnight wrap, day continuity, timezone invariance, DST, payload validation, per-currency totals, money formatting) |
| `npm run build` | static export, 4 routes (`/`, `/_not-found`, `/icon.svg`, 404 shell) |
| `npm run verify:ui` | **227/227** probes across 21 states × 9 viewports (320→1920): axe-core `wcag2a/aa/21a/21aa/best-practice`, document overflow, sub-24px targets, unnamed controls, landmarks, heading count, console errors, focus-ring width, icon fetch, and a text-contrast walk |
| `npm run verify:flows` | **58/58** interaction checks: add day, add/edit/delete activity, move to day, remove day, validation, overnight duration, persistence across reload, share-link round trip in a second context, custom currency add/remove, keyboard reorder with live announcement, skip-link focus, mobile tab switching |
| `pnpm audit --prod` | 0 known vulnerabilities |

`npm run verify` chains typecheck → lint → test → build → UI probe → flow probe.

## Getting started

```bash
pnpm install
pnpm dev            # http://localhost:3000
pnpm build          # static export into out/
pnpm serve:export   # serves out/ on an ephemeral port
pnpm verify         # full gate described above
```

The probe scripts need a Chromium build. They look for one under
`PLAYWRIGHT_BROWSERS_PATH`, `~/Library/Caches/ms-playwright` and
`~/.cache/ms-playwright`, or `CHROME_BIN`. `scripts/static-server.mjs` serves
the export with `no-store` headers so a rebuilt `out/` is never cached.

Deployment is a Netlify static site (`netlify.toml`); `output: "export"` means
there is no server runtime to configure.

## Project layout

```
app/          route shell, layout metadata, icon, globals.css
features/itinerary/
  components/  atoms → molecules → organisms → dnd → templates
  store/       zustand store, sample seed, persistence
lib/          pure helpers: time/duration arithmetic, money, hash sync, utils
tests/        node:test suites for the pure layer
scripts/      static server, browser resolver, axe/layout probe, flow probe
```

State flows one way: `app/page.tsx` owns the DnD context and the modal
machinery, `features/itinerary/store/useItineraryStore.ts` owns the data, and
every day/activity component is presentational.

## Limits

* **Wall-clock times, not timezones.** Each activity's times are local to the
  trip; there is no per-activity timezone, so a flight is not converted.
* **No FX.** Totals stay in their own currencies (see above).
* **Single browser profile.** State lives in `localStorage`; the share link is
  the only way to move a plan between browsers, and long plans are limited by
  practical URL length.
* **Pointer drag is not scripted.** The probes exercise the keyboard sensor and
  the move dialog; pointer/touch dragging is verified by hand only.
* **No image review.** The audit and this README describe layout through
  measurements (overflow, target sizes, contrast, computed styles), not
  screenshots.

## Licence

MIT — see `LICENSE`.
