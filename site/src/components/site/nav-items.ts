import type { NavTarget } from "@/lib/nav";

export type NavItem = NavTarget & { label: string };

/** The top nav. Home is the logo. */
export const mainNav: NavItem[] = [
  { href: "/visit", label: "Visit" },
  { href: "/this-week", label: "Events", also: ["/events"] },
  { href: "/about", label: "About", also: ["/what-we-believe"] },
  { href: "/parents", label: "Parents" },
];

/** The phone menu, which has room for a little more. */
export const menuNav: NavItem[] = [
  { href: "/", label: "Home" },
  ...mainNav,
  { href: "/connect", label: "Get involved" },
  { href: "/contact", label: "Contact" },
];

/** Every page, at the bottom of each one. Give stays quiet, down here only. */
export const footerNav: NavItem[] = [
  ...mainNav,
  { href: "/connect", label: "Get involved" },
  { href: "/contact", label: "Contact" },
  { href: "/give", label: "Give" },
  { href: "/privacy", label: "Privacy" },
];
