import { expect, test } from "@playwright/test";

const ROUTES = ["/", "/events", "/programs", "/join", "/gallery", "/kit", "/faq"];

test.beforeEach(async ({ page }) => {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: "text/css", body: "" }));
  // The preview has no backend: Supabase calls (Instagram feed) fail and the page falls back to static content.
  await page.route("https://e2e.supabase.co/**", (r) => r.abort());
});

for (const path of ROUTES) {
  test(`public page ${path} renders with a clean console`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && !/net::ERR_FAILED/.test(m.text()) && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
    await expect(page.getByRole("alert")).toHaveCount(0); // no error boundary fallback
    expect(errors).toEqual([]);
  });
}

test("newsletter shows a friendly error when the backend is unreachable", async ({ page }) => {
  await page.goto("/kit");
  await page.getByRole("tab", { name: /Newsletter/ }).click();
  const email = page.getByLabel("Email", { exact: true });
  await email.fill("someone@rvce.edu.in");
  await page.getByRole("button", { name: "Subscribe" }).click();
  await expect(page.getByRole("alert")).toContainText("Please try again.");
});
