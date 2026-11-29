"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import styles from "./floating-navbar.module.css";

export function SiteHeader({ floating = false }: { floating?: boolean }) {
  const pathname = usePathname();
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = header.current;
    if (!floating || !element) return;

    // Annnimate's two scroll thresholds keep the bar steady near the fold.
    const update = () => {
      const threshold = element.hasAttribute("data-docked") ? 56 : 80;
      element.toggleAttribute("data-docked", window.scrollY >= threshold);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("pageshow", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("pageshow", update);
      element.removeAttribute("data-docked");
    };
  }, [floating]);

  return <header ref={header} className={floating ? `site-header ${styles.floating}` : "site-header nav"}>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <nav className={floating ? styles.bar : "wrap portfolio-nav"} aria-label="Main navigation">
      <Link href="/" aria-label="Nagarjun Mallesh home" className={floating ? styles.brand : "portfolio-wordmark"}>
        <span className="portfolio-logo" aria-hidden="true">
          <span className="portfolio-logo-wordmark" />
          <span className="portfolio-logo-mark" />
        </span>
      </Link>
      <div className={floating ? styles.links : "portfolio-nav-links"}>
        {/* Full navigation preserves the existing book deep-link behavior. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/#work" className="editorial-link">Photobooks</a>
        <Link href="/about" aria-current={pathname === "/about" ? "page" : undefined} className="editorial-link">About</Link>
      </div>
      <Link href="mailto:nagarjunmallesh@gmail.com" className={floating ? styles.contact : "editorial-link"}>Contact</Link>
    </nav>
  </header>;
}
