import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "./fixtures";
import { collections } from "../../src/data/collections";

test("hover highlights destinations and wipes to the specified photographs", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/#work");
  const contents = page.getByRole("navigation", { name: "Destination contents" });
  const frame = page.locator(".hover-index-frame");
  await expect(page.locator("#work .photobook-selection")).toHaveCount(0);
  await expect(frame).toBeInViewport({ ratio: 0.99 });
  const box = (await frame.boundingBox())!;
  const listBox = (await contents.boundingBox())!;
  const sectionBox = (await page.locator("#work").boundingBox())!;
  const center = (bounds: { y: number; height: number }) => bounds.y + bounds.height / 2;
  expect(Math.abs(center(box) - center(listBox))).toBeLessThan(1);
  expect(Math.abs(center(listBox) - center(sectionBox))).toBeLessThan(1);
  expect(listBox.y - sectionBox.y).toBeGreaterThanOrEqual(72);
  expect(Math.abs(box.width / box.height - 4 / 3)).toBeLessThan(.01);
  const covers = [
    ["maine", "da86ca02-ce72-42f0-8d8a-63e3e8297f01"],
    ["tigers", "7f182e8c-f6d1-4fd7-efb3-9b6f41861601"],
    ["washington", "952793a7-5daf-4e2e-9712-fd82dec03801"],
    ["bhutan", "1d1e3441-de99-4536-7978-77814ed5a201"],
    ["somanthpur"],
    ["ring-of-kerry", "018632e9-b49f-4974-3ca3-6bec7f0d7d01"],
  ] as const;
  await expect(frame.locator('[data-current][data-destination="hampi"] img')).toHaveCSS("object-fit", "cover");
  for (const [slug, id] of covers) {
    const row = contents.locator(`a[href="/series/${slug}"]`);
    await row.hover();
    await expect(row).toHaveAttribute("aria-current", "location");
    const current = frame.locator(`[data-current][data-destination="${slug}"] img`);
    if (id) await expect(current).toHaveAttribute("src", new RegExp(id));
    await expect(current).toHaveCSS("object-fit", "cover");
    const image = (await frame.locator("[data-current] img").boundingBox())!;
    expect([image.width, image.height]).toEqual([box.width, box.height]);
    const next = (await frame.boundingBox())!;
    expect([next.width, next.height]).toEqual([box.width, box.height]);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await contents.getByRole("link", { name: "Maine", exact: true }).hover();
  await expect(frame).toHaveAttribute("data-wipe", "up");
  await contents.getByRole("link", { name: "Maine", exact: true }).click();
  await expect(page.getByRole("dialog").locator(".book-detail-photo img"))
    .toHaveAttribute("src", /da86ca02-ce72-42f0-8d8a-63e3e8297f01/);
});

test("the destination list supports keyboard browsing and opening", async ({page})=>{
  await page.goto('/#work');
  await expect(page.locator('.portfolio-intro')).toBeHidden();
  const contents=page.getByRole('navigation',{name:'Destination contents'});
  await contents.getByRole('link',{name:'Hampi',exact:true}).focus();
  await page.keyboard.press('ArrowRight');
  await expect(contents.getByRole('link',{name:'Maine',exact:true})).toBeFocused();
  await page.keyboard.press('End');
  await expect(contents.getByRole('link').last()).toBeFocused();
  await page.keyboard.press('Home');
  await expect(contents.getByRole('link',{name:'Hampi',exact:true})).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  const destination=contents.getByRole('link',{name:'New York',exact:true});
  await expect(destination).toBeFocused();
  await expect(destination).toHaveAttribute('aria-current','location');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog').getByRole('heading',{name:'New York',exact:true})).toBeVisible();
});

for (const width of [390,1440]) {
  test(`every destination opens its own photo-and-story preview at ${width}px`,async ({page})=>{
    await page.setViewportSize({width,height:1000});
    await page.goto('/#work');
    await expect(page.locator('.hover-index-frame')).toHaveCSS('aspect-ratio', '4 / 3');
    const contents=page.getByRole('navigation',{name:'Destination contents'});
    for (const collection of collections) {
      const opener=contents.getByRole('link',{name:collection.title,exact:true});
      await opener.click();
      const dialog=page.getByRole('dialog');
      await expect(dialog.getByRole('heading',{name:collection.title,exact:true})).toBeVisible();
      await expect(dialog.getByRole('link',{name:`Open ${collection.title} collection`})).toHaveAttribute('href',`/series/${collection.slug}`);
      if(collection.experience) await expect(dialog.locator('.book-story-preview')).toContainText(collection.experience.paragraphs[0]);
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await expect(opener).toBeFocused();
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
}

test('history restores the matching photobook preview',async ({page})=>{
  await page.goto('/#work');
  const contents=page.getByRole('navigation',{name:'Destination contents'});
  await contents.getByRole('link',{name:'Hampi',exact:true}).click();
  await expect(page.getByRole('dialog').getByRole('heading',{name:'Hampi',exact:true})).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goForward();
  await expect(page.getByRole('dialog').getByRole('heading',{name:'Hampi',exact:true})).toBeVisible();
});

test('without JavaScript every destination remains a real gallery link',async ({browser,baseURL})=>{
  const context=await browser.newContext({javaScriptEnabled:false,baseURL});
  const page=await context.newPage();
  await page.goto('/#work');
  const links=page.getByRole('navigation',{name:'Destination contents'}).getByRole('link');
  await expect(links).toHaveCount(collections.length);
  for (let i=0;i<collections.length;i++) await expect(links.nth(i)).toHaveAttribute('href',`/series/${collections[i].slug}`);
  await links.first().click();
  await expect(page).toHaveURL(/\/series\/hampi$/);
  await context.close();
});

test('reduced motion, a narrow screen, and a short window retain accessible previews',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const viewport of [{width:320,height:844},{width:844,height:390}]){
    await page.setViewportSize(viewport);
    await page.goto('/#city-tigers');
    const dialog=page.getByRole('dialog');
    await expect(dialog.getByRole('heading',{name:'Tigers',exact:true})).toBeVisible();
    expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    const open=dialog.getByRole('link',{name:'Open Tigers collection'});
    await open.scrollIntoViewIfNeeded();
    await expect(open).toBeInViewport();
    const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    expect(result.violations).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});

test('a reduced-motion change during opening keeps the preview usable',async ({page})=>{
  await page.goto('/#work');
  const opener=page.getByRole('navigation',{name:'Destination contents'}).getByRole('link',{name:'Hampi',exact:true});
  await opener.click();
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.getByRole('dialog').getByRole('link',{name:'Open Hampi collection'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
});
