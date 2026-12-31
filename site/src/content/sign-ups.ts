/**
 * The words around signing up for an event, like winter camp. What it
 * costs and how to pay are in the event's sign-up settings in the portal,
 * so nobody's payment name is ever in the code.
 */

export const signUps = {
  button: { open: "Sign up", full: "Join the waitlist" },
  /** On the event's page. */
  how: {
    free: "First come, first served.",
    paid: "You’ll pay when you sign up. First come, first served.",
  },
  full: "Every spot is taken",
  fullHow: "Join the waitlist, and we’ll reach out if a spot opens up. You only pay if you get one.",
  closed: "Sign-ups are closed",

  you: "Who’s coming?",
  parent: "Your parent or guardian",
  // TODO(leadership): approve the permission wording.
  agreed: "They know I’m signing up and said yes.",
  emergency: "Just in case",
  notes: "Anything else?",
  food: "Anything we should know about food?",
  other: "Anything else we should know?",
  finePrint: "Only the people running this see your answers.",

  /** After signing up for something that costs money. */
  pay: {
    unpaid: (name: string) => `One more step, ${name}`,
    unpaidWhy: "Pay now, or pick cash below, and you’ll have a spot.",
    already: (name: string) => `You already signed up, ${name}`,
    /** They may have paid since, so never tell them to pay again. */
    alreadyWhy: "If you already told us how you’re paying, you’re done. If not, finish here.",
    how: "How to pay",
    /** When the portal has no payment instructions. */
    ask: "Message us on Instagram and we’ll tell you how to pay.",
    done: "Your payment",
    legend: "How are you paying?",
    methods: [
      { value: "cash_app", label: "I paid with Cash App" },
      { value: "zelle", label: "I paid with Zelle" },
      { value: "cash", label: "I’ll pay cash" },
    ],
    payer: "Name on the account",
    payerHint: "It might be your parent’s. We use it to find your payment.",
    button: "Get my spot",
    later: "Not ready to pay? Sign up again later with the same name and phone number. We can’t hold a spot until then.",
    // TODO(leadership): approve the refund wording.
    refundTitle: "Refunds",
    refund:
      "If you can’t make it, message us before it starts and we’ll refund you. If something comes up while you’re there, talk to a leader. We can’t give refunds after it’s over.",
  },

  done: {
    registered: (name: string) => `You’re in, ${name}`,
    waitlisted: (name: string) => `You’re on the waitlist, ${name}`,
    already: (name: string) => `You already signed up, ${name}`,
    free: "We have you down. See you there.",
    paid: "We’ll check that your payment came through, and reach out if we can’t find it.",
    cash: "We have you down for cash.",
    wait: "We’ll reach out if a spot opens up. Don’t pay until then.",
    /** The last spot went while they were paying. */
    waitPaid: "The last spot went while you were paying. We’ll reach out about a spot or your money back.",
    nothingElse: "There’s nothing else to do.",
    screenshot: "Take a screenshot of this page so you have it.",
    questions: "Questions? Message us",
    another: "Sign up someone else",
  },
} as const;

/** Why a sign-up didn't go through. */
export const signUpFailures = {
  closed: "Sign-ups just closed, so this didn’t go through.",
  payClosed: "It’s too late to finish this here. Message us on Instagram.",
  staging: "This is the test site, so sign-ups don’t save here.",
};
