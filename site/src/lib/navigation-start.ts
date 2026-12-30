type Listener = (pathname: string) => void;

const listeners = new Set<Listener>();

/** Tells the page that someone is on their way to `url`. */
export function announceNavigation(url: string) {
  const { pathname } = new URL(url, window.location.href);
  for (const listener of listeners) listener(pathname);
}

/** Calls `listener` with the path each time someone heads to another page. Returns a way to stop. */
export function onNavigationStart(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
