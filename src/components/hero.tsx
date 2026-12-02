import { ArrowDownRight } from "lucide-react";

export function Hero() {
  return <section className="hero portfolio-hero" aria-labelledby="portfolio-title">
    <div className="wrap portfolio-hero-layout">
      <h1 id="portfolio-title">
        <span className="portfolio-hero-name portfolio-hero-line"><span>I am Nagarjun Mallesh,</span></span>{" "}
        <span className="portfolio-hero-role portfolio-hero-line"><span>Travel Photographer</span></span>{" "}
        <span className="portfolio-hero-film portfolio-hero-line"><span>and aspiring cinematographer</span></span>
      </h1>
      <p className="portfolio-hero-subtext">I’m a Bangalore-based photographer passionate about capturing moments. What began as a hobby has grown into a pursuit of excellence.</p>
      <a className="editorial-link portfolio-hero-action" href="#work">
        See photobooks <ArrowDownRight className="m-arrow" size={18} aria-hidden="true" />
      </a>
    </div>
  </section>;
}
