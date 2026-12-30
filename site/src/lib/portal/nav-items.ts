import {
  CalendarDaysIcon,
  CalendarPlusIcon,
  ClipboardListIcon,
  GaugeIcon,
  HistoryIcon,
  HouseIcon,
  InboxIcon,
  SettingsIcon,
  Tally5Icon,
  UserPlusIcon,
  UserRoundIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import { contactForm } from "@/content/site";
import type { Destination } from "./destinations";
import { hasRole, type AppRole } from "./roles";

/**
 * A link in the portal's navigation. With roles, only those roles (and
 * owners) see it. `also` lists other sections that live under it, and
 * `words` is what else someone might type to find it.
 */
export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  roles?: AppRole[];
  also?: string[];
  words?: string;
};

/** Something the plus adds, with a line on what it is. */
export type AddItem = NavItem & { hint: string };

/** The signed-in person, as the navigation shows them. */
export type NavUser = {
  roles: AppRole[];
  name: string;
  avatarPath: string | null;
  /** The places the app switcher offers, this app first. */
  destinations: Destination[];
};

export const HOME: NavItem = { href: "/", label: "Home", icon: HouseIcon };
export const EVENTS: NavItem = {
  href: "/events",
  label: "Events",
  icon: CalendarDaysIcon,
  roles: ["site_editor"],
  also: ["/calendar"],
  words: "calendar fridays nights off",
};
export const FORMS: NavItem = {
  href: "/forms",
  label: "Forms",
  icon: ClipboardListIcon,
  roles: ["owner"],
  words: "sign-ups signups registration waitlist camp payments",
};
export const ATTENDANCE: NavItem = {
  href: "/attendance",
  label: "Attendance",
  icon: Tally5Icon,
  roles: ["attendance", "finance_viewer"],
  words: "headcount count",
};
export const MESSAGES: NavItem = {
  href: "/messages",
  label: "Messages",
  icon: InboxIcon,
  roles: ["site_messages"],
  words: "inbox contact",
};
export const PEOPLE: NavItem = {
  href: "/people",
  label: "People",
  icon: UsersIcon,
  roles: ["owner"],
  words: "roles access invite leaders",
};
export const ACTIVITY: NavItem = {
  href: "/activity",
  label: "Activity",
  icon: HistoryIcon,
  roles: ["finance_viewer", "site_editor", "site_messages"],
  words: "history log changes",
};
export const SYSTEM: NavItem = {
  href: "/system",
  label: "System",
  icon: GaugeIcon,
  roles: ["owner"],
  words: "storage backups errors email",
};
export const SETTINGS: NavItem = {
  href: "/settings",
  label: "Settings",
  icon: SettingsIcon,
  words: "theme home screen install",
};
export const ACCOUNT: NavItem = {
  href: "/account",
  label: "Account",
  icon: UserRoundIcon,
  words: "password name picture two-step",
};

const SECTIONS = [HOME, EVENTS, FORMS, ATTENDANCE, MESSAGES, PEOPLE, ACTIVITY, SYSTEM];

/**
 * The portal's sections, in the sidebar's order. Messages is only there
 * while the site has a form that sends some. Settings and Account sit apart,
 * in the account menu. Finances' PORTAL_SECTIONS lists the same ones.
 */
export function sectionsWith(messages: boolean): NavItem[] {
  return SECTIONS.filter((item) => item !== MESSAGES || messages);
}

export const MAIN_ITEMS: NavItem[] = sectionsWith(contactForm);

const ADD_ITEMS: AddItem[] = [
  {
    href: "/events/new",
    label: "Event",
    icon: CalendarPlusIcon,
    roles: ["site_editor"],
    hint: "Something with a date and a place",
  },
  {
    href: "/attendance",
    label: "Headcount",
    icon: Tally5Icon,
    roles: ["attendance"],
    hint: "How many came to youth",
  },
  { href: "/people/invite", label: "Person", icon: UserPlusIcon, roles: ["owner"], hint: "Invite someone to help" },
];

/** What a phone's tabs hold, most used first. A phone has room for four and the plus. */
const TAB_ORDER = [HOME, EVENTS, ATTENDANCE, PEOPLE, MESSAGES, ACTIVITY];
const TAB_COUNT = 4;

/** Screens that share a title on phones, so the one without a tab is still one tap away. */
const PAIRS: [NavItem, NavItem][] = [[EVENTS, FORMS]];

