import Link from "next/link";
import { buttonClasses } from "@/components/button";
import { instagram, site } from "@/content/site";
import { footerNav } from "./nav-items";
import { OutLink } from "./out-link";
import s from "./shell.module.css";
import { TextLink } from "./text-link";

/** Blue from edge to edge, where the ribbon ends up. */
export function SiteFooter() {
  return (
    <footer className={s.footer}>
      <div>
        <h2 className="font-display text-h2">Questions? Just DM us</h2>
        <div className={s.actions}>
          <OutLink href={instagram} className={buttonClasses({ variant: "dark" })}>
            Message us on Instagram
          </OutLink>
          <TextLink href="/parents">Parents, start here</TextLink>
        </div>
      </div>
      <nav aria-label="All pages" className={s.pages}>
        {footerNav.map((item) => (
          <Link key={item.href} href={item.href}>
            {item.label}
          </Link>
        ))}
        <OutLink href={site.church.href}>{site.church.name}</OutLink>
      </nav>
    </footer>
  );
}
