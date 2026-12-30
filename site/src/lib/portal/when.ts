import { addDays, formatTime, formatWeekdayDate, laDateOf, todayInLA } from "@/lib/dates";

/** "today at 4:10 PM", "yesterday at 9:00 AM", or "Fri, Jan 9 at 7:00 PM", in Los Angeles. */
export function when(instant: Date | string, now: Date): string {
  const today = todayInLA(now);
  const date = laDateOf(instant);
  const day =
    date === today
      ? "today"
      : date === addDays(today, 1)
        ? "tomorrow"
        : date === addDays(today, -1)
          ? "yesterday"
          : formatWeekdayDate(date, today);
  return `${day} at ${formatTime(instant)}`;
}
