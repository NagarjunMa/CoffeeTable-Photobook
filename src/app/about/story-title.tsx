"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function AboutStoryTitle() {
  const heading = useRef<HTMLHeadingElement>(null);

  useGSAP(() => {
    const title = heading.current;
    if (!title || document.documentElement.dataset.motion === "off") return;

    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(title.querySelectorAll(".about-story-title-word"), {
        yPercent: 110,
        opacity: 0.25,
        duration: 0.9,
        stagger: 0.09,
        ease: "power4.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: title, start: "top 90%", once: true },
      });
    });
    return () => media.revert();
  }, { scope: heading });

  return (
    <h2 id="about-story-title" ref={heading}>
      {["My", "Photography", "Story"].map((word, index) => (
        <span key={word}>
          {index > 0 && " "}
          <span className="about-story-title-mask">
            <span className="about-story-title-word">{word}</span>
          </span>
        </span>
      ))}
    </h2>
  );
}
