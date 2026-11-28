#!/usr/bin/env node
/**
 * Accessibility, layout, and console probe for the exported board.
 *
 * This is a measurement harness, not a screenshot test: the reviewer model
 * cannot view images, so every claim in README.md has to come from a number
 * measured here.
 *
 * Covered per state:
 *   - axe-core (wcag2a, wcag2aa, wcag21a, wcag21aa, best-practice)
 *   - document-level horizontal overflow
 *   - interactive targets smaller than 24x24 CSS px (WCAG 2.5.8)
 *   - interactive elements without an accessible name
 *   - console errors and page errors
 *   - a text-contrast walk that composites alpha backgrounds itself, because
 *     axe skips elements it cannot resolve to a solid backdrop
 * Plus, once: document metadata and a real fetch of the declared icon.
 */
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { launchBrowser, VIEWPORTS } from "./browser.mjs";
import { startStaticServer } from "./static-server.mjs";

const require = createRequire(import.meta.url);
const AXE_PATH = require.resolve("axe-core/axe.min.js");
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];
const REPORT_PATH = "/tmp/sky-itinerary-axe-report.json";
const MIN_TARGET = 24;

const results = { passed: 0, failed: 0, failures: [], states: [], contrast: [], assets: {} };

function check(group, label, ok, detail) {
  const id = `${group} · ${label}`;
  if (ok) {
    results.passed += 1;
    return;
  }
  results.failed += 1;
  results.failures.push(`${id}${detail ? ` — ${detail}` : ""}`);
}

function ready() {
  return results.passed + results.failed;
}

/** Opens a state-mutating control by dispatching a click in-page. */
async function press(page, selector) {
  const clicked = await page.evaluate((sel) => {
    const node = document.querySelector(sel);
    if (!(node instanceof HTMLElement)) {
      return false;
    }
    node.click();
    return true;
  }, selector);
  await page.waitForTimeout(180);
  return clicked;
}

async function pressByLabel(page, label) {
  const clicked = await page.evaluate((wanted) => {
    const nodes = Array.from(document.querySelectorAll("[aria-label]"));
    const node = nodes.find((candidate) => candidate.getAttribute("aria-label") === wanted);
    if (!(node instanceof HTMLElement)) {
      return false;
    }
    node.click();
    return true;
  }, label);
  await page.waitForTimeout(180);
  return clicked;
}

async function pressNthByText(page, text, index) {
  const clicked = await page.evaluate(
    ({ wanted, at }) => {
      const nodes = Array.from(document.querySelectorAll("button, a")).filter(
        (candidate) => (candidate.textContent ?? "").trim() === wanted,
      );
      const node = nodes[at];
      if (!(node instanceof HTMLElement)) {
        return false;
      }
      node.click();
      return true;
    },
    { wanted: text, at: index },
  );
  await page.waitForTimeout(180);
  return clicked;
}

async function pressByText(page, text) {
  const clicked = await page.evaluate((wanted) => {
    const nodes = Array.from(document.querySelectorAll("button, a"));
    const node = nodes.find((candidate) => (candidate.textContent ?? "").trim() === wanted);
    if (!(node instanceof HTMLElement)) {
      return false;
    }
    node.click();
    return true;
  }, text);
  await page.waitForTimeout(180);
  return clicked;
}

/** Waits for the client board to hydrate (the DnD boundary swaps out its skeleton). */
async function waitForBoard(page) {
  await page.waitForLoadState("networkidle");
  await page.waitForSelector("header h1", { timeout: 15000 });
  await page.waitForFunction(() => document.querySelectorAll('[aria-label^="Edit "]').length > 0, {
    timeout: 15000,
  });
  await page.waitForTimeout(120);
}

async function collectConsole(page, bucket) {
  page.on("console", (message) => {
    if (message.type() === "error") {
      bucket.push(message.text());
    }
  });
  page.on("pageerror", (error) => bucket.push(`pageerror: ${error.message}`));
}

