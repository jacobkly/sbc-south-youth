import { describe, expect, it } from "vitest";
import {
  activityCsv,
  buildActivityDays,
  eventChanges,
  eventTitle,
  groupActivity,
  itemTitle,
  toFeedRow,
  type FeedContext,
  type FeedRow,
} from "./feed";

const ME = "00000000-0000-4000-8000-000000000001";
const OWNER = "00000000-0000-4000-8000-000000000002";
const EDITOR = "00000000-0000-4000-8000-000000000003";
const REQUEST = "00000000-0000-4000-8000-0000000000a1";
const REQUEST_2 = "00000000-0000-4000-8000-0000000000b2";
const REQUEST_3 = "00000000-0000-4000-8000-0000000000b3";
const INVITE = "00000000-0000-4000-8000-0000000000c1";
const PAYEE = "00000000-0000-4000-8000-0000000000d1";
const GONE = "00000000-0000-4000-8000-0000000000e1";
const TITHE = "00000000-0000-4000-8000-00000000f200";
const BAKE_SALE = "00000000-0000-4000-8000-00000000f201";
const CAFE_WEEK = "00000000-0000-4000-8000-00000000f202";
const PAYBACK = "00000000-0000-4000-8000-00000000f203";

let nextId = 0;

/** A feed row with what every row has filled in. */
function row(fields: Partial<FeedRow> & Pick<FeedRow, "action" | "created_at">): FeedRow {
  nextId += 1;
  const entityType = fields.action.startsWith("request.") ? "request" : fields.action.split(".")[0];
  return {
    id: `row-${nextId}`,
    scope: fields.action.startsWith("request.") ? "finances" : "platform",
    actor_id: OWNER,
    entity_type: entityType,
    entity_id: null,
    entity_name: null,
    changes: null,
    note: null,
    from_status: null,
    to_status: null,
    ...fields,
  };
}

function context(overrides: Partial<FeedContext> = {}): FeedContext {
  return {
    meId: ME,
    names: new Map([
      [ME, "Test Me"],
      [OWNER, "Test Owner"],
      [EDITOR, "Test Editor"],
    ]),
    requests: new Map([
      [
        REQUEST,
        {
          id: REQUEST,
          request_number: 12,
          type: "youth",
          amount_cents: 1200,
          vendor: "Test Market",
          description: null,
          payee_name: "Test Payee",
        },
      ],
    ]),
    payeeNames: new Map([[PAYEE, "Test Payee"]]),
    inviteUsers: new Map([[INVITE, EDITOR]]),
    income: new Map([
      [
        TITHE,
        {
          type: "youth_income",
          entry: { kind: "tithe", received_on: "2026-10-02", amount_cents: 4000, method: "zelle", event_name: null },
          deleted: false,
        },
      ],
      [
        BAKE_SALE,
        {
          type: "youth_income",
          entry: { kind: "event", received_on: "2026-10-01", amount_cents: 34000, method: null, event_name: "Bake sale" },
          deleted: true,
        },
      ],
      [
        CAFE_WEEK,
        {
          type: "cafe_week",
          week: {
            week_ending: "2026-09-27",
            sales_cents: 68000,
            returns_cents: 0,
            discounts_cents: 2000,
            gift_card_sales_cents: 0,
            gift_card_redeemed_cents: 0,
            taxes_cents: 0,
            tips_cents: 0,
            fees_cents: 1000,
            source: "square",
            note: "Fall kickoff night",
          },
          deleted: false,
        },
      ],
      [
        PAYBACK,
        {
          type: "cafe_payback",
          payback: {
            kind: "discounts",
            quarter_start: "2026-07-01",
            received_on: "2026-10-01",
            amount_cents: 12000,
            note: "By check",
          },
          deleted: false,
        },
      ],
    ]),
    financesUrl: "https://finances.example.test",
    canOpenPeople: true,
    today: "2026-10-02",
    ...overrides,
  };
}

describe("toFeedRow", () => {
  it("keeps rows with what the feed needs and drops the rest", () => {
    const raw = {
      id: "x",
      created_at: "2026-10-02T17:00:00Z",
      scope: "platform",
      actor_id: null,
      action: "auth.signed_in",
      entity_type: "user",
      entity_id: EDITOR,
      entity_name: "Test Editor",
      changes: null,
      note: null,
      from_status: null,
      to_status: null,
    };
    expect(toFeedRow(raw)?.action).toBe("auth.signed_in");
    expect(toFeedRow({ ...raw, id: null })).toBeNull();
    expect(toFeedRow({ ...raw, scope: "elsewhere" })).toBeNull();
  });
});

