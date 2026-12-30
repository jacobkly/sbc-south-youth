import { MailIcon, MessageSquareTextIcon, PhoneIcon } from "lucide-react";
import { Button } from "@/components/portal/ui/button";
import { phoneHref } from "@/lib/portal/messages/list";

const BUTTON = "h-11 min-w-0 flex-1 px-3 sm:flex-none sm:px-5";

/** A mailto link that keeps the address as one, even with ? or & in it. */
function mailtoHref(email: string): string {
  return `mailto:${email.split("@").map(encodeURIComponent).join("@")}`;
}

/** Email, Call, and Text, for whichever of an address and a phone number there is. */
export function ContactButtons({ email, phone }: { email: string | null; phone: string | null }) {
  const call = phone ? phoneHref(phone, "tel") : null;
  const text = phone ? phoneHref(phone, "sms") : null;
  return (
    <div className="flex gap-2">
      {email && (
        <Button asChild variant="outline" className={BUTTON}>
          <a href={mailtoHref(email)}>
            <MailIcon aria-hidden />
            Email
          </a>
        </Button>
      )}
      {call && (
        <Button asChild variant="outline" className={BUTTON}>
          <a href={call}>
            <PhoneIcon aria-hidden />
            Call
          </a>
        </Button>
      )}
      {text && (
        <Button asChild variant="outline" className={BUTTON}>
          <a href={text}>
            <MessageSquareTextIcon aria-hidden />
            Text
          </a>
        </Button>
      )}
    </div>
  );
}
