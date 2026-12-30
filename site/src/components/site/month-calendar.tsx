import { cacheLife } from "next/cache";
import { sunday } from "@/content/schedule";
import { calendarMonths } from "@/lib/calendar";
import { getEvents, getSchedule } from "@/lib/content/loaders";
import { formatClock, weekdayName } from "@/lib/schedule";
import { Calendar } from "./calendar";

/** "Fridays at 7:30 PM". */
export function everyWeek({ weekday, startTime }: { weekday: number; startTime: string }): string {
  return `${weekdayName(weekday, { plural: true })} at ${formatClock(startTime)}`;
}

/** The calendar with this month and the next few, from the schedule and the portal's events. */
export async function MonthCalendar() {
  "use cache";
  cacheLife("feed");

  const [gatherings, events] = await Promise.all([getSchedule(), getEvents()]);
  const months = calendarMonths({ gatherings, sunday, events, now: new Date() });
  const weekly = [...gatherings, sunday].map((night) => ({ title: night.title, when: everyWeek(night) }));
  return <Calendar months={months} weekly={weekly} />;
}
