import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRightIcon, CalendarXIcon, CopyPlusIcon } from "lucide-react";
import { EventActions } from "@/components/portal/events/event-actions";
import { EventForm } from "@/components/portal/events/event-form";
import { EventViews } from "@/components/portal/events/event-views";
import { PastHeading } from "@/components/portal/events/past-heading";
import { Column, COLUMNS } from "@/components/portal/nav/columns";
import { BackLink } from "@/components/portal/nav/back-link";
import { TakePhotoDown } from "@/components/portal/photos/remove-photo";
import { DETAIL, StatusWord, type Tone } from "@/components/portal/rows";
import { Alert, AlertDescription, AlertTitle } from "@/components/portal/ui/alert";
import { Button } from "@/components/portal/ui/button";
import { todayInLA } from "@/lib/dates";
import { readPortalEnv } from "@/lib/env";
import { publicSiteUrl } from "@/lib/host";
import { photoUrl } from "@/lib/photo-files";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { loadNightsOff } from "@/lib/portal/calendar/queries";
import { eventState, STATE_LABELS, whenLabel, type EventRow, type EventState } from "@/lib/portal/events/list";
import { loadEvent, loadOtherFeatured } from "@/lib/portal/events/queries";
import { formValues } from "@/lib/portal/events/save";
import { loadEventPhoto, type PhotoRef } from "@/lib/portal/photos/queries";
import { hasRole } from "@/lib/portal/roles";
import { loadEventSignUps } from "@/lib/portal/sign-ups/queries";
import { supabaseEnv } from "@/lib/supabase/env";

const STATE_TONES: Record<EventState, Tone> = {
  draft: "muted",
  upcoming: "good",
  happening: "good",
  cancelled: "destructive",
  past: "muted",
};

export async function generateMetadata({ params }: PageProps<"/portal/events/[id]">): Promise<Metadata> {
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "site_editor")) return { title: "Events" };
  const event = await loadEvent((await params).id);
  return { title: event?.title ?? "Events" };
}

export default async function EventPage({ params }: PageProps<"/portal/events/[id]">) {
  // The actions check again, and RLS checks after them.
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "site_editor")) notFound();
  const event = await loadEvent((await params).id);
  if (!event) notFound();
  const now = new Date();
  const [photo, nightsOff, otherFeatured, signUps] = await Promise.all([
    loadEventPhoto(event.id),
    loadNightsOff(todayInLA(now)),
    loadOtherFeatured(event.id, now),
    hasRole(me.roles, "owner") ? loadEventSignUps(event.id) : null,
  ]);

  const state = eventState(event, now);
  const env = readPortalEnv();
  const supabaseUrl = supabaseEnv().url;
  const siteUrl = publicSiteUrl(env.portalUrl);
  // Staging shares production's data, so it doesn't change events.
  const readOnly = env.appEnv === "staging";
  // A cancelled or past event stays as it was. Changing one starts from putting it back on, or a copy.
  const editable = state === "draft" || state === "upcoming" || state === "happening";
  const when = whenLabel(event, todayInLA(now));

  // The parts keep their places whatever the state, so the actions keep their message after cancelling.
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <BackLink fallbackHref="/events" fallbackLabel="Events" />
        {editable ? (
          <h1 className="page-title text-pretty break-words">{event.title}</h1>
        ) : (
          <PastHeading>{event.title}</PastHeading>
        )}
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
          <StatusWord tone={STATE_TONES[state]} hollow={state === "draft"}>
            {STATE_LABELS[state]}
          </StatusWord>
          <span>
            {when}.{state === "draft" && " Only leaders see it until it's published."}
          </span>
        </p>
        {state !== "draft" && (
          <p>
            <a
              href={`${siteUrl}/events/${event.slug}`}
              target="_blank"
              rel="noopener"
              className="inline-flex min-h-11 items-center gap-1 text-sm font-medium underline underline-offset-4"
            >
              See it on the site
              <ArrowUpRightIcon className="size-4" aria-hidden />
            </a>
          </p>
        )}
        {signUps?.set && <EventViews id={event.id} current="details" />}
      </div>

      <div className={editable ? "space-y-8" : COLUMNS}>
        {editable ? (
          <EventForm
            id={event.id}
            initial={formValues(event)}
            photo={photo}
            supabaseUrl={supabaseUrl}
            state={state}
            slug={state === "draft" ? null : event.slug}
            nightsOff={nightsOff}
            otherFeatured={otherFeatured}
            signUps={signUps}
            nowIso={now.toISOString()}
            siteUrl={siteUrl}
            prefilled={false}
            readOnly={readOnly}
          />
        ) : (
          <EventDetails event={event} photo={photo} supabaseUrl={supabaseUrl} readOnly={readOnly} />
        )}

        <Column>
          {state !== "past" && <EventActions id={event.id} state={state} readOnly={readOnly} />}

          {!editable && (
            <div className="space-y-2">
              <Button asChild variant={state === "past" ? "default" : "outline"}>
                <Link href={`/events/new?from=${event.id}`}>
                  <CopyPlusIcon aria-hidden />
                  Make a new one like it
                </Link>
              </Button>
              <p className="text-sm text-muted-foreground">
                Starts a new event with the same details. You pick the days and can change anything first.
              </p>
            </div>
          )}
        </Column>
      </div>
    </div>
  );
}

/** A cancelled or past event, as it was. */
function EventDetails({
  event,
  photo,
  supabaseUrl,
  readOnly,
}: {
  event: EventRow;
  photo: PhotoRef | null;
  supabaseUrl: string;
  readOnly: boolean;
}) {
  const place = [event.location_name, event.address].filter(Boolean).join(", ");
  return (
    <div className="space-y-4">
      {event.status === "cancelled" && (
        <Alert variant="destructive">
          <CalendarXIcon />
          <AlertTitle>Cancelled</AlertTitle>
          <AlertDescription>
            {event.cancel_reason ?? "No reason given. The site just says it's cancelled."}
          </AlertDescription>
        </Alert>
      )}
      {photo && (
        <div className="space-y-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- already sized when it was uploaded */}
          <img
            src={photoUrl(supabaseUrl, photo.id, "lg", photo.mimeType)}
            alt={photo.alt}
            width={photo.width}
            height={photo.height}
            className="h-auto max-h-96 w-full rounded-lg bg-muted object-cover"
          />
          <TakePhotoDown photo={photo} supabaseUrl={supabaseUrl} readOnly={readOnly} />
        </div>
      )}
      <dl className="divide-y">
        {place && <Detail label="Where">{place}</Detail>}
        {event.cost_note && <Detail label="Cost">{event.cost_note}</Detail>}
        {event.summary && <Detail label="Short description">{event.summary}</Detail>}
        {event.body && (
          <Detail label="Details">
            <span className="whitespace-pre-line">{event.body}</span>
          </Detail>
        )}
        <Detail label="Featured">{event.featured ? "Yes" : "No"}</Detail>
      </dl>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={DETAIL}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}
