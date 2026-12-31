import { ButtonLink, buttonClasses } from "@/components/button";
import { signUps } from "@/content/sign-ups";
import type { EventView } from "@/lib/event-view";
import { formatLongDate } from "@/lib/dates";
import { signUpFacts, signUpPath } from "@/lib/sign-ups/sign-ups";
import { DirectionsLink } from "./directions-link";
import { PageBody, PageHead, Part } from "./page-parts";
import { ShareButton } from "./share-button";
import { TextLink } from "./text-link";

/** How many upcoming nights a weekly page shows. The view carries a spare for when one ends. */
const NIGHTS_SHOWN = 4;

/**
 * An event's page. Needs the feed root around it, which hides the calendar
 * buttons once the event ends.
 */
export function EventPageBody({ view }: { view: EventView }) {
  const { cancelled } = view;

  return (
    <>
      <PageHead title={view.title} photo={view.photo} art={view.featured ? "camp" : "room"}>
        {cancelled && <p className="font-semibold text-accent">This one’s cancelled.</p>}
        <p className={`font-semibold ${cancelled ? "line-through" : ""}`}>
          {view.when}
        </p>
        {[view.locationName, view.costNote].filter(Boolean).map((fact) => (
          <p key={fact}>{fact}</p>
        ))}
      </PageHead>

      <PageBody>
        {cancelled?.reason && (
          <Part title="What happened">
            <p className="whitespace-pre-line">{cancelled.reason}</p>
          </Part>
        )}
        {!cancelled && !view.ended && <SignUp view={view} />}
        {view.description && (
          <Part title="What to know">
            {view.description.split(/\n{2,}/).map((paragraph, index) => (
              <p key={index} className="whitespace-pre-line">
                {paragraph}
              </p>
            ))}
          </Part>
        )}
        {view.weekly && <NextNights view={view} />}
        {view.address && !cancelled && (
          <Part title="Where">
            <p>
              {view.locationName && (
                <>
                  {view.locationName}
                  <br />
                </>
              )}
              {view.address}
            </p>
            <DirectionsLink address={view.address} />
          </Part>
        )}
        <Save view={view} />
      </PageBody>
    </>
  );
}

/** How to get a spot, when the event takes sign-ups. */
function SignUp({ view }: { view: EventView }) {
  if (!view.signUps) return null;
  const { state, price } = view.signUps;
  return (
    <Part title="Sign up">
      {state === "closed" ? (
        <p>{signUps.closed}.</p>
      ) : (
        <>
          <p>{signUpFacts(view.signUps).join(". ")}.</p>
          {state === "full" ? (
            <p>
              {signUps.full}. {signUps.fullHow}
            </p>
          ) : (
            <p>{price ? signUps.how.paid : signUps.how.free}</p>
          )}
          <ButtonLink href={signUpPath(view.slug)}>{signUps.button[state]}</ButtonLink>
        </>
      )}
    </Part>
  );
}

function NextNights({ view }: { view: EventView }) {
  return (
    <Part title="Next up">
      <ol className="grid gap-2">
        {view.nights.slice(0, NIGHTS_SHOWN).map((night) => (
          <li key={night.key} data-item data-until={Date.parse(night.endsAt)} suppressHydrationWarning>
            {formatLongDate(night.date, view.today)}
          </li>
        ))}
      </ol>
    </Part>
  );
}

/** Calendar and share links, or a line saying it's over. */
function Save({ view }: { view: EventView }) {
  if (view.cancelled) {
    return (
      <Part title="On your calendar?">
        <p>If you added this one yourself, take it off. Calendars that follow ours update on their own.</p>
      </Part>
    );
  }

  return (
    <div data-scope>
      <div data-item data-until={view.endsAt ?? undefined} hidden={view.ended} suppressHydrationWarning>
        <Part title="Save the date">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            <a href={`/events/${view.slug}/calendar.ics`} className={buttonClasses({ variant: "secondary" })}>
              {view.weekly ? "Add every week" : "Add to calendar"}
            </a>
            <TextLink href={view.googleCalendar}>Google Calendar</TextLink>
            <ShareButton title={view.title} path={`/events/${view.slug}`} />
          </div>
        </Part>
      </div>
      <p data-empty hidden={!view.ended} suppressHydrationWarning>
        This one already happened.
      </p>
    </div>
  );
}