describe("eventTitle", () => {
  it("words finance events the way finances does", () => {
    const at = "2026-10-02T17:00:00Z";
    expect(eventTitle(row({ action: "request.recorded_paid", created_at: at }))).toBe("Recorded as paid");
    expect(eventTitle(row({ action: "request.submitted", from_status: "needs_info", created_at: at }))).toBe(
      "Resubmitted",
    );
  });

  it("says what happened to someone's access", () => {
    const at = "2026-10-02T17:00:00Z";
    const access = (from: boolean, to: boolean) => ({ is_active: { from, to } });
    expect(eventTitle(row({ action: "user.updated", changes: access(true, false), created_at: at }))).toBe(
      "Access removed",
    );
    expect(eventTitle(row({ action: "user.updated", changes: access(false, true), created_at: at }))).toBe(
      "Access restored",
    );
    const roles = { roles: { from: ["site_editor"], to: ["site_editor", "site_messages"] } };
    expect(eventTitle(row({ action: "user.updated", changes: roles, created_at: at }))).toBe("Roles changed");
    expect(eventTitle(row({ action: "user.created", created_at: at }))).toBe("Account created");
    expect(eventTitle(row({ action: "user.deleted", created_at: at }))).toBe("Account deleted");
  });

  it("follows an invite from sent to accepted", () => {
    const at = "2026-10-02T17:00:00Z";
    expect(eventTitle(row({ action: "invite.created", created_at: at }))).toBe("Invited");
    const resent = { sent_count: { from: 1, to: 2 } };
    expect(eventTitle(row({ action: "invite.updated", changes: resent, created_at: at }))).toBe("Invite resent");
    const accepted = { status: { from: "pending", to: "accepted" } };
    expect(eventTitle(row({ action: "invite.updated", changes: accepted, created_at: at }))).toBe("Invite accepted");
  });

  it("names sign-ins and downloads", () => {
    const at = "2026-10-02T17:00:00Z";
    expect(eventTitle(row({ action: "auth.signed_in", created_at: at }))).toBe("Signed in");
    expect(eventTitle(row({ action: "export.downloaded", created_at: at }))).toBe("Report downloaded");
    expect(eventTitle(row({ action: "activity.exported", created_at: at }))).toBe("Activity downloaded");
  });

  it("still reads for things the portal will log later", () => {
    const at = "2026-10-02T17:00:00Z";
    expect(eventTitle(row({ action: "photo.deleted", created_at: at }))).toBe("Photo removed");
    expect(eventTitle(row({ action: "photo_place.updated", created_at: at }))).toBe("Photo place changed");
    expect(eventTitle(row({ action: "mystery", created_at: at }))).toBe("mystery");
  });

  it("calls posts heads-ups, the way the site does", () => {
    const at = "2026-10-02T17:00:00Z";
    expect(eventTitle(row({ action: "post.created", created_at: at }))).toBe("Heads-up added");
    expect(eventTitle(row({ action: "post.updated", created_at: at }))).toBe("Heads-up changed");
    expect(eventTitle(row({ action: "post.deleted", created_at: at }))).toBe("Heads-up removed");
    expect(eventTitle(row({ action: "event.updated", created_at: at }))).toBe("Event changed");
  });

  it("says when a heads-up or event goes out or is cancelled", () => {
    const at = "2026-10-02T17:00:00Z";
    const status = (from: string, to: string) => ({ status: { from, to } });
    expect(eventTitle(row({ action: "post.updated", changes: status("draft", "published"), created_at: at }))).toBe(
      "Heads-up published",
    );
    expect(eventTitle(row({ action: "event.updated", changes: status("draft", "published"), created_at: at }))).toBe(
      "Event published",
    );
    expect(
      eventTitle(row({ action: "event.updated", changes: status("published", "cancelled"), created_at: at })),
    ).toBe("Event cancelled");
  });

  it("says a cancelled event is back on, not published again", () => {
    const at = "2026-10-02T17:00:00Z";
    const changes = { status: { from: "cancelled", to: "published" } };
    expect(eventTitle(row({ action: "event.updated", changes, created_at: at }))).toBe("Event back on");
  });
});

describe("eventChanges", () => {
  const at = "2026-10-02T17:00:00Z";

  it("shows roles by name, in the usual order", () => {
    const changes = { roles: { from: ["site_messages"], to: ["site_messages", "finance_viewer"] } };
    expect(eventChanges(row({ action: "user.updated", changes, created_at: at }))).toEqual([
      { label: "Roles", from: "Messages", to: "Finance viewer, Messages" },
    ]);
    const none = { roles: { from: [], to: ["owner"] } };
    expect(eventChanges(row({ action: "user.updated", changes: none, created_at: at }))).toEqual([
      { label: "Roles", from: "None", to: "Owner" },
    ]);
  });

  it("shows access, invite status, and times sent", () => {
    const changes = { is_active: { from: true, to: false } };
    expect(eventChanges(row({ action: "user.updated", changes, created_at: at }))).toEqual([
      { label: "Access", from: "Active", to: "Removed" },
    ]);
    const invite = { status: { from: "pending", to: "accepted" }, sent_count: { from: 1, to: 2 } };
    expect(eventChanges(row({ action: "invite.updated", changes: invite, created_at: at }))).toEqual([
      { label: "Invite", from: "Pending", to: "Accepted" },
      { label: "Times sent", from: "1", to: "2" },
    ]);
  });

  it("shows only what a new row starts with, leaving out the usual starting values", () => {
    const account = { roles: { from: null, to: [] }, is_active: { from: null, to: true } };
    expect(eventChanges(row({ action: "user.created", changes: account, created_at: at }))).toEqual([]);
    const invite = {
      roles: { from: null, to: ["site_editor"] },
      status: { from: null, to: "pending" },
      sent_count: { from: null, to: 1 },
    };
    expect(eventChanges(row({ action: "invite.created", changes: invite, created_at: at }))).toEqual([
      { label: "Roles", from: null, to: "Events" },
    ]);
  });

  it("shows only what a deleted row had", () => {
    const changes = { roles: { from: ["owner"], to: null }, is_active: { from: true, to: null } };
    expect(eventChanges(row({ action: "user.deleted", changes, created_at: at }))).toEqual([
      { label: "Roles", from: "Owner", to: null },
    ]);
  });

  it("uses finances' wording for request edits, with payee names", () => {
    const changes = { payee_id: { from: null, to: PAYEE }, amount_cents: { from: 1000, to: 1200 } };
    const payeeNames = new Map([[PAYEE, "Test Payee"]]);
    expect(eventChanges(row({ action: "request.updated", changes, created_at: at }), payeeNames)).toEqual([
      { label: "Payee", from: "None", to: "Test Payee" },
      { label: "Amount", from: "$10.00", to: "$12.00" },
    ]);
  });
});

