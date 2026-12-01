import { test, expect } from "./fixtures";

for (const width of [320, 1440]) {
  test(`Photobooks returns to the destination index at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["/about", "/series/hampi", "/#work"]) {
      await page.goto(route);
      const link = page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Photobooks", exact: true });
      await expect(link).toHaveAttribute("href", "/#work");
      await link.click();
      await expect(page.locator("#photobooks-heading")).toBeInViewport();
      await expect(page.locator("#city-hampi")).toHaveAttribute("aria-current", "location");
      await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeInViewport();
    }
  });
}

test("All photobooks returns to the last destination without a dialog", async ({ page }) => {
  await page.goto("/series/ranganathittu");
  await page.getByRole("link", { name: "All photobooks", exact: true }).click();
  await expect(page).toHaveURL("/#city-ranganathittu");
  await expect(page.locator("#city-ranganathittu")).toHaveAttribute("aria-current", "location");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
