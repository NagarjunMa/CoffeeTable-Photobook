import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CollectionGallery } from "../src/components/collection-gallery";
import { collections } from "../src/data/collections";
import generatedCollections from "../src/data/generated/collections.json";
import type { Collection, PortfolioImage } from "../src/data/types";

const photo: PortfolioImage = {
  id: "one", fileName: "one.jpg", alt: "A test photograph", src: "/fixture-one.jpg",
  width: 800, height: 1200, orientation: "portrait",
};
const base: Collection = {
  title: "Test book", slug: "test-book", location: "Test place", note: "",
  coverImages: [], images: [],
};
const render = (collection: Collection) => renderToStaticMarkup(createElement(CollectionGallery, { collection }));

test("the synced Tigers album keeps its authored introduction without creating a duplicate", () => {
  const tigers = collections.filter((collection) => collection.slug === "tigers");
  assert.equal(tigers.length, 1);
  const synced = generatedCollections.find((collection) => collection.slug === "tigers");
  assert.ok(synced);
  assert.deepEqual(tigers[0].images.map(photo => photo.id), synced.images.map(photo => photo.id));
  assert.equal(tigers[0].location, "Indian Tiger Reserves");
  assert.equal(tigers[0].introArtworkType, "illustration");
  assert.equal(tigers[0].mapPoster?.src, "/intro-art/tigers-line-poster.webp");
});

test("the Tigers personal account sits between the opening and the photographs", () => {
  const tigers = collections.find((collection) => collection.slug === "tigers");
  assert.ok(tigers);
  const html = render(tigers);
  const openingEnd = html.indexOf("</article>");
  const storyStart = html.indexOf("My first forest");
  const galleryStart = html.indexOf(">Gallery</h2>");

  assert.ok(storyStart > openingEnd);
  assert.ok(galleryStart > storyStart);
  assert.match(html, /Kanha National Park/);
  assert.match(html, /2004/);
  assert.match(html, /17 national parks/);
});

test("Bhutan uses the selected cover while retaining its full synced gallery", () => {
  const bhutan = collections.find((collection) => collection.slug === "bhutan");
  assert.ok(bhutan);
  assert.equal(bhutan.images.length, 21);
  assert.equal(bhutan.coverImages[0]?.fileName, "135702.JPEG");
  assert.equal(bhutan.mapPosterDesktop?.src, "/map-posters/bhutan-desktop.png");
  assert.equal(bhutan.mapPosterMobile?.src, "/map-posters/bhutan-mobile.png");
  const html = render(bhutan);
  assert.match(html, /<p class="destination-location">Bhutan<\/p>/);
  assert.match(html, /alt="A white and red monastery/);
  assert.doesNotMatch(html, /<figcaption/);
  assert.match(html, /21 photographs/);
});

test("an empty book renders navigation and a clear empty state without image controls", () => {
  const html = render(base);
  assert.match(html, /<p class="destination-location">Test place<\/p>/);
  assert.match(html, /This volume is being prepared/);
  assert.doesNotMatch(html, /My first forest|personal-story/);
  assert.match(html, /href="\/#city-test-book"/);
  assert.doesNotMatch(html, /data-open-photo|<dialog|<img/);
});

test("a collection with only an authored note gives that note a reading section", () => {
  const note = "An early-fall weekend by the coast, with fog on the forest roads.";
  const html = render({ ...base, note, images: [photo], coverImages: [photo] });
  const story = html.slice(html.indexOf('class="personal-story"'), html.indexOf('class="collection-gallery"'));
  assert.match(story, /aria-label="Test book story"/);
  assert.ok(story.includes(note));
  assert.doesNotMatch(story, /<h2|The experience|Notes from/);
});

test("the introduction appears only in the story alongside the personal experience", () => {
  const note = "The complete introduction belongs in the photobook story.";
  const html = render({ ...base, note, indexNote: "A short index blurb.", experience: {
    title: "A first visit", paragraphs: ["My separate account of the visit."],
  }, images: [photo], coverImages: [photo] });
  assert.ok(!html.slice(0, html.indexOf("</article>")).includes(note));
  const story = html.slice(html.indexOf('class="personal-story"'), html.indexOf('class="collection-gallery"'));
  assert.ok(story.includes(note));
  assert.match(story, /My separate account of the visit/);
});

test("a single photograph renders one gallery tile with intrinsic image dimensions", () => {
  const html = render({ ...base, images: [photo], coverImages: [photo] });
  assert.equal((html.match(/class="exhibition-frame exhibition-item/g) ?? []).length, 1);
  assert.match(html, /width="800" height="1200"/);
  assert.match(html, /aspect-ratio:800 \/ 1200/);
  assert.match(html, /class="photo-loading" hidden=""/);
  assert.match(html.slice(0, html.indexOf("</article>")), /loading="eager"/);
  assert.match(html.slice(html.indexOf("</article>")), /loading="lazy"/);
  assert.doesNotMatch(html, /<dialog/);
});

test("the selected cover wins over orientation fallback and explicit spread order is rendered", () => {
  const landscape = { ...photo, id: "two", src: "/fixture-two.jpg", alt: "A selected landscape", width: 1200, height: 800, orientation: "landscape" as const };
  const html = render({ ...base, images: [photo, landscape], coverImages: [landscape], spreads: [["two"], ["one"]] });
  const opening = html.slice(0, html.indexOf("</article>"));
  assert.match(opening, /alt="A selected landscape"/);
  const gallery = html.slice(html.indexOf("</article>"));
  assert.ok(gallery.indexOf("A selected landscape") < gallery.indexOf("A test photograph"));
  assert.equal((gallery.match(/class="exhibition-frame exhibition-item/g) ?? []).length, 2);
});
