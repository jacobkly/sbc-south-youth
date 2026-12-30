import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeftIcon } from "lucide-react";
import { NarrowPage } from "@/components/portal/nav/app-shell";
import { ReadOnlyNotice } from "@/components/portal/sign-ups/read-only-notice";
import { SettingsForm } from "@/components/portal/sign-ups/settings-form";
import { Button } from "@/components/portal/ui/button";
import { laDateOf, todayInLA } from "@/lib/dates";
import { readPortalEnv } from "@/lib/env";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { whenLabel } from "@/lib/portal/events/list";
import { hasRole } from "@/lib/portal/roles";
import { signUpsHref } from "@/lib/portal/sign-ups/list";
import { countRegistered, loadEventSettings } from "@/lib/portal/sign-ups/queries";
import { settingsValues } from "@/lib/portal/sign-ups/settings";

export const metadata: Metadata = { title: "Sign-up settings" };

export default async function SignUpSettingsPage({ params }: PageProps<"/portal/sign-ups/[eventId]/settings">) {
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "owner")) notFound();
  const found = await loadEventSettings((await params).eventId);
  if (!found) notFound();
  const { event, settings } = found;
  const taken = settings ? await countRegistered(event.id) : 0;
  const readOnly = readPortalEnv().appEnv === "staging";

  return (
    <NarrowPage className="space-y-8">
      <div className="space-y-3">
        <div>
          <Button variant="ghost" className="-ml-3 h-11 px-3 text-muted-foreground" asChild>
            <Link href={settings ? signUpsHref(event.id) : "/sign-ups"}>
              <ChevronLeftIcon aria-hidden />
              {settings ? "People" : "Sign-ups"}
            </Link>
          </Button>
        </div>
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Sign-up settings</h1>
          <p className="break-words text-muted-foreground">
            {event.title}, {whenLabel(event, todayInLA())}
          </p>
        </header>
      </div>

      {readOnly && <ReadOnlyNotice />}
      <SettingsForm
        eventId={event.id}
        startsAt={event.starts_at}
        lastDay={laDateOf(event.starts_at)}
        taken={taken}
        initial={settingsValues(settings)}
        readOnly={readOnly}
      />
    </NarrowPage>
  );
}
