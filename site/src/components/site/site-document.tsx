import type { Viewport } from "next";
import { Onest, Unbounded } from "next/font/google";
import "@/app/globals.css";

const display = Unbounded({ variable: "--font-unbounded", subsets: ["latin"] });
const text = Onest({ variable: "--font-onest", subsets: ["latin"] });

export const siteViewport: Viewport = {
  // Lets the page run under the iPhone notch and home indicator; the page pads with safe-area insets.
  viewportFit: "cover",
  themeColor: "#0b0b0f",
  colorScheme: "dark",
};

/**
 * The public site's `<html>` and `<body>`, for its root layout, the
 * portal's draft preview, and the 404 for unknown URLs.
 */
export function SiteDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      <body className="bg-bg font-sans text-fg antialiased">{children}</body>
    </html>
  );
}
