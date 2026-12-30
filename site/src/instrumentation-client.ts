import { announceNavigation } from "@/lib/navigation-start";

/** Next calls this the moment someone heads to another page, before anything on screen changes. */
export function onRouterTransitionStart(url: string) {
  announceNavigation(url);
}
