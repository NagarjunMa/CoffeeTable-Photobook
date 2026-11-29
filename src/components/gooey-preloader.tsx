"use client";

import { useId, useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import "./gooey-preloader.css";

gsap.registerPlugin(useGSAP, CustomEase);

// Blob proportions, counter beats, and easing from the Annnimate starter pack.
const blobs = [
  { size: 0.34, distance: 2.1, jitter: 0.2 },
  { size: 0.26, distance: 1.7, jitter: -0.15 },
  { size: 0.4, distance: 2.4, jitter: 0.1 },
  { size: 0.22, distance: 1.9, jitter: -0.25 },
  { size: 0.3, distance: 2.25, jitter: 0.05 },
];
const beats = [
  { at: 0, digits: [0, 0, 0] },
  { at: 0.24, digits: [0, 2, 5] },
  { at: 0.89, digits: [0, 5, 10] },
  { at: 1.54, digits: [0, 7, 5] },
  { at: 2.19, digits: [1, 10, 10] },
];
const strips = [["", "1"], Array.from("01234567890"), Array.from("01234567890")];

function blobPosition(index: number, progress: number) {
  const blob = blobs[index];
  const angle = (index / blobs.length) * Math.PI * 2 + blob.jitter - Math.PI / 2
    + (index % 2 ? -1 : 1) * progress * 1.1;
  const merge = Math.min(progress / 0.8, 1);
  const distance = blob.distance * 120 * (1 - merge * merge * (3 - 2 * merge));
  const y = Math.sin(angle);
  return {
    cx: 330 + Math.cos(angle) * distance,
    cy: 330 + y * distance * (y > 0 ? 0.45 : 1),
  };
}

export function GooeyPreloader() {
  const overlay = useRef<HTMLDivElement>(null);
  const filterId = useId();

  useGSAP(() => {
    const root = document.documentElement;
    const element = overlay.current;
    const content = document.getElementById("portfolio-content");
    if (!element || !content || !root.classList.contains("portfolio-intro-active")) return;
    const page = content;

    const scene = element.querySelector(".portfolio-intro-scene");
    const counter = element.querySelector(".portfolio-intro-counter");
    const digits = element.querySelectorAll<HTMLElement>(".portfolio-intro-strip");
    const circles = element.querySelectorAll<SVGCircleElement>(".portfolio-intro-blob");
    const easeInOut = CustomEase.create("portfolio-intro-in-out", "M0,0 C0.7,0 0.16,1 1,1");
    const easeOut = CustomEase.create("portfolio-intro-out", "M0,0 C0.3,0.9 0.1,1 1,1");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let waitTimer: number | undefined;
    let finished = false;

    const timeline = gsap.timeline({ paused: true, onComplete: finish });
    function finish() {
      finished = true;
      window.clearTimeout(waitTimer);
      timeline.kill();
      page.inert = false;
      root.classList.remove("portfolio-intro-active");
      window.removeEventListener("keydown", skip);
      motion.removeEventListener("change", finish);
    }
    function skip(event: KeyboardEvent) {
      if (event.key === "Escape") finish();
    }

    content.inert = true;
    motion.addEventListener("change", finish);
    window.addEventListener("keydown", skip);

    const flow = { progress: 0 };
    timeline.to(flow, {
      progress: 1, duration: 2.74, ease: "none",
      onUpdate: () => {
        circles.forEach((circle, i) => {
          const { cx, cy } = blobPosition(i, flow.progress);
          circle.setAttribute("cx", String(cx));
          circle.setAttribute("cy", String(cy));
        });
      },
    }, 0);
    timeline.to(".portfolio-intro-disc", { attr: { r: 60 }, duration: 2.74, ease: "none" }, 0);
    timeline.to(".portfolio-intro-blur", { attr: { stdDeviation: 14 }, duration: 1.24, ease: "none" }, 0.68);
    timeline.to(".portfolio-intro-mark", { opacity: 1, duration: 0.55, ease: easeOut }, 2.19);

    beats.slice(1).forEach((beat, i) => {
      timeline.fromTo(digits, { y: (digit: number) => `-${beats[i].digits[digit] % 10}em` }, {
        y: (digit: number) => `-${beat.digits[digit]}em`,
        immediateRender: false, duration: 0.55, ease: easeInOut,
      }, beat.at);
      timeline.to(counter, { "--intro-travel": (i + 1) / 4, duration: 0.55, ease: easeInOut }, beat.at);
    });

    const hero = content.querySelector<HTMLImageElement>(".portfolio-hero-photo img");
    if (hero) {
      let decoded = false;
      const ready = hero.decode().catch(() => {}).then(() => { decoded = true; });
      timeline.addPause(2.19, () => {
        if (decoded) {
          timeline.play();
          return;
        }
        const resume = () => {
          window.clearTimeout(waitTimer);
          if (!finished) timeline.play();
        };
        waitTimer = window.setTimeout(resume, 900);
        void ready.then(resume);
      });
    }

    timeline.addLabel("reveal", 2.74);
    timeline.to(scene, { "--intro-mask-alpha": 0, duration: 0.4, ease: easeOut }, "reveal");
    timeline.to(scene, { "--intro-reveal": 1, duration: 1.1, ease: easeInOut }, "reveal+=0.2");
    timeline.to(".portfolio-intro-blur", { attr: { stdDeviation: 0 }, duration: 0.5, ease: easeOut }, "reveal");
    timeline.to(digits, { yPercent: -100, duration: 0.6, ease: easeInOut }, "reveal");
    timeline.play();

    return finish;
  }, { scope: overlay });

  return (
    <div ref={overlay} className="portfolio-intro" role="status" aria-label="Opening the portfolio">
      <div className="portfolio-intro-scene" aria-hidden="true">
        <svg className="portfolio-intro-goo" viewBox="0 0 660 660" focusable="false">
          <defs>
            <filter id={filterId} x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
              <feGaussianBlur className="portfolio-intro-blur" in="SourceGraphic" stdDeviation="0" />
              <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" />
            </filter>
          </defs>
          <g filter={`url(#${filterId})`}>
            <circle className="portfolio-intro-disc" cx="330" cy="330" r="27" />
            {blobs.map((blob, i) => (
              <circle key={i} className="portfolio-intro-blob" {...blobPosition(i, 0)} r={blob.size * 60} />
            ))}
          </g>
        </svg>
        <span className="portfolio-intro-mark portfolio-logo-mark" />
      </div>
      <div className="portfolio-intro-counter" aria-hidden="true">
        {strips.map((strip, i) => (
          <span key={i} className="portfolio-intro-digit">
            <span className="portfolio-intro-strip">
              {strip.map((digit, j) => <span key={j}>{digit}</span>)}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
