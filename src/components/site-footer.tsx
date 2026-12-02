"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useRef } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const photographerName = "Nagarjun Mallesh";

export function SiteFooter({ volume }: {
  volume?: { slug: string; next?: { slug: string; title: string } };
} = {}) {
  const footer = useRef<HTMLElement>(null);
  const layout = useRef<HTMLDivElement>(null);
  const wordmark = useRef<HTMLSpanElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const booksHref = volume ? `/#city-${volume.slug}` : "/#work";

  useGSAP(() => {
    const root = footer.current;
    const content = layout.current;
    const name = wordmark.current;
    const light = glow.current;
    if (!root || !content || !name || !light) return;

    let active = true;
    function fitWordmark() {
      if (!active || !content || !name) return;
      const width = name.getBoundingClientRect().width;
      if (width === 0) return;
      const size = parseFloat(getComputedStyle(name).fontSize);
      const availableWidth = content.clientWidth * 0.99;
      name.style.fontSize = `${size * availableWidth / width}px`;
    }
    let fittedWidth = -1;
    const resize = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width === fittedWidth) return;
      fittedWidth = entry.contentRect.width;
      fitWordmark();
    });
    resize.observe(content);
    void document.fonts.ready.then(fitWordmark);
    fitWordmark();

    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      if (document.documentElement.dataset.motion === "off") return;

      const letters = name.querySelectorAll(".portfolio-footer-letter");
      const reveal = gsap.timeline({
        scrollTrigger: { trigger: root, start: "top 88%", once: true },
      });
      reveal.from(letters, { yPercent: 110, duration: 1.4, ease: "expo.out", stagger: { amount: 0.22 } })
        .from(light, { opacity: 0, duration: 1.4, ease: "sine.out" }, 0);
      gsap.fromTo(light, { "--footer-glow-center": "139%" }, {
        "--footer-glow-center": "127%",
        ease: "none",
        scrollTrigger: { trigger: root, start: "top bottom", end: "bottom bottom", scrub: 0.45 },
      });

      const revealOnFocus = () => { reveal.progress(1); };
      root.addEventListener("focusin", revealOnFocus);
      return () => root.removeEventListener("focusin", revealOnFocus);
    });

    return () => {
      active = false;
      resize.disconnect();
      media.revert();
    };
  }, { scope: footer });

  return <footer
    ref={footer}
    id="portfolio-footer"
    className="portfolio-footer"
    role="contentinfo"
  >
    <div ref={glow} className="portfolio-footer-glow" aria-hidden="true" />
    <div ref={layout} className="wrap portfolio-footer-layout">
      <div className="portfolio-footer-top">
        <nav className="portfolio-footer-links" aria-label="Footer navigation">
          <Link href="/#main-content">Home</Link>
          {/* Native hash navigation restores the selected volume. */}
          <a href={booksHref}>Photobooks</a>
          <Link href="/#photography-story">About</Link>
          <a href="mailto:nagarjunmallesh@gmail.com">Contact <ArrowUpRight size={14} aria-hidden="true" /></a>
        </nav>
        {volume?.next && <Link href={`/series/${volume.next.slug}`} className="portfolio-footer-next">
          {volume.next.title}
          <ArrowUpRight size={20} aria-hidden="true" />
        </Link>}
      </div>
      <h2 className="portfolio-footer-name" aria-label={photographerName}>
        <span ref={wordmark} className="portfolio-footer-wordmark" aria-hidden="true">
          {Array.from(photographerName, (letter, index) => letter === " " ? " " : (
            <span key={index} className="portfolio-footer-letter">{letter}</span>
          ))}
        </span>
      </h2>
    </div>
  </footer>;
}
