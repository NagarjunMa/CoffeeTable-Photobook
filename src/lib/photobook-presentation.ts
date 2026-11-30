import type { Collection } from "@/data/types";

const indexCovers: Partial<Record<string, { id: string; alt: string }>> = {
  maine: { id: "da86ca02-ce72-42f0-8d8a-63e3e8297f01", alt: "A coastal lighthouse above a red-roofed house and flowering shrubs in Maine." },
  tigers: { id: "7f182e8c-f6d1-4fd7-efb3-9b6f41861601", alt: "A tiger lies on its back on a forest trail, looking toward the camera." },
  washington: { id: "952793a7-5daf-4e2e-9712-fd82dec03801", alt: "The Jefferson Memorial across the water, framed by a branch." },
  bhutan: { id: "1d1e3441-de99-4536-7978-77814ed5a201", alt: "A seated Buddha above a golden temple reflected in wet flagstones in Bhutan." },
  "ring-of-kerry": { id: "018632e9-b49f-4974-3ca3-6bec7f0d7d01", alt: "A winding road leads to white houses on a sunlit hillside in County Kerry." },
};

const bindings: Record<string, string> = {
  hampi: "#9b542c",
  maine: "#314d43",
  "new-york": "#283c53",
  "santa-cruz": "#a34336",
  washington: "#55435d",
  tigers: "#666039",
  bhutan: "#7d3036",
  ranganathittu: "#31656b",
};

export function bookPresentation(collection: Collection) {
  const selection = indexCovers[collection.slug];
  const photo = selection && collection.images.find(image => image.cloudflareImageId === selection.id);
  const cover = photo && selection ? { ...photo, alt: selection.alt } : collection.coverImages[0] ?? collection.images[0];
  return {
    color: bindings[collection.slug] ?? "#405649",
    cover,
    count: collection.images.length ? `${collection.images.length} photographs` : "In preparation",
    year: collection.year && /\b\d{4}\b/.test(collection.year) ? collection.year : undefined,
  };
}
