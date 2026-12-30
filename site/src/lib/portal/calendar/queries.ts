import "server-only";
import type { IsoDate } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

/** The coming nights that are off, as the signed-in site editor. RLS gives anyone else nothing. */
export async function loadNightsOff(today: IsoDate): Promise<IsoDate[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("site")
    .from("nights_off")
    .select("night")
    .gte("night", today)
    .order("night");
  if (error) throw error;
  return data.map(({ night }) => night);
}

/** Which of these nights are off, for site editors and the Attendance role. */
export async function findNightsOff(nights: readonly IsoDate[]): Promise<IsoDate[]> {
  if (nights.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("site")
    .from("nights_off")
    .select("night")
    .in("night", [...nights])
    .order("night");
  if (error) throw error;
  return data.map(({ night }) => night);
}
