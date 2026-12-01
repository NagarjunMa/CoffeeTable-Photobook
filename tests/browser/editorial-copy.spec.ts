import { test, expect } from "./fixtures";
import editorial from "../../src/data/editorial.json";
import generated from "../../src/data/generated/collections.json";

const notes = generated.filter((city) => ["new-york", "washington", "maine", "santa-cruz", "hampi"].includes(city.slug))
  .map((city) => {
    const entry = editorial.collections[city.sourceFolderId as keyof typeof editorial.collections];
    const note = "note" in entry ? entry.note : city.note;
    return { ...city, note };
  });
for (const width of [320, 390, 1440]) {
  test(`personal stories are server-rendered and fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const home = await page.goto("/");
    const html = await home!.text();
    for (const city of notes) expect(html).toContain(`/series/${city.slug}`);
    for (const city of notes) {
      const response = await page.goto(`/series/${city.slug}`);
      expect(await response!.text()).toContain(city.note);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", city.note);
      await expect(page.locator(".personal-story").getByText(city.note, { exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  });
}
