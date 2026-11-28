#!/usr/bin/env node
/**
 * Interaction battery for the itinerary board.
 *
 * The audit's open finding was that the product had never been driven: the
 * duration/timezone math, the totals, and the CRUD/reorder/persistence path
 * were all "renders correctly" claims. This probe drives every one of them
 * against the exported `out/` build and asserts the resulting numbers, so the
 * README can quote measured behaviour instead of intent.
 */
import { writeFileSync } from "node:fs";
import { launchBrowser, VIEWPORTS } from "./browser.mjs";
import { startStaticServer } from "./static-server.mjs";

const REPORT_PATH = "/tmp/sky-itinerary-flows-report.json";
const results = { passed: 0, failed: 0, failures: [], notes: [] };

function check(label, ok, detail) {
  if (ok) {
    results.passed += 1;
    return;
  }
  results.failed += 1;
  results.failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
}

function equal(label, actual, expected) {
  check(label, Object.is(actual, expected), `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

/** Reduces a currency string to its digits so "¥1,237,300" and 1237300 agree. */
function money(value) {
  const digits = String(value).replace(/[^\d.-]/g, "");
  return Number(digits.replace(/-/g, ""));
}

async function waitForBoard(page) {
  await page.waitForLoadState("networkidle");
  await page.waitForSelector("header h1", { timeout: 15000 });
  await page.waitForFunction(() => document.querySelectorAll('[aria-label^="Edit "]').length > 0, {
    timeout: 15000,
  });
  await page.waitForTimeout(120);
}

async function clickLabel(page, label) {
  const ok = await page.evaluate((wanted) => {
    const node = Array.from(document.querySelectorAll("[aria-label]")).find(
      (candidate) => candidate.getAttribute("aria-label") === wanted,
    );
    if (!(node instanceof HTMLElement)) {
      return false;
    }
    node.click();
    return true;
  }, label);
  await page.waitForTimeout(200);
  return ok;
}

async function clickText(page, text, index = 0) {
  const ok = await page.evaluate(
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
  await page.waitForTimeout(200);
  return ok;
}

async function headerTotals(page) {
  return page.evaluate(() => {
    const group = document.querySelector('[aria-label="Trip totals"]');
    if (!group) {
      return {};
    }
    const pills = Array.from(group.children).map((pill) => {
      const spans = Array.from(pill.querySelectorAll("span"));
      return {
        label: (spans[0]?.textContent ?? "").trim(),
        value: (spans[1]?.textContent ?? "").trim(),
      };
    });
    return Object.fromEntries(pills.map((pill) => [pill.label, pill.value]));
  });
}

async function dayTotals(page) {
  return page.evaluate(() => {
    const sections = Array.from(document.querySelectorAll("main section[aria-label^='Day']"));
    return sections.map((section) => {
      const heading = section.querySelector("h2")?.textContent?.trim() ?? "";
      const totalLine = Array.from(section.querySelectorAll("p, span")).map(
        (node) => node.textContent?.trim() ?? "",
      );
      const withMoney = totalLine.filter((text) => /[¥$€£]/.test(text));
      return { heading, money: withMoney.slice(0, 2) };
    });
  });
}

async function activityTitles(page) {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll("[aria-label^='Edit ']")).map((node) =>
      (node.getAttribute("aria-label") ?? "").replace(/^Edit /, ""),
    ),
  );
}

async function dayHeadings(page) {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll("main section[aria-label^='Day'] h2")).map(
      (node) => node.textContent?.trim() ?? "",
    ),
  );
}

async function fillActivityForm(page, draft) {
  if (draft.title !== undefined) {
    await page.fill("#activity-title", draft.title);
  }
  if (draft.category !== undefined) {
    await page.selectOption("#activity-category", draft.category);
  }
  if (draft.start !== undefined) {
    await page.fill("#activity-start", draft.start);
  }
  if (draft.end !== undefined) {
    await page.fill("#activity-end", draft.end);
  }
  if (draft.location !== undefined) {
    await page.fill("#activity-location", draft.location);
  }
  if (draft.cost !== undefined) {
    await page.fill("#activity-cost", String(draft.cost));
  }
  if (draft.currency !== undefined) {
    await page.selectOption("#activity-currency", draft.currency);
  }
  await page.waitForTimeout(120);
}

async function saveActivity(page) {
  const submit = page.locator('form button[type="submit"]');
  if ((await submit.count()) === 0) {
    return false;
  }
  await submit.first().click();
  await page.waitForTimeout(340);
  return true;
}

async function openAddActivity(page, index = 0) {
  const ok = await clickText(page, "Add Activity", index);
  await page.waitForSelector("#activity-title", { timeout: 8000 });
  return ok;
}

async function main() {
  const server = await startStaticServer();
  const browser = await launchBrowser();

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      colorScheme: "light",
    });
    const page = await context.newPage();
    const consoleErrors = [];
    page.on("console", (message) => {
      if (message.type() === "error") {
        consoleErrors.push(message.text());
      }
    });
    page.on("pageerror", (error) => consoleErrors.push(`pageerror: ${error.message}`));

    await page.goto(server.origin, { waitUntil: "domcontentloaded" });
    await waitForBoard(page);

    // ---- Sample data is present, labelled, and arithmetically consistent ----
    const title = await page.textContent("h1");
    check("sample: title renders", (title ?? "").includes("Tokyo in Three Days"), title ?? "");
    check(
      "sample: the board labels itself as sample data",
      (await page.locator("text=Sample data").count()) >= 1,
    );
    equal("sample: three days", (await dayHeadings(page)).length, 3);
    equal("sample: twelve activities", (await activityTitles(page)).length, 12);

    const totals = await headerTotals(page);
    equal("sample: JPY trip total", money(totals.JPY ?? ""), 1237300);
    equal("sample: USD trip total (no conversion)", money(totals.USD ?? ""), 420);
    check("sample: totals are per-currency subtotals", totals.EUR === undefined || money(totals.EUR) === 0, JSON.stringify(totals));

    const days = await dayTotals(page);
    check(
      "sample: day 1 subtotal is the sum of its four priced activities",
      days[0]?.money.some((value) => money(value) === 1082000),
      JSON.stringify(days[0]),
    );

    // ---- Day lifecycle ----
    await clickText(page, "Add Day");
    await page.waitForTimeout(320);
    equal("add day: four day columns", (await dayHeadings(page)).length, 4);
    check("add day: new column is Day 4", (await dayHeadings(page))[3] === "Day 4");
    const emptyCopy = await page.evaluate(() => document.body.innerText);
    check(
      "add day: empty state invites the first activity",
      emptyCopy.includes("No activities yet") && emptyCopy.includes("Drop an activity here or add one below."),
      emptyCopy.includes("Day 4") ? "day 4 present, empty copy missing" : "no day 4 copy",
    );
    const dateAfterAdd = await page.evaluate(() => {
      const sections = document.querySelectorAll("main section[aria-label^='Day']");
      const last = sections[sections.length - 1];
      return (last?.textContent ?? "").trim();
    });
    check("add day: date advances to Oct 18", dateAfterAdd.includes("Oct 18"), dateAfterAdd.slice(0, 120));

    // ---- Create an activity and watch the totals move ----
    await openAddActivity(page, 0);
    await fillActivityForm(page, {
      title: "Private tea tasting",
      category: "Food",
      start: "13:00",
      end: "14:30",
      location: "Ginza",
      cost: 5000,
      currency: "JPY",
    });
    await saveActivity(page);
    check(
      "add activity: card appears",
      (await activityTitles(page)).includes("Private tea tasting"),
      (await activityTitles(page)).slice(0, 6).join(", "),
    );
    equal("add activity: thirteen activities", (await activityTitles(page)).length, 13);
    const totalsAfterAdd = await headerTotals(page);
    equal("add activity: JPY trip total includes the new cost", money(totalsAfterAdd.JPY ?? ""), 1242300);
    check(
      "add activity: duration label is 1h 30m",
      (await page.locator("text=1h 30m").count()) >= 1,
    );

    // ---- Overnight window: an end time before the start wraps past midnight ----
    await openAddActivity(page, 1);
    await fillActivityForm(page, {
      title: "Overnight sleeper train",
      category: "Transport",
      start: "23:00",
      end: "00:30",
      cost: 18000,
      currency: "JPY",
    });
    await saveActivity(page);
    const overnightAccepted = (await activityTitles(page)).includes("Overnight sleeper train");
    check("overnight: end before start is accepted", overnightAccepted);
    const overnightDuration = await page.evaluate(() => {
      const card = Array.from(document.querySelectorAll("main section[aria-label^='Day'] article, main section[aria-label^='Day'] li")).find(
        (node) => (node.textContent ?? "").includes("Overnight sleeper train"),
      );
      return (card?.textContent ?? "").replace(/\s+/g, " ").trim();
    });
    check("overnight: duration wraps to 1h 30m", overnightDuration.includes("1h 30m"), overnightDuration.slice(0, 140));

    // ---- Validation ----
    await openAddActivity(page, 0);
    await page.fill("#activity-title", "");
    await saveActivity(page);
    await page.waitForTimeout(260);
    const titleError = await page.evaluate(() => {
      const input = document.querySelector("#activity-title");
      const id = input?.getAttribute("aria-describedby") ?? "";
      const described = document.getElementById(id.split(" ")[0]);
      return described?.textContent?.trim() ?? "";
    });
    check("validation: blank title is rejected", titleError.length > 0, titleError);

    await page.fill("#activity-title", "Same-time activity");
    await page.fill("#activity-start", "10:00");
    await page.fill("#activity-end", "10:00");
    await saveActivity(page);
    await page.waitForTimeout(260);
    const endError = await page.evaluate(() => {
      const input = document.querySelector("#activity-end");
      const id = input?.getAttribute("aria-describedby") ?? "";
      return document.getElementById(id.split(" ")[0])?.textContent?.trim() ?? "";
    });
    check("validation: identical start and end time is rejected", endError.length > 0, endError);
    await clickLabel(page, "Close activity form");
    await page.waitForTimeout(220);
    // A dirty form guards its own dismissal, so confirm the discard.
    const discarded = await clickText(page, "Discard Changes");
    check("validation: a dirty form asks before discarding", discarded);
    await page.waitForTimeout(260);

    // ---- Edit, move, delete ----
    await clickLabel(page, "Edit Private tea tasting");
    await page.waitForSelector("#activity-title");
    await page.fill("#activity-title", "Private tea tasting, revised");
    await saveActivity(page);
    check(
      "edit: renamed activity is visible",
      (await activityTitles(page)).includes("Private tea tasting, revised"),
    );

    const dayCountsBefore = await page.evaluate(() =>
      Array.from(document.querySelectorAll("main section[aria-label^='Day']")).map(
        (section) => section.querySelectorAll("[aria-label^='Edit ']").length,
      ),
    );
    await clickLabel(page, "Move Private tea tasting, revised to another day");
    await page.waitForTimeout(240);
    const moved = await page.evaluate(() => {
      const target = Array.from(document.querySelectorAll("button")).find((node) =>
        (node.textContent ?? "").trim().startsWith("Day 2"),
      );
      if (!(target instanceof HTMLElement)) {
        return false;
      }
      target.click();
      return true;
    });
    check("move: the move dialog lists a destination day", moved);
    await page.waitForTimeout(320);
    const dayCountsAfter = await page.evaluate(() =>
      Array.from(document.querySelectorAll("main section[aria-label^='Day']")).map(
        (section) => section.querySelectorAll("[aria-label^='Edit ']").length,
      ),
    );
    check(
      "move: activity left day 1 and joined day 2",
      dayCountsAfter[0] === dayCountsBefore[0] - 1 && dayCountsAfter[1] === dayCountsBefore[1] + 1,
      `${JSON.stringify(dayCountsBefore)} → ${JSON.stringify(dayCountsAfter)}`,
    );

    await clickLabel(page, "Delete Overnight sleeper train");
    await page.waitForTimeout(220);
    await clickText(page, "Delete Activity");
    await page.waitForTimeout(320);
    check(
      "delete: removed from the board",
      !(await activityTitles(page)).includes("Overnight sleeper train"),
    );

    await clickLabel(page, "Remove Day 4");
    await page.waitForTimeout(240);
    await clickText(page, "Remove Day");
    await page.waitForTimeout(320);
    equal("remove day: three days remain", (await dayHeadings(page)).length, 3);

    // ---- Persistence across a reload ----
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitForBoard(page);
    equal("persistence: three days survive a reload", (await dayHeadings(page)).length, 3);
    check(
      "persistence: the renamed activity survives a reload",
      (await activityTitles(page)).includes("Private tea tasting, revised"),
    );

    // ---- Share link round trip ----
    await clickText(page, "Sync & Share");
    await page.waitForSelector("#sync-url", { timeout: 8000 });
    const shareUrl = await page.inputValue("#sync-url");
    check("share: link carries a plan payload", shareUrl.includes("#plan="), shareUrl.slice(0, 80));
    check("share: QR code renders", (await page.locator("figure svg").count()) >= 1);

    const shared = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const sharedPage = await shared.newPage();
    await sharedPage.goto(shareUrl, { waitUntil: "domcontentloaded" });
    await waitForBoard(sharedPage);
    equal("share: the recipient gets the same number of days", (await dayHeadings(sharedPage)).length, 3);
    check(
      "share: the recipient gets the edited activity",
      (await activityTitles(sharedPage)).includes("Private tea tasting, revised"),
    );
    await shared.close();
    await clickLabel(page, "Close sync dialog");
    await page.waitForTimeout(200);

    // ---- Custom currency ----
    await clickText(page, "Settings");
    await page.waitForSelector("text=Custom currencies", { timeout: 8000 });
    await page.fill("#settings-currency-code", "XTS");
    await page.fill("#settings-currency-label", "Test units");
    await page.fill("#settings-currency-symbol", "xt");
    await clickText(page, "Add Currency");
    await page.waitForTimeout(300);
    const customAdded = await page.evaluate(() =>
      document.body.innerText.includes("Test units"),
    );
    check("settings: custom currency is accepted", customAdded);
    if (customAdded) {
      await clickLabel(page, "Remove Test units (XTS) currency");
      await page.waitForTimeout(260);
      check(
        "settings: custom currency can be removed",
        !(await page.evaluate(() => document.body.innerText.includes("Test units"))),
      );
    }
    await clickLabel(page, "Close settings");
    await page.waitForTimeout(200);

    // ---- Keyboard path ----
    const keyboard = await page.evaluate(() => {
      const skip = document.querySelector("a.skip-link");
      if (!(skip instanceof HTMLElement)) {
        return { present: false };
      }
      skip.focus();
      const rect = skip.getBoundingClientRect();
      return {
        present: true,
        focused: document.activeElement === skip,
        onScreen: rect.left >= 0 && rect.top >= 0 && rect.width >= 24 && rect.height >= 24,
        target: skip.getAttribute("href"),
      };
    });
    check("keyboard: skip link exists and can take focus", keyboard.present && keyboard.focused);
    check("keyboard: focused skip link is on screen at full size", Boolean(keyboard.onScreen));
    equal("keyboard: skip link targets the main landmark", keyboard.target, "#main");
    const mainFocusable = await page.evaluate(() => {
      const main = document.querySelector("#main");
      main?.focus();
      return document.activeElement?.id ?? "";
    });
    check(
      "keyboard: the skip target can receive focus",
      mainFocusable === "main",
      `activeElement #${mainFocusable}`,
    );

    // ---- Keyboard reorder (dnd-kit keyboard sensor) ----
    const dayOne = () =>
      page.evaluate(() => {
        const section = Array.from(document.querySelectorAll("main section[aria-label^='Day']")).find(
          (node) => node.getAttribute("aria-label") === "Day 1",
        );
        return Array.from(section?.querySelectorAll("[aria-label^='Edit ']") ?? []).map((node) =>
          (node.getAttribute("aria-label") ?? "").replace(/^Edit /, ""),
        );
      });
    const before = await dayOne();
    const focusedHandle = await page.evaluate(() => {
      const handles = Array.from(document.querySelectorAll("[aria-label^='Reorder ']")).filter((node) =>
        (node.getAttribute("aria-label") ?? "").startsWith("Reorder ") &&
        !/^Reorder Day /.test(node.getAttribute("aria-label") ?? ""),
      );
      const handle = handles[0];
      if (!(handle instanceof HTMLElement)) {
        return "";
      }
      handle.focus();
      return handle.getAttribute("aria-label") ?? "";
    });
    if (focusedHandle) {
      await page.keyboard.press("Space");
      await page.waitForTimeout(200);
      const announcement = await page.evaluate(() => {
        const region = document.querySelector('[role="status"], [aria-live]');
        return (region?.textContent ?? "").trim();
      });
      check("keyboard reorder: the grab is announced", announcement.length > 0, announcement.slice(0, 80));
      await page.keyboard.press("ArrowDown");
      await page.waitForTimeout(220);
      await page.keyboard.press("Space");
      await page.waitForTimeout(420);
      const after = await dayOne();
      check(
        "keyboard reorder: the first activity moved down one slot",
        after[0] === before[1] && after[1] === before[0],
        `${JSON.stringify(before.slice(0, 3))} → ${JSON.stringify(after.slice(0, 3))}`,
      );
    } else {
      check("keyboard reorder: an activity drag handle is focusable", false);
    }

    // ---- Reset ----
    await clickText(page, "Settings");
    await page.waitForSelector("text=Restore the sample trip", { timeout: 8000 });
    await clickText(page, "Restore sample trip");
    await page.waitForTimeout(260);
    await clickText(page, "Reset Trip");
    await page.waitForTimeout(360);
    equal("reset: three days restored", (await dayHeadings(page)).length, 3);
    equal("reset: twelve sample activities restored", (await activityTitles(page)).length, 12);
    const resetTotals = await headerTotals(page);
    equal("reset: JPY total back to the seed", money(resetTotals.JPY ?? ""), 1237300);

    check("console: no errors during the whole battery", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));
    await context.close();

    // ---- Mobile: tabs drive which day is on screen ----
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobilePage = await mobile.newPage();
    await mobilePage.goto(server.origin, { waitUntil: "domcontentloaded" });
    await waitForBoard(mobilePage);
    const visibleBefore = await mobilePage.evaluate(
      () => document.querySelectorAll("main section[aria-label^='Day']").length,
    );
    equal("mobile: only the active day is mounted", visibleBefore, 1);
    const tabs = await mobilePage.$$('[role="tablist"] [role="tab"]');
    check("mobile: the day tablist is present", tabs.length === 3, `${tabs.length} tabs`);
    if (tabs.length === 3) {
      await tabs[1].evaluate((node) => node.click());
      await mobilePage.waitForTimeout(260);
      const activeLabel = await mobilePage.evaluate(() => {
        const active = document.querySelector('[role="tablist"] [role="tab"][aria-selected="true"]');
        return (active?.textContent ?? "").replace(/\s+/g, " ").trim();
      });
      check("mobile: switching tabs selects day 2", activeLabel.startsWith("Day 2"), activeLabel);
      const heading = await mobilePage.evaluate(
        () => document.querySelector("main section[aria-label^='Day'] h2")?.textContent?.trim() ?? "",
      );
      equal("mobile: the visible column follows the tab", heading, "Day 2");
    }
    await mobilePage.keyboard.press("Tab");
    const firstStop = await mobilePage.evaluate(() => {
      const el = document.activeElement;
      return {
        tag: el?.tagName ?? "",
        text: (el?.textContent ?? "").trim().slice(0, 40),
        label: el?.getAttribute("aria-label") ?? "",
      };
    });
    check(
      "mobile: the first Tab stop is the skip link",
      firstStop.tag === "A" && /skip/i.test(firstStop.text),
      JSON.stringify(firstStop),
    );
    await mobile.close();

    // ---- Narrow viewports still mount the board ----
    for (const viewport of VIEWPORTS) {
      const narrow = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
      const narrowPage = await narrow.newPage();
      await narrowPage.goto(server.origin, { waitUntil: "domcontentloaded" });
      await waitForBoard(narrowPage);
      const mounted = await narrowPage.evaluate(
        () => document.querySelectorAll("[aria-label^='Edit ']").length,
      );
      check(`${viewport.name}: board mounts with activities`, mounted > 0, `${mounted} activities`);
      await narrow.close();
    }
  } finally {
    await browser.close();
    await server.close();
  }

  writeFileSync(REPORT_PATH, JSON.stringify(results, null, 2));
  const total = results.passed + results.failed;
  process.stdout.write(`${results.passed}/${total} flow checks passed\n`);
  process.stdout.write(`report ${REPORT_PATH}\n`);
  if (results.failed > 0) {
    process.stdout.write(`\n${results.failed} failing check(s):\n`);
    for (const failure of results.failures) {
      process.stdout.write(`  - ${failure}\n`);
    }
    process.exitCode = 1;
  }
}

await main();
