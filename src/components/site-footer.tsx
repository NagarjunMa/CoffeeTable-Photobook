import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function SiteFooter({ volume }: {
  volume?: { slug: string; next?: { slug: string; title: string } };
} = {}) {
  const booksHref = volume ? `/#city-${volume.slug}` : "/#work";
  return <footer
    id="portfolio-footer"
    className={volume ? "portfolio-footer collection-end" : "portfolio-footer"}
    role="contentinfo"
    data-card-expand={volume ? "" : undefined}
  >
    <div className="wrap portfolio-footer-layout">
      <div className="portfolio-footer-top">
        <nav className="portfolio-footer-links" aria-label="Footer navigation">
          <Link href="/#main-content">Home</Link>
          {/* Native hash navigation restores the selected volume. */}
          <a href={booksHref}>Photobooks</a>
          <Link href="/about">About</Link>
          <a href="mailto:nagarjunmallesh@gmail.com">Contact <ArrowUpRight size={14} aria-hidden="true" /></a>
        </nav>
        {volume?.next && <Link href={`/series/${volume.next.slug}`} className="portfolio-footer-next">
          <span><span>Next photobook</span>{volume.next.title}</span>
          <ArrowUpRight size={20} aria-hidden="true" />
        </Link>}
      </div>
      <h2 className="portfolio-footer-name" data-expand-heading>Nagarjun Mallesh</h2>
    </div>
  </footer>;
}
