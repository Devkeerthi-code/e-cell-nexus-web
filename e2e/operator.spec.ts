import { expect, test, type Page } from "@playwright/test";
import { mockSupabase } from "./mock-supabase";

/** Fails the test on any console error or CSP violation. */
function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    // Browsers log every non-2xx response; the tests send wrong 2-step codes on purpose (422).
    if (m.type() === "error" && !/status of 422/.test(m.text())) errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

async function openFaq(page: Page) {
  await page.goto("/operator");
  await page.getByRole("navigation", { name: "Pages" }).getByRole("button", { name: /^FAQ/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "FAQ" })).toBeVisible();
}

async function firstQuestion(page: Page) {
  const items = page.getByRole("group", { name: "Items", exact: true });
  const toggle = items.locator("button[aria-expanded]").first();
  if ((await toggle.getAttribute("aria-expanded")) === "false") await toggle.click();
  return items.getByLabel("Question").first();
}

async function stepUp(page: Page, cta: RegExp) {
  const dialog = page.getByRole("dialog").filter({ has: page.getByLabel(/6-digit code/) });
  await dialog.getByLabel(/6-digit code/).fill("000000");
  await dialog.getByRole("button", { name: cta }).click();
  await expect(dialog.getByRole("alert")).toContainText("didn’t match");
  await dialog.getByLabel(/6-digit code/).fill("123456");
  await dialog.getByRole("button", { name: cta }).click();
  await expect(dialog).toBeHidden();
}

test("convener: edit → validate → save → publish → rewind", async ({ page }) => {
  const errors = watchConsole(page);
  const state = await mockSupabase(page, "convener");
  await openFaq(page);

  // validate: empty required field shows the inline message after blur, and Publish lists what to fix
  const q = await firstQuestion(page);
  await q.fill("");
  await q.blur();
  await expect(page.getByText("This can’t be empty.")).toBeVisible();
  await page.getByRole("button", { name: "Publish FAQ" }).click();
  await expect(page.getByText(/1 thing needs fixing on FAQ/)).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Pages" })).toContainText("1 to fix");

  // pasted HTML warns (and is stripped server-side)
  await q.fill("What is <b>E-Cell</b>?");
  await expect(page.getByText(/HTML and code are stripped out/)).toBeVisible();

  // save: autosave sends the draft to save-draft
  await q.fill("What does E-Cell RVCE do?");
  await expect(page.getByRole("status").filter({ hasText: "Draft saved · not live yet" })).toBeVisible();
  await expect.poll(() => state.calls.filter((c) => c.fn === "save-draft").length).toBeGreaterThan(0);

  // undo / redo
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(q).toHaveValue("What is <b>E-Cell</b>?");
  await page.getByRole("button", { name: "Redo" }).click();
  await expect(q).toHaveValue("What does E-Cell RVCE do?");

  // publish v1 with step-up (a wrong code first)
  await page.getByRole("button", { name: "Publish FAQ" }).click();
  await stepUp(page, /Confirm & publish/);
  await expect(page.getByText("FAQ is live · v1")).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Live · v1" })).toBeVisible();

  // publish v2
  const q2 = await firstQuestion(page);
  await q2.fill("What is E-Cell, in one line?");
  await expect(page.getByRole("status").filter({ hasText: "Draft saved" })).toBeVisible();
  await page.getByRole("button", { name: "Publish FAQ" }).click();
  await stepUp(page, /Confirm & publish/);
  await expect(page.getByText("FAQ is live · v2")).toBeVisible();

  // rewind to v1
  await page.getByRole("button", { name: "Rewind" }).click();
  const drawer = page.getByRole("dialog", { name: "Rewind FAQ" });
  await expect(drawer.getByText(/Fingerprint/).first()).toBeVisible();
  await drawer.getByRole("listitem").filter({ hasText: "v1" }).getByRole("button", { name: "Restore this version" }).click();
  await stepUp(page, /Confirm & restore/);
  await expect(page.getByText("Restored v1 as v3")).toBeVisible();
  expect(state.versions.at(-1)).toMatchObject({ version: 3, restored_from: 1 });
  expect(state.versions.at(-1)!.content).toEqual(state.versions[0].content);
  expect(state.stepUps).toBe(3);

  expect(errors).toEqual([]);
});

