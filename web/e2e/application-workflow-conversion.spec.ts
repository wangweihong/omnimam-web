import { expect, test, type Page } from "@playwright/test";

const workflowURL = "/applications/workflows/workflow_portrait_v1";

async function convertWorkflow(page: Page) {
  await page.getByRole("button", { name: "Convert to App Template", exact: true }).click();
  await expect(page.getByRole("combobox").filter({ hasText: "Image Editing" })).toBeVisible();
  await page.getByRole("button", { name: "Select conversion validation engine", exact: true }).click();
  await page.getByRole("checkbox", { name: "Select engine 本地 ComfyUI", exact: true }).check();
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.getByRole("button", { name: "本地 ComfyUI", exact: true })).toBeVisible();
  await expect(page.getByText("9 / 0", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Convert and create template", exact: true }).click();
  await expect(page).toHaveURL(/\/applications\/templates\/tmpl_/);
}

test("API-ready workflow can create two independent templates", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "The shared mock mutation flow runs once.");
  await page.addInitScript(() => window.localStorage.setItem("omnimam-ui-language", "en-US"));
  await page.goto(workflowURL);
  await convertWorkflow(page);
  const firstTemplateURL = page.url();

  await page.goto(workflowURL);
  await expect(page.getByRole("button", { name: "Convert to App Template", exact: true })).toBeVisible();
  await convertWorkflow(page);
  expect(page.url()).not.toBe(firstTemplateURL);
});

test("conversion dialog fits mobile and uses localized capability names", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Responsive assertion runs on the mobile project.");
  await page.addInitScript(() => window.localStorage.setItem("omnimam-ui-language", "zh-CN"));
  await page.goto(workflowURL);
  await page.getByRole("button", { name: "转换为应用模板", exact: true }).click();
  await expect(page.getByRole("combobox").filter({ hasText: "图像编辑" })).toBeVisible();
  const dialog = page.getByRole("dialog", { name: "转换为应用模板" });
  const box = await dialog.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(390);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true);
});
