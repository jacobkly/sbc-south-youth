"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import {
  ArrowUpRightIcon,
  CalendarClockIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { cn } from "cn";
import { SWITCH_ROW } from "@/components/portal/choices";
import { EventPhoto } from "@/components/portal/events/event-photo";
import { describedBy, FormField } from "@/components/portal/form-field";
import type { AddedPhoto } from "@/components/portal/photos/photo-upload";
import { PreviewPane } from "@/components/portal/preview/preview-pane";
import { firstSignUpError, SignUpFields, SignUpSwitch } from "@/components/portal/sign-ups/sign-up-fields";
import { Alert, AlertDescription } from "@/components/portal/ui/alert";
import { Button } from "@/components/portal/ui/button";
import { Input } from "@/components/portal/ui/input";
import { Label } from "@/components/portal/ui/label";
import { Switch } from "@/components/portal/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/portal/ui/tabs";
import { Textarea } from "@/components/portal/ui/textarea";
import { formatLongDate, type IsoDate, laDateOf, todayInLA } from "@/lib/dates";
import { eventNights, nightNames } from "@/lib/portal/calendar/nights";
import { saveEvent, type SaveResult } from "@/lib/portal/events/actions";
import { followStart } from "@/lib/portal/events/composer";
import { type FeaturedEvent, homeSpotNote } from "@/lib/portal/events/home-spot";
import { whenLabel, type EventState } from "@/lib/portal/events/list";
import { formValues, type SaveIntent } from "@/lib/portal/events/save";
import { checkEvent, checkWhen, EVENT_LIMITS, type EventErrors, type EventValues } from "@/lib/portal/events/schema";
import { slugify } from "@/lib/portal/events/slug";
import { removePhoto } from "@/lib/portal/photos/actions";
import {
  checkSettings,
  settingsValues,
  signUpCost,
  type SettingsErrors,
  type SettingsValues,
} from "@/lib/portal/sign-ups/settings";

type Done = Extract<SaveResult, { status: "done" }>;

/** The order fields are checked in, for focusing the first problem. */
const FIELD_ORDER: (keyof EventErrors)[] = [
  "title",
  "startDate",
  "startTime",
  "endDate",
  "endTime",
  "locationName",
  "address",
  "costNote",
  "summary",
  "body",
];
const FIELD_IDS: Record<keyof EventErrors, string> = {
  title: "event-title",
  startDate: "event-start-date",
  startTime: "event-start-time",
  endDate: "event-end-date",
  endTime: "event-end-time",
  locationName: "event-place",
  address: "event-address",
  costNote: "event-cost",
  summary: "event-summary",
  body: "event-body",
};

const characters = (value: string, limit: number) =>
  `${value.length.toLocaleString("en-US")} of ${limit.toLocaleString("en-US")} characters.`;

/**
 * Writes an event, or changes one. Moving the start moves the end with it,
 * so the event keeps its length. A draft's link follows its title until
 * it's published, then stays put so shared links and calendars keep working.
 * On a wide screen the preview sits beside the form and follows along.
 * Everywhere else it's a tab.
 */
