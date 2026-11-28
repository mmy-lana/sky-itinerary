/**
 * Shared Playwright bootstrap for the verification probes.
 *
 * The probes run against the exported `out/` directory in a headless Chromium.
 * Playwright normally downloads its own browser build; this harness pins the
 * executable explicitly so it also works when the browser cache lives outside
 * the default location (CI images, sandboxes, or a shared browsers directory).
 */
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const CANDIDATE_ROOTS = [
  process.env.PLAYWRIGHT_BROWSERS_PATH,
  join(process.env.HOME ?? "", "Library/Caches/ms-playwright"),
  join(process.env.HOME ?? "", ".cache/ms-playwright"),
].filter(Boolean);

const EXECUTABLE_CANDIDATES = [
  ["chrome-mac-arm64", "Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"],
  ["chrome-mac", "Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"],
  ["chrome-headless-shell-mac-arm64", "chrome-headless-shell"],
  ["chrome-headless-shell-mac-x64", "chrome-headless-shell"],
  ["chrome-headless-shell-linux64", "chrome-headless-shell"],
  ["chrome-mac/Chromium.app/Contents/MacOS/Chromium"],
  ["chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium"],
  ["chrome-linux64/chrome"],
];

/** Resolves the Chromium executable that Playwright should launch. */
export function resolveChromium() {
  const pinned = process.env.CHROME_BIN;
  if (pinned && existsSync(pinned)) {
    return pinned;
  }
  for (const root of CANDIDATE_ROOTS) {
    if (!existsSync(root)) {
      continue;
    }
    for (const entry of readdirSync(root)) {
      if (!entry.startsWith("chromium-")) {
        continue;
      }
      for (const parts of EXECUTABLE_CANDIDATES) {
        const candidate = join(root, entry, ...parts);
        if (existsSync(candidate)) {
          return candidate;
        }
      }
    }
  }
  return undefined;
}

/** Launches one headless Chromium instance for a probe run. */
export async function launchBrowser() {
  return chromium.launch({
    executablePath: resolveChromium(),
    args: ["--disable-gpu", "--no-sandbox", "--force-color-profile=srgb"],
  });
}

export const VIEWPORTS = [
  { name: "mobile-320", width: 320, height: 720 },
  { name: "mobile-360", width: 360, height: 780 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "mobile-414", width: 414, height: 896 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "laptop-1024", width: 1024, height: 768 },
  { name: "desktop-1280", width: 1280, height: 900 },
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "desktop-1920", width: 1920, height: 1080 },
];
