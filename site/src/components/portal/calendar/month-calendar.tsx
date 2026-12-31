"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, TriangleAlertIcon } from "lucide-react";
import { cn } from "cn";
import { ROW, ROW_DETAIL, ROW_PRESS, ROW_TITLE, StatusWord } from "@/components/portal/rows";
import { Alert, AlertDescription } from "@/components/portal/ui/alert";
import { Button } from "@/components/portal/ui/button";
import { Switch } from "@/components/portal/ui/switch";
import { addMonths, formatDateRange, formatLongDate, type IsoDate } from "@/lib/dates";
import { setNight } from "@/lib/portal/calendar/actions";
import {
  calendarMonth,
  comingFriday,
  eventsOn,
  lastMonth,
  monthStart,
  pickedDays,
  pickedFridays,
  pickedQuery,
  type CalendarDay,
  type CalendarEvent,
} from "@/lib/portal/calendar/nights";

const OFFLINE = "Couldn't reach the portal. Check your connection and try again.";
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** Events a square has room to name. */
const NAMED = 2;

/**
 * A month at a time. Picking a day, or a first and last day, shows what's on
 * then, with a switch for each Friday and a way to add an event. The picked
 * days live in the address, so coming back from an event returns to them.
 */
export function MonthCalendar({
  events,
  off,
  today,
  readOnly,
}: {
  events: CalendarEvent[];
  /** Fridays with no youth, from the start of this month. */
  off: IsoDate[];
  today: IsoDate;
  readOnly: boolean;
}) {
  const params = useSearchParams();
  const friday = comingFriday(today);
  const picked = pickedDays(params.get("on"), params.get("through"), today) ?? { first: friday, last: friday };
  // True after a first day, when the next one picked is the last.
  const [picking, setPicking] = useState(false);
  const [shown, setShown] = useState(() => monthStart(picked.first));
  const month = calendarMonth(shown, { off, events, today });
  const oneDay = picked.first === picked.last;

  function pick(date: IsoDate) {
    const [first, last] = picking ? [picked.first, date].sort() : [date, date];
    window.history.replaceState(null, "", pickedQuery({ first, last }));
    setPicking(first === last);
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10 @5xl/main:grid-cols-[minmax(0,2fr)_minmax(21rem,1fr)] @5xl/main:gap-12">
      <section aria-labelledby="calendar-month" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="calendar-month" aria-live="polite" className="section-title">
            {month.name}
          </h2>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous month"
              disabled={shown <= monthStart(today)}
              onClick={() => setShown(addMonths(shown, -1))}
            >
              <ChevronLeftIcon />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next month"
              disabled={shown >= lastMonth(today)}
              onClick={() => setShown(addMonths(shown, 1))}
            >
              <ChevronRightIcon />
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 @2xl/main:gap-1.5">
          {WEEKDAYS.map((day) => (
            <span key={day} aria-hidden className="py-1 text-center text-xs text-muted-foreground">
              {day}
            </span>
          ))}
          {month.days.map((day, index) => (
            <DayButton
              key={day.date}
              day={day}
              today={today}
              // The first sits under its weekday, and the rest follow.
              column={index === 0 ? month.blanks + 1 : undefined}
              picked={picked.first <= day.date && day.date <= picked.last}
              onPick={pick}
            />
          ))}
        </div>
        {/* A phone's squares have marks in place of words. */}
        <p aria-hidden className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground @2xl/main:hidden">
          <span className="inline-flex items-center gap-1.5">
            <EventMark draft={false} className="w-4" /> Event
          </span>
          <span className="inline-flex items-center gap-1.5">
            <YouthMark on /> Youth
          </span>
          <span className="inline-flex items-center gap-1.5">
            <YouthMark on={false} /> No youth
          </span>
        </p>
      </section>

      <section
        aria-labelledby="calendar-picked"
        className="space-y-4 @5xl/main:rounded-2xl @5xl/main:bg-card @5xl/main:p-6"
      >
        <h2 id="calendar-picked" aria-live="polite" className="section-title">
          {oneDay ? formatLongDate(picked.first, today) : formatDateRange(picked.first, picked.last)}
        </h2>
        <PickedEvents events={eventsOn(events, picked)} />
        <ul>
          {pickedFridays(picked).map((date) => (
            <FridayRow
              key={date}
              date={date}
              today={today}
              on={!off.includes(date)}
              readOnly={readOnly}
              // Done with these days, so the next one picked starts over.
              onChange={() => setPicking(false)}
            />
          ))}
        </ul>
        <Button className="w-full" asChild>
          <Link href={`/events/new${pickedQuery(picked)}`}>
            <PlusIcon />
            {oneDay ? "New event on this day" : "New event on these days"}
          </Link>
        </Button>
      </section>
    </div>
  );
}

