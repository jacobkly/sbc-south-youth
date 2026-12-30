"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { AddSheet } from "@/components/nav/add-sheet";
import { navFor, type NavUser } from "@/components/nav/nav-items";
import { SearchSheet } from "@/components/nav/search-sheet";

type NavActions = { openAdd: () => void; openSearch: () => void };

const NavActionsContext = createContext<NavActions | null>(null);

/** Opens the add menu or search from anywhere in the shell. */
export function useNavActions(): NavActions {
  const actions = useContext(NavActionsContext);
  if (!actions) throw new Error("useNavActions needs the app shell around it.");
  return actions;
}

/** The add menu and search, once for the whole shell, whichever navigation is showing. */
export function NavActionsProvider({ user, children }: { user: NavUser; children: ReactNode }) {
  const nav = navFor(user);
  const [adding, setAdding] = useState(false);
  const [searching, setSearching] = useState(false);
  const actions = useMemo(() => ({ openAdd: () => setAdding(true), openSearch: () => setSearching(true) }), []);

  return (
    <NavActionsContext value={actions}>
      {children}
      {nav.addMenu && <AddSheet open={adding} onOpenChange={setAdding} />}
      {nav.search && <SearchSheet user={user} open={searching} onOpenChange={setSearching} />}
    </NavActionsContext>
  );
}
