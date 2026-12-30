import type { ReactNode } from "react";
import type { Photo as PhotoData } from "@/lib/content/types";
import s from "./page-parts.module.css";
import { type Art, Photo } from "./photo";
import { Band } from "./ribbon";

/** The top of an inner page: the title, on a photo when `art` names the drawing that holds its place. */
export function PageHead({
  title,
  photo,
  art,
  children,
}: {
  title: string;
  photo?: PhotoData;
  art?: Art;
  /** One line under the title. */
  children?: ReactNode;
}) {
  return (
    <header className={`${s.head} ${art ? s.onPhoto : ""}`}>
      {art && <Photo photo={photo} art={art} eager className={s.photo} />}
      <h1>{title}</h1>
      {children && <div className={s.lede}>{children}</div>}
    </header>
  );
}

/** The rest of the page. The ribbon comes out from under the photo and runs down into the footer. */
export function PageBody({ ribbon = true, children }: { ribbon?: boolean; children: ReactNode }) {
  return (
    <div className={`${s.body} ${ribbon ? "" : s.plain}`}>
      {ribbon && <Band at="side" />}
      {children}
    </div>
  );
}

/** One short part of a page, with its title to the left on wide screens. */
export function Part({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} className={s.part}>
      <h2>{title}</h2>
      <div className={s.content}>{children}</div>
    </section>
  );
}
