/** A count of one kind of thing, like "2 drafts", or nothing for zero. */
function some(count: number, one: string, many: string): string | null {
  if (count === 0) return null;
  return `${count} ${count === 1 ? one : many}`;
}

function sentence(parts: (string | null)[], none: string): string {
  return parts.filter(Boolean).join(", ") || none;
}

/** Where the events stand, for a site editor's Home. */
export function eventsText({ coming, drafts }: { coming: number; drafts: number }): string {
  return sentence([coming > 0 ? `${coming} coming up` : null, some(drafts, "draft", "drafts")], "None coming up");
}