test("editor: submits for review and can't edit outside scope", async ({ page }) => {
  const errors = watchConsole(page);
  const state = await mockSupabase(page, "editor", ["kit", "faq"]);
  await page.goto("/operator");
  await expect(page.getByRole("heading", { level: 1, name: "Resource Kit" })).toBeVisible();
  await page.getByRole("navigation", { name: "Pages" }).getByRole("button", { name: /^FAQ/ }).click();
  await expect(page.getByRole("button", { name: /^Publish/ })).toHaveCount(0);

  const q = await firstQuestion(page);
  await q.fill("How do I join E-Cell?");
  await expect(page.getByRole("status").filter({ hasText: "Draft saved" })).toBeVisible();
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page.getByText(/Sent to the conveners/)).toBeVisible();
  expect(state.reviews).toHaveLength(1);
  expect(state.calls.some((c) => c.fn === "publish")).toBe(false);

  // out of scope: read-only with a request button
  await page.getByRole("navigation", { name: "Pages" }).getByRole("button", { name: /^Home/ }).click();
  await expect(page.getByRole("heading", { name: "Home is outside your access" })).toBeVisible();
  await page.getByRole("button", { name: "Request edit access" }).click();
  await expect(page.getByRole("button", { name: "Request sent to the conveners" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Operators & security" })).toHaveCount(0);

  expect(errors).toEqual([]);
});

test("security page renders for conveners with a clean console", async ({ page }) => {
  const errors = watchConsole(page);
  await mockSupabase(page, "convener");
  await page.goto("/operator/security");
  await expect(page.getByRole("heading", { name: "Operators & security" })).toBeVisible();
  // a request from another convener can be approved
  await expect(page.getByRole("button", { name: "Approve", exact: true })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Make Editor" }).first()).toBeDisabled();
  await expect(page.getByText("How the backend keeps strangers out")).toBeVisible();
  await expect(page.locator("ol li").filter({ hasText: "· SIGN-IN" })).toHaveCount(1);

  // invite form validation
  await page.getByLabel("RVCE email").fill("someone@gmail.com");
  await page.getByRole("button", { name: "Send for approval" }).click();
  await expect(page.getByText("Only @rvce.edu.in accounts can be operators.")).toBeVisible();

  // a valid invite goes out for approval; its asker can't approve it
  await page.getByLabel("RVCE email").fill("new.convener@rvce.edu.in");
  await page.getByLabel("Role").selectOption("convener");
  await page.getByRole("button", { name: "Send for approval" }).click();
  // (no code prompt: the session verified 2-step under 5 minutes ago)
  const mine = page.getByRole("listitem").filter({ hasText: "new.convener@rvce.edu.in" });
  await expect(mine.getByText("You asked for this, so a different convener has to approve it.")).toBeVisible();
  await expect(mine.getByRole("button", { name: "Approve" })).toBeDisabled();

  await page.goto("/operator/submissions");
  await expect(page.getByRole("heading", { name: "Form submissions" })).toBeVisible();

  expect(errors).toEqual([]);
});

test("sign-in: signed-out and refused states", async ({ page }) => {
  const errors = watchConsole(page);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: "text/css", body: "" }));
  await page.goto("/operator/sign-in");
  await expect(page.getByRole("heading", { name: "Sign in to edit the site" })).toBeVisible();
  await page.goto("/operator/sign-in?error_description=not_on_list%3Asomeone%40gmail.com%3AThis%20account");
  await expect(page.getByText(/someone@gmail.com isn't on the operator list/)).toBeVisible();
  await expect(page.getByText("If you're a new head, ask a convener to add your RVCE email.")).toBeVisible();

  await page.goto("/operator");
  await expect(page).toHaveURL(/\/operator\/sign-in$/);
  expect(errors).toEqual([]);
});

test("operator routes are not indexable", async ({ request }) => {
  const res = await request.get("/operator");
  expect(res.headers()["x-robots-tag"]).toContain("noindex");
  expect(res.headers()["cache-control"]).toContain("no-store");
  expect(res.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
});

test("unknown pages show the designed 404 with a way back", async ({ page }) => {
  const errors = watchConsole(page);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: "text/css", body: "" }));
  await page.goto("/no-such-page");
  await expect(page.getByRole("heading", { level: 1, name: "Off the map" })).toBeVisible();
  await expect(page.getByText("/no-such-page")).toBeVisible();
  await expect(page).toHaveTitle(/Page not found/);
  await page.getByRole("navigation", { name: "Popular pages" }).getByRole("link", { name: /FAQ/ }).click();
  await expect(page).toHaveURL(/\/faq$/);
  expect(errors).toEqual([]);
});

test("pictures: Instagram links become sources automatically; the field shows source, status and fixes", async ({ page }) => {
  const errors = watchConsole(page);
  const state = await mockSupabase(page, "convener");
  await page.route(/instagram\.com/, (r) => r.abort());
  await page.goto("/operator?page=kit");
  await expect(page.getByRole("heading", { level: 1, name: "Resource Kit" })).toBeVisible();
  const blogs = page.getByRole("group", { name: "Blogs", exact: true });
  await blogs.locator("button[aria-expanded]").first().click();
  const field = blogs.getByRole("group", { name: "Picture" }).first();
  // The blog card's Instagram link was turned into its picture source without pasting it again.
  await expect(field.getByLabel("Where the picture comes from")).toHaveValue("instagram");
  await expect(field.getByText("From Instagram post")).toBeVisible();
  // Refresh asks the resolver; without a token it explains what the site shows instead.
  await field.getByRole("button", { name: "Refresh" }).click();
  await expect(field.getByText("Instagram isn't connected yet, so the site shows Instagram's own embed.")).toBeVisible();
  expect(state.calls.some((c) => c.fn === "resolve-media")).toBe(true);
  // A link to anything but Instagram is refused before it reaches the server.
  await field.getByLabel("Instagram post or reel link").fill("https://evil.example/p/abc");
  await field.getByLabel("Instagram post or reel link").blur();
  await expect(field.getByText(/Paste a link to an Instagram post or reel/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("media health and the Instagram renewal banner on the Security page", async ({ page }) => {
  const errors = watchConsole(page);
  const state = await mockSupabase(page, "convener");
  state.media.instagram = "needs_renewal";
  await page.goto("/operator/security");
  await expect(page.getByRole("alert").filter({ hasText: "Instagram connection needs renewing" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Media health" })).toBeVisible();
  // Nothing published in the mock yet: an honest "nothing to fix".
  await expect(page.getByText(/Nothing to fix|Checking every picture/)).toBeVisible();
  expect(errors).toEqual([]);
});
