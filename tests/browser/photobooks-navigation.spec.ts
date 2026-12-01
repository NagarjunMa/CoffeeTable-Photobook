import { test, expect } from "./fixtures";

for (const width of [320, 1440]) {
  test(`Photobooks returns to the destination index at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["/about", "/series/hampi", "/#work"]) {
      await page.goto(route);
      if (route === "/#work") {
        await page.locator("#city-hampi").click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await page.keyboard.press("Escape");
      }
      const link = page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Photobooks", exact: true });
      await expect(link).toHaveAttribute("href", "/#work");
      await link.click();
      await expect(page.locator("#photobooks-heading")).toBeInViewport();
      await expect(page.locator("#city-hampi")).toHaveAttribute("aria-current", "location");
      await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeInViewport();
    }
  });
}
