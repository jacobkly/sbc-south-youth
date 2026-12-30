"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { instagram, site } from "@/content/site";
import { type HeaderScroll, nextHeaderScroll } from "@/lib/header-bar";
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

/**
 * Sits over the top of every page, slides away going down, and comes back going up.
 * Phones get one Menu button that opens the whole list.
 */
export function SiteHeader() {
  const header = useRef<HTMLElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const current = (href: string, also?: readonly string[]) => (isActive(pathname, { href, also }) ? "page" : undefined);

  // A link that goes somewhere else on the site closes the menu once the page is there.
  useEffect(() => menu.current?.close(), [pathname]);

  // Set on the element, not in state, so scrolling never renders anything.
  useEffect(() => {
    let last: HeaderScroll = { bar: "top", y: 0 };
    const update = () => {
      last = nextHeaderScroll(last, window.scrollY, document.documentElement.scrollHeight - window.innerHeight);
      if (header.current) header.current.dataset.bar = last.bar;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  // Tabbing back up to the links brings them into view.
  const showForFocus = () => {
    if (header.current?.dataset.bar === "hidden") header.current.dataset.bar = "shown";
  };

  return (
    <header ref={header} className={s.header} onFocus={showForFocus}>
      <div className={s.bar}>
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
      </div>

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
