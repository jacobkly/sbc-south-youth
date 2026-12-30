"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { instagram, site } from "@/content/site";
import { isActive } from "@/lib/nav";
import { LogoMark } from "./logo";
import { mainNav, menuNav } from "./nav-items";
import { OutLink } from "./out-link";
import s from "./shell.module.css";

function Logo() {
  return (
    <Link href="/" className={s.logo}>
      <LogoMark /> {site.name}
      <span className="sr-only">, home</span>
    </Link>
  );
}

/** Sits over the top of every page. Phones get one Menu button that opens the whole list. */
export function SiteHeader() {
  const menu = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const current = (href: string, also?: readonly string[]) => (isActive(pathname, { href, also }) ? "page" : undefined);

  // A link that goes somewhere else on the site closes the menu once the page is there.
  useEffect(() => menu.current?.close(), [pathname]);

  return (
    <header className={s.header}>
      <Logo />
      <nav aria-label="Main" className={s.nav}>
        {mainNav.map((item) => (
          <Link key={item.href} href={item.href} aria-current={current(item.href, item.also)}>
            {item.label}
          </Link>
        ))}
        <OutLink href={instagram}>Instagram</OutLink>
      </nav>
      <button type="button" className={s.menuButton} aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
        Menu
      </button>

      <dialog ref={menu} aria-label="Menu" className={s.menu}>
        <div className={s.menuTop}>
          <Logo />
          <button type="button" className={s.menuButton} onClick={() => menu.current?.close()}>
            Close
          </button>
        </div>
        {/* Also closes on a tap on the page you're already on. */}
        <nav aria-label="Menu" className={s.menuLinks} onClick={() => menu.current?.close()}>
          {menuNav.map((item) => (
            <Link key={item.href} href={item.href} aria-current={current(item.href, item.also)}>
              {item.label}
            </Link>
          ))}
          <OutLink href={instagram}>Instagram</OutLink>
        </nav>
      </dialog>
    </header>
  );
}