/** Measures the smallest interactive targets, naming the offenders. */
async function measureTargets(page) {
  return page.evaluate((minSize) => {
    const isInlineProseLink = (el) => {
      if (el.tagName !== "A") {
        return false;
      }
      const parent = el.parentElement;
      if (!parent) {
        return false;
      }
      const parentText = (parent.textContent ?? "").trim();
      const ownText = (el.textContent ?? "").trim();
      return parentText.length > ownText.length + 12 && parent.tagName === "P";
    };
    const targets = Array.from(
      document.querySelectorAll(
        'a[href], button, [role="button"], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])',
      ),
    );
    const small = [];
    const unnamed = [];
    for (const el of targets) {
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || rect.width === 0) {
        continue;
      }
      const name =
        el.getAttribute("aria-label") ??
        el.getAttribute("title") ??
        (el.textContent ?? "").trim() ??
        "";
      const labelled =
        Boolean(name) ||
        Array.from(el.labels ?? []).some((label) => (label.textContent ?? "").trim().length > 0);
      if (!labelled) {
        unnamed.push(el.outerHTML.slice(0, 96));
      }
      if (isInlineProseLink(el)) {
        continue;
      }
      if (rect.width < minSize - 0.5 || rect.height < minSize - 0.5) {
        small.push(
          `${el.tagName.toLowerCase()}${
            el.getAttribute("aria-label") ? `[${el.getAttribute("aria-label")}]` : ""
          } ${Math.round(rect.width)}x${Math.round(rect.height)}`,
        );
      }
    }
    return { small, unnamed, count: targets.length };
  }, MIN_TARGET);
}

/**
 * Walks every visible text node, composites its ancestor backgrounds, and
 * reports pairs below the WCAG AA threshold for the measured font metrics.
 */
async function measureContrast(page, stateName) {
  const pairs = await page.evaluate(() => {
    const parse = (value) => {
      const match = value.match(/rgba?\(([^)]+)\)/);
      if (!match) {
        return null;
      }
      const parts = match[1].split(/[,/]/).map((part) => Number.parseFloat(part.trim()));
      if (parts.length < 3 || parts.some((part) => Number.isNaN(part))) {
        return null;
      }
      return [parts[0], parts[1], parts[2], parts.length > 3 ? parts[3] : 1];
    };
    const over = (top, bottom) => {
      const alpha = top[3];
      return [
        top[0] * alpha + bottom[0] * (1 - alpha),
        top[1] * alpha + bottom[1] * (1 - alpha),
        top[2] * alpha + bottom[2] * (1 - alpha),
        1,
      ];
    };
    const luminance = (rgb) => {
      const channel = (value) => {
        const scaled = value / 255;
        return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
    };
    const ratio = (a, b) => {
      const lumA = luminance(a);
      const lumB = luminance(b);
      const high = Math.max(lumA, lumB);
      const low = Math.min(lumA, lumB);
      return (high + 0.05) / (low + 0.05);
    };
    const backdropOf = (element) => {
      let current = element;
      let colour = null;
      while (current) {
        const style = getComputedStyle(current);
        const own = parse(style.backgroundColor);
        if (own && own[3] > 0) {
          colour = colour ? over(colour, own) : own;
          if (colour[3] >= 0.999) {
            return colour;
          }
        }
        current = current.parentElement;
      }
      return colour ?? [255, 255, 255, 1];
    };

    const out = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const text = (node.textContent ?? "").trim();
      if (text.length === 0) {
        continue;
      }
      const parent = node.parentElement;
      if (!parent || seen.has(parent)) {
        continue;
      }
      if (parent.closest('[aria-hidden="true"]')) {
        continue;
      }
      const style = getComputedStyle(parent);
      if (style.visibility === "hidden" || style.display === "none" || Number(style.opacity) === 0) {
        continue;
      }
      const rect = parent.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) {
        continue;
      }
      const own = parse(style.color);
      if (!own) {
        continue;
      }
      const colour = own[3] >= 0.999 ? own : over(own, backdropOf(parent));
      seen.add(parent);
      const size = Number.parseFloat(style.fontSize);
      const weight = Number(style.fontWeight) || 400;
      const large = size >= 24 || (size >= 18.66 && weight >= 700);
      out.push({
        text: text.slice(0, 48),
        selector: `${parent.tagName.toLowerCase()}${
          parent.className && typeof parent.className === "string"
            ? `.${parent.className.split(/\s+/)[0]}`
            : ""
        }`,
        size: Math.round(size * 10) / 10,
        weight,
        large,
        ratio: Math.round(ratio(colour, backdropOf(parent)) * 100) / 100,
      });
    }
    return out;
  });

  let worst = null;
  for (const pair of pairs) {
    const threshold = pair.large ? 3 : 4.5;
    if (pair.ratio < threshold) {
      check(
        stateName,
        `contrast ≥ ${threshold}:1 for “${pair.text}”`,
        false,
        `${pair.ratio}:1 at ${pair.size}px/${pair.weight} (${pair.selector})`,
      );
    }
    if (!worst || pair.ratio < worst.ratio) {
      worst = pair;
    }
  }
  if (worst) {
    results.contrast.push({ state: stateName, worst });
  }
  check(
    stateName,
    `text pairs measured (${pairs.length})`,
    pairs.length > 20,
    `only ${pairs.length} text nodes sampled`,
  );
}