export function EventForm({
  id,
  initial,
  photo: initialPhoto,
  supabaseUrl,
  state,
  slug,
  nightsOff,
  otherFeatured,
  signUps: initialSignUps,
  nowIso,
  siteUrl,
  prefilled,
  readOnly,
}: {
  /** Null for a new event. */
  id: string | null;
  initial: EventValues;
  /** The photo it has now. */
  photo: AddedPhoto | null;
  /** Where photos load from. */
  supabaseUrl: string;
  /** Where it stands now. Null for a new event. */
  state: Extract<EventState, "draft" | "upcoming" | "happening"> | null;
  /** A published event's slug, which stays put. Null while it's a draft. */
  slug: string | null;
  /** The coming Fridays with no youth. */
  nightsOff: IsoDate[];
  /** The other events that could have the big spot on Home. */
  otherFeatured: FeaturedEvent[];
  /** Its sign-ups, and how many people have a spot. Null for anyone but an owner, who can't see them. */
  signUps: { values: SettingsValues; taken: number } | null;
  /** The server's clock, so the first render matches it. */
  nowIso: string;
  /** The public site, for its link and the event's page. */
  siteUrl: string;
  /** True when it starts with days from the calendar or another event's details. */
  prefilled: boolean;
  readOnly: boolean;
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [photo, setPhoto] = useState(initialPhoto);
  // Whether regular youth is still on the Friday it lands on. Null until it's picked here.
  const [youthPick, setYouthPick] = useState<boolean | null>(null);
  // The photo the saved event has. Any other one here is only uploaded so far.
  const savedPhoto = useRef(initialPhoto?.id ?? null);
  const [signUps, setSignUps] = useState(initialSignUps?.values ?? null);
  const [signUpErrors, setSignUpErrors] = useState<SettingsErrors>({});
  const [errors, setErrors] = useState<EventErrors>({});
  const [alert, setAlert] = useState<string | null>(null);
  const [saved, setSaved] = useState<Done | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [doing, setDoing] = useState<SaveIntent | null>(null);
  const [tab, setTab] = useState("edit");
  // The preview loads the first time it's opened, then stays ready.
  const [previewed, setPreviewed] = useState(false);
  const { tabsRef, beside } = useBeside();
  const [pending, startTransition] = useTransition();
  const doneHeading = useRef<HTMLHeadingElement>(null);
  const startingOver = useRef(false);

  // Focus follows the swap: to the result once it's in, and back to Title for another event.
  useEffect(() => {
    if (done) {
      doneHeading.current?.focus();
    } else if (startingOver.current) {
      startingOver.current = false;
      document.getElementById(FIELD_IDS.title)?.focus();
    }
  }, [done]);

  const now = new Date(nowIso);
  const times = checkWhen(values, now);
  const when = "errors" in times ? null : whenLabel({ ...times, all_day: values.allDay }, todayInLA(now));
  const nights = "errors" in times ? [] : eventNights({ ...times, all_day: values.allDay }, now);
  const youthOn = youthPick ?? !nights.some((night) => nightsOff.includes(night));
  const host = siteUrl.replace(/^https?:\/\//, "");
  const link = `${host}/events/${slug ?? slugify(values.title)}`;
  const dayNote = "errors" in times ? "" : `, ${formatLongDate(laDateOf(times.starts_at), todayInLA(now))}`;
  const published = state === "upcoming" || state === "happening";
  const taken = initialSignUps?.taken ?? 0;
  const takesSignUps = signUps?.isOpen === true;
  // With sign-ups on, their price is the cost, here and on the site.
  const shown = signUps && takesSignUps ? { ...values, costNote: signUpCost(signUps) } : values;

  function set<K extends keyof EventValues>(field: K, value: EventValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    if (field in FIELD_IDS) clearError(field as keyof EventErrors);
    setSaved(null);
  }

  function setSignUp<K extends keyof SettingsValues>(field: K, value: SettingsValues[K]) {
    setSignUps((current) => current && { ...current, [field]: value });
    // Taking the price out makes it free, which settles a missing way to pay too.
    setSignUpErrors((current) =>
      field === "isOpen" ? {} : { ...current, [field]: undefined, ...(field === "price" && { howToPay: undefined }) },
    );
    setSaved(null);
  }

  /** An upload that's swapped out before saving is on nothing, so it comes down now. */
  function changePhoto(next: AddedPhoto | null) {
    if (photo && photo.id !== savedPhoto.current) {
      // One that doesn't come down waits on an owner's System screen.
      removePhoto({ id: photo.id, reason: "Not used", messageId: null }).catch(() => {});
    }
    setPhoto(next);
    setSaved(null);
  }

  function clearError(...fields: (keyof EventErrors)[]) {
    setErrors((current) => {
      if (!fields.some((field) => current[field])) return current;
      const next = { ...current };
      for (const field of fields) delete next[field];
      return next;
    });
  }

  function showErrors(found: EventErrors, foundSignUps: SettingsErrors) {
    // The field has to be on screen to take focus.
    flushSync(() => {
      setErrors(found);
      setSignUpErrors(foundSignUps);
      setTab("edit");
    });
    const field = FIELD_ORDER.find((each) => found[each]);
    const first = field ? FIELD_IDS[field] : firstSignUpError(foundSignUps);
    if (first) document.getElementById(first)?.focus();
  }

  function openTab(next: string) {
    if (next === "preview") setPreviewed(true);
    setTab(next);
  }

  /** Moves the start, and the end along with it. */
  function moveStart(field: "startDate" | "startTime", value: string) {
    setValues((current) => {
      const next = { ...current, [field]: value };
      return { ...next, ...followStart(current, next) };
    });
    clearError(field, "endDate", "endTime");
    setSaved(null);
  }

  function submit(intent: SaveIntent) {
    setAlert(null);
    setSaved(null);
    const check = checkEvent(shown, { now: new Date() });
    // Its last day depends on when the event starts, so that waits until the times are right.
    const signUpCheck =
      signUps && takesSignUps && !("errors" in times) ? checkSettings(signUps, times.starts_at, taken) : null;
    const signUpProblems = signUpCheck && !signUpCheck.ok ? signUpCheck.errors : {};
    if (!check.ok || Object.keys(signUpProblems).length > 0) {
      showErrors(check.ok ? {} : check.errors, signUpProblems);
      return;
    }

    setDoing(intent);
    startTransition(async () => {
      let result: SaveResult;
      try {
        result = await saveEvent(
          id,
          values,
          intent,
          photo?.id ?? null,
          nights.length > 0 ? youthPick : null,
          signUps,
        );
      } catch {
        setAlert("Couldn't save the event. Check your connection and try again.");
        return;
      }
      if (result.status === "invalid") showErrors(result.errors, result.signUpErrors ?? {});
      else if (result.status === "failed") setAlert(result.message);
      else if (id === null) setDone(result);
      else {
        // The page reads it again, so where it stands and what can be done with it catch up.
        if (!result.photoProblem) savedPhoto.current = photo?.id ?? null;
        setSaved(result);
        router.refresh();
      }
    });
  }

  function reset() {
    setValues(formValues(null));
    setPhoto(null);
    setYouthPick(null);
    setSignUps(initialSignUps && settingsValues(null));
    setSignUpErrors({});
    setErrors({});
    setAlert(null);
    setTab("edit");
    setPreviewed(false);
    setDone(null);
    startingOver.current = true;
    // A copy starts from another event, so a fresh one drops it from the address.
    if (prefilled) router.replace("/events/new");
  }

  if (done) {
    return (
      <EventDone
        title={values.title.trim()}
        result={done}
        siteUrl={siteUrl}
        headingRef={doneHeading}
        onAnother={reset}
      />
    );
  }

  const busy = readOnly || pending;
  const startError = errors.startDate ?? errors.startTime;
  const endError = errors.endDate ?? errors.endTime;
  const costField = (
    <FormField
      id={FIELD_IDS.costNote}
      label="Cost"
      optional
      hint="Like “Free” or “$40, due Nov 1”."
      error={errors.costNote}
    >
      <Input
        id={FIELD_IDS.costNote}
        autoComplete="off"
        maxLength={EVENT_LIMITS.costNote}
        value={values.costNote}
        aria-invalid={errors.costNote ? true : undefined}
        aria-describedby={describedBy(FIELD_IDS.costNote, errors.costNote, true)}
        onChange={(event) => set("costNote", event.target.value)}
      />
    </FormField>
  );

  return (
    <div className="space-y-7">
      {readOnly && (
        <Alert>
          <TriangleAlertIcon />
          <AlertDescription>
            This is the staging copy of the portal, so it can&apos;t change events. Use the real portal to post.
          </AlertDescription>
        </Alert>
      )}

      <form noValidate onSubmit={(event) => event.preventDefault()} className="space-y-12">
        <Tabs
          value={tab}
          onValueChange={openTab}
          className="gap-7 @5xl/main:grid @5xl/main:grid-cols-[minmax(0,1fr)_25rem] @5xl/main:gap-x-16 @5xl/main:gap-y-12"
        >
          <div ref={tabsRef} className="@5xl/main:hidden">
            <TabsList variant="text">
              <TabsTrigger value="edit">Edit</TabsTrigger>
              <TabsTrigger value="preview">Preview</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent
            value="edit"
            forceMount
            className="text-base data-[state=inactive]:hidden @5xl/main:data-[state=inactive]:block"
          >
            <fieldset
              disabled={busy}
              className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-12 @7xl/main:grid-cols-2 @7xl/main:gap-x-16"
            >
              <div className="@7xl/main:col-span-2">
                <FormField
                  id={FIELD_IDS.title}
                  label="Title"
                  hint={characters(values.title, EVENT_LIMITS.title)}
                  error={errors.title}
                >
                  <Input
                    id={FIELD_IDS.title}
                    autoComplete="off"
                    autoCapitalize="words"
                    maxLength={EVENT_LIMITS.title}
                    value={values.title}
                    aria-invalid={errors.title ? true : undefined}
                    aria-describedby={describedBy(FIELD_IDS.title, errors.title, true)}
                    onChange={(event) => set("title", event.target.value)}
                  />
                </FormField>
              </div>

              <div className="min-w-0 space-y-12">
                <section aria-labelledby="event-when-heading" className="space-y-7">
                  <h2 id="event-when-heading" className="section-title">
                    When
                  </h2>

                  <Label htmlFor="event-all-day" className={SWITCH_ROW}>
                    <span className="min-w-0 space-y-0.5">
                      <span id="event-all-day-title" className="block text-base font-medium">
                        All day
                      </span>
                      <span id="event-all-day-description" className="block text-sm text-muted-foreground">
                        For a retreat or a trip, where the times aren&apos;t set.
                      </span>
                    </span>
                    <Switch
                      id="event-all-day"
                      checked={values.allDay}
                      aria-labelledby="event-all-day-title"
                      aria-describedby="event-all-day-description"
                      onCheckedChange={(checked) => {
                        set("allDay", checked);
                        clearError("startDate", "startTime", "endDate", "endTime");
                      }}
                    />
                  </Label>

                  <div className={cn("grid gap-x-3 gap-y-7", values.allDay && "grid-cols-2")}>
                    <FormField id="event-start" label={values.allDay ? "First day" : "Starts"} error={startError} group>
                      <div
                        role="group"
                        aria-labelledby="event-start-label"
                        className={cn("grid gap-3", !values.allDay && "grid-cols-2")}
                      >
                        <Input
                          id={FIELD_IDS.startDate}
                          type="date"
                          aria-label={values.allDay ? "First day" : "Start date"}
                          value={values.startDate}
                          aria-invalid={errors.startDate ? true : undefined}
                          aria-describedby={describedBy("event-start", startError)}
                          onChange={(event) => moveStart("startDate", event.target.value)}
                        />
                        {!values.allDay && (
                          <Input
                            id={FIELD_IDS.startTime}
                            type="time"
                            aria-label="Start time"
                            value={values.startTime}
                            aria-invalid={errors.startTime ? true : undefined}
                            aria-describedby={describedBy("event-start", startError)}
                            onChange={(event) => moveStart("startTime", event.target.value)}
                          />
                        )}
                      </div>
                    </FormField>

                    <FormField id="event-end" label={values.allDay ? "Last day" : "Ends"} error={endError} group>
                      <div
                        role="group"
                        aria-labelledby="event-end-label"
                        className={cn("grid gap-3", !values.allDay && "grid-cols-2")}
                      >
                        <Input
                          id={FIELD_IDS.endDate}
                          type="date"
                          aria-label={values.allDay ? "Last day" : "End date"}
                          value={values.endDate}
                          aria-invalid={errors.endDate ? true : undefined}
                          aria-describedby={describedBy("event-end", endError)}
                          onChange={(event) => set("endDate", event.target.value)}
                        />
                        {!values.allDay && (
                          <Input
                            id={FIELD_IDS.endTime}
                            type="time"
                            aria-label="End time"
                            value={values.endTime}
                            aria-invalid={errors.endTime ? true : undefined}
                            aria-describedby={describedBy("event-end", endError)}
                            onChange={(event) => set("endTime", event.target.value)}
                          />
                        )}
                      </div>
                    </FormField>
                  </div>

                  {when && (
                    <p className="flex items-start gap-3 text-muted-foreground">
                      <CalendarClockIcon className="mt-0.5 size-5 shrink-0" aria-hidden />
                      {when}
                    </p>
                  )}

                  {nights.length > 0 && (
                    <Label htmlFor="event-youth" className={SWITCH_ROW}>
                      <span className="min-w-0 space-y-0.5">
                        <span id="event-youth-title" className="block text-base font-medium">
                          Regular youth is still on
                        </span>
                        <span id="event-youth-description" className="block text-sm text-muted-foreground">
                          {nightNames(nights, now)}. Turn it off if this event takes its place
                          {published ? "." : ", and it comes off the calendar when you publish."}
                        </span>
                      </span>
                      <Switch
                        id="event-youth"
                        checked={youthOn}
                        aria-labelledby="event-youth-title"
                        aria-describedby="event-youth-description"
                        onCheckedChange={(checked) => {
                          setYouthPick(checked);
                          setSaved(null);
                        }}
                      />
                    </Label>
                  )}
                </section>

                <section aria-labelledby="event-where-heading" className="space-y-7">
                  <h2 id="event-where-heading" className="section-title">
                    {signUps ? "Where" : "Where and how much"}
                  </h2>

                  <FormField
                    id={FIELD_IDS.locationName}
                    label="Place"
                    optional
                    hint="Where to meet, like the youth room."
                    error={errors.locationName}
                  >
                    <Input
                      id={FIELD_IDS.locationName}
                      autoComplete="off"
                      autoCapitalize="words"
                      maxLength={EVENT_LIMITS.locationName}
                      value={values.locationName}
                      aria-invalid={errors.locationName ? true : undefined}
                      aria-describedby={describedBy(FIELD_IDS.locationName, errors.locationName, true)}
                      onChange={(event) => set("locationName", event.target.value)}
                    />
                  </FormField>

                  <FormField
                    id={FIELD_IDS.address}
                    label="Address"
                    optional
                    hint="Leave it blank if it's at the church. Maps and calendars use it."
                    error={errors.address}
                  >
                    <Input
                      id={FIELD_IDS.address}
                      autoComplete="off"
                      autoCapitalize="words"
                      maxLength={EVENT_LIMITS.address}
                      value={values.address}
                      aria-invalid={errors.address ? true : undefined}
                      aria-describedby={describedBy(FIELD_IDS.address, errors.address, true)}
                      onChange={(event) => set("address", event.target.value)}
                    />
                  </FormField>

                  {!signUps && costField}
                </section>

                {signUps && (
                  <section aria-labelledby="event-sign-ups-heading" className="space-y-7">
                    <h2 id="event-sign-ups-heading" className="section-title">
                      Cost and sign-ups
                    </h2>
                    <SignUpSwitch
                      on={takesSignUps}
                      taken={taken}
                      disabled={busy}
                      onChange={(on) => setSignUp("isOpen", on)}
                    />
                    {takesSignUps ? (
                      <SignUpFields
                        values={signUps}
                        errors={signUpErrors}
                        lastDay={"errors" in times ? undefined : laDateOf(times.starts_at)}
                        taken={taken}
                        disabled={busy}
                        onChange={setSignUp}
                      />
                    ) : (
                      costField
                    )}
                  </section>
                )}
              </div>

              <section aria-labelledby="event-about-heading" className="min-w-0 space-y-7">
                <h2 id="event-about-heading" className="section-title">
                  About it
                </h2>

                <FormField
                  id={FIELD_IDS.summary}
                  label="Short description"
                  optional
                  hint={`For link previews and search results. ${characters(values.summary, EVENT_LIMITS.summary)}`}
                  error={errors.summary}
                >
                  <Input
                    id={FIELD_IDS.summary}
                    autoComplete="off"
                    autoCapitalize="sentences"
                    maxLength={EVENT_LIMITS.summary}
                    value={values.summary}
                    aria-invalid={errors.summary ? true : undefined}
                    aria-describedby={describedBy(FIELD_IDS.summary, errors.summary, true)}
                    onChange={(event) => set("summary", event.target.value)}
                  />
                </FormField>

                <FormField
                  id={FIELD_IDS.body}
                  label="Details"
                  optional
                  hint={`What to bring and what to know. Leave a blank line between paragraphs. ${characters(
                    values.body,
                    EVENT_LIMITS.body,
                  )}`}
                  error={errors.body}
                >
                  <Textarea
                    id={FIELD_IDS.body}
                    rows={5}
                    autoCapitalize="sentences"
                    maxLength={EVENT_LIMITS.body}
                    className="min-h-32"
                    value={values.body}
                    aria-invalid={errors.body ? true : undefined}
                    aria-describedby={describedBy(FIELD_IDS.body, errors.body, true)}
                    onChange={(event) => set("body", event.target.value)}
                  />
                </FormField>

                <EventPhoto photo={photo} supabaseUrl={supabaseUrl} disabled={busy} onChange={changePhoto} />

                <Label htmlFor="event-featured" className={SWITCH_ROW}>
                  <span className="min-w-0 space-y-0.5">
                    <span id="event-featured-title" className="block text-base font-medium">
                      Feature it
                    </span>
                    <span id="event-featured-description" className="block text-sm text-muted-foreground">
                      {homeSpotNote({
                        featured: values.featured,
                        startsAt: "errors" in times ? null : times.starts_at,
                        others: otherFeatured,
                      })}
                    </span>
                  </span>
                  <Switch
                    id="event-featured"
                    checked={values.featured}
                    aria-labelledby="event-featured-title"
                    aria-describedby="event-featured-description"
                    onCheckedChange={(checked) => set("featured", checked)}
                  />
                </Label>
              </section>
            </fieldset>
          </TabsContent>

          <TabsContent
            value="preview"
            forceMount
            className="text-base data-[state=inactive]:hidden @5xl/main:sticky @5xl/main:top-10 @5xl/main:col-start-2 @5xl/main:row-span-2 @5xl/main:row-start-1 @5xl/main:block! @5xl/main:max-h-[calc(100dvh-5rem)] @5xl/main:self-start @5xl/main:overflow-y-auto @5xl/main:[scrollbar-width:thin]"
          >
            {(previewed || beside) && (
              <PreviewPane
                request={{ kind: "event", values: shown, id, slug, photoId: photo?.id ?? null }}
                active={beside || tab === "preview"}
                live={beside}
              />
            )}
          </TabsContent>

          {/* Saving works from either tab. */}
          <fieldset disabled={busy} className="mt-5 min-w-0 space-y-7 @5xl/main:mt-0">
            <p className="break-words text-muted-foreground">
              {!published && `Publishing puts it on Events and on the calendar${dayNote}. `}
              {published ? "Its page stays at " : "Its page will be "}
              <span className="font-medium text-foreground">{link}</span>
              {published
                ? ", even if the title changes, so links people shared keep working."
                : state === "draft" || id === null
                  ? ". It follows the title until it's published."
                  : "."}
            </p>

            {alert && (
              <Alert variant="destructive">
                <CircleAlertIcon />
                <AlertDescription>{alert}</AlertDescription>
              </Alert>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button type="button" size="lg" onClick={() => submit("publish")}>
                {published
                  ? pending && doing === "publish"
                    ? "Saving…"
                    : "Save changes"
                  : pending && doing === "publish"
                    ? "Publishing…"
                    : "Publish"}
              </Button>
              {!published && (
                <Button type="button" size="lg" variant="outline" onClick={() => submit("draft")}>
                  {pending && doing === "draft" ? "Saving…" : "Save draft"}
                </Button>
              )}
            </div>

            {saved && (
              <p role="status" className="flex items-start gap-2 text-sm text-muted-foreground">
                <CircleCheckIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>
                  {saved.message}
                  {saved.state !== "draft" && (
                    <>
                      {" "}
                      <a
                        href={`${siteUrl}/events/${saved.slug}`}
                        target="_blank"
                        rel="noopener"
                        className="font-medium text-foreground underline underline-offset-4"
                      >
                        See it on the site
                      </a>
                    </>
                  )}
                </span>
              </p>
            )}
            {saved && <SaveProblem result={saved} />}
          </fieldset>
        </Tabs>
      </form>
    </div>
  );
}

/** Whether there's room for the preview beside the form, which is when its tabs go away. The CSS decides. */
function useBeside() {
  const tabsRef = useRef<HTMLDivElement>(null);
  const [beside, setBeside] = useState(false);
  useEffect(() => {
    const tabs = tabsRef.current;
    if (!tabs) return;
    const observer = new ResizeObserver(() => setBeside(tabs.offsetParent === null));
    observer.observe(tabs);
    return () => observer.disconnect();
  }, []);
  return { tabsRef, beside };
}

/** The event saved, but something that goes with it didn't. One notice, whichever it was. */
function SaveProblem({ result }: { result: Done }) {
  const problems = [result.photoProblem, result.youthProblem, result.signUpProblem].filter((text) => text !== null);
  if (problems.length === 0) return null;
  return (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <AlertDescription>
        {problems.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </AlertDescription>
    </Alert>
  );
}

/** A new event is saved: where it stands, and where to go next. */
function EventDone({
  title,
  result,
  siteUrl,
  headingRef,
  onAnother,
}: {
  title: string;
  result: Done;
  siteUrl: string;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onAnother: () => void;
}) {
  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <CircleCheckIcon className="size-8 text-good" aria-hidden />
        <h2 ref={headingRef} tabIndex={-1} className="section-title text-pretty outline-none">
          {title}
        </h2>
        <p className="text-muted-foreground">{result.message}</p>
      </div>

      <SaveProblem result={result} />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button asChild>
          <Link href="/events">Back to Events</Link>
        </Button>
        {result.state !== "draft" && (
          <Button asChild variant="outline">
            <a href={`${siteUrl}/events/${result.slug}`} target="_blank" rel="noopener">
              See it on the site
              <ArrowUpRightIcon aria-hidden />
            </a>
          </Button>
        )}
        <Button asChild variant="outline">
          <Link href={`/events/${result.id}`}>Keep editing</Link>
        </Button>
        <Button type="button" variant="ghost" onClick={onAnother}>
          Add another
        </Button>
      </div>
    </div>
  );
}
