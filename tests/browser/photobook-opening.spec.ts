import { test, expect } from "./fixtures";

test("the Bryce cover retracts before the split-flap title is revealed", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("portfolio-intro-seen", "1"));
  await page.goto("/#work");
  await page.getByRole("navigation", { name: "Destination contents" })
    .getByRole("link", { name: "Bryce Canyon National Park", exact: true }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Open Bryce Canyon National Park collection" }).click();
  await expect(page).toHaveURL(/\/series\/bryce-national-park$/);
  const opening = page.locator(".collection-opening");
  const image = opening.locator(".collection-breakout-media");
  const title = opening.locator(".destination-title");
  await expect(opening).toHaveAttribute("data-breakout", "running");
  await expect(image).toHaveCSS("clip-path", /inset/);
  await expect(title.locator(".split-flap-track")).toHaveCSS("visibility", "hidden");
  await expect(opening).not.toHaveAttribute("data-breakout", "running");
  await expect(image).toHaveCSS("clip-path", "none");
  await expect(title.locator(".split-flap-tile")).toHaveCount("BryceCanyonNationalPark".length);
  await expect(title.locator(".split-flap-bottom").first()).toHaveAttribute("data-glyph", "B");
  await expect(opening.locator(".destination-location")).toHaveText("Utah, United States");
});

for (const viewport of [{ width: 1090, height: 963 }, { width: 1440, height: 900 }]) {
  test(`Hampi covers the viewport and replays on scroll at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(() => {
      sessionStorage.setItem("portfolio-intro-seen", "1");
      const observer = new MutationObserver(() => {
        const opening = document.querySelector(".collection-opening[data-breakout='running']");
        const media = opening?.querySelector(".collection-breakout-media");
        if (!media || getComputedStyle(media).clipPath !== "inset(0px)") return;
        const { left, top, width, height } = media.getBoundingClientRect();
        if (Math.abs(left) < 2 && Math.abs(top) < 2 && width >= innerWidth - 2 && height >= innerHeight - 2) {
          document.documentElement.dataset.sawFullCover = "";
          observer.disconnect();
        }
      });
      observer.observe(document, { subtree: true, attributes: true, attributeFilter: ["data-breakout-cover", "style"] });
    });
    await page.goto("/series/hampi", { waitUntil: "domcontentloaded" });
    const opening = page.locator(".collection-opening");
    const media = opening.locator(".collection-breakout-media");
    await expect(opening).toHaveAttribute("data-breakout", "running");
    const fullFrame = () => media.evaluate(element => {
      const { left, top, width, height } = element.getBoundingClientRect();
      return Math.abs(left) < 2 && Math.abs(top) < 2 && width >= document.documentElement.clientWidth - 2 && height >= innerHeight - 2 &&
        /inset\(0px(?: 0px){0,3}\)/.test(getComputedStyle(element).clipPath);
    });
    await expect(page.locator("html")).toHaveAttribute("data-saw-full-cover", "");
    await expect(opening).not.toHaveAttribute("data-breakout", "running");
    await expect(opening.locator(".destination-location")).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, innerHeight + 12));
    await expect.poll(fullFrame).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(media).toHaveCSS("clip-path", "none");
  });
}

test("the photobook and footer remain usable with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/series/bryce-national-park");
  await expect(page.locator(".collection-loading-screen")).toBeHidden();
  await expect(page.locator(".collection-breakout-media")).toHaveCSS("position", "absolute");
  await expect(page.getByRole("heading", { name: "Bryce Canyon National Park", exact: true })).toBeVisible();
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("heading", { name: "Nagarjun Mallesh" })).toBeVisible();
  await expect(footer.getByRole("link", { name: "Ring of Kerry", exact: true })).toHaveAttribute("href", "/series/ring-of-kerry");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