describe("eventChanges for site content", () => {
  const at = "2026-10-02T17:00:00Z";
  const site = (fields: Partial<FeedRow> & Pick<FeedRow, "action">) =>
    row({ scope: "site", created_at: at, ...fields });

  it("labels a heads-up's status as its status, not an invite's", () => {
    const changes = { status: { from: "draft", to: "published" } };
    expect(eventChanges(site({ action: "post.updated", changes }))).toEqual([
      { label: "Status", from: "Draft", to: "Published" },
    ]);
  });

  it("shows an event's new title, time, and why it was cancelled", () => {
    const changes = {
      title: { from: "Game night", to: "Game night (moved)" },
      // A body edit logs only the bumped sequence, which isn't worth showing.
      sequence: { from: 1, to: 2 },
      starts_at: { from: "2026-10-03T18:00:00-07:00", to: "2026-10-10T19:30:00-07:00" },
      status: { from: "published", to: "cancelled" },
      cancel_reason: { from: null, to: "Rained out" },
    };
    expect(eventChanges(site({ action: "event.updated", changes }))).toEqual([
      { label: "Status", from: "Published", to: "Cancelled" },
      { label: "Title", from: "Game night", to: "Game night (moved)" },
      { label: "Starts", from: "Oct 3, 2026 at 6:00 PM", to: "Oct 10, 2026 at 7:30 PM" },
      { label: "Reason", from: "None", to: "Rained out" },
    ]);
  });

  it("shows an all-day start as just its date", () => {
    const changes = { starts_at: { from: "2026-10-24T00:00:00-07:00", to: "2026-10-31T00:00:00-07:00" } };
    expect(eventChanges(site({ action: "event.updated", changes }))).toEqual([
      { label: "Starts", from: "Oct 24, 2026", to: "Oct 31, 2026" },
    ]);
  });

  it("shows when a heads-up runs, and leaves out the draft status and the title a new one starts with", () => {
    const draft = {
      title: { from: null, to: "Youth hoodies are here" },
      status: { from: null, to: "draft" },
      starts_at: { from: null, to: "2026-10-02T10:00:00-07:00" },
      ends_at: { from: null, to: "2026-10-09T10:00:00-07:00" },
    };
    expect(eventChanges(site({ action: "post.created", changes: draft }))).toEqual([
      { label: "Starts", from: null, to: "Oct 2, 2026 at 10:00 AM" },
      { label: "Ends", from: null, to: "Oct 9, 2026 at 10:00 AM" },
    ]);
    const live = { ...draft, status: { from: null, to: "published" } };
    expect(eventChanges(site({ action: "post.created", changes: live }))[0]).toEqual({
      label: "Status",
      from: null,
      to: "Published",
    });
  });

  it("reads seeded site content as one item by whoever added it, listing each thing", () => {
    const rows = ["Kickoff night", "Volleyball Saturday", "Retreat signups are open"].map((title, index) =>
      site({
        action: index < 2 ? "event.created" : "post.created",
        entity_type: index < 2 ? "event" : "post",
        entity_id: `00000000-0000-4000-8000-00000000f00${index}`,
        entity_name: title,
        actor_id: EDITOR,
        changes: { title: { from: null, to: title }, status: { from: null, to: "published" } },
      }),
    );
    const [entry] = buildActivityDays(rows, context())[0].entries;
    expect(entry).toMatchObject({
      title: "3 changes at once",
      relatedSummary: "2 events, 1 heads-up",
      scope: "site",
      byline: "by Test Editor",
      icon: "bulk",
    });
    expect(entry.related.map((related) => related.label).sort()).toEqual([
      "Kickoff night",
      "Retreat signups are open",
      "Volleyball Saturday",
    ]);
  });

  it("names one heads-up or event by its title, with an icon for what happened", () => {
    const cancelled = site({
      action: "event.updated",
      entity_type: "event",
      entity_id: "00000000-0000-4000-8000-00000000f010",
      entity_name: "Worship night",
      actor_id: EDITOR,
      changes: { status: { from: "published", to: "cancelled" } },
    });
    const [entry] = buildActivityDays([cancelled], context())[0].entries;
    expect(entry).toMatchObject({
      title: "Event cancelled",
      subject: "Worship night",
      icon: "cancelled",
      link: null,
    });
    const published = { ...cancelled, id: "published", changes: { status: { from: "draft", to: "published" } } };
    expect(buildActivityDays([published], context())[0].entries[0].icon).toBe("submitted");
    const backOn = { ...cancelled, id: "back-on", changes: { status: { from: "cancelled", to: "published" } } };
    expect(buildActivityDays([backOn], context())[0].entries[0].icon).toBe("undo");
  });
});

describe("tags", () => {
  const at = "2026-10-02T17:00:00Z";
  const tag = (fields: Partial<FeedRow> & Pick<FeedRow, "action">) =>
    row({
      scope: "finances",
      entity_type: "tag",
      entity_id: "00000000-0000-4000-8000-00000000f300",
      entity_name: "Fall retreat",
      created_at: at,
      ...fields,
    });

  it("words a request's tag change the way finances does", () => {
    const changes = { tags: { from: ["Snacks"], to: ["Fall retreat", "Snacks"] } };
    const tagged = row({ action: "request.tagged", entity_id: REQUEST, changes, created_at: at });
    expect(eventTitle(tagged)).toBe("Tags changed");
    expect(eventChanges(tagged)).toEqual([{ label: "Tags", from: "Snacks", to: "Fall retreat, Snacks" }]);
  });

  it("names a tag by its name, showing the old and new name only when renamed", () => {
    const added = tag({ action: "tag.created", changes: { name: { from: null, to: "Fall retreat" } } });
    expect(buildActivityDays([added], context())[0].entries[0]).toMatchObject({
      title: "Tag added",
      subject: "Fall retreat",
      icon: "created",
    });
    expect(eventChanges(added)).toEqual([]);

    const renamed = tag({ action: "tag.updated", changes: { name: { from: "Fall retreat", to: "Winter retreat" } } });
    expect(eventTitle(renamed)).toBe("Tag changed");
    expect(eventChanges(renamed)).toEqual([{ label: "Name", from: "Fall retreat", to: "Winter retreat" }]);

    expect(eventTitle(tag({ action: "tag.deleted" }))).toBe("Tag removed");
  });

  it("says how many requests a renamed or deleted tag was on", () => {
    const renamed = tag({
      action: "tag.updated",
      changes: { name: { from: "Fall retreat", to: "Winter retreat" }, requests: { from: 1200, to: 1200 } },
    });
    expect(eventChanges(renamed)).toEqual([
      { label: "Name", from: "Fall retreat", to: "Winter retreat" },
      { label: "Requests", from: null, to: "1,200" },
    ]);

    const deleted = tag({
      action: "tag.deleted",
      changes: { name: { from: "Fall retreat", to: null }, requests: { from: 12, to: 0 } },
    });
    expect(eventChanges(deleted)).toEqual([{ label: "Requests", from: "12", to: null }]);
  });

  it("leaves the count out when the tag was on no requests", () => {
    const renamed = tag({
      action: "tag.updated",
      changes: { name: { from: "Fall retreat", to: "Winter retreat" }, requests: { from: 0, to: 0 } },
    });
    expect(eventChanges(renamed)).toEqual([{ label: "Name", from: "Fall retreat", to: "Winter retreat" }]);

    const deleted = tag({
      action: "tag.deleted",
      changes: { name: { from: "Fall retreat", to: null }, requests: { from: 0, to: 0 } },
    });
    expect(eventChanges(deleted)).toEqual([]);
  });
});

