"use client";

import { ThinkingOrb } from "thinking-orbs";
import { PortfolioPhoto } from "@/components/portfolio-photo";
import { GalleryFrame } from "@/components/gallery-frame";
import { useCallback, useEffect, useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { CSSProperties } from "react";
import { PhotoLightbox } from "@/components/photo-lightbox";
import { DestinationTitle } from "@/components/destination-title";
import { ArrowLeft, ArrowDown } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { collections } from "@/data/collections";
import type {
  Collection,
  PortfolioImage,
} from "@/data/collections";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export type LightboxOrigin = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type ExhibitionItem = {
  photo: PortfolioImage;
  index: number;
};

const volumeLocations: Partial<Record<string, string>> = {
  hampi: "Karnataka, India",
  maine: "Maine, United States",
  "new-york": "New York, United States",
  ranganathittu: "Karnataka, India",
  "santa-cruz": "California, United States",
  tigers: "India",
  washington: "District of Columbia, United States",
  bhutan: "Bhutan",
};

const isTall = (photo?: PortfolioImage) =>
  photo?.orientation === "portrait" || photo?.orientation === "square";

const photoRatio = (photo: PortfolioImage) => photo.width / photo.height;

const exhibitionRowStyle = (row: ExhibitionItem[]): CSSProperties => {
  const ratioTotal = row.reduce(
    (total, { photo }) => total + photoRatio(photo),
    0,
  );

  return {
    "--row-image-height": `min(78svh, calc((100cqw - (${row.length - 1} * var(--row-gap)) - (${row.length * 2} * var(--frame-mat))) / ${ratioTotal.toFixed(4)}))`,
  } as CSSProperties;
};

const exhibitionItemStyle = (photo: PortfolioImage): CSSProperties => {
  const ratio = photoRatio(photo);

  return {
    "--exhibition-frame-width": `calc((var(--row-image-height) * ${ratio.toFixed(4)}) + (2 * var(--frame-mat)))`,
    "--exhibition-mobile-frame-width": `calc(${(ratio * 78).toFixed(2)}svh + (2 * var(--frame-mat)))`,
  } as CSSProperties;
};

function buildExhibitionRows(images: PortfolioImage[]) {
  const rows: ExhibitionItem[][] = [];
  let index = 0;

  while (index < images.length) {
    const current = images[index];
    const next = images[index + 1];
    const third = images[index + 2];

    if (isTall(current) && isTall(next) && isTall(third)) {
      rows.push([
        { photo: current, index },
        { photo: next, index: index + 1 },
        { photo: third, index: index + 2 },
      ]);
      index += 3;
      continue;
    }

    if (next) {
      rows.push([
        { photo: current, index },
        { photo: next, index: index + 1 },
      ]);

      index += 2;
      continue;
    }

    rows.push([{ photo: current, index }]);
    index += 1;
  }

  return rows;
}

export function CollectionGallery({ collection }: { collection: Collection }) {
  const scope = useRef<HTMLElement>(null);
  const loadingScreen = useRef<HTMLDivElement>(null);
  const [loadingPhase, setLoadingPhase] = useState<"loading" | "slow" | "ready">(
    collection.images.length > 0 ? "loading" : "ready",
  );
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [origin, setOrigin] = useState<LightboxOrigin | null>(null);
  const previewImage =
    collection.coverImages[0] ?? collection.images.find(
      (photo) =>
        photo.orientation === "portrait" || photo.orientation === "square",
    ) ?? collection.images[0];
  const previewIndex = previewImage
    ? collection.images.findIndex((photo) => photo.id === previewImage.id)
    : -1;
  const currentCollectionIndex = collections.findIndex(
    (item) => item.slug === collection.slug,
  );
  const nextCollection =
    collections[(currentCollectionIndex + 1) % collections.length];
  const location = volumeLocations[collection.slug] ??
    (collection.location !== collection.title ? collection.location : undefined);
  const exhibitionRows = collection.spreads?.length
    ? collection.spreads.map((ids) => ids.flatMap((id) => {
      const index = collection.images.findIndex((image) => image.id === id);
      return index < 0 ? [] : [{ photo: collection.images[index], index }];
    })).filter((row) => row.length > 0)
    : buildExhibitionRows(collection.images);
  const note = collection.note.startsWith("A field study from ") ? "" : collection.note;
  const experience = collection.experience ?? (note ? {
    title: `Notes from ${collection.title}`,
    subtitle: undefined,
    paragraphs: [note],
  } : undefined);
  const storyLead = collection.experience && !collection.experience.paragraphs.includes(note) ? note : "";

  useGSAP(() => {
    if (loadingPhase !== "ready" || document.documentElement.dataset.motion === "off") return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      scope.current?.querySelectorAll<HTMLElement>("[data-card-expand]").forEach(section => {
        const timeline = gsap.timeline({
          scrollTrigger: { trigger: section, start: "top 94%", end: "clamp(top 22%)", scrub: true },
        });
        // The surface grows around the layout, so text and images keep their width.
        timeline.fromTo(section, {
          "--card-inset": "11%", "--card-radius": "32px", "--card-overlap": "56px",
        }, {
          "--card-inset": "0%", "--card-radius": "0px", "--card-overlap": "0px",
          duration: 1, ease: "sine.inOut",
        });
        const heading = section.querySelector("[data-expand-heading]");
        if (heading) timeline.fromTo(heading,
          { y: 28, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.34, ease: "power2.out" },
          0.62,
        );
      });
    });
    return () => media.revert();
  }, { scope, dependencies: [loadingPhase], revertOnUpdate: true });

  useEffect(() => {
    const picture = scope.current?.querySelector<HTMLImageElement>(".collection-preview img");
    if (!picture) return;
    let active = true;
    const settle = async () => {
      if (picture.naturalWidth > 0) await picture.decode().catch(() => {});
      if (active) setLoadingPhase("ready");
    };
    picture.addEventListener("load", settle);
    picture.addEventListener("error", settle);
    // A cached cover may finish before hydration attaches these listeners.
    if (picture.complete) void settle();
    const timeout = window.setTimeout(() => setLoadingPhase((phase) =>
      phase === "loading" ? "slow" : phase,
    ), 12_000);
    return () => {
      active = false;
      window.clearTimeout(timeout);
      picture.removeEventListener("load", settle);
      picture.removeEventListener("error", settle);
    };
  }, [collection.slug]);

  useEffect(() => {
    const waiting = loadingPhase !== "ready";
    // Hydration can arrive after the CSS-only fallback has already revealed the book.
    if (waiting && loadingScreen.current && getComputedStyle(loadingScreen.current).visibility === "hidden") {
      setLoadingPhase("ready");
      return;
    }
    const header = document.querySelector<HTMLElement>(".site-header");
    const section = scope.current;
    if (section) section.inert = waiting;
    if (header) header.inert = waiting;
    document.body.classList.toggle("collection-is-loading", waiting);
    return () => {
      if (section) section.inert = false;
      if (header) header.inert = false;
      document.body.classList.remove("collection-is-loading");
    };
  }, [loadingPhase]);

  const openLightbox = (index: number, element: HTMLElement) => {
    // Safari does not focus buttons on pointer activation by default.
    element.focus({ preventScroll: true });
    const rect = element.getBoundingClientRect();
    setOrigin({
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    });
    setActiveIndex(index);
  };

  const closeLightbox = useCallback(() => setActiveIndex(null), []);
  const showPrevious = useCallback(() => {
    setActiveIndex((current) => {
      if (current === null) {
        return null;
      }

      return (current - 1 + collection.images.length) % collection.images.length;
    });
  }, [collection.images.length]);
  const showNext = useCallback(() => {
    setActiveIndex((current) => {
      if (current === null) {
        return null;
      }

      return (current + 1) % collection.images.length;
    });
  }, [collection.images.length]);

  const activePhoto =
    activeIndex === null ? null : collection.images[activeIndex];

  return (
    <>
      {loadingPhase !== "ready" && (
        <div ref={loadingScreen} className="collection-loading-screen" role="status" aria-live="polite">
          <ThinkingOrb state="searching" size={64} theme="light" aria-hidden="true" />
          <p className="collection-loading-label">
            {loadingPhase === "slow" ? "Photographs are taking longer than expected" : "Preparing photographs"}
          </p>
          {loadingPhase === "slow" && (
            <button type="button" className="collection-loading-continue" onClick={() => setLoadingPhase("ready")}>
              Continue to photobook
            </button>
          )}
        </div>
      )}
      <noscript><style>{".collection-loading-screen { display: none; }"}</style></noscript>
      <section ref={scope} className="photobook-journal">
        <article className="hero collection-opening" aria-labelledby={`title-${collection.slug}`}>
          <div className="wrap">
            <div className="collection-topline">
              <a href={`/#city-${collection.slug}`} className="collection-index editorial-link"><ArrowLeft size={16} aria-hidden="true" /> All photobooks</a>
              <p>Volume {String(currentCollectionIndex + 1).padStart(2, "0")} / {String(collections.length).padStart(2, "0")}</p>
            </div>
            <div className="collection-opening-spread">
              <div className="collection-opening-copy">
                <DestinationTitle id={`title-${collection.slug}`} title={collection.title} location={location} ready={loadingPhase === "ready"} />
                <div className="collection-actions btn-row">
                  <a className="btn btn--primary" href={`#gallery-${collection.slug}`}>See photographs <ArrowDown className="m-arrow" size={18} aria-hidden="true" /></a>
                  {experience && <a className="link" aria-label="Read the story" href={`#experience-${collection.slug}`}>Read the story</a>}
                </div>
              </div>
              {previewImage && <figure className="collection-preview" style={{ "--preview-ratio": photoRatio(previewImage) } as CSSProperties}>
                <div className="collection-preview-stage group">
                  <PortfolioPhoto photo={previewImage} sizes="(min-width: 1024px) 50vw, 90vw" className="collection-preview-photo" loading="eager" fetchPriority="high" />
                  <button type="button" className="photo-open" data-open-photo aria-label={`Open ${previewImage.alt} full screen`} onClick={event => openLightbox(previewIndex, event.currentTarget)} />
                </div>
              </figure>}
            </div>
          </div>
        </article>

        {experience && <section className="personal-story" data-card-expand aria-labelledby={`experience-${collection.slug}`}>
          <div className="wrap personal-story-spread">
            <header className="personal-story-heading" data-expand-heading>
              <p className="section-label">The experience</p>
              <h2 id={`experience-${collection.slug}`}>{experience.title}</h2>
              {experience.subtitle && <p>{experience.subtitle}</p>}
            </header>
            {storyLead && <p className="personal-story-lead">{storyLead}</p>}
            <div className="personal-story-columns">
              {experience.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            </div>
          </div>
        </section>}

        <section className="collection-gallery" data-card-expand aria-labelledby={`gallery-${collection.slug}`}>
          <div className="wrap">
            <header className="gallery-heading" data-expand-heading>
              <h2 id={`gallery-${collection.slug}`}>Gallery</h2>
              <p>{collection.images.length} photographs <span aria-hidden="true">·</span> Select a photograph to view full screen</p>
            </header>
            {collection.images.length === 0 && <p>This volume is being prepared.</p>}
            <div className="gallery-spreads">
              {exhibitionRows.map(row => <div key={row[0].photo.id} className="exhibition-row items-start" style={exhibitionRowStyle(row)}>
                {row.map(({ photo, index }) => <GalleryFrame key={photo.id} index={index} style={exhibitionItemStyle(photo)}>
                  <div className="exhibition-frame flex w-full cursor-zoom-in items-center justify-center border-0" data-moment={index === 0 ? "picture-develops" : undefined} data-moment-opts={index === 0 ? '{"look":"film"}' : undefined}>
                    <PortfolioPhoto photo={photo} sizes={row.length === 3 ? "(min-width: 768px) 34vw, 100vw" : row.length === 2 ? "(min-width: 768px) 60vw, 100vw" : "100vw"}
                      className="exhibition-photo h-auto max-h-[78svh] w-auto max-w-full select-none object-contain"
                      loading="lazy" fetchPriority="low" />
                    <button type="button" className="photo-open" data-open-photo aria-label={`Open ${photo.alt} full screen`} onClick={event => openLightbox(index, event.currentTarget)} />
                  </div>
                </GalleryFrame>)}
              </div>)}
            </div>
          </div>
        </section>
        <SiteFooter volume={{ slug: collection.slug, next: nextCollection }} />
      </section>

      {activePhoto && activeIndex !== null ? (
        <PhotoLightbox
          photo={activePhoto}
          current={activeIndex}
          total={collection.images.length}
          origin={origin}
          onClose={closeLightbox}
          onNext={showNext}
          onPrevious={showPrevious}
        />
      ) : null}
    </>
  );
}
