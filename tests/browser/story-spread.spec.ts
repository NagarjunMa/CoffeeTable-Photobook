import { test, expect } from "./fixtures";
import { getCollection } from "../../src/data/collections";

test("a short story is centered vertically in its section", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/series/hampi#experience-hampi");
  const story = page.getByRole("region", { name: "Hampi story" });
  await expect(story).toBeInViewport();
  await expect(story.getByRole("heading")).toHaveCount(0);
  await expect(story.locator(".personal-story-prose")).toHaveCSS("column-count", "auto");
  await page.evaluate(() => document.fonts.ready);
  const section = (await story.boundingBox())!;
  const content = (await story.locator(".personal-story-spread").boundingBox())!;
  expect(Math.abs(content.y + content.height / 2 - section.y - section.height / 2)).toBeLessThan(1);
});

for (const width of [320, 390, 899, 900, 1440, 1920]) {
  const columns = width >= 900 ? 2 : 1;
  test(`the complete story reads in ${columns} column(s) at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/series/tigers");
    await expect(page.locator(".collection-loading-screen")).toBeHidden();
    const story = page.locator(".personal-story");
    await page.getByRole("link", { name: "Read the story" }).click();
    await expect(page).toHaveURL(/#experience-tigers$/);
    await expect(story.getByRole("heading", { name: "My first forest" })).toBeVisible();
    await expect(story.getByText("The experience", { exact: true })).toHaveCount(0);
    await expect(story.locator(".personal-story-heading > p:last-child")).toContainText("Kanha, 2004");
    const prose = story.locator(".personal-story-prose");
    await expect(prose.locator("p")).toHaveText(getCollection("tigers")!.experience!.paragraphs);
    await expect(prose).toHaveCSS("column-count", columns === 2 ? "2" : "auto");
    await expect(prose).toHaveCSS("text-align", columns === 2 ? "start" : "center");
    const positions = await prose.locator("p").evaluateAll(paragraphs =>
      paragraphs.map(paragraph => Math.round(paragraph.getBoundingClientRect().left)),
    );
    if (columns === 2) expect(new Set(positions).size).toBe(2);
    const bounds = await story.boundingBox();
    const proseBounds = await prose.boundingBox();
    expect(bounds).not.toBeNull();
    expect(proseBounds).not.toBeNull();
    expect(Math.abs(proseBounds!.x + proseBounds!.width / 2 - width / 2)).toBeLessThan(1);
    expect(proseBounds!.width).toBeLessThanOrEqual(columns === 2 ? 1000 : 700);
    // Full authored stories grow naturally instead of squeezing into a fixed-height spread.
    expect(bounds!.height).toBeGreaterThan(300);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