describe("income", () => {
  const at = "2026-10-02T17:00:00Z";
  const income = (fields: Partial<FeedRow> & Pick<FeedRow, "action">) =>
    row({ scope: "finances", entity_id: TITHE, entity_name: "", created_at: at, ...fields });

  it("names a tithe, an event's income, and a cafe week by what each was", () => {
    const tithe = { kind: { from: null, to: "tithe" } };
    expect(eventTitle(income({ action: "youth_income.created", changes: tithe }))).toBe("Tithe added");
    const event = { kind: { from: null, to: "event" } };
    expect(eventTitle(income({ action: "youth_income.created", changes: event }))).toBe("Event income added");
    const gone = { kind: { from: "event", to: null } };
    expect(eventTitle(income({ action: "youth_income.deleted", changes: gone }))).toBe("Event income removed");
    expect(eventTitle(income({ action: "cafe_week.updated", entity_id: CAFE_WEEK }))).toBe("Cafe week changed");
  });

  it("tells a tithe's edit from an event's by the entry when the edit doesn't say", () => {
    const edit = income({ action: "youth_income.updated", changes: { amount_cents: { from: 2500, to: 4000 } } });
    expect(eventTitle(edit, context().income)).toBe("Tithe changed");
    expect(eventTitle(edit)).toBe("Youth income changed");
    const nowEvent = income({ action: "youth_income.updated", changes: { kind: { from: "tithe", to: "event" } } });
    expect(eventTitle(nowEvent, context().income)).toBe("Event income changed");
  });

  it("describes a tithe by its amount, method, and date, and links to it in finances", () => {
    const changes = { amount_cents: { from: 2500, to: 4000 }, method: { from: "cash_app", to: "zelle" } };
    const [entry] = buildActivityDays([income({ action: "youth_income.updated", changes })], context())[0].entries;
    expect(entry).toMatchObject({
      title: "Tithe changed",
      subject: "$40.00 · Zelle · Oct 2",
      scope: "finances",
      icon: "income",
      link: { href: "https://finances.example.test/admin/income", label: "Open in Finances" },
    });
    expect(entry.events[0].changes).toEqual([
      { label: "Amount", from: "$25.00", to: "$40.00" },
      { label: "How it came in", from: "Cash App", to: "Zelle" },
    ]);
  });

  it("shows a cafe week's days and money from Square, and opens the Cafe tab", () => {
    const changes = { sales_cents: { from: 61250, to: 68000 }, note: { from: null, to: "Fall kickoff night" } };
    const rows = [income({ action: "cafe_week.updated", entity_id: CAFE_WEEK, changes })];
    const [entry] = buildActivityDays(rows, context())[0].entries;
    expect(entry).toMatchObject({
      title: "Cafe week changed",
      subject: "Sep 21–27 · $650.00",
      icon: "cafe",
      link: { href: "https://finances.example.test/admin/income?tab=cafe", label: "Open in Finances" },
    });
    expect(entry.events[0].changes).toEqual([
      { label: "Gross sales", from: "$612.50", to: "$680.00" },
      { label: "Note", from: "None", to: "Fall kickoff night" },
    ]);
  });

  it("words a week's Square lines the way the cafe week form does", () => {
    const changes = {
      discounts_cents: { from: 0, to: 2000 },
      tips_cents: { from: 0, to: 1500 },
      fees_cents: { from: 0, to: 1000 },
      returns_cents: { from: 0, to: 500 },
      gift_card_sales_cents: { from: 0, to: 2500 },
      gift_card_redeemed_cents: { from: 0, to: 1200 },
      taxes_cents: { from: 0, to: 300 },
      source: { from: "manual", to: "square" },
    };
    expect(eventChanges(income({ action: "cafe_week.updated", entity_id: CAFE_WEEK, changes }))).toEqual([
      { label: "Discounts & comps", from: "$0.00", to: "$20.00" },
      { label: "Tips", from: "$0.00", to: "$15.00" },
      { label: "Fees", from: "$0.00", to: "$10.00" },
      { label: "Returns", from: "$0.00", to: "$5.00" },
      { label: "Gift card sales", from: "$0.00", to: "$25.00" },
      { label: "Gift card redeemed", from: "$0.00", to: "$12.00" },
      { label: "Taxes", from: "$0.00", to: "$3.00" },
      { label: "Entered", from: "By hand", to: "From Square" },
    ]);
  });

  it("shows a church payback's quarter, amount, and day, and opens the Cafe tab", () => {
    const changes = {
      kind: { from: "gift_cards", to: "discounts" },
      quarter_start: { from: "2026-04-01", to: "2026-07-01" },
      received_on: { from: "2026-09-30", to: "2026-10-01" },
      amount_cents: { from: 10000, to: 12000 },
      note: { from: null, to: "By check" },
    };
    const rows = [income({ action: "cafe_payback.updated", entity_id: PAYBACK, changes })];
    const [entry] = buildActivityDays(rows, context())[0].entries;
    expect(entry).toMatchObject({
      title: "Church payback changed",
      subject: "Q3 2026 discounts · $120.00 · Oct 1",
      icon: "payback",
      link: { href: "https://finances.example.test/admin/income?tab=cafe", label: "Open in Finances" },
    });
    expect(entry.events[0].changes).toEqual([
      { label: "For", from: "Gift cards", to: "Discounts" },
      { label: "Quarter", from: "Q2 2026", to: "Q3 2026" },
      { label: "Date received", from: "Sep 30, 2026", to: "Oct 1, 2026" },
      { label: "Amount", from: "$100.00", to: "$120.00" },
      { label: "Note", from: "None", to: "By check" },
    ]);
    expect(eventTitle(income({ action: "cafe_payback.created", entity_id: PAYBACK }))).toBe("Church payback added");
    expect(eventTitle(income({ action: "cafe_payback.deleted", entity_id: PAYBACK }))).toBe("Church payback removed");
  });

  it("words each field the way the finances form does", () => {
    const youth = {
      received_on: { from: "2026-10-01", to: "2026-10-02" },
      kind: { from: "tithe", to: "event" },
      event_name: { from: null, to: "Bake sale" },
      method: { from: "cash_app", to: null },
    };
    expect(eventChanges(income({ action: "youth_income.updated", changes: youth }))).toEqual([
      { label: "Date given", from: "Oct 1, 2026", to: "Oct 2, 2026" },
      { label: "What it was", from: "Tithe", to: "Event" },
      { label: "Event name", from: "None", to: "Bake sale" },
      { label: "How it came in", from: "Cash App", to: "Mixed" },
    ]);
    const week = { week_ending: { from: "2026-09-20", to: "2026-09-27" } };
    expect(eventChanges(income({ action: "cafe_week.updated", entity_id: CAFE_WEEK, changes: week }))).toEqual([
      { label: "Week", from: "Sep 14–20, 2026", to: "Sep 21–27, 2026" },
    ]);
  });

  it("leaves the fields off adds and removals, since the line shows the entry", () => {
    const added = {
      kind: { from: null, to: "tithe" },
      received_on: { from: null, to: "2026-10-02" },
      amount_cents: { from: null, to: 4000 },
      method: { from: null, to: "zelle" },
      event_name: { from: null, to: null },
    };
    expect(eventChanges(income({ action: "youth_income.created", changes: added }))).toEqual([]);
  });

  it("names a removed entry as it was, with nothing to open", () => {
    const gone = { kind: { from: "event", to: null }, amount_cents: { from: 34000, to: null } };
    const rows = [income({ action: "youth_income.deleted", entity_id: BAKE_SALE, entity_name: "Bake sale", changes: gone })];
    const [entry] = buildActivityDays(rows, context())[0].entries;
    expect(entry).toMatchObject({
      title: "Event income removed",
      subject: "Bake sale · $340.00 · Mixed · Oct 1",
      icon: "income",
      link: null,
    });
  });

  it("says when an entry can't be found", () => {
    const [entry] = buildActivityDays([income({ action: "youth_income.updated", entity_id: GONE })], context())[0]
      .entries;
    expect(entry).toMatchObject({ title: "Youth income changed", subject: "An entry that's gone", link: null });
  });

  it("counts entries changed at once by kind", () => {
    const tithes = ["f210", "f211", "f212"].map((end) =>
      income({
        action: "youth_income.created",
        entity_id: `00000000-0000-4000-8000-00000000${end}`,
        changes: { kind: { from: null, to: "tithe" } },
      }),
    );
    const rows = [
      ...tithes,
      income({ action: "cafe_week.created", entity_id: CAFE_WEEK }),
      income({ action: "cafe_payback.created", entity_id: PAYBACK }),
      income({ action: "cafe_payback.created", entity_id: "00000000-0000-4000-8000-00000000f213" }),
    ];
    const [entry] = buildActivityDays(rows, context())[0].entries;
    expect(entry.relatedSummary).toBe("3 youth entries, 2 church paybacks, 1 cafe week");
  });

  it("shows a tithe import as one item, with its total and dates, opening the Income page", () => {
    const changes = { count: 48, total_cents: 120000, method: "cash_app", first_on: "2026-01-04", last_on: "2026-09-27" };
    const rows = [income({ action: "youth_income.imported", entity_id: null, changes })];
    const [entry] = buildActivityDays(rows, context())[0].entries;
    expect(entry).toMatchObject({
      title: "Imported 48 tithes",
      subject: "$1,200.00 · Cash App · Jan 4 – Sep 27, 2026",
      icon: "bulk",
      link: { href: "https://finances.example.test/admin/income", label: "Open in Finances" },
    });
    expect(entry.events[0].changes).toEqual([]);
    expect(buildActivityDays(rows, context({ financesUrl: null }))[0].entries[0].link).toBeNull();
  });

  it("writes income to the download with its line and changes", () => {
    const changes = { amount_cents: { from: 2500, to: 4000 } };
    const lines = activityCsv([income({ action: "youth_income.updated", changes })], context()).split("\r\n");
    expect(lines[1]).toBe(
      "2026-10-02,10:00 AM,Finances,Test Owner,Tithe changed,$40.00 · Zelle · Oct 2,Amount: $25.00 → $40.00,",
    );
  });
});