/** Runs axe-core in the page and records each violation node. */
async function runAxe(page, stateName) {
  await page.addScriptTag({ path: AXE_PATH });
  const outcome = await page.evaluate(async (tags) => {
    // @ts-expect-error injected at runtime
    const axe = window.axe;
    const report = await axe.run(document, {
      runOnly: { type: "tag", values: tags },
      resultTypes: ["violations"],
    });
    return report.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      nodes: violation.nodes.slice(0, 4).map((node) => node.target.join(" ")),
      count: violation.nodes.length,
    }));
  }, AXE_TAGS);

  for (const violation of outcome) {
    check(
      stateName,
      `axe: ${violation.id} (${violation.impact ?? "n/a"})`,
      false,
      `${violation.help} → ${violation.nodes.join(" | ")}${violation.count > 4 ? ` (+${violation.count - 4} more)` : ""}`,
    );
  }
  if (outcome.length === 0) {
    check(stateName, "axe: no violations", true);
  }
}

async function checkLayout(page, stateName) {
  const layout = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    h1: document.querySelectorAll("h1").length,
    main: document.querySelectorAll("main, [role='main']").length,
    header: document.querySelectorAll("header").length,
  }));
  check(
    stateName,
    "no horizontal document overflow",
    layout.scrollWidth <= layout.clientWidth + 1,
    `${layout.scrollWidth}px content in ${layout.clientWidth}px viewport`,
  );
  check(stateName, "exactly one h1", layout.h1 === 1, `${layout.h1} h1 elements`);
  check(stateName, "main landmark present", layout.main >= 1, `${layout.main} main landmarks`);
  check(stateName, "header landmark present", layout.header >= 1, `${layout.header} headers`);
}

async function checkFocusRing(page, stateName) {
  const ring = await page.evaluate(() => {
    const target = document.querySelector("header button");
    if (!(target instanceof HTMLElement)) {
      return null;
    }
    target.focus();
    const style = getComputedStyle(target);
    const width = Number.parseFloat(style.outlineWidth);
    return {
      width: Number.isNaN(width) ? 0 : width,
      style: style.outlineStyle,
      colour: style.outlineColor,
      boxShadow: style.boxShadow,
    };
  });
  check(
    stateName,
    "focus ring is at least 2px",
    Boolean(ring) && (ring.width >= 2 || (ring.boxShadow && ring.boxShadow !== "none")),
    ring ? `outline-width ${ring.width}px / style ${ring.style} / shadow ${ring.boxShadow}` : "no header button",
  );
}

