import { expect, test } from "@playwright/test";

test("@real loads the authenticated application against the real backend", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByText("OmniMAM")).toBeVisible();
  await expect(page.locator("body")).not.toContainText("无法加载当前用户能力");
});

for (const route of ["/assets/library", "/assets/artifacts", "/assets/collections", "/assets/recycle-bin", "/task-center/atomic", "/applications/apps"]) {
  test(`@real ${route} renders without page-level horizontal overflow`, async ({ page }) => {
    await page.goto(route, { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).not.toContainText(/无法加载|Page not found/);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true);
  });
}

test("@real uploads, deduplicates, cancels, and restores Asset facts after refresh", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "real-desktop", "Mutation flow runs once against the shared disposable fixture database.");
  test.setTimeout(180_000);
  const runId = `e2e-${Date.now()}`;
  const textFile = { name: `${runId}.txt`, mimeType: "text/plain", buffer: Buffer.from("OmniMAM v1.5.1 real E2E") };
  const imageFile = { name: `${runId}.png`, mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64") };
  const chunkedFile = { name: `${runId}-large.bin`, mimeType: "application/octet-stream", buffer: Buffer.alloc(8 * 1024 * 1024, 0x61) };

  await page.goto("/assets/library");
  const fileInput = page.locator('input[type="file"]').first();
  await fileInput.setInputFiles([textFile, imageFile, chunkedFile]);
  await expect(page.getByText(/上传完成|服务端已去重/)).toHaveCount(3, { timeout: 120_000 });

  await fileInput.setInputFiles(textFile);
  await expect(page.getByText("服务端已去重").first()).toBeVisible({ timeout: 60_000 });

  const cancelFile = { name: `${runId}-cancel.bin`, mimeType: "application/octet-stream", buffer: Buffer.alloc(16 * 1024 * 1024, 0x62) };
  await fileInput.setInputFiles(cancelFile);
  await page.getByRole("button", { name: `取消上传 ${cancelFile.name}` }).click();
  await expect(page.getByText("已取消")).toBeVisible();

  await page.reload();
  await page.getByLabel("搜索素材").fill(runId);
  await page.getByLabel("搜索素材").press("Enter");
  await expect(page.getByText(textFile.name)).toBeVisible();
  await expect(page.getByText(imageFile.name)).toBeVisible();
  await expect(page.getByText(chunkedFile.name)).toBeVisible();
});
