"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { REQUESTS, type Request, type Status } from "./data";

export type StyleKey = "a" | "b" | "c";
export type Screen = "home" | "requests" | "income" | "payees" | "reports" | "activity";
export type SheetName = "create" | "find" | "account" | "report" | { request: string } | { create: string } | null;

type Lab = {
  requests: Request[];
  setStatus: (ref: string, status: Status, message: string) => void;
  sheet: SheetName;
  open: (sheet: SheetName) => void;
  filter: QueueFilter;
  setFilter: (filter: QueueFilter) => void;
  message: string;
  say: (message: string) => void;
};

const LabContext = createContext<Lab | null>(null);

/** Holds the sample requests and the open sheet, so a pick in one style carries to the next. Nothing is saved. */
export function LabProvider({ children }: { children: ReactNode }) {
  const [requests, setRequests] = useState(REQUESTS);
  const [sheet, open] = useState<SheetName>(null);
  const [filter, setFilter] = useState<QueueFilter>("all");
  const [message, say] = useState("");
  const setStatus = useCallback((ref: string, status: Status, text: string) => {
    setRequests((rows) =>
      rows.map((row) => (row.ref === ref ? { ...row, status, paid: status === "paid" ? "2026-12-29" : row.paid } : row)),
    );
    say(text);
  }, []);
  const value = useMemo(
    () => ({ requests, setStatus, sheet, open, filter, setFilter, message, say }),
    [requests, setStatus, sheet, filter, message],
  );
  return <LabContext value={value}>{children}</LabContext>;
}

export function useLab() {
  const lab = useContext(LabContext);
  if (!lab) throw new Error("useLab needs LabProvider");
  return lab;
}

export const STATUS: Record<Status, { label: string; color: string }> = {
  approved: { label: "To pay", color: "var(--status-pay)" },
  submitted: { label: "To review", color: "var(--status-review)" },
  needs_info: { label: "Needs info", color: "var(--status-info)" },
  paid: { label: "Paid", color: "var(--status-good)" },
  rejected: { label: "Rejected", color: "var(--status-bad)" },
  draft: { label: "Draft", color: "var(--muted-foreground)" },
};

export const WAITING: Status[] = ["approved", "submitted", "needs_info"];

/** What's waiting, by status, with counts and totals. */
export function useWaiting() {
  const { requests } = useLab();
  const groups = WAITING.map((status) => {
    const rows = requests.filter((r) => r.status === status);
    return { status, rows, count: rows.length, cents: rows.reduce((t, r) => t + r.cents, 0) };
  });
  return {
    groups,
    rows: groups.flatMap((g) => g.rows),
    count: groups.reduce((t, g) => t + g.count, 0),
    cents: groups.reduce((t, g) => t + g.cents, 0),
  };
}

export type QueueFilter = "all" | Status;

/** The request list behind search and the status filters. */
export function useQueue() {
  const { requests, filter, setFilter } = useLab();
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase();
  const rows = requests
    .filter((r) => filter === "all" || r.status === filter)
    .filter((r) => !words || [r.payee, r.vendor, r.what, r.ref, r.tag ?? ""].join(" ").toLowerCase().includes(words))
    .sort((a, b) => b.date.localeCompare(a.date));
  const filters: { key: QueueFilter; label: string; count: number }[] = [
    { key: "all", label: "All", count: requests.length },
    ...(["approved", "submitted", "needs_info", "paid", "rejected"] as const).map((key) => ({
      key,
      label: STATUS[key].label,
      count: requests.filter((r) => r.status === key).length,
    })),
  ];
  return { filter, setFilter, query, setQuery, rows, filters };
}
