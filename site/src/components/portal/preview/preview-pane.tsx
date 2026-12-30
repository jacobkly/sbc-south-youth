"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlertIcon } from "lucide-react";
import { cn } from "cn";
import { Alert, AlertDescription, AlertTitle } from "@/components/portal/ui/alert";
import { Button } from "@/components/portal/ui/button";
import { Skeleton } from "@/components/portal/ui/skeleton";
import { PREVIEW_PATH } from "@/lib/host";
import { readFrameMessage, type HostMessage } from "@/lib/portal/preview/messages";
import type { PreviewRequest } from "@/lib/portal/preview/preview";

/** How long the frame gets to load before the pane gives up on it. */
const FRAME_TIMEOUT_MS = 15_000;
/** How long typing has to stop before a preview beside the form catches up. */
const PAUSE_MS = 500;

type Status = { state: "loading" } | { state: "shown" } | { state: "problem"; problem: string };

/**
 * The editors' Preview tab: the draft as the public site will show it, in
 * a frame that has the site's styles, so none of them reach the portal.
 * It sends the draft each time the tab opens with new values, and sizes
 * the frame to fit, so the page scrolls as one. When it's `live`, beside
 * the form on a wide screen, it follows along as they type.
 */
export function PreviewPane({ request, active, live }: { request: PreviewRequest; active: boolean; live: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null);
  /** Goes up each time the frame says it's ready, so a reloaded frame gets the draft again. */
  const [ready, setReady] = useState(0);
  const [height, setHeight] = useState(0);
  const [status, setStatus] = useState<Status>({ state: "loading" });
  const [everShown, setEverShown] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  /** Goes up with Try again, which loads a new frame, since a home screen app has no reload. */
  const [attempt, setAttempt] = useState(0);
  const sent = useRef({ id: 0, key: "" });
  const key = JSON.stringify(request);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== location.origin || event.source !== frame.current?.contentWindow) return;
      const message = readFrameMessage(event.data);
      if (!message) return;
      if (message.type === "preview:ready") {
        sent.current.key = "";
        setTimedOut(false);
        setReady((count) => count + 1);
      } else if (message.type === "preview:height") {
        setHeight(message.height);
      } else if (message.id === sent.current.id) {
        if (message.type === "preview:shown") {
          setStatus({ state: "shown" });
          setEverShown(true);
        } else {
          setStatus({ state: "problem", problem: message.problem });
        }
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (ready > 0 || !active) return;
    const timer = setTimeout(() => setTimedOut(true), FRAME_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [ready, active, attempt]);

  useEffect(() => {
    if (ready === 0 || !active || sent.current.key === key) return;
    const send = () => {
      const id = sent.current.id + 1;
      sent.current = { id, key };
      setStatus({ state: "loading" });
      tell(frame.current, { type: "preview:show", id, request: JSON.parse(key) });
    };
    if (!live || sent.current.key === "") return send();
    const timer = setTimeout(send, PAUSE_MS);
    return () => clearTimeout(timer);
  }, [ready, active, live, key]);

  const problem = timedOut ? "The preview didn't load. Check your connection and try again." : null;
  const shownProblem = problem ?? (status.state === "problem" ? status.problem : null);
  const loading = !shownProblem && status.state === "loading";

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        How it will look on the site. Links and buttons don&apos;t work here.
      </p>

      {shownProblem && (
        <Alert>
          <CircleAlertIcon />
          <AlertTitle>Can&apos;t preview it yet</AlertTitle>
          <AlertDescription>
            {shownProblem}
            {timedOut && (
              <div className="mt-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setTimedOut(false);
                    setAttempt((count) => count + 1);
                  }}
                >
                  Try again
                </Button>
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      {loading && !everShown && (
        <div role="status" className="space-y-3">
          <span className="sr-only">Loading the preview…</span>
          <Skeleton className="h-52 w-full rounded-xl" />
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      )}

      {/* Edge to edge on phones, like the site. */}
      <div
        hidden={Boolean(shownProblem)}
        aria-busy={loading}
        className={cn(
          "-mx-5 overflow-hidden transition-opacity sm:mx-0 sm:rounded-xl sm:border motion-reduce:transition-none",
          loading && everShown && !live && "opacity-60",
          !everShown && "sm:border-0",
        )}
      >
        <iframe
          key={attempt}
          ref={frame}
          src={PREVIEW_PATH}
          title="Preview on the site"
          className="block w-full"
          style={{ height: everShown ? height : 0 }}
        />
      </div>
    </div>
  );
}

function tell(frame: HTMLIFrameElement | null, message: HostMessage) {
  frame?.contentWindow?.postMessage(message, location.origin);
}
