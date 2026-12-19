import { test, expect } from "@playwright/test";
test("workspace and research views", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.TEST_URL || "./");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await expect(page.locator("footer")).toContainText("500 / 2,860");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "test-results/home.png" });
  const box = (await page.locator(".space svg").boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.14, box.y + box.height * 0.19);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.72, box.y + box.height * 0.93, {
    steps: 5,
  });
  await page.mouse.up();
  await expect(page.locator("aside")).toContainText("KS distance");
  await click(
    "放大 · " + (await page.locator(".events .panelTitle code").innerText()),
  );
  await click("清除");
  await click("下一批");
  await expect(page.locator("footer")).toContainText("1,000 / 2,860");
  await page.getByLabel("Scenario").selectOption("normal");
  await click("揭露標籤");
  await expect(page.locator(".sub")).toContainText("BENIGN");
  await page.getByLabel("Batch size").selectOption("10");
  await click("Reset");
  await expect(page.locator("footer")).toContainText("10 / 1,400");
  await click("下一批");
  await expect(page.locator("footer")).toContainText("20 / 1,400");
  await click("決策樹");
  await expect(page.locator(".path").first()).toBeVisible();
  await click("模型實驗");
  await page
    .locator(".matrix tbody tr")
    .last()
    .locator("button")
    .nth(6)
    .click();
  await expect(page.locator(".sub")).toContainText("DoS Slowhttptest");
  await expect(page.locator(".comparison")).toContainText("基準模型");
  await page.getByLabel("Filter").selectOption("fn");
  await expect(page.locator(".scroll td").first()).toBeVisible();
  await click("隱藏標籤");
  await click("EN");
  await click("Experiments");
  await page.screenshot({ path: "test-results/lab.png" });
  await click("Simulator");
  await page.locator("input[type=range]").first().fill("500000");
  await expect(page.locator(".slider").first()).toContainText("500,000");
  await click("Workspace");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "test-results/mobile.png", fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  expect(errors).toEqual([]);
});
