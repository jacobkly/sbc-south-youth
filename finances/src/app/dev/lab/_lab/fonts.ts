import { Bricolage_Grotesque, Figtree, Gabarito, Geist_Mono, Instrument_Sans } from "next/font/google";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], axes: ["opsz"], variable: "--font-bricolage" });
const gabarito = Gabarito({ subsets: ["latin"], variable: "--font-gabarito" });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });

/** Every lab font, so switching styles never waits on one. A picked style loads two at most. */
export const LAB_FONTS = [bricolage, gabarito, figtree, geistMono, instrument].map((font) => font.variable).join(" ");
