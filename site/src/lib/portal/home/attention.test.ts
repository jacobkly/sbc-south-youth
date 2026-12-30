import { describe, expect, it } from "vitest";
import type { ErrorGroup } from "./errors";
import { systemAttention, type SystemParts } from "./attention";
import type { StorageOverview } from "./storage";

const NOW = new Date("2027-01-06T18:00:00Z");

const storage = (percent: number, level: "ok" | "warning" | "critical", databaseLevel: "ok" | "warning" = "ok") =>
  ({ percent, level, database: { percent: 85, level: databaseLevel } }) as StorageOverview;

const fine: SystemParts = {
  email: null,
  storage: storage(20, "ok"),
  backup: { state: "none" },
  errors: { groups: [] },
};

const errorAt = (at: string) => ({ groups: [{ id: "1", at } as ErrorGroup] });

describe("systemAttention", () => {
  it("says nothing while everything is fine", () => {
    expect(systemAttention(fine, NOW)).toBeNull();
  });

  it("says nothing about a part that couldn't be read", () => {
    expect(systemAttention({ email: null, storage: null, backup: null, errors: null }, NOW)).toBeNull();
  });

  it("names each part that needs a look, in one notice", () => {
    const parts: SystemParts = {
      email: { level: "warning", title: "82% of this month's email is used", text: "" },
      storage: storage(81, "warning", "warning"),
      backup: null,
      errors: errorAt("2027-01-05T18:00:00Z"),
    };
    expect(systemAttention(parts, NOW)).toEqual({
      level: "warning",
      lines: [
        "82% of this month's email is used.",
        "File storage is 81% full.",
        "The database is 85% full.",
        "Something went wrong in the site or portal this week.",
      ],
    });
  });

  it("treats a late backup or nearly full storage as critical", () => {
    const stale = { state: "stale", at: "", when: "", age: "3 days ago", sizes: "" } as SystemParts["backup"];
    expect(systemAttention({ ...fine, backup: stale }, NOW)).toEqual({
      level: "critical",
      lines: ["The last backup was 3 days ago."],
    });
    expect(systemAttention({ ...fine, storage: storage(96, "critical") }, NOW)?.level).toBe("critical");
  });

  it("leaves errors older than a week to the System screen", () => {
    expect(systemAttention({ ...fine, errors: errorAt("2026-12-28T18:00:00Z") }, NOW)).toBeNull();
  });
});