/** What the navigation shows someone, from the phone's bars to the desktop sidebar. */
export type Nav = {
  /** Where the logo goes, and where signing in lands. */
  home: NavItem;
  /** What the plus offers. Empty for people who don't add anything, or whose only screen is where they add it. */
  add: AddItem[];
  /** The phone's tab bar, on either side of the plus. Empty for someone with only one screen. */
  tabs: { left: NavItem[]; right: NavItem[] };
  /** Icons in the phone's top bar. */
  shortcuts: NavItem[];
  /** The rail and sidebar's list. */
  main: NavItem[];
  /** Sections a phone keeps in the account menu, since they're nowhere else on it. */
  phoneMenu: NavItem[];
  /** The account menu. */
  menu: NavItem[];
};

/** Hiding an item is only a convenience: RLS guards the data, and each page checks the role itself. */
export function allowedFor(roles: readonly AppRole[]) {
  return (item: NavItem) => !item.roles || hasRole(roles, ...item.roles);
}

/** The navigation for someone's roles, which stack. */
export function navFor(roles: readonly AppRole[], sections: readonly NavItem[] = MAIN_ITEMS): Nav {
  const allowed = allowedFor(roles);
  const menu = [ACCOUNT, SETTINGS];
  const places = sections.filter(allowed);

  // Someone who only counts heads has one screen, so it's their home and there's nothing to move between.
  if (places.length === 2 && places.includes(ATTENDANCE)) {
    return {
      home: ATTENDANCE,
      add: [],
      tabs: { left: [], right: [] },
      shortcuts: [],
      main: [ATTENDANCE],
      phoneMenu: [],
      menu,
    };
  }

  // Everyone else who can add something edits the site. A count alone is entered on its own screen.
  const add = places.includes(EVENTS) ? ADD_ITEMS.filter(allowed) : [];
  let tabs = TAB_ORDER.filter((item) => places.includes(item)).slice(0, TAB_COUNT);
  // The plus sits in the middle, so it needs as many tabs on each side.
  if (add.length > 0 && tabs.length % 2 === 1) tabs = tabs.slice(0, -1);
  const half = Math.ceil(tabs.length / 2);
  const shortcuts = [ACTIVITY].filter((item) => places.includes(item) && !tabs.includes(item));
  const nav: Nav = {
    home: HOME,
    add,
    tabs: { left: tabs.slice(0, half), right: tabs.slice(half) },
    shortcuts,
    main: places,
    phoneMenu: [],
    menu,
  };
  const shown = [...tabs, ...shortcuts, ...tabs.map((tab) => besideOnPhones(nav, tab))];
  return { ...nav, phoneMenu: places.filter((item) => !shown.includes(item)) };
}

/** Every place someone can go, for the search sheet: their sections, then Account and Settings. */
export function placesFor(nav: Nav): NavItem[] {
  return [...nav.main, ...nav.menu];
}

/** Whether search is worth showing: not to someone with a single screen. */
export function canSearch(nav: Nav): boolean {
  return nav.main.length > 1;
}

/** The places that match what's typed, by name or by what's in them. */
export function findPlaces(nav: Nav, term: string): NavItem[] {
  const needle = term.trim().toLowerCase();
  if (!needle) return placesFor(nav);
  const starts = (text: string) => text.toLowerCase().split(" ").some((word) => word.startsWith(needle));
  return placesFor(nav).filter(
    (item) => item.label.toLowerCase().includes(needle) || (item.words !== undefined && starts(item.words)),
  );
}

/** Whether a nav item is the current page or the section it's in. */
export function isActive(pathname: string, item: Pick<NavItem, "href" | "also">): boolean {
  if (item.href === HOME.href) return pathname === HOME.href;
  return [item.href, ...(item.also ?? [])].some((href) => pathname === href || pathname.startsWith(`${href}/`));
}

/** The screen that shares this one's title on phones, when this person can open it and it has no tab of its own. */
export function besideOnPhones(nav: Nav, item: NavItem): NavItem | null {
  const pair = PAIRS.find((both) => both.includes(item));
  if (!pair) return null;
  const other = pair[0] === item ? pair[1] : pair[0];
  const tabs = [...nav.tabs.left, ...nav.tabs.right];
  if (!nav.main.includes(other) || (tabs.includes(item) && tabs.includes(other))) return null;
  return other;
}

/** Whether a phone tab or menu row shows as current. The screen beside it on phones lights it too. */
export function isActiveOnPhones(pathname: string, nav: Nav, item: NavItem): boolean {
  const beside = besideOnPhones(nav, item);
  return isActive(pathname, item) || (beside !== null && isActive(pathname, beside));
}