async function checkDocumentAssets(page, origin) {
  if (results.assets.done) {
    return;
  }
  results.assets.done = true;
  const meta = await page.evaluate(() => {
    const icon = document.querySelector('link[rel~="icon"]');
    return {
      lang: document.documentElement.lang,
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.getAttribute("content") ?? "",
      iconHref: icon?.getAttribute("href") ?? "",
      iconType: icon?.getAttribute("type") ?? "",
      themeColor: document.querySelector('meta[name="theme-color"]')?.getAttribute("content") ?? "",
      viewport: document.querySelector('meta[name="viewport"]')?.getAttribute("content") ?? "",
      ogTitle: document.querySelector('meta[property="og:title"]')?.getAttribute("content") ?? "",
      ogDescription:
        document.querySelector('meta[property="og:description"]')?.getAttribute("content") ?? "",
    };
  });
  results.assets.meta = meta;
  check("document", "lang is set", meta.lang.trim().length > 0, `lang="${meta.lang}"`);
  check("document", "title is present", meta.title.trim().length > 0, meta.title);
  check(
    "document",
    "description is 50–200 chars",
    meta.description.length >= 50 && meta.description.length <= 200,
    `${meta.description.length} chars`,
  );
  check("document", "icon link is declared", meta.iconHref.length > 0, meta.iconHref || "none");
  check(
    "document",
    "social preview card is declared",
    meta.ogTitle.length > 0 && meta.ogDescription.length > 0,
    `${meta.ogTitle} / ${meta.ogDescription.length} chars`,
  );
  check("document", "theme-color is declared", meta.themeColor.length > 0, meta.themeColor || "none");
  check("document", "viewport allows zoom", !/user-scalable=no|maximum-scale=1/.test(meta.viewport), meta.viewport);

  const declared = meta.iconType || "image/svg+xml";
  if (meta.iconHref) {
    const url = new URL(meta.iconHref, origin).toString();
    const response = await page.request.get(url);
    check("document", "icon fetches 200", response.status() === 200, `${response.status()} ${url}`);
    const contentType = response.headers()["content-type"] ?? "";
    check(
      "document",
      "icon content-type matches its declaration",
      contentType.includes(declared.split(";")[0]),
      `${contentType} vs ${declared}`,
    );
    const body = await response.text();
    check("document", "icon is a real SVG document", body.includes("<svg"), `${body.length} bytes`);
  }
}

function stateFor(name, setup) {
  return { name, setup };
}

const STATES = [
  stateFor("default", async () => {}),
  stateFor("day-2-add-activity", async (page) => {
    await pressNthByText(page, "Add Activity", 1);
  }),
  stateFor("add-activity-form", async (page) => {
    await pressByText(page, "Add Activity");
  }),
  stateFor("edit-activity-form", async (page) => {
    await pressByLabel(page, "Edit Concierge briefing at the Kiriya Hotel");
  }),
  stateFor("form-validation-errors", async (page) => {
    await pressByText(page, "Add Activity");
    await page.waitForTimeout(150);
    await pressByText(page, "Save Activity");
  }),
  stateFor("move-to-day-dialog", async (page) => {
    await pressByLabel(page, "Move Concierge briefing at the Kiriya Hotel to another day");
  }),
  stateFor("delete-confirm", async (page) => {
    await pressByLabel(page, "Delete Concierge briefing at the Kiriya Hotel");
  }),
  stateFor("sync-modal", async (page) => {
    await pressByText(page, "Sync & Share");
  }),
  stateFor("sync-modal-mobile", async (page) => {
    await pressByLabel(page, "Sync and share trip");
  }),
  stateFor("settings-modal", async (page) => {
    await pressByText(page, "Settings");
  }),
  stateFor("edit-trip-modal", async (page) => {
    await press(page, "h1 button");
  }),
  stateFor("notice-toast", async (page) => {
    await pressByText(page, "Add Day");
  }),
  stateFor("empty-day", async (page) => {
    await pressByText(page, "Add Day");
    await page.waitForTimeout(200);
    await pressByText(page, "Add Day");
  }),
];

