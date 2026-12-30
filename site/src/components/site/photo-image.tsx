"use client";

import { type ComponentProps, useEffect, useRef } from "react";

/**
 * An image that fades in once it's here, and stays out of sight if it never
 * comes, instead of showing a half-drawn or broken picture. Without
 * JavaScript, and for `eager` ones, the browser shows it as it arrives.
 */
export function PhotoImage({ eager = false, alt, ...props }: ComponentProps<"img"> & { eager?: boolean }) {
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const image = ref.current;
    if (!image) return;
    const show = () => image.removeAttribute("data-waiting");
    const hide = () => image.setAttribute("data-waiting", "");

    // Done, but with no size, means it failed before this ran.
    if (image.complete ? image.naturalWidth === 0 : !eager) hide();
    image.addEventListener("load", show);
    image.addEventListener("error", hide);
    return () => {
      image.removeEventListener("load", show);
      image.removeEventListener("error", hide);
    };
  }, [eager]);

  return (
    // Every photo already comes in a phone size and a large one, so nothing goes through the image optimizer.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
      {...props}
    />
  );
}
