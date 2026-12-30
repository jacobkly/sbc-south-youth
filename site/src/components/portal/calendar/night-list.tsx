"use client";

import { useState } from "react";
import Link from "next/link";
import { TriangleAlertIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/portal/ui/alert";
import { Switch } from "@/components/portal/ui/switch";
import { setNight } from "@/lib/portal/calendar/actions";
import type { Night, NightMonth } from "@/lib/portal/calendar/nights";

const OFFLINE = "Couldn't reach the portal. Check your connection and try again.";

/** The coming Fridays, each with a switch that saves right away. */
export function NightList({ months, readOnly }: { months: NightMonth[]; readOnly: boolean }) {
  const [said, setSaid] = useState<string | null>(null);

  return (
    <>
      <p role="status" className="sr-only">
        {said}
      </p>
      {/* On a PC the months flow down columns that the browser balances by height. */}
      <div className="@2xl/main:columns-2 @2xl/main:gap-8 @5xl/main:columns-3">
        {months.map((month) => (
          <section key={month.id} aria-labelledby={month.id} className="mb-8 break-inside-avoid space-y-3">
            <h2 id={month.id} className="text-lg font-semibold">
              {month.name}
            </h2>
            <ul className="divide-y rounded-xl border bg-card">
              {month.nights.map((night) => (
                <NightRow key={night.date} night={night} month={month.name} readOnly={readOnly} onSaved={setSaid} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

function NightRow({
  night,
  month,
  readOnly,
  onSaved,
}: {
  night: Night;
  month: string;
  readOnly: boolean;
  onSaved: (message: string) => void;
}) {
  // What was just picked, until the save comes back.
  const [picked, setPicked] = useState<boolean | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const on = picked ?? night.on;
  const id = `night-${night.date}`;

  async function change(next: boolean) {
    setFailure(null);
    setPicked(next);
    try {
      const result = await setNight(night.date, next);
      if (result.status === "failed") setFailure(result.message);
      else onSaved(result.message);
    } catch {
      setFailure(OFFLINE);
    } finally {
      setPicked(null);
    }
  }

  return (
    <li className="space-y-2 px-4 py-2">
      <div className="flex items-center gap-4">
        <label htmlFor={id} className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center justify-between gap-3">
          <span className={on ? "font-medium" : "font-medium text-muted-foreground line-through"}>
            <span className="sr-only">{month}, </span>
            {night.label}
          </span>
          <span className="text-sm text-muted-foreground">{on ? "Youth" : "No youth"}</span>
        </label>
        <Switch
          id={id}
          checked={on}
          disabled={readOnly || picked !== null}
          onCheckedChange={(next) => void change(next)}
        />
      </div>
      {night.events.map((event) => (
        <Link
          key={event.id}
          href={`/events/${event.id}`}
          className="flex min-h-11 items-center text-sm text-muted-foreground underline underline-offset-4"
        >
          {event.title} is on too
        </Link>
      ))}
      {failure && (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertDescription>{failure}</AlertDescription>
        </Alert>
      )}
    </li>
  );
}
