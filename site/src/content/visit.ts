import type { FaqItem } from "@/lib/content/types";

/** The Plan a Visit page. Times and the address come from the schedule and site facts. */
export const visit = {
  gettingHere: "The parking lot is right at the front door. Walk in, and the main sanctuary is right ahead.",

  /** What a night looks like, in order. */
  night: [
    { title: "Worship", body: "We start by singing together." },
    { title: "Messages about Jesus", body: "Everyone hears them together. Service ends around 9." },
    { title: "The cafe and hanging out", body: "The cafe’s open, and sometimes there’s food. People stay until 9:30 or 10." },
  ],

  meetALeader: "You don’t need to sign up or bring anything. When you walk in, just ask. If you want to talk to a leader, anyone can point you to one.",

  faq: [
    { question: "What should I wear?", answer: "Whatever you’d wear to school or to hang out with friends." },
    { question: "Do I need to know anyone?", answer: "No. Lots of people come on their own the first time." },
    {
      question: "Do I have to sing or pray out loud?",
      answer: "No. Join in as much or as little as you want.",
    },
    {
      question: "What if I have allergies?",
      answer: "We don’t keep track of allergies, so check before you eat.",
    },
  ] satisfies FaqItem[],
};
