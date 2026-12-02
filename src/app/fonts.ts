import localFont from "next/font/local";

export const portfolioFont = localFont({
  src: "./fonts/schibsted-grotesk.woff2",
  weight: "400 900",
  variable: "--font-portfolio", display: "swap",
});
