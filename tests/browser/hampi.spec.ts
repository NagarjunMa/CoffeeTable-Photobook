import { test, expect } from "./fixtures";

for (const width of [390, 1440]) {
  test(`the index opens the complete Hampi photobook with an uncropped lightbox at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#work");
    await page.locator("#city-hampi").click();
    await expect(page).toHaveURL(/\/series\/hampi$/);
    await expect(page.locator(".exhibition-frame")).toHaveCount(12);
    const heights = await page.locator(".exhibition-frame").evaluateAll(items => items.map(item => item.getBoundingClientRect().height));
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator(".collection-opening figure img")).toHaveAttribute("data-photo-state", "loaded");
    await page.screenshot({ path: info.outputPath(`hampi-opening-${width}.png`) });
    const opener = page.locator(".exhibition-frame [data-open-photo]").first();
    await opener.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(opener).toBeFocused();
  });
}
