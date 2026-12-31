import { contactForm } from "./site";

/**
 * The Privacy page. The form lists must match what the forms actually
 * ask for, so update this file whenever a form field changes.
 *
 * TODO(leadership): approve the wording, how long we keep things, and the
 * date below.
 */

export type FormPrivacy = { name: string; collects: string; why: string; kept: string };

export const privacy = {
  updated: "2026-12-30",

  forms: [
    ...(contactForm
      ? [
          {
            name: "Contact",
            collects: "Your name, your email, a phone number if you give one, who you are, and your message.",
            why: "So we can write back. Only the leaders who answer messages can read it.",
            kept: "We delete it 12 months after we’ve answered.",
          },
        ]
      : []),
    {
      name: "Event sign-ups",
      collects:
        "Your name, phone number, email if you give one, and age group. For some events, an emergency contact. If you’re under 18, a parent’s name and phone number too. If you want, anything we should know about food, and anything else. If it costs something, how you’re paying and the name on the account.",
      why: "So we can save your spot, find your payment, and reach the right person if something happens. Only the people running sign-ups can read it.",
      kept: "We delete it 60 days after the event.",
    },
  ] satisfies FormPrivacy[],
};
