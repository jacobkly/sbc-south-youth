/**
 * Each page's name, search description, and headline. The page, its tab
 * title, and its link preview image all read from here, so they match.
 *
 * Headlines name the thing or state a fact, with no slogans and no
 * trailing period.
 */

export type PageCopy = {
  path: string;
  /** The tab title, the name in search results, and the label on the link preview, like "Plan a Visit". */
  title: string;
  /** The line under the title in search results and link previews. */
  description: string;
  /** The big headline at the top of the page. */
  heading: string;
};

export const pages = {
  visit: {
    path: "/visit",
    title: "Plan a Visit",
    description: "Youth is Fridays at 7:30 PM. Where to park, what the night looks like, and what to expect.",
    heading: "Your first Friday",
  },
  thisWeek: {
    path: "/this-week",
    title: "Events",
    description: "What’s coming up at SBC South Youth, and a calendar you can add to your phone.",
    heading: "What’s coming up",
  },
  about: {
    path: "/about",
    title: "About",
    description: "What we believe, who youth is for, and when the whole church meets.",
    heading: "About us",
  },
  beliefs: {
    path: "/what-we-believe",
    title: "What We Believe",
    description: "What SBC South Youth and Seattle Bethany Church believe, in plain words.",
    heading: "What we believe",
  },
  parents: {
    path: "/parents",
    title: "Parents",
    description: "Pick-up times, who leads youth, and how to reach us.",
    heading: "For parents",
  },
  connect: {
    path: "/connect",
    title: "Get Involved",
    description: "Ways to serve, Bible studies, and the group chat.",
    heading: "Get involved",
  },
  contact: {
    path: "/contact",
    title: "Contact",
    description: "How to reach SBC South Youth.",
    heading: "Say hi",
  },
  give: {
    path: "/give",
    title: "Give",
    description: "How to give to SBC South Youth, and what it goes toward.",
    heading: "Give",
  },
  privacy: {
    path: "/privacy",
    title: "Privacy",
    description: "What our forms ask for, why, and how long we keep it.",
    heading: "Privacy",
  },
  links: {
    path: "/links",
    title: "Links",
    description: "Plan a visit, see what’s coming up, and find SBC South Youth on Instagram.",
    heading: "SBC South Youth",
  },
} satisfies Record<string, PageCopy>;