describe("sign-ups", () => {
  const ID = "00000000-0000-4000-8000-00000000f300";
  const signUp = (fields: Partial<FeedRow> & Pick<FeedRow, "action">) =>
    row({ scope: "site", entity_id: ID, entity_name: null, created_at: "2026-10-02T17:00:00Z", ...fields });
  const moved = (from: string, to: string) =>
    signUp({ action: "registration.updated", changes: { status: { from, to } } });
  const entryOf = (event: FeedRow) => buildActivityDays([event], context())[0].entries[0];

  it("says where a sign-up went, and links to it", () => {
    const link = { href: `/forms/person/${ID}`, label: "Open sign-up" };
    expect(entryOf(moved("waitlisted", "registered"))).toMatchObject({
      title: "Sign-up given a spot",
      subject: null,
      icon: "approved",
      link,
    });
    expect(entryOf(moved("cancelled", "waitlisted"))).toMatchObject({ title: "Sign-up moved to the waitlist", link });
    expect(entryOf(moved("registered", "unpaid"))).toMatchObject({ title: "Sign-up moved to Not paid", icon: "undo" });
    expect(entryOf(moved("waitlisted", "cancelled"))).toMatchObject({ title: "Sign-up cancelled", icon: "cancelled" });
  });

  it("says when money was marked in or not, and that it can come with a spot", () => {
    const at = "2026-10-02T17:00:00Z";
    const paid = (changes: FeedRow["changes"]) => signUp({ action: "registration.updated", changes });
    const both = paid({ status: { from: "unpaid", to: "registered" }, paid_at: { from: null, to: at } });
    expect(entryOf(both)).toMatchObject({ title: "Sign-up marked paid", icon: "paid" });
    expect(eventChanges(both)).toEqual([
      { label: "Status", from: "Not paid", to: "Has a spot" },
      { label: "Paid", from: "No", to: "Yes" },
    ]);
    expect(entryOf(paid({ paid_at: { from: at, to: null } }))).toMatchObject({
      title: "Sign-up marked not paid",
      icon: "undo",
    });
  });

  it("has no link once a sign-up is deleted", () => {
    const deleted = signUp({ action: "registration.deleted", changes: { status: { from: "cancelled", to: null } } });
    expect(entryOf(deleted)).toMatchObject({ title: "Sign-up removed", icon: "deleted", link: null });
    expect(eventChanges(deleted)).toEqual([]);
  });

  it("shows what changed in an event's sign-up settings", () => {
    const changes = {
      is_open: { from: false, to: true },
      spots: { from: 40, to: null },
      closes_on: { from: null, to: "2027-02-14" },
      price_cents: { from: null, to: 4000 },
      ask_food: { from: true, to: false },
    };
    const event = signUp({ action: "event_signup.updated", changes });
    expect(entryOf(event)).toMatchObject({
      title: "Sign-up settings changed",
      link: { href: "/forms", label: "Open sign-ups" },
    });
    expect(eventChanges(event)).toEqual([
      { label: "Sign-ups", from: "Off", to: "On" },
      { label: "Spots", from: "40", to: "No limit" },
      { label: "Price", from: "None", to: "$40.00" },
      { label: "Last day", from: "None", to: "Feb 14, 2027" },
      { label: "Asks about food", from: "Yes", to: "No" },
    ]);
  });
});

