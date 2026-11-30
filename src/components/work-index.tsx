"use client";

import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent, PointerEvent } from "react";
import { collections } from "@/data/collections";
import { bookPresentation } from "@/lib/photobook-presentation";
import { BookDetailDialog } from "@/components/book-detail-dialog";
import { PortfolioPhoto } from "@/components/portfolio-photo";
import "./hover-index.css";

const volumes = collections.map(collection => ({ collection, ...bookPresentation(collection) }));
const bounded = (index: number) => ((index % volumes.length) + volumes.length) % volumes.length;

export function WorkIndex() {
  const section = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [detail, setDetail] = useState<number | null>(null);
  const [shown, setShown] = useState<{ current: number; previous: number | null }>({ current: 0, previous: null });
  const selected = volumes[active];

  const reveal = useCallback((index: number) => {
    if (index === active) {
      setShown(previous => previous.current === index ? previous : { current: index, previous: previous.current });
    }
  }, [active]);

  useEffect(() => {
    const image = frame.current?.querySelector<HTMLImageElement>(`[data-preview-index="${active}"] img`);
    if (image && !image.complete) return;
    const update = requestAnimationFrame(() => reveal(active));
    return () => cancelAnimationFrame(update);
  }, [active, reveal]);

  const open = (index: number, trigger: HTMLElement) => {
    opener.current = trigger;
    setActive(index);
    setDetail(index);
    history.pushState(history.state, "", `#city-${collections[index].slug}`);
  };

  const close = useCallback(() => {
    setDetail(null);
    history.replaceState(history.state, "", "#work");
  }, []);

  useEffect(() => {
    const restore = () => {
      const index = collections.findIndex(item => `#city-${item.slug}` === location.hash);
      if (index < 0) { setDetail(null); return; }
      opener.current = links.current[index];
      setActive(index);
      setDetail(index);
      section.current?.scrollIntoView({ block: "start", behavior: "instant" });
      window.dispatchEvent(new CustomEvent("portfolio:navigate", { detail: { top: window.scrollY } }));
    };
    restore();
    window.addEventListener("popstate", restore);
    window.addEventListener("hashchange", restore);
    return () => { window.removeEventListener("popstate", restore); window.removeEventListener("hashchange", restore); };
  }, []);

  function moveLens(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === "touch" || !(event.target instanceof Element)) return;
    const hovered = event.target.closest("a");
    const rowIndex = links.current.indexOf(hovered);
    if (!hovered || rowIndex < 0) return;
    const row = hovered.getBoundingClientRect();
    const cursor = rowIndex + (event.clientY - row.top) / row.height - 0.5;
    links.current.forEach((link, index) => {
      const proximity = Math.max(0, 1 - Math.abs(index - cursor) / 2);
      link?.style.setProperty("--index-light", `${Math.pow(proximity, 2) * 100}%`);
    });
  }

  function onDestinationClick(event: MouseEvent<HTMLAnchorElement>, index: number) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    open(index, event.currentTarget);
  }

  return <section id="work" ref={section} className="photobook-library hover-index" aria-labelledby="photobooks-heading">
    <div className="wrap">
      <h2 id="photobooks-heading">Photobooks</h2>
      <div className="hover-index-layout">
        <nav className="hover-index-list" aria-label="Destination contents" onPointerMove={moveLens} onPointerLeave={() => {
          links.current.forEach(link => link?.style.removeProperty("--index-light"));
        }} onKeyDown={event => {
          if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
          event.preventDefault();
          const from = links.current.indexOf(document.activeElement as HTMLAnchorElement);
          const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
          const next = event.key === "Home" ? 0 : event.key === "End" ? volumes.length - 1 : bounded((from >= 0 ? from : active) + step);
          links.current[next]?.focus();
        }}>
          {volumes.map(({collection}, index) => <Link
            key={collection.slug}
            id={`city-${collection.slug}`}
            ref={element => { links.current[index] = element; }}
            href={`/series/${collection.slug}`}
            aria-current={active === index ? "location" : undefined}
            onPointerEnter={event => { if (event.pointerType !== "touch") setActive(index); }}
            onFocus={() => setActive(index)}
            onClick={event => onDestinationClick(event, index)}
          >{collection.title}<ArrowUpRight size={19} aria-hidden="true" /></Link>)}
        </nav>
        <div className="hover-index-preview">
          <div className="hover-index-frame" ref={frame} data-wipe={shown.previous !== null && shown.current < shown.previous ? "up" : "down"}>
            {volumes.map(({collection, cover}, index) => {
              const current = shown.current === index;
              return <div key={collection.slug} className="hover-index-photo" data-preview-index={index} data-destination={collection.slug}
                data-current={current || undefined} data-previous={shown.previous === index || undefined}
                data-wipe={current && shown.previous !== null || undefined} inert={!current}>
                {cover
                  ? <PortfolioPhoto photo={cover} sizes="(min-width: 1440px) 680px, (min-width: 768px) 52vw, 92vw"
                      onLoad={() => reveal(index)} onError={() => reveal(index)} />
                  : <p>Photographs in preparation</p>}
              </div>;
            })}
          </div>
          <div className="photobook-selection">
            <div className="photobook-selection-copy">
              <h3>{selected.collection.title}</h3>
              <p>{selected.count}</p>
            </div>
            <div className="hover-index-actions">
              <button type="button" className="hover-index-open" aria-label={`Preview ${selected.collection.title} photobook`} onClick={event => open(active, event.currentTarget)}>
                Preview photobook <ArrowUpRight size={16} aria-hidden="true" />
              </button>
              <div className="hover-index-step" role="group" aria-label="Browse photobooks">
                <button type="button" aria-label="Previous photobook" onClick={() => setActive(index => bounded(index - 1))}><ArrowLeft size={17} aria-hidden="true" /></button>
                <button type="button" aria-label="Next photobook" onClick={() => setActive(index => bounded(index + 1))}><ArrowRight size={17} aria-hidden="true" /></button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    {detail !== null && <BookDetailDialog key={collections[detail].slug} collection={collections[detail]} opener={opener} onClose={close} />}
  </section>;
}
