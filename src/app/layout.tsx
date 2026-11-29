/* eslint-disable @next/next/no-css-tags -- Serve the unmodified Taste styles as plain public assets. */
import type { Metadata } from "next";
import { preconnect } from "react-dom";
import { portfolioFont } from "./fonts";
import "./globals.css";
import { DesignMotion } from "@/components/design-motion";
import { GooeyPreloader } from "@/components/gooey-preloader";

// Start before first paint and keep the page usable even if hydration fails.
const startPortfolioIntro = `(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try {
    const key = "portfolio-intro-seen";
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    return;
  }
  document.documentElement.classList.add("portfolio-intro-active");
  setTimeout(() => {
    document.documentElement.classList.remove("portfolio-intro-active");
    document.getElementById("portfolio-content")?.removeAttribute("inert");
  }, 6000);
})();`;

export const metadata: Metadata = {
  title: { default: "Nagarjun Mallesh | Travel & Wildlife Photography", template: "%s | Nagarjun Mallesh" },
  description:
    "Travel and wildlife photographs by Nagarjun Mallesh. Explore individual collections of places, people, and moments held in still images.",
  other: { "page-type": "service", "site-kind": "other" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  preconnect("https://imagedelivery.net");
  return (
    <html
      lang="en"
      className={portfolioFont.variable}
      data-type="service" data-radius="soft" data-buttons="solid"
      suppressHydrationWarning
    >
      <head>
        <link rel="stylesheet" href="/assets/system.css" />
        <link rel="stylesheet" href="/assets/layout/layout.css" />
        <link rel="stylesheet" href="/assets/motion/motion.css" />
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700)" }} />
        <script dangerouslySetInnerHTML={{ __html: startPortfolioIntro }} />
      </head>
      <body suppressHydrationWarning>
        <DesignMotion />
        <GooeyPreloader />
        <div id="portfolio-content">{children}</div>
      </body>
    </html>
  );
}
