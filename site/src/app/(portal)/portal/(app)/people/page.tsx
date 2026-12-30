import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UserPlusIcon } from "lucide-react";
import { EmptyState } from "@/components/portal/empty-state";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { PeopleList } from "@/components/portal/people/people-list";
import { Button } from "@/components/portal/ui/button";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { parseAccessApp } from "@/lib/portal/people/access";
import { loadPeople } from "@/lib/portal/people/queries";

export const metadata: Metadata = {
  title: "People",
};

export default async function PeoplePage({ searchParams }: PageProps<"/portal/people">) {
  // Only owners manage people. RLS keeps everyone else from reading the list anyway.
  const me = await getCurrentUser();
  if (!me?.roles.includes("owner")) notFound();

  const app = parseAccessApp((await searchParams).app);
  const people = await loadPeople(me.id, new Date());
  const onlyYou = people.every((person) => person.you);

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between gap-4">
        <SectionHeading />
        <Button asChild>
          <Link href="/people/invite">
            <UserPlusIcon aria-hidden />
            Invite
          </Link>
        </Button>
      </header>

      <PeopleList people={people} app={app} />

      {onlyYou && (
        <EmptyState
          id="empty-heading"
          title="It's just you so far"
          text="Invite other leaders and pick what each one can do. They'll get an email to set up their account."
        >
          <Button asChild variant="outline">
            <Link href="/people/invite">Invite someone</Link>
          </Button>
        </EmptyState>
      )}
    </div>
  );
}
