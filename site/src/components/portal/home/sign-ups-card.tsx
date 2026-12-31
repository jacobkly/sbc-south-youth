import { LinkRow } from "@/components/portal/rows";
import { reportPortalError } from "@/lib/portal/errors";
import { signUpsHref, sortEvents, spotsText, toCheckText, type SignUpEvent } from "@/lib/portal/sign-ups/list";
import { loadSignUpEvents } from "@/lib/portal/sign-ups/queries";

/** Each coming event's sign-ups on an owner's Home. Shows nothing when no coming event takes them. */
export async function HomeSignUps() {
  let events: SignUpEvent[];
  try {
    events = sortEvents(await loadSignUpEvents(), new Date()).coming;
  } catch (error) {
    // The Events screen says so itself.
    await reportPortalError("Home sign-ups", error);
    return null;
  }

  return events.map((event) => (
    <li key={event.id}>
      <LinkRow
        href={signUpsHref(event.id)}
        title={`${event.title} sign-ups`}
        detail={[toCheckText(event.counts), spotsText(event)].filter(Boolean).join(". ")}
      />
    </li>
  ));
}