async function main() {
  const server = await startStaticServer();
  const browser = await launchBrowser();

  try {
    for (const viewport of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        deviceScaleFactor: 1,
        colorScheme: "light",
      });
      const errors = [];
      const page = await context.newPage();
      await collectConsole(page, errors);
      await page.goto(server.origin, { waitUntil: "domcontentloaded" });
      await waitForBoard(page);

      const stateName = `${viewport.name} / default`;
      await checkDocumentAssets(page, server.origin);
      await checkLayout(page, stateName);
      await checkFocusRing(page, stateName);
      const targets = await measureTargets(page);
      check(
        stateName,
        "no interactive target below 24x24",
        targets.small.length === 0,
        targets.small.slice(0, 5).join(", "),
      );
      check(
        stateName,
        "every interactive element has an accessible name",
        targets.unnamed.length === 0,
        targets.unnamed.slice(0, 3).join(" | "),
      );
      check(stateName, `interactive targets present (${targets.count})`, targets.count > 10, `${targets.count}`);
      await measureContrast(page, stateName);
      await runAxe(page, stateName);
      check(stateName, "no console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
      results.states.push(stateName);
      await context.close();
    }

    // Mutating states are exercised on one desktop viewport per state.
    for (const state of STATES.slice(1)) {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        deviceScaleFactor: 1,
        colorScheme: "light",
      });
      const errors = [];
      const page = await context.newPage();
      await collectConsole(page, errors);
      await page.goto(server.origin, { waitUntil: "domcontentloaded" });
      await waitForBoard(page);
      if (state.name === "sync-modal-mobile") {
        await context.close();
        continue;
      }
      const before = await page.evaluate(() => document.body.innerText.length);
      await state.setup(page);
      const after = await page.evaluate(() => document.body.innerText.length);
      const stateName = `desktop-1280 / ${state.name}`;
      check(stateName, "state rendered", before !== after || state.name === "default");
      await checkLayout(page, stateName);
      const targets = await measureTargets(page);
      check(
        stateName,
        "no interactive target below 24x24",
        targets.small.length === 0,
        targets.small.slice(0, 5).join(", "),
      );
      check(
        stateName,
        "every interactive element has an accessible name",
        targets.unnamed.length === 0,
        targets.unnamed.slice(0, 3).join(" | "),
      );
      await measureContrast(page, stateName);
      await runAxe(page, stateName);
      check(stateName, "no console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
      results.states.push(stateName);
      await context.close();
    }

    // The mobile sync entry point lives behind an icon button, so it needs its
    // own narrow-viewport state rather than a desktop click.
    {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
        colorScheme: "light",
      });
      const errors = [];
      const page = await context.newPage();
      await collectConsole(page, errors);
      await page.goto(server.origin, { waitUntil: "domcontentloaded" });
      await waitForBoard(page);
      await pressByLabel(page, "Sync and share trip");
      const stateName = "mobile-390 / sync-modal";
      await checkLayout(page, stateName);
      const targets = await measureTargets(page);
      check(
        stateName,
        "no interactive target below 24x24",
        targets.small.length === 0,
        targets.small.slice(0, 5).join(", "),
      );
      await measureContrast(page, stateName);
      await runAxe(page, stateName);
      check(stateName, "no console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
      results.states.push(stateName);
      await context.close();
    }
  } finally {
    await browser.close();
    await server.close();
  }

  writeFileSync(REPORT_PATH, JSON.stringify(results, null, 2));
  const worstContrast = results.contrast.reduce(
    (worst, entry) => (!worst || entry.worst.ratio < worst.worst.ratio ? entry : worst),
    null,
  );
  process.stdout.write(
    `${results.passed}/${ready()} probes passed · states ${results.states.length} · ` +
      `lowest text contrast ${worstContrast ? `${worstContrast.worst.ratio}:1 (${worstContrast.state} “${worstContrast.worst.text}”)` : "n/a"}\n`,
  );
  process.stdout.write(`report ${REPORT_PATH}\n`);
  if (results.failed > 0) {
    process.stdout.write(`\n${results.failed} failing probe(s):\n`);
    for (const failure of results.failures.slice(0, 40)) {
      process.stdout.write(`  - ${failure}\n`);
    }
    process.exitCode = 1;
  }
}

await main();
