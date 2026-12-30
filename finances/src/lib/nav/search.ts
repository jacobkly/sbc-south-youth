import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import type { RequestStatus } from "@/lib/requests/format";
import { containsPattern, ownDraftsFilter, searchFilter } from "@/lib/requests/queue";

const MAX_REQUESTS = 6;
const MAX_PAYEES = 4;
/** Enough payees that a common first name still finds everyone's requests. */
const PAYEE_LOOKUP = 50;

export type SearchMatches = {
  requests: {
    id: string;
    status: RequestStatus;
    amount_cents: number;
    vendor: string | null;
    description: string | null;
    payee: { full_name: string } | null;
  }[];
  payees: { id: string; full_name: string }[];
};

/**
 * The newest requests and the payees that match, for the search sheet. It
 * matches what the queue's own search does, and drafts show only to
 * `userId`, who started them. Throws if a query fails.
 */
export async function searchEverything(
  supabase: SupabaseClient<Database>,
  term: string,
  userId: string,
): Promise<SearchMatches> {
  const payees = await supabase
    .from("payees")
    .select("id, full_name")
    .ilike("full_name", containsPattern(term))
    .order("full_name")
    .limit(PAYEE_LOOKUP);
  if (payees.error) throw payees.error;

  const payeeIds = payees.data.map((payee) => payee.id);
  const requests = await supabase
    .from("reimbursement_requests")
    .select("id, status, amount_cents, vendor, description, payee:payees(full_name)")
    .or(ownDraftsFilter(userId))
    .or(searchFilter(term, payeeIds))
    .order("sort_at", { ascending: false })
    .order("request_number", { ascending: false })
    .limit(MAX_REQUESTS);
  if (requests.error) throw requests.error;

  return { requests: requests.data, payees: payees.data.slice(0, MAX_PAYEES) };
}
