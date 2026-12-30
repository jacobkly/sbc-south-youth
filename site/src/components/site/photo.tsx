import type { StaticImageData } from "next/image";
import camp from "@/assets/art/camp.webp";
import campSmall from "@/assets/art/camp-sm.webp";
import court from "@/assets/art/court.webp";
import courtSmall from "@/assets/art/court-sm.webp";
import room from "@/assets/art/room.webp";
import roomSmall from "@/assets/art/room-sm.webp";
import sunday from "@/assets/art/sunday.webp";
import sundaySmall from "@/assets/art/sunday-sm.webp";
import type { Photo as PhotoData } from "@/lib/content/types";
import s from "./photo.module.css";

/** Drawn scenes that hold a photo's place until the portal has a real one. */
const ART = {
  room: [room, roomSmall],
  sunday: [sunday, sundaySmall],
  camp: [camp, campSmall],
  court: [court, courtSmall],
} satisfies Record<string, [StaticImageData, StaticImageData]>;

export type Art = keyof typeof ART;

/** A photo from the portal, or the drawing for its spot. `className` sets the size. */
export function Photo({
  photo,
  art,
  sizes = "100vw",
  eager = false,
  className = "",
}: {
  photo?: PhotoData;
  art: Art;
  sizes?: string;
  /** For the image above the fold that's likely the largest paint. */
  eager?: boolean;
  className?: string;
}) {
  const [large, small] = ART[art];
  const source = photo ?? {
    src: large.src,
    srcSet: `${small.src} ${small.width}w, ${large.src} ${large.width}w`,
    alt: "",
  };

  return (
    <div className={`${s.photo} ${className}`}>
      {/* Every photo already comes in a phone size and a large one, so nothing goes through the image optimizer. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={source.src}
        srcSet={source.srcSet}
        sizes={sizes}
        alt={source.alt}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        decoding="async"
      />
    </div>
  );
}
