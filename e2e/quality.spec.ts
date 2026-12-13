import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { FUZZ_CASES, IMG, PNG, ROUTES, fuzz, hermetic, serveContent, strictConsole } from "./helpers";
import site from "../src/content/site";

test.beforeEach(async ({ page }) => {
  await hermetic(page);
});

// ---- Links --------------------------------------------------------------------------------------------------
test("links: no dead, empty or unsafe links on any public route, and every internal link resolves", async ({ page }) => {
  const errors = strictConsole(page);
  const internal = new Set<string>();
  const problems: string[] = [];
  for (const { path } of ROUTES) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    const links = await page.locator("a").evaluateAll((as) =>
      as.map((a) => ({ href: a.getAttribute("href"), rel: a.getAttribute("rel") ?? "", target: a.getAttribute("target"), text: (a.textContent ?? "").trim().slice(0, 40) })),
    );
    for (const l of links) {
      const where = `${path} “${l.text}”`;
      if (l.href === null || l.href.trim() === "") problems.push(`${where}: empty href`);
      else if (l.href === "#") problems.push(`${where}: href="#"`);
      else if (/^mailto:/i.test(l.href) && !/^mailto:[^@?\s]+@[^@?\s]+\.[a-z]{2,}/i.test(l.href)) problems.push(`${where}: mailto without an address`);
      else if (/^https?:\/\//.test(l.href) && !/noopener/.test(l.rel)) problems.push(`${where}: external link without rel="noopener noreferrer"`);
      else if (/^https?:\/\//.test(l.href) && !/noreferrer/.test(l.rel)) problems.push(`${where}: external link without noreferrer`);
      else if (l.href.startsWith("/") && !l.href.startsWith("//")) internal.add(l.href.split("#")[0] || "/");
    }
  }
  for (const href of internal) {
    await page.goto(href);
    const h1 = await page.getByRole("heading", { level: 1 }).first().textContent();
    if (h1?.trim() === site.notFound.title) problems.push(`internal link ${href} is a 404`);
  }
  expect(problems).toEqual([]);
  expect(errors).toEqual([]);
});

// ---- Accessibility ------------------------------------------------------------------------------------------
async function axe(page: Page, state: string): Promise<string[]> {
  // Waits for the open state's own animation, then checks only what is serious or critical.
  await page.waitForTimeout(250);
  const r = await new AxeBuilder({ page }).options({ preload: false }).disableRules(["color-contrast"]).analyze();
  // Contrast is checked separately below so the credit line (deliberately below AA, see phase 1 notes) can be excepted.
  const contrast = await new AxeBuilder({ page }).options({ preload: false }).withRules(["color-contrast"]).exclude("[data-credit]").analyze();
  return [...r.violations, ...contrast.violations]
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${state}: ${v.id} (${v.impact}) — ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
}

for (const width of [390, 1440]) {
  test(`accessibility at ${width}px: every route and every open state`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height: 900 });
    const errors = strictConsole(page);
    const found: string[] = [];
    for (const { path } of ROUTES) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
      found.push(...(await axe(page, path)));
    }
    if (width === 390) {
      await page.goto("/");
      await page.getByRole("button", { name: "Menu" }).click();
      found.push(...(await axe(page, "mobile menu")));
    }
    await page.goto("/gallery");
    await page.getByRole("button", { name: /Open album/ }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    found.push(...(await axe(page, "album")));
    await page.keyboard.press("Escape");

    await page.goto("/faq");
    await page.locator("button[aria-expanded]").filter({ hasText: /\?/ }).first().click();
    found.push(...(await axe(page, "faq accordion")));

    for (const tab of ["Resources", "Opportunity board", "Mentors", "Newsletter"]) {
      await page.goto("/kit");
      await page.getByRole("tab", { name: new RegExp(tab) }).click();
      found.push(...(await axe(page, `kit ${tab}`)));
    }

    await page.goto("/join");
    await page.getByRole("button", { name: /^Submit|^Send|^Apply/ }).first().click();
    found.push(...(await axe(page, "join errors")));

    expect(found).toEqual([]);
    expect(errors).toEqual([]);
  });
}

// ---- Content fuzzing ----------------------------------------------------------------------------------------
for (const how of FUZZ_CASES) {
  test(`fuzz: awkward content (${how}) never overflows, crashes or prints undefined`, async ({ page }) => {
    test.setTimeout(180_000);
    const errors = strictConsole(page);
    await page.route(`${IMG}/ok.png`, (r) => r.fulfill({ status: 200, contentType: "image/png", body: PNG }));
    await page.route(`${IMG}/missing.png`, (r) => r.fulfill({ status: 404 }));
    const content = Object.fromEntries(ROUTES.map(({ page: p }) => [p, fuzz(p, how)]));
    content.site = fuzz("site", how);
    await serveContent(page, content);
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const { path } of ROUTES) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
        await page.waitForTimeout(150);
        const text = await page.locator("body").innerText();
        expect(text, `${path} @${width}`).not.toMatch(/\bundefined\b|\bNaN\b|\[object Object\]|(^|\s)null(\s|$)/);
        await expect(page.getByText("This section couldn't load"), `${path} @${width}`).toHaveCount(0);
        await expect(page.getByRole("heading", { name: /something went wrong/i }), `${path} @${width}`).toHaveCount(0);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, `${path} @${width} overflows sideways`).toBeLessThanOrEqual(1);
        // Never a broken-image icon: every <img> on screen has loaded, or isn't shown at all.
        const broken = await page.locator("img").evaluateAll((imgs) => imgs.filter((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth === 0 && (i as HTMLImageElement).getBoundingClientRect().width > 0).length);
        expect(broken, `${path} @${width} shows a broken image`).toBe(0);
      }
    }
    expect(errors).toEqual([]);
  });
}

// ---- Time ---------------------------------------------------------------------------------------------------
const IST = (s: string) => new Date(`${s}+05:30`);
const MOMENTS: [string, Date, RegExp][] = [
  ["a month before", IST("2027-01-26T00:00:00"), /STARTS IN/],
  ["one second before", IST("2027-02-25T23:59:59"), /STARTS IN/],
  ["during", IST("2027-02-27T12:00:00"), /HAPPENING NOW/],
  ["just after the two days", IST("2027-02-28T00:00:01"), /THAT’S A WRAP/],
];

for (const tz of ["Asia/Kolkata", "America/Los_Angeles"]) {
  test.describe(`time in ${tz}`, () => {
    test.use({ timezoneId: tz });
    for (const [label, at, expected] of MOMENTS) {
      test(`countdown ${label}`, async ({ page }) => {
        await page.clock.setFixedTime(at);
        await page.goto("/");
        const timer = page.getByRole("timer");
        await expect(timer).toContainText(expected);
        if (label === "one second before") await expect(timer).toContainText(/00\s*DAYS[\s\S]*00\s*HRS[\s\S]*00\s*MIN[\s\S]*01\s*SEC/);
        if (label === "a month before") await expect(timer).toContainText(/31\s*DAYS[\s\S]*00\s*HRS/);
        // The dates printed are IST dates whatever the visitor's timezone.
        await expect(page.locator("#summit")).toContainText("26–27 FEB 2027");
      });
    }
    test("countdown with an invalid date", async ({ page }) => {
      const home = (await import("../src/content/home")).default;
      await serveContent(page, { home: { ...home, summit: { ...home.summit, startDate: "" } } });
      await page.goto("/");
      await expect(page.getByRole("timer")).toContainText("DATES ANNOUNCED SOON");
    });
  });
}
