import { buttonClasses } from "@/components/button";
import { site } from "@/content/site";
import { TextLink } from "./text-link";

const feedUrl = new URL("/calendar.ics", site.url).toString();
// webcal:// makes Apple Calendar and Outlook subscribe instead of importing once.
const webcalUrl = feedUrl.replace(/^https:/, "webcal:");
const googleUrl = `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcalUrl)}`;

/** Puts the whole calendar on someone's phone, so new events show up on their own. */
export function SubscribeLinks() {
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
      <a href={webcalUrl} className={buttonClasses()}>
        Add to my phone
      </a>
      <TextLink href={googleUrl}>Google Calendar</TextLink>
    </div>
  );
}