describe("nights off", () => {
  it("says youth was turned off or back on, which night, and links to the calendar", () => {
    const night = (action: string) =>
      row({
        action,
        scope: "site",
        entity_type: "night_off",
        entity_id: "00000000-0000-4000-8000-00000000f300",
        entity_name: "2026-12-25",
        created_at: "2026-10-02T17:00:00Z",
        changes: { night: action.endsWith("created") ? { from: null, to: "2026-12-25" } : { from: "2026-12-25", to: null } },
      });
    const entryOf = (action: string) => buildActivityDays([night(action)], context())[0].entries[0];
    expect(entryOf("night_off.created")).toMatchObject({
      title: "Youth turned off",
      subject: "Fri, Dec 25",
      link: { href: "/calendar" },
    });
    expect(entryOf("night_off.deleted").title).toBe("Youth back on");
    expect(eventChanges(night("night_off.created"))).toEqual([]);
  });
});

describe("headcounts", () => {
  const at = "2026-10-02T17:00:00Z";
  const USHER = "00000000-0000-4000-8000-000000000004";
  const headcount = (fields: Partial<FeedRow> & Pick<FeedRow, "action">) =>
    row({
      scope: "site",
      entity_id: "00000000-0000-4000-8000-00000000f200",
      entity_name: "2026-09-25",
      actor_id: USHER,
      created_at: at,
      ...fields,
    });

  it("says a night's count was added, changed, or removed", () => {
    expect(eventTitle(headcount({ action: "headcount.created" }))).toBe("Headcount added");
    expect(eventTitle(headcount({ action: "headcount.updated" }))).toBe("Headcount changed");
    expect(eventTitle(headcount({ action: "headcount.deleted" }))).toBe("Headcount removed");
  });

  it("shows the count, and the night only when it moves", () => {
    const added = { night: { from: null, to: "2026-09-25" }, total: { from: null, to: 45 } };
    expect(eventChanges(headcount({ action: "headcount.created", changes: added }))).toEqual([
      { label: "Count", from: null, to: "45" },
    ]);
    const fixed = { night: { from: "2026-09-26", to: "2026-09-25" }, total: { from: 45, to: 47 } };
    expect(eventChanges(headcount({ action: "headcount.updated", changes: fixed }))).toEqual([
      { label: "Night", from: "Sep 26, 2026", to: "Sep 25, 2026" },
      { label: "Count", from: "45", to: "47" },
    ]);
    const removed = { night: { from: "2026-09-25", to: null }, total: { from: 47, to: null } };
    expect(eventChanges(headcount({ action: "headcount.deleted", changes: removed }))).toEqual([
      { label: "Count", from: "47", to: null },
    ]);
  });

  it("shows a note and a combined event only when there is one, and any change to them", () => {
    const plain = {
      night: { from: null, to: "2026-09-25" },
      total: { from: null, to: 45 },
      note: { from: null, to: null },
      combined: { from: null, to: false },
    };
    expect(eventChanges(headcount({ action: "headcount.created", changes: plain }))).toEqual([
      { label: "Count", from: null, to: "45" },
    ]);
    const joint = { ...plain, total: { from: null, to: 120 }, note: { from: null, to: "Joint night" } };
    const added = { ...joint, combined: { from: null, to: true } };
    expect(eventChanges(headcount({ action: "headcount.created", changes: added }))).toEqual([
      { label: "Count", from: null, to: "120" },
      { label: "Note", from: null, to: "Joint night" },
      { label: "Combined event", from: null, to: "Yes" },
    ]);
    const marked = { note: { from: null, to: "Rainy night" }, combined: { from: true, to: false } };
    expect(eventChanges(headcount({ action: "headcount.updated", changes: marked }))).toEqual([
      { label: "Note", from: "None", to: "Rainy night" },
      { label: "Combined event", from: "Yes", to: "No" },
    ]);
  });

  it("names the night it's for, with no link", () => {
    const [entry] = buildActivityDays([headcount({ action: "headcount.created" })], context())[0].entries;
    expect(entry).toMatchObject({ title: "Headcount added", subject: "Fri, Sep 25", scope: "site", link: null });
  });

  it("counts a catch-up of several nights as headcounts", () => {
    const rows = ["2026-09-11", "2026-09-18", "2026-09-25"].map((night, index) =>
      headcount({
        action: "headcount.created",
        entity_id: `00000000-0000-4000-8000-00000000f21${index}`,
        entity_name: night,
      }),
    );
    const [entry] = buildActivityDays(rows, context())[0].entries;
    expect(entry.relatedSummary).toBe("3 headcounts");
    expect(entry.related.map((related) => related.label).sort()).toEqual(["Fri, Sep 11", "Fri, Sep 18", "Fri, Sep 25"]);
  });
});

