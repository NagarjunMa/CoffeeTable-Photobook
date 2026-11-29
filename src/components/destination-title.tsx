"use client";

import { useLayoutEffect, useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

gsap.registerPlugin(useGSAP);

const drum = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

export function DestinationTitle({ id, title, location, ready }: { id: string; title: string; location?: string; ready: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const element = heading.current;
    if (!element) return;
    const words = Array.from(element.querySelectorAll<HTMLElement>(".split-flap-word"));
    let cancelled = false;
    const fit = () => {
      if (cancelled) return;
      element.style.removeProperty("font-size");
      const size = parseFloat(getComputedStyle(element).fontSize);
      const longest = Math.max(...words.map((word) => {
        const tiles = Array.from(word.children);
        const gap = parseFloat(getComputedStyle(word).columnGap);
        return tiles.reduce((width, tile) => width + tile.getBoundingClientRect().width, gap * (tiles.length - 1));
      }));
      if (longest > element.clientWidth) element.style.fontSize = `${size * element.clientWidth / longest * 0.99}px`;
    };
    let fittedWidth = -1;
    const observer = new ResizeObserver(([entry]) => {
      // Fitting changes the heading's height; only a new width needs another fit.
      if (entry.contentRect.width === fittedWidth) return;
      fittedWidth = entry.contentRect.width;
      fit();
    });
    observer.observe(element.parentElement ?? element);
    document.fonts.ready.then(fit);
    fit();
    return () => { cancelled = true; observer.disconnect(); };
  }, [title]);

  useGSAP(() => {
    const board = heading.current;
    if (!ready || !board || document.documentElement.dataset.motion === "off") return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const root = document.documentElement;
      const timeline = gsap.timeline({ paused: true });
      const tiles = board.querySelectorAll<HTMLElement>(".split-flap-tile[data-letter]");
      tiles.forEach((tile, index) => {
        const top = tile.querySelector(".split-flap-top");
        const bottom = tile.querySelector(".split-flap-bottom");
        const falling = tile.querySelector(".split-flap-fall");
        const landing = tile.querySelector(".split-flap-land");
        const glyph = tile.dataset.letter ?? "";
        const steps = [drum[(index * 7 + 5) % drum.length], drum[(index * 11 + 13) % drum.length], glyph];
        gsap.set([top, bottom], { attr: { "data-glyph": "" } });
        let at = index * 0.026;
        let previous = "";
        // The outgoing top half falls to the seam, then the incoming bottom half lands.
        steps.forEach((next, step) => {
          const period = [0.12, 0.17, 0.34][step];
          const middle = at + period * 0.44;
          timeline.set(top, { attr: { "data-glyph": next } }, at)
            .set(falling, { attr: { "data-glyph": previous }, rotateX: 0, visibility: "visible" }, at)
            .set(landing, { attr: { "data-glyph": next }, rotateX: 90, visibility: "visible" }, at)
            .to(falling, { rotateX: -90, duration: period * 0.44, ease: "power2.in" }, at)
            .set(falling, { visibility: "hidden" }, middle)
            .to(landing, { rotateX: 0, duration: period * 0.56, ease: step === 2 ? "back.out(1.35)" : "power2.out" }, middle)
            .set(bottom, { attr: { "data-glyph": next } }, at + period)
            .set(landing, { visibility: "hidden" }, at + period);
          at += period;
          previous = next;
        });
      });

      const observer = new MutationObserver(playWhenVisible);
      function playWhenVisible() {
        if (root.classList.contains("portfolio-intro-active")) return;
        observer.disconnect();
        timeline.play();
      }
      observer.observe(root, { attributes: true, attributeFilter: ["class"] });
      playWhenVisible();
      return () => observer.disconnect();
    });
    return () => media.revert();
  }, { scope: heading, dependencies: [ready, title], revertOnUpdate: true });

  return (
    <div className="destination-board">
      <h1 id={id} ref={heading} className="font-display destination-title"><SplitFlapText text={title} /></h1>
      {location && <p className="destination-location">{location}</p>}
    </div>
  );
}

function SplitFlapText({ text }: { text: string }) {
  const words = text.split(/\s+/);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span className="split-flap-track" aria-hidden="true">
        {words.map((word, wordIndex) => (
          <span key={wordIndex} className="split-flap-word">
            {Array.from(word, (letter, index) => <SplitFlapTile key={index} letter={letter} />)}
            {wordIndex < words.length - 1 && <SplitFlapTile />}
          </span>
        ))}
      </span>
    </>
  );
}

function SplitFlapTile({ letter }: { letter?: string }) {
  return (
    <span className="split-flap-tile" data-letter={letter}>
      <span className="split-flap-half split-flap-top" data-glyph={letter} />
      <span className="split-flap-half split-flap-bottom" data-glyph={letter} />
      {letter && <>
        <span className="split-flap-half split-flap-fall" />
        <span className="split-flap-half split-flap-land" />
      </>}
    </span>
  );
}
