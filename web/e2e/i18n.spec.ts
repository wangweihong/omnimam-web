import { expect, test } from "@playwright/test";

const routes = [
  "/dashboard",
  "/assets/library",
  "/assets/artifacts",
  "/assets/collections",
  "/assets/recycle-bin",
  "/ai-chat",
  "/applications/provider-capabilities",
  "/applications/apps",
  "/applications/workflows",
  "/applications/templates",
  "/applications/engines",
  "/providers",
  "/task-center/atomic",
  "/task-center/groups",
  "/task-center/dags",
  "/task-center/schedules",
  "/canvases"
];

for (const locale of ["zh-CN", "en-US"] as const) {
  test(`${locale} renders the registered list routes without horizontal overflow`, async ({ page }) => {
    await page.addInitScript((language) => window.localStorage.setItem("omnimam-ui-language", language), locale);
    for (const route of routes) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("main h1")).not.toHaveText("");
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true);
    }
  });
}

test("the global language menu persists an explicit language", async ({ page }) => {
  await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => window.localStorage.setItem("omnimam-ui-language", "zh-CN"));
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "界面语言" }).click();
  await page.getByRole("menuitem", { name: "English" }).press("Enter");
  await expect(page.locator("html")).toHaveAttribute("lang", "en-US");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("lang", "en-US");
  await expect(page.getByRole("button", { name: "Interface language" })).toBeVisible();
});