describe("message triage", () => {
  const at = "2026-10-02T17:00:00Z";
  const MESSAGE = "00000000-0000-4000-8000-00000000f100";
  const triage = (changes: FeedRow["changes"]) =>
    row({
      action: "message.updated",
      scope: "site",
      entity_id: MESSAGE,
      entity_name: "serve",
      actor_id: EDITOR,
      changes,
      created_at: at,
    });
  const status = (from: string, to: string) => ({ status: { from, to } });

  it("says what happened to a message's status", () => {
    expect(eventTitle(triage(status("new", "in_progress")))).toBe("Message picked up");
    expect(eventTitle(triage(status("in_progress", "handled")))).toBe("Message handled");
    expect(eventTitle(triage(status("new", "spam")))).toBe("Marked as spam");
    expect(eventTitle(triage(status("handled", "new")))).toBe("Message reopened");
    expect(eventTitle(triage(status("spam", "in_progress")))).toBe("Message reopened");
  });

  it("says when it was only assigned, or its outcome set", () => {
    const assigned = { assigned_to: { from: null, to: OWNER } };
    expect(eventTitle(triage(assigned))).toBe("Message assigned");
    expect(eventTitle(triage({ assigned_to: { from: OWNER, to: null } }))).toBe("Message unassigned");
    expect(eventTitle(triage({ outcome: { from: null, to: "placed" } }))).toBe("Serve outcome set");
  });

  it("shows the status, outcome, and leader by name", () => {
    const changes = {
      status: { from: "new", to: "handled" },
      outcome: { from: null, to: "placed" },
      assigned_to: { from: null, to: OWNER },
    };
    expect(eventChanges(triage(changes), new Map(), context().names)).toEqual([
      { label: "Status", from: "New", to: "Handled" },
      { label: "Outcome", from: "None", to: "Placed on a team" },
      { label: "Assigned to", from: "Nobody", to: "Test Owner" },
    ]);
  });

  it("names a message by its kind, never its sender, and links to it", () => {
    const [entry] = buildActivityDays([triage(status("new", "handled"))], context())[0].entries;
    expect(entry).toMatchObject({
      title: "Message handled",
      subject: "Serve message",
      icon: "approved",
      link: { href: `/messages/${MESSAGE}`, label: "Open message" },
    });
  });

  it("marks spam and reopening with their own icons", () => {
    const spam = buildActivityDays([triage(status("new", "spam"))], context())[0].entries[0];
    expect(spam.icon).toBe("rejected");
    const reopened = buildActivityDays([triage(status("handled", "new"))], context())[0].entries[0];
    expect(reopened.icon).toBe("undo");
    const assigned = buildActivityDays([triage({ assigned_to: { from: null, to: ME } })], context())[0].entries[0];
    expect(assigned.icon).toBe("person");
  });
});

describe("groupActivity", () => {
  it("shows inviting someone as one item, though it makes three rows", () => {
    const at = "2026-10-02T17:00:00.000Z";
    const rows = [
      row({ action: "invite.created", entity_id: INVITE, entity_name: "Test Editor", created_at: at }),
      row({
        action: "user.updated",
        entity_id: EDITOR,
        changes: { roles: { from: [], to: ["site_editor"] } },
        created_at: at,
      }),
      row({ action: "user.created", entity_id: EDITOR, actor_id: null, created_at: at }),
    ];
    const items = groupActivity(rows, new Map([[INVITE, EDITOR]]));
    expect(items).toHaveLength(1);
    expect(items[0].events.map((event) => event.action)).toEqual(["user.created", "user.updated", "invite.created"]);
    expect(itemTitle(items[0])).toBe("Invited");
  });

  it("joins one person's quick changes to a request, like finances", () => {
    const rows = [
      row({ action: "request.receipt_added", entity_id: REQUEST, created_at: "2026-10-02T17:03:00.000Z" }),
      row({ action: "request.receipt_added", entity_id: REQUEST, created_at: "2026-10-02T17:02:00.000Z" }),
      row({ action: "request.created", entity_id: REQUEST, created_at: "2026-10-02T17:01:00.000Z" }),
    ];
    const items = groupActivity(rows, new Map());
    expect(items).toHaveLength(1);
    expect(itemTitle(items[0])).toBe("Created, 2 files added");
  });

  it("keeps different people, and changes far apart, separate", () => {
    const rows = [
      row({ action: "request.updated", entity_id: REQUEST, actor_id: EDITOR, created_at: "2026-10-02T17:20:00Z" }),
      row({ action: "request.updated", entity_id: REQUEST, created_at: "2026-10-02T17:19:00.000Z" }),
      row({ action: "request.created", entity_id: REQUEST, created_at: "2026-10-02T17:00:00.000Z" }),
    ];
    expect(groupActivity(rows, new Map())).toHaveLength(3);
  });

  it("shows an import as one item", () => {
    const at = "2026-10-02T17:00:00.000Z";
    const rows = [REQUEST, REQUEST_2, REQUEST_3].flatMap((id) => [
      row({ action: "request.recorded_paid", entity_id: id, created_at: at }),
      row({ action: "request.created", entity_id: id, created_at: at }),
    ]);
    const items = groupActivity(rows, new Map());
    expect(items).toHaveLength(1);
    expect(items[0].type).toBe("bulk");
    expect(itemTitle(items[0])).toBe("Imported 3 paid requests");
  });
});

