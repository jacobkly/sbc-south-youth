"use server";

import type { ReactNode } from "react";
import { EventPageBody } from "@/components/site/event-page";
import { EventRow } from "@/components/site/event-row";
import { Notice } from "@/components/site/notice";
import { PageFrame } from "@/components/site/site-shell";
import { formatAddress } from "@/content/site";
import { getEvents } from "@/lib/content/loaders";
import { todayInLA } from "@/lib/dates";
import { oneOffEventView } from "@/lib/event-view";
import { eventItem } from "@/lib/feed";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { loadEventCover, loadPhoto } from "@/lib/portal/photos/queries";
import { previewEvent, previewPost, readPreviewRequest, type PreviewResult } from "@/lib/portal/preview/preview";
import { hasRole } from "@/lib/portal/roles";
import { createClient } from "@/lib/supabase/server";

/**
 * Renders a draft with the public site's own components, for the editors'
 * Preview tab. It only reads, so it works on staging too. It never
 * redirects, since it answers a frame: a lapsed sign-in comes back as a
 * problem to show instead. It sits beside the preview page, where the
 * public stylesheet looks for classes, since it lays out site markup.
 */

const SIGNED_OUT = "Your sign-in ran out. Copy what you've written, then open another screen to sign in again.";
const REFUSAL = "Only site editors can preview heads-ups and events.";

export async function renderPreview(raw: unknown): Promise<PreviewResult> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims.sub) return { problem: SIGNED_OUT };
  const me = await getCurrentUser();
  if (!me?.is_active || !hasRole(me.roles, "site_editor")) return { problem: REFUSAL };

  const request = readPreviewRequest(raw);
  if (!request) return { problem: "Something here can't be shown yet." };

  if (request.kind === "post") {
    const [events, photo] = await Promise.all([
      getEvents(),
      request.photoId ? loadPhoto(request.photoId) : undefined,
    ]);
    const preview = previewPost(request.values, events, photo);
    if (!preview.ok) return { problem: preview.problem };
    return {
      node: (
        <PageFrame>
          <Section title="On Events and Home" note="While it's up. Home shows the newest two, pinned ones first.">
            <Notice post={preview.post} />
          </Section>
        </PageFrame>
      ),
    };
  }

  const { id, slug, values } = request;
  const photo = id ? await loadEventCover(id) : undefined;
  const preview = previewEvent(values, { id, slug, photo });
  if (!preview.ok) return { problem: preview.problem };

  const now = new Date();
  return {
    node: (
      <PageFrame>
        <Section title="On Events" note="Until it ends.">
          <ol>
            <EventRow item={eventItem(preview.event)} today={todayInLA(now)} />
          </ol>
        </Section>
        <Section title="Its page" bleed>
          <EventPageBody view={oneOffEventView(preview.event, now, formatAddress())} />
        </Section>
      </PageFrame>
    ),
  };
}

/** Where on the site this part shows. A `bleed` part sets its own margins, like a page does. */
function Section({
  title,
  note,
  bleed = false,
  children,
}: {
  title: string;
  note?: string;
  bleed?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="border-b border-line py-8 last:border-b-0">
      <header className="page-x mb-5">
        <h2 className="font-sans text-body font-semibold text-accent">{title}</h2>
        {note && <p className="mt-1 text-small text-muted">{note}</p>}
      </header>
      {bleed ? children : <div className="page-x">{children}</div>}
    </section>
  );
}
