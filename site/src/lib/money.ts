const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** Formats integer cents as USD, e.g. 123456 -> "$1,234.56". */
export function formatCents(cents: number): string {
  return usd.format(cents / 100);
}

/** The same without empty cents, for a price in a sentence, e.g. 4000 -> "$40". */
export function formatPrice(cents: number): string {
  return formatCents(cents).replace(/\.00$/, "");
}

/** Parses "40", "$40.00", or "1,234.5" into cents. Null when it isn't an amount above zero. */
export function parseCents(input: string): number | null {
  const match = /^(\d{1,9})(?:\.(\d{0,2}))?$/.exec(input.replace(/[$,\s]/g, ""));
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return cents > 0 ? cents : null;
}

/** Cents as a form field holds them, e.g. 4000 -> "40" and 4050 -> "40.50". */
export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(/\.00$/, "");
}
