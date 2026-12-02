import { AboutStory } from "@/components/about-story";
import { Hero } from "@/components/hero";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WorkIndex } from "@/components/work-index";

export default function Home() {
  return (
    <>
      <SiteHeader floating />
      <main id="main-content" tabIndex={-1} className="page-shell">
        <Hero />
        <WorkIndex />
        <AboutStory />
      </main>
      <SiteFooter />
    </>
  );
}
