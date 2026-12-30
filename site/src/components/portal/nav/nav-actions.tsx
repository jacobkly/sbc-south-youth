"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { AddSheet } from "@/components/portal/nav/add-sheet";
import { navFor, type Nav, type NavUser } from "@/lib/portal/nav-items";

const NavContext = createContext<{ nav: Nav; openAdd: () => void } | null>(null);

function useShell() {
  const shell = useContext(NavContext);
  if (!shell) throw new Error("The navigation needs the app shell around it.");
  return shell;
}

/** What the signed-in person's roles put in the navigation. */
export function useNav(): Nav {
  return useShell().nav;
}

/** Opens the add menu from anywhere in the shell. */
export function useOpenAdd(): () => void {
  return useShell().openAdd;
}

/** The person's navigation and one add menu for the whole shell, whichever bar is showing. */
export function NavProvider({ user, children }: { user: NavUser; children: ReactNode }) {
  const [adding, setAdding] = useState(false);
  const { roles } = user;
  const shell = useMemo(() => ({ nav: navFor(roles), openAdd: () => setAdding(true) }), [roles]);

  return (
    <NavContext value={shell}>
      {children}
      {shell.nav.add.length > 0 && <AddSheet items={shell.nav.add} open={adding} onOpenChange={setAdding} />}
    </NavContext>
  );
}
