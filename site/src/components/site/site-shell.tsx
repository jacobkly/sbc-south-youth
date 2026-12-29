import type { ReactNode } from "react";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import s from "./shell.module.css";

/** The frame around every public page: skip link, header, and footer. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <PageFrame>
      <a href="#main" className={s.skip}>
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {children}
      </main>
      <SiteFooter />
    </PageFrame>
  );
}

/** Just the page's width and units, for anything shown without the header, like the portal's draft preview. */
export function PageFrame({ children }: { children: ReactNode }) {
  return (
    <div className={s.root}>
      <div className={s.page}>{children}</div>
    </div>
  );
}
