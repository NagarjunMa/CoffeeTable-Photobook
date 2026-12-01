import { test, expect } from "./fixtures";
import { collections } from "../../src/data/collections";

const book = collections.find((collection) => collection.slug === "new-york")!;
const last = book.images.at(-1)!;

for (const width of [390, 1440]) {
 test(`a pending later photograph cannot block the opening and reveals after decoding at ${width}px`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width, height: 900 });
  let release!: () => void;
  const held = new Promise<void>((resolve) => { release = resolve; });
  await page.route(`**/api/photographs/${last.cloudflareImageId}/**`, async (route) => {
    await held;
    await route.fallback();
  });
  try {
    await page.goto("/series/new-york", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".collection-loading-screen")).toBeHidden();
    await expect(page.locator(".site-header")).not.toHaveAttribute("inert", "");
    await expect(page.locator(".personal-story")).toBeVisible();
    const frame = page.locator(".exhibition-item").last();
    await frame.scrollIntoViewIfNeeded();
    await expect(frame.locator(".photo-loading")).toBeVisible();
    expect(await frame.locator("img").evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBe(0);
    release();
    await expect(frame.locator("img")).toHaveAttribute("data-photo-state", "loaded");
    await expect(frame.locator(".photo-loading")).toBeHidden();
    await expect(frame).toHaveCSS("transform", "none");
    await expect(frame).toHaveCSS("opacity", "1");
    const image = frame.locator("img");
    const bounds = (await image.boundingBox())!;
    expect(Math.abs(bounds.width / bounds.height - 4 / 3)).toBeLessThan(0.01);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await frame.locator("[data-open-photo]").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(frame.locator("[data-open-photo]")).toBeFocused();
    await expect(frame).toHaveCSS("transform", "none");
  } finally { release(); }
 });
}

test("a failed lazy photograph reveals its retry control and recovers", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  let fail = true;
  await page.route(`**/api/photographs/${last.cloudflareImageId}/**`, (route) => fail ? route.abort() : route.fallback());
  await page.goto("/series/new-york", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".collection-loading-screen")).toBeHidden();
  const frame = page.locator(".exhibition-item").last();
  await frame.scrollIntoViewIfNeeded();
  await expect(frame.locator(".photo-error")).toBeVisible();
  await expect(frame).toHaveCSS("opacity", "1");
  fail = false;
  await frame.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(frame.locator("img")).toHaveAttribute("data-photo-state", "loaded");
  await expect(frame.locator(".photo-error")).toHaveCount(0);
});

test("reduced motion exposes all grid tiles without transforms", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/series/new-york");
  await expect(page.locator(".collection-loading-screen")).toBeHidden();
  expect(await page.locator(".exhibition-frame").evaluateAll((frames) => frames.every((frame) => {
    const style = getComputedStyle(frame);
    return style.opacity === "1" && style.transform === "none";
  }))).toBe(true);
  await expect(page.locator(".exhibition-frame")).toHaveCount(book.images.length);
});
