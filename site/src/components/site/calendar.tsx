"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { CalendarDay, CalendarMonth } from "@/lib/calendar";
import s from "./calendar.module.css";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** One month at a time. Every month arrives with the page, so flipping through them is instant. */
export function Calendar({ months, weekly }: { months: CalendarMonth[]; weekly: { title: string; when: string }[] }) {
  const [at, setAt] = useState(0);
  const month = months[at];

  return (
    <div className={s.calendar}>
      <div className={s.month}>
        <h2 aria-live="polite">
          {month.name}
        </h2>
        <div>
          <button type="button" aria-label="Previous month" disabled={at === 0} onClick={() => setAt(at - 1)}>
            <ArrowLeft aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Next month"
            disabled={at === months.length - 1}
            onClick={() => setAt(at + 1)}
          >
            <ArrowRight aria-hidden />
          </button>
        </div>
      </div>

      <table className={s.grid}>
        <caption className="sr-only">
          {month.name} {month.year}
        </caption>
        <thead>
          <tr>
            {WEEKDAYS.map((day) => (
              <th key={day} scope="col">
                <abbr title={day}>{day.slice(0, 3)}</abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {/* Always six weeks, so the page doesn't jump between months. */}
          {Array.from({ length: 6 }, (_, week) => (
            <tr key={week}>
              {WEEKDAYS.map((name, weekday) => {
                const date = week * 7 + weekday - month.blanks + 1;
                if (date < 1 || date > month.days.length) return <td key={name} />;
                return <Day key={name} date={date} day={month.days[date - 1]} />;
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className={s.key}>
        {month.off.length > 0 && (
          <li className={s.keyPlain}>
            <h3>No youth</h3>
            {month.off.map((date) => (
              <p key={date}>{date}</p>
            ))}
          </li>
        )}
        {month.events.map((event) => (
          <li key={event.slug}>
            <h3>
              <Link href={`/events/${event.slug}`}>{event.title}</Link>
            </h3>
            <p>{event.when}</p>
          </li>
        ))}
        {weekly.map((night, index) => (
          <li key={night.title} className={index === 0 ? s.keyYouth : s.keyPlain}>
            <h3>{night.title}</h3>
            <p>{night.when}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Day({ date, day }: { date: number; day: CalendarDay | null }) {
  const label = (
    <>
      {date}
      {day && <span className="sr-only">, {day.says}</span>}
    </>
  );
  return (
    <td className={day ? `${s[day.kind]} ${day.youthToo ? s.youthToo : ""}` : undefined}>
      {day?.slug ? <Link href={`/events/${day.slug}`}>{label}</Link> : label}
    </td>
  );
}
