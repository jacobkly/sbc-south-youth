/**
 * The words around signing up for a big event, like winter camp. What it
 * costs is on the event, and how to pay is in its sign-up settings, both
 * in the portal, so nobody's payment name is ever in the code.
 */

export const signUps = {
  button: "Join the waitlist",
  /** On the event's page. */
  how: "Join the waitlist, then pay to get your spot. First come, first served.",
  full: "Every spot is taken",
  closed: "Sign-ups are closed",

  you: "Who’s coming?",
  parent: "Your parent or guardian",
  // TODO(leadership): approve the permission wording.
  agreed: "They know I’m signing up and said yes.",
  emergency: "Just in case",
  food: "Anything we should know about food?",
  other: "Anything else we should know?",
  finePrint: "Only the people running this see your answers.",

  done: {
    waitlisted: (name: string) => `You’re on the waitlist, ${name}`,
    already: (name: string) => `You’re already on the list, ${name}`,
    next: "One thing left: pay to get your spot.",
    /** They may have paid since, so never tell them to pay again. */
    nextAlready: "If you’ve paid, you’re all set. If not, pay to get your spot.",
    /** When the portal has no payment instructions yet. */
    ask: "Message us on Instagram and we’ll tell you how to pay.",
    note: "Put your first and last name in the payment note, so we know it’s you.",
    confirm: "We check payments by hand, so give us a day or two. Then you’re in.",
    screenshot: "Take a screenshot of this page so you have it.",
    questions: "Questions? Message us",
    another: "Sign up someone else",
  },
} as const;

/** Why a sign-up didn't go through. */
export const signUpFailures = {
  full: "The last spot was just taken, so this didn’t go through.",
  closed: "Sign-ups just closed, so this didn’t go through.",
  staging: "This is the test site, so sign-ups don’t save here.",
};
