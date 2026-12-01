"use client";

import { ThinkingOrb } from "thinking-orbs";
import { PortfolioPhoto } from "@/components/portfolio-photo";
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

const photoRatio = (photo: PortfolioImage) => photo.width / photo.height;

function galleryOrder(collection: Collection) {
  if (!collection.spreads?.length) return collection.images;
  const photos = new Map(collection.images.map(photo => [photo.id, photo]));
  const orderedIds = new Set([...collection.spreads.flat(), ...photos.keys()]);
  return [...orderedIds].flatMap(id => {
    const photo = photos.get(id);
    return photo ? [photo] : [];
  });
}

export function CollectionGallery({ collection }: { collection: Collection }) {
  const scope = useRef<HTMLElement>(null);
  const loadingScreen = useRef<HTMLDivElement>(null);
  const [loadingPhase, setLoadingPhase] = useState<"loading" | "slow" | "ready">(
    collection.images.length > 0 ? "loading" : "ready",
  );
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [origin, setOrigin] = useState<LightboxOrigin | null>(null);
  const galleryPhotos = galleryOrder(collection);
  const previewImage =
    collection.coverImages[0] ?? collection.images.find(
      (photo) =>
        photo.orientation === "portrait" || photo.orientation === "square",
    ) ?? collection.images[0];
  const previewIndex = previewImage
    ? galleryPhotos.findIndex((photo) => photo.id === previewImage.id)
    : -1;
  const currentCollectionIndex = collections.findIndex(
    (item) => item.slug === collection.slug,
  );
  const nextCollection =
    collections[(currentCollectionIndex + 1) % collections.length];
  const location = volumeLocations[collection.slug] ??
    (collection.location !== collection.title ? collection.location : undefined);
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

      return (current - 1 + galleryPhotos.length) % galleryPhotos.length;
    });
  }, [galleryPhotos.length]);
  const showNext = useCallback(() => {
    setActiveIndex((current) => {
      if (current === null) {
        return null;
      }

      return (current + 1) % galleryPhotos.length;
    });
  }, [galleryPhotos.length]);

  const activePhoto =
    activeIndex === null ? null : galleryPhotos[activeIndex];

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

        <section className="collection-gallery" aria-labelledby={`gallery-${collection.slug}`}>
          <div className="wrap">
            <header className="gallery-heading">
              <h2 id={`gallery-${collection.slug}`}>Gallery</h2>
              <p>{collection.images.length} photographs <span aria-hidden="true">·</span> Select a photograph to view full screen</p>
            </header>
            {collection.images.length === 0 && <p>This volume is being prepared.</p>}
            <div className="photobook-grid">
              {galleryPhotos.map((photo, index) => (
                <figure key={photo.id} className="exhibition-frame exhibition-item">
                  <PortfolioPhoto photo={photo}
                    sizes="(min-width: 1440px) 320px, (min-width: 1100px) 25vw, (min-width: 768px) 33vw, 50vw"
                    className="exhibition-photo" />
                  <button type="button" className="photo-open" data-open-photo
                    aria-label={`Open ${photo.alt} full screen`}
                    onClick={event => openLightbox(index, event.currentTarget)} />
                </figure>
              ))}
            </div>
          </div>
        </section>
        <SiteFooter volume={{ slug: collection.slug, next: nextCollection }} />
      </section>

      {activePhoto && activeIndex !== null ? (
        <PhotoLightbox
          photo={activePhoto}
          current={activeIndex}
          total={galleryPhotos.length}
          origin={origin}
          onClose={closeLightbox}
          onNext={showNext}
          onPrevious={showPrevious}
        />
      ) : null}
    </>
  );
}
