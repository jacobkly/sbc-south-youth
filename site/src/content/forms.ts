import type { ContactRole, StudentBand } from "@/lib/forms/schemas";

/**
 * What the message forms say after sending or when they can't, and the
 * messages a link can start the Contact form with (`/contact?topic=...`).
 */

export const sent = {
  contact: { title: (name: string) => `Thanks, ${name}!`, body: "Your message is on its way. We'll write back soon." },
};

/** Who's writing in on the Contact form, as the form and the alert email say it. */
export const roleChoices = [
  { value: "student", label: "Student" },
  { value: "parent", label: "Parent or guardian" },
  { value: "other", label: "Someone else" },
] as const satisfies readonly { value: ContactRole; label: string }[];

/** In school or not, the Join form's optional question. */
export const bandChoices = [
  { value: "hs", label: "In high school" },
  { value: "college", label: "In college" },
  { value: "not-in-school", label: "Not in school" },
] as const satisfies readonly { value: StudentBand; label: string }[];

/** Why a form didn't send. Each one that isn't the person's to fix offers Instagram instead. */
export const failures = {
  notChecked: "We couldn't check that you're a person, so it didn't send. Try again, or message us on Instagram.",
  notLoaded:
    "The check that you're a person didn't finish. Turn off any blocker and try again, or message us on Instagram.",
  notSaved: "That didn't send on our end. Try again in a minute, or message us on Instagram.",
  notSetUp: "This form isn't working right now. Message us on Instagram instead.",
  offline: "That didn't send. Check your connection and try again.",
};

/** The Contact form's box for asking us to take down a photo. A topic link can check it. */
export const takedown = {
  label: "I'm asking you to take down a photo",
};

export const contactTopics: Record<string, { label: string; message: string; takedown?: true }> = {
  parent: {
    label: "A parent's question",
    message: "I'm a parent, and I have a question about ",
  },
  "photo-removal": {
    label: "Photo removal",
    message: "Please take down a photo.\n\nWhere it is (a link or the page): \nWho's in it: ",
    takedown: true,
  },
};
