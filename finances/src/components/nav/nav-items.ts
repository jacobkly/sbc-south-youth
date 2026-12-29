import {
  ChartColumnIcon,
  HandCoinsIcon,
  HistoryIcon,
  HouseIcon,
  ImportIcon,
  PlusIcon,
  ReceiptIcon,
  ReceiptTextIcon,
  SettingsIcon,
  TagIcon,
  UserRoundIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import type { Destination } from "@/lib/destinations";
import type { Enums } from "@/lib/database.types";

export type NavItem = { href: string; label: string; icon: LucideIcon; adminOnly?: boolean };

/**
 * The signed-in user, as the navigation shows them. `requester` means they
 * were given the requester role, so they get their own requests too.
 */
export type NavUser = {
  id: string;
  role: Enums<"user_role">;
  requester: boolean;
  roleLabel: string;
  name: string;
  avatarPath: string | null;
  /** The places the app switcher offers, finances among them. */
  destinations: Destination[];
};

export const DASHBOARD: NavItem = { href: "/admin", label: "Home", icon: HouseIcon };
export const REQUESTS: NavItem = { href: "/admin/requests", label: "Requests", icon: ReceiptTextIcon };
export const NEW_REQUEST: NavItem = { href: "/admin/requests/new", label: "New", icon: PlusIcon, adminOnly: true };
export const INCOME: NavItem = { href: "/admin/income", label: "Income", icon: HandCoinsIcon };
export const PAYEES: NavItem = { href: "/admin/payees", label: "Payees", icon: UsersIcon };
export const REPORTS: NavItem = { href: "/admin/reports", label: "Reports", icon: ChartColumnIcon };
export const ACTIVITY: NavItem = { href: "/admin/activity", label: "Activity", icon: HistoryIcon, adminOnly: true };
export const SETTINGS: NavItem = { href: "/admin/settings", label: "Settings", icon: SettingsIcon };
const TAGS: NavItem = { href: "/admin/settings/tags", label: "Tags", icon: TagIcon };
const IMPORT: NavItem = { href: "/admin/settings/import", label: "Import", icon: ImportIcon, adminOnly: true };
export const ACCOUNT: NavItem = { href: "/account", label: "Account", icon: UserRoundIcon };
export const MY_REQUESTS: NavItem = { href: "/my", label: "My requests", icon: ReceiptIcon };
export const MY_NEW_REQUEST: NavItem = { href: "/my/new", label: "New", icon: PlusIcon };

export function isActive(pathname: string, href: string): boolean {
  if (href === DASHBOARD.href) return pathname === DASHBOARD.href;
  if (href === REQUESTS.href && pathname.startsWith(NEW_REQUEST.href)) return false;
  if (href === MY_REQUESTS.href && pathname.startsWith(MY_NEW_REQUEST.href)) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Whether a phone tab shows as current. Payees sit beside Requests on a phone, so they light it too. */
export function isTabActive(pathname: string, item: NavItem): boolean {
  return isActive(pathname, item.href) || (item === REQUESTS && isActive(pathname, PAYEES.href));
}

/** What the navigation shows someone, from the phone's bars to the desktop sidebar. */
export type Nav = {
  /** Where the logo goes. */
  home: NavItem;
  /** What the plus starts, if they can start a request. */
  create: NavItem | null;
  /** The plus opens a menu of everything they can add, not just `create`. */
  addMenu: boolean;
  /** The phone's tab bar, on either side of the plus. */
  tabs: { left: NavItem[]; right: NavItem[] };
  /** Icons in the phone's top bar. */
  shortcuts: NavItem[];
  /** The rail and sidebar's list. */
  main: NavItem[];
  /** Their own requests, for a team member who has some. In `main`, and in the phone's account menu. */
  own: NavItem[];
  /** The account menu. */
  menu: NavItem[];
  /** They can search requests and payees. */
  search: boolean;
};

/**
 * The navigation for someone's role. Hiding an item is only a convenience;
 * RLS blocks the data, and each page checks access itself.
 */
export function navFor({ role, requester }: Pick<NavUser, "role" | "requester">): Nav {
  if (role === "member") {
    return {
      home: MY_REQUESTS,
      create: MY_NEW_REQUEST,
      addMenu: false,
      tabs: { left: [MY_REQUESTS], right: [ACCOUNT] },
      shortcuts: [],
      main: [MY_REQUESTS],
      own: [],
      menu: [ACCOUNT],
      search: false,
    };
  }

  const admin = role === "admin";
  const allowed = (item: NavItem) => !item.adminOnly || admin;
  const own = requester ? [MY_REQUESTS] : [];
  return {
    home: DASHBOARD,
    create: admin ? NEW_REQUEST : requester ? MY_NEW_REQUEST : null,
    addMenu: admin,
    tabs: { left: [DASHBOARD, REQUESTS], right: [INCOME, REPORTS] },
    shortcuts: [ACTIVITY].filter(allowed),
    main: [DASHBOARD, REQUESTS, INCOME, REPORTS, PAYEES, ACTIVITY, ...own].filter(allowed),
    own,
    menu: [ACCOUNT, SETTINGS],
    search: true,
  };
}

/** Every page someone can go to from search. */
export function placesFor(user: Pick<NavUser, "role" | "requester">): NavItem[] {
  const { create, main, menu } = navFor(user);
  const more = [TAGS, IMPORT].filter((item) => !item.adminOnly || user.role === "admin");
  return [...main, ...(create ? [{ ...create, label: "New request" }] : []), ...menu, ...more];
}