describe("buildActivityDays", () => {
  it("describes a request by number, payee, amount, and vendor, and links to it in finances", () => {
    const rows = [row({ action: "request.approved", entity_id: REQUEST, created_at: "2026-10-02T17:00:00.000Z" })];
    const [day] = buildActivityDays(rows, context());
    expect(day.label).toBe("Today");
    const [entry] = day.entries;
    expect(entry).toMatchObject({
      title: "Approved",
      subject: "R-0012 · Test Payee · $12.00 · Test Market",
      byline: "by Test Owner",
      actor: "Test Owner",
      scope: "finances",
      icon: "approved",
      link: { href: `https://finances.example.test/admin/requests/${REQUEST}`, label: "Open in Finances" },
    });
    expect(entry.time).toBe("10:00 AM");
  });

  it("says when a request can't be found", () => {
    const rows = [row({ action: "request.approved", entity_id: REQUEST_2, created_at: "2026-10-02T17:00:00.000Z" })];
    const [entry] = buildActivityDays(rows, context())[0].entries;
    expect(entry.subject).toBe("A request that's gone");
    expect(entry.link).toBeNull();
  });

  it("leaves the byline off for your own changes and someone's own sign-in", () => {
    const rows = [
      row({ action: "request.approved", entity_id: REQUEST, actor_id: ME, created_at: "2026-10-02T18:00:00.000Z" }),
      row({
        action: "auth.signed_in",
        entity_type: "user",
        entity_id: EDITOR,
        entity_name: "Test Editor",
        actor_id: EDITOR,
        created_at: "2026-10-02T17:00:00.000Z",
      }),
    ];
    const [mine, signIn] = buildActivityDays(rows, context())[0].entries;
    expect(mine.byline).toBeNull();
    expect(mine.actor).toBe("You");
    expect(signIn).toMatchObject({ title: "Signed in", subject: "Test Editor", byline: null });
  });

  it("links people for owners only, and names someone since deleted by their old name", () => {
    const at = "2026-10-02T17:00:00.000Z";
    const rows = [
      row({ action: "user.updated", entity_id: EDITOR, entity_name: "Old Name", created_at: at }),
      row({ action: "user.deleted", entity_id: GONE, entity_name: "Gone Person", created_at: at }),
    ];
    const [updated, deleted] = buildActivityDays(rows, context())[0].entries;
    const link = { href: `/people/${EDITOR}`, label: "Open person" };
    expect(updated).toMatchObject({ subject: "Test Editor", link });
    expect(deleted).toMatchObject({ subject: "Gone Person", link: null });

    const viewer = buildActivityDays(rows, context({ canOpenPeople: false }))[0].entries;
    expect(viewer[0].link).toBeNull();
  });

  it("has no finances link without a finances address", () => {
    const rows = [row({ action: "request.approved", entity_id: REQUEST, created_at: "2026-10-02T17:00:00.000Z" })];
    expect(buildActivityDays(rows, context({ financesUrl: null }))[0].entries[0].link).toBeNull();
  });

  it("lists an import's requests", () => {
    const at = "2026-10-02T17:00:00.000Z";
    const rows = [REQUEST, REQUEST_2, REQUEST_3].map((id) =>
      row({ action: "request.created", entity_id: id, created_at: at }),
    );
    const [entry] = buildActivityDays(rows, context())[0].entries;
    expect(entry.title).toBe("Created 3 requests at once");
    expect(entry.icon).toBe("bulk");
    expect(entry.related).toHaveLength(3);
    expect(entry.relatedSummary).toBe("3 requests");
    expect(entry.related[0]).toEqual({
      label: "R-0012 · Test Payee · $12.00 · Test Market",
      href: `https://finances.example.test/admin/requests/${REQUEST}`,
    });
  });

  it("puts each event's changes, file, and note in the details", () => {
    const rows = [
      row({
        action: "request.info_requested",
        entity_id: REQUEST,
        note: "Which event?",
        created_at: "2026-10-02T17:02:00Z",
      }),
      row({
        action: "request.receipt_added",
        entity_id: REQUEST,
        changes: { receipt_id: "x", filename: "Test receipt.jpg" },
        created_at: "2026-10-02T17:01:00.000Z",
      }),
    ];
    const [entry] = buildActivityDays(rows, context())[0].entries;
    expect(entry.title).toBe("File added, asked for more info");
    expect(entry.events).toMatchObject([
      { title: "File added", filename: "Test receipt.jpg", note: null },
      { title: "Asked for more info", filename: null, note: "Which event?" },
    ]);
  });

  it("reads a backup by its sizes, with no one behind it", () => {
    const rows = [
      row({
        action: "backup.completed",
        actor_id: null,
        changes: { database_bytes: 12_345_678, file_bytes: 234_567_890, files: 1234 },
        created_at: "2026-10-02T09:14:00.000Z",
      }),
    ];
    const [entry] = buildActivityDays(rows, context())[0].entries;
    expect(entry).toMatchObject({
      title: "Backup saved",
      subject: "Database 12.3 MB · Files 234.6 MB in 1,234 files",
      byline: null,
      actor: null,
      icon: "backup",
      link: null,
      when: "Today at 2:14 AM",
    });
    expect(entry.events[0].changes).toEqual([]);
  });

  it("keeps each night's backup as its own item, and shows no sizes it can't read", () => {
    const rows = [
      row({ action: "backup.completed", actor_id: null, changes: { database_bytes: 5 }, created_at: "2026-10-02T09:14:00Z" }),
      row({ action: "backup.completed", actor_id: null, changes: null, created_at: "2026-10-02T09:12:00Z" }),
    ];
    const entries = buildActivityDays(rows, context())[0].entries;
    expect(entries.map((entry) => entry.subject)).toEqual(["Database 0 KB", null]);
  });

  it("splits the feed by Los Angeles day", () => {
    const rows = [
      row({ action: "auth.signed_in", entity_id: EDITOR, actor_id: EDITOR, created_at: "2026-10-02T17:00:00.000Z" }),
      // 11 PM on Oct 1 in Los Angeles, though it's already Oct 2 in UTC.
      row({ action: "auth.signed_in", entity_id: EDITOR, actor_id: EDITOR, created_at: "2026-10-02T06:00:00.000Z" }),
    ];
    expect(buildActivityDays(rows, context()).map((day) => day.label)).toEqual(["Today", "Yesterday"]);
  });
});

describe("activityCsv", () => {
  it("writes one line per event, newest first, with readable changes", () => {
    const rows = [
      row({
        action: "user.updated",
        entity_id: EDITOR,
        changes: { roles: { from: [], to: ["site_editor"] }, is_active: { from: false, to: true } },
        created_at: "2026-10-02T17:00:00.000Z",
      }),
      row({
        action: "request.info_requested",
        entity_id: REQUEST,
        note: "Which event?",
        created_at: "2026-10-01T17:00:00Z",
      }),
    ];
    const csv = activityCsv(rows, context());
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const lines = csv.slice(1).split("\r\n");
    expect(lines[0]).toBe("Date,Time,App,Who,What,About,Changes,Note");
    expect(lines[1]).toBe(
      "2026-10-02,10:00 AM,People,Test Owner,Access restored,Test Editor," +
        "Roles: None → Events; Access: Removed → Active,",
    );
    expect(lines[2]).toBe(
      "2026-10-01,10:00 AM,Finances,Test Owner,Asked for more info," +
        "R-0012 · Test Payee · $12.00 · Test Market,,Which event?",
    );
  });

  it("marks what a new or deleted row had", () => {
    const deleted = { roles: { from: ["owner"], to: null } };
    const invited = { roles: { from: null, to: ["site_editor"] } };
    const rows = [
      row({ action: "user.deleted", entity_id: EDITOR, changes: deleted, created_at: "2026-10-02T17:00:00Z" }),
      row({ action: "invite.created", entity_id: INVITE, changes: invited, created_at: "2026-10-02T16:00:00Z" }),
    ];
    const lines = activityCsv(rows, context()).split("\r\n");
    expect(lines[1]).toContain(",Roles: was Owner,");
    expect(lines[2]).toContain(",Roles: Events,");
  });
});
