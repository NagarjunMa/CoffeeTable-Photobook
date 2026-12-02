"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef } from "react";
import { PortfolioPhoto } from "@/components/portfolio-photo";
import type { PortfolioImage } from "@/data/types";

gsap.registerPlugin(useGSAP);

export function AboutPhotograph({ photo }: { photo: PortfolioImage }) {
  const frame = useRef<HTMLElement>(null);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const image = frame.current?.querySelector("img");
      if (!image || document.documentElement.dataset.motion === "off") return;

      // Keep the entrance visible if the first-visit preloader is still on screen.
      const reveal = gsap.from(image, {
        scale: 1.045, duration: 0.85, ease: "power3.out", paused: true, clearProps: "transform",
      });
      const play = () => {
        if (document.documentElement.classList.contains("portfolio-intro-active")) return;
        reveal.play();
        observer.disconnect();
      };
      const observer = new MutationObserver(play);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      play();
      return () => observer.disconnect();
    });
    return () => media.revert();
  }, { scope: frame });

  return (
    <figure ref={frame} className="about-photo" data-enter-media>
      <div>
        <PortfolioPhoto photo={photo} loading="eager" fetchPriority="high" sizes="(max-width: 767px) 90vw, 48vw" />
      </div>
    </figure>
  );
}