function DayButton({
  day,
  today,
  column,
  picked,
  onPick,
}: {
  day: CalendarDay;
  today: IsoDate;
  column?: number;
  picked: boolean;
  onPick: (date: IsoDate) => void;
}) {
  const { date, events, youth, past } = day;
  const youthSays = youth === null ? [] : [youth ? "youth" : "no youth"];
  return (
    <button
      type="button"
      disabled={past}
      aria-pressed={picked}
      aria-current={date === today ? "date" : undefined}
      aria-label={[formatLongDate(date, today), ...events.map(({ title }) => title), ...youthSays].join(", ")}
      style={column ? { gridColumnStart: column } : undefined}
      onClick={() => onPick(date)}
      className={cn(
        "flex min-h-14 min-w-0 flex-col gap-1 rounded-lg border p-1 text-left outline-none",
        "@2xl/main:min-h-24 @2xl/main:p-1.5 @7xl/main:min-h-32",
        "focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50",
        picked ? "border-foreground bg-muted" : "border-transparent bg-muted/40 enabled:hover:bg-muted",
      )}
    >
      <span
        className={cn(
          "flex size-6 items-center justify-center rounded-full text-sm tabular-nums",
          date === today && "bg-primary font-semibold text-primary-foreground",
        )}
      >
        {Number(date.slice(8))}
      </span>
      <span className="flex flex-col gap-1 px-1 @2xl/main:hidden">
        {events.slice(0, NAMED).map((event) => (
          <EventMark key={event.id} draft={event.draft} />
        ))}
        {youth !== null && <YouthMark on={youth} />}
      </span>
      <span className="hidden min-w-0 flex-col gap-1 text-xs @2xl/main:flex">
        {events.slice(0, NAMED).map((event) => (
          <span
            key={event.id}
            className={cn(
              "truncate rounded border border-info px-1.5 py-0.5 font-medium",
              event.draft ? "border-dashed" : "bg-info/15",
            )}
          >
            {event.title}
          </span>
        ))}
        {events.length > NAMED && <span className="px-1.5 text-muted-foreground">{events.length - NAMED} more</span>}
        {youth !== null && (
          <span className={cn("flex items-center gap-1.5 px-1", !youth && "text-muted-foreground")}>
            <YouthMark on={youth} />
            <span className="truncate">{youth ? "Youth" : "No youth"}</span>
          </span>
        )}
      </span>
    </button>
  );
}

/** An event on a phone's square. A draft is hollow. */
function EventMark({ draft, className }: { draft: boolean; className?: string }) {
  return <span className={cn("h-1.5 rounded-full border border-info", !draft && "bg-info", className)} />;
}

/** Filled when youth is on, hollow when it's off. */
function YouthMark({ on }: { on: boolean }) {
  return (
    <span
      className={cn("size-2 shrink-0 rounded-full border-2", on ? "border-good bg-good" : "border-muted-foreground")}
    />
  );
}

function PickedEvents({ events }: { events: CalendarEvent[] }) {
  if (events.length === 0) return <p className="text-muted-foreground">No events</p>;
  return (
    <ul>
      {events.map((event) => (
        <li key={event.id}>
          <Link href={`/events/${event.id}`} className={cn(ROW, ROW_PRESS)}>
            <span className="min-w-0 flex-1 space-y-1">
              <span className={cn("line-clamp-2 text-pretty", ROW_TITLE)}>{event.title}</span>
              <span className={cn("block", ROW_DETAIL)}>{event.when}</span>
              {event.draft && (
                <StatusWord tone="muted" hollow>
                  Draft
                </StatusWord>
              )}
            </span>
            <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** One Friday's switch, which saves right away. */
function FridayRow({
  date,
  today,
  on: saved,
  readOnly,
  onChange,
}: {
  date: IsoDate;
  today: IsoDate;
  on: boolean;
  readOnly: boolean;
  onChange: () => void;
}) {
  // What was just picked, until the save comes back.
  const [next, setNext] = useState<boolean | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const id = `youth-${date}`;

  async function change(on: boolean) {
    onChange();
    setFailure(null);
    setNext(on);
    try {
      const result = await setNight(date, on);
      if (result.status === "failed") setFailure(result.message);
      else setSaid(result.message);
    } catch {
      setFailure(OFFLINE);
    } finally {
      setNext(null);
    }
  }

  return (
    <li className="space-y-1">
      <div className="flex items-center gap-4">
        <label htmlFor={id} className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center font-medium">
          Youth on {formatLongDate(date, today)}
        </label>
        <Switch
          id={id}
          checked={next ?? saved}
          disabled={readOnly || next !== null}
          onCheckedChange={(on) => void change(on)}
        />
      </div>
      <p role="status" className="sr-only">
        {said}
      </p>
      {failure && (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertDescription>{failure}</AlertDescription>
        </Alert>
      )}
    </li>
  );
}
