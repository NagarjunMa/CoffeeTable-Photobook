import { test, expect } from "./fixtures";
import { collections } from "../../src/data/collections";

for (const collection of collections.filter(item => item.images.length > 0)) {
  test(`${collection.title} shows every photograph in the shared grid`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/series/${collection.slug}#gallery-${collection.slug}`);
    const grid = page.locator(".photobook-grid");
    await expect(grid).toHaveCSS("display", "grid");
    await expect(grid.locator(".exhibition-frame")).toHaveCount(collection.images.length);
    await grid.getByRole("button", { name: /Open .* full screen/ }).first().click();
    const photo = page.getByRole("dialog").locator(".lightbox-photo");
    await expect(photo).toHaveAttribute("data-photo-state", "loaded");
    await expect(photo).toHaveCSS("object-fit", "contain");
  });
}

for (const [width, columns] of [[390, 2], [820, 3], [1440, 4]]) {
  test(`equal tiles display uncropped portraits and landscapes in the lightbox at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/series/bryce-national-park#gallery-bryce-national-park");
    await expect(page.locator(".collection-loading-screen")).toBeHidden();
    const grid = page.locator(".photobook-grid");
    const tiles = grid.locator(".exhibition-frame");
    await expect(tiles).toHaveCount(collections.find(collection => collection.slug === "bryce-national-park")!.images.length);
    const sizes = await tiles.evaluateAll(items => items.map(item => {
      const { x, y, width, height } = item.getBoundingClientRect();
      return { x, y, width, height };
    }));
    expect(sizes.filter(size => size.y === sizes[0].y)).toHaveLength(columns);
    for (const size of sizes) {
      expect(Math.abs(size.width - sizes[0].width)).toBeLessThan(1);
      expect(Math.abs(size.height - sizes[0].height)).toBeLessThan(1);
      expect(Math.abs(size.width / size.height - 4 / 3)).toBeLessThan(0.01);
    }
    await expect(tiles.first().locator("img")).toHaveCSS("object-fit", "cover");
    const indices = await grid.locator(".exhibition-photo").evaluateAll(images => {
      const ratios = images.map(img => Number(img.getAttribute("width")) / Number(img.getAttribute("height")));
      return [ratios.findIndex(ratio => ratio < 1), ratios.findIndex(ratio => ratio > 1.5)];
    });
    for (const index of indices) {
      expect(index).toBeGreaterThanOrEqual(0);
      const opener = tiles.nth(index).getByRole("button", { name: /Open .* full screen/ });
      await opener.click();
      const dialog = page.getByRole("dialog");
      const image = dialog.locator(".lightbox-photo");
      await expect(image).toHaveAttribute("data-photo-state", "loaded");
      await expect(image).toHaveCSS("object-fit", "contain");
      const ratioError = await image.evaluate(element => {
        const { width, height } = element.getBoundingClientRect();
        const original = Number(element.getAttribute("width")) / Number(element.getAttribute("height"));
        return Math.abs(width / height - original);
      });
      expect(ratioError).toBeLessThan(0.02);
      await page.keyboard.press("Escape");
      await expect(opener).toBeFocused();
    }
  });
}
