import { formatPrice } from "@/lib/money";
import { phoneHref } from "@/lib/portal/messages/list";
import type { Registration } from "./list";
import type { SignUpSettings } from "./settings";

export type Reminder = {
  /** Opens a text with the words filled in. The owner reads it over and sends it from their own phone. */
  href: string;
  /** Under 18, it goes to their parent. */
  toParent: boolean;
};

/**
 * A text asking someone to pay: either to get their spot, or because they
 * have one and still owe. Null when there's no number to text.
 */
export function reminderFor(
  person: Pick<
    Registration,
    "first_name" | "phone" | "is_minor" | "guardian_phone" | "status" | "pay_method"
  >,
  eventTitle: string,
  settings: Pick<SignUpSettings, "price_cents" | "how_to_pay">,
): Reminder | null {
  const toParent = person.is_minor && person.guardian_phone !== null;
  const number = phoneHref((toParent ? person.guardian_phone : null) ?? person.phone, "sms");
  if (!number) return null;

  const price = settings.price_cents === null ? "the payment" : formatPrice(settings.price_cents);
  const lines = [`Hi${toParent ? "" : ` ${person.first_name}`}, this is SBC South Youth.`];
  if (person.status === "registered") {
    lines.push(`${toParent ? `${person.first_name} has` : "You have"} a spot for ${eventTitle}, and we still need ${price}.`);
    if (person.pay_method === "cash") lines.push("You can bring cash to youth.");
    else if (settings.how_to_pay) lines.push(settings.how_to_pay);
  } else {
    lines.push(
      `${toParent ? `${person.first_name}'s` : "Your"} spot for ${eventTitle} isn't saved until we get ${price}.`,
    );
    if (settings.how_to_pay) lines.push(settings.how_to_pay);
  }
  // iPhones want "&body" after the number and Android wants "?body". Both take this.
  return { href: `${number}?&body=${encodeURIComponent(lines.join(" "))}`, toParent };
}
