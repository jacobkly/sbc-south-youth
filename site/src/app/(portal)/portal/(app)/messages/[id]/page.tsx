import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleCheckIcon, FlagIcon } from "lucide-react";
import { ContactButtons } from "@/components/portal/contact-buttons";
import { MessageBadges } from "@/components/portal/messages/message-badges";
import { MessageTriage } from "@/components/portal/messages/message-triage";
import { Column, Columns } from "@/components/portal/nav/columns";
import { BackLink } from "@/components/portal/nav/back-link";
import { DETAIL } from "@/components/portal/rows";
import { Alert, AlertDescription, AlertTitle } from "@/components/portal/ui/alert";
import { Button } from "@/components/portal/ui/button";
import { formatDayLabel, laDateOf, todayInLA } from "@/lib/dates";
import { MESSAGE_SUMMARY, sentAt } from "@/lib/email/templates/form-alert";
import { readPortalEnv } from "@/lib/env";
import { answersOf, readAnswers } from "@/lib/forms/answers";
import { loadPeopleNames } from "@/lib/portal/activity/queries";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import {
  DEFAULT_MESSAGE_FILTERS,
  isClosed,
  KIND_LABELS,
  messagesHref,
  tabOf,
} from "@/lib/portal/messages/list";
import { loadAssignees, loadMessage } from "@/lib/portal/messages/queries";
import { loadTakedownPhotos } from "@/lib/portal/photos/queries";
import { hasRole } from "@/lib/portal/roles";

// The kind, never the sender's name, so names stay out of tab titles and history.
export async function generateMetadata({ params }: PageProps<"/portal/messages/[id]">): Promise<Metadata> {
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "site_messages")) return { title: "Messages" };
  const message = await loadMessage((await params).id);
  return { title: message ? `${KIND_LABELS[message.kind]} message` : "Messages" };
}

export default async function MessagePage({ params }: PageProps<"/portal/messages/[id]">) {
  // The action checks again, and site.triage_message() after it.
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "site_messages")) notFound();
  const message = await loadMessage((await params).id);
  if (!message) notFound();

  const [assignees, names, takenDown] = await Promise.all([
    loadAssignees(),
    loadPeopleNames(),
    message.kind === "takedown" ? loadTakedownPhotos(message.id) : [],
  ]);
  const now = new Date();
  const today = todayInLA(now);
  // Staging shares production's data, so it doesn't change messages.
  const readOnly = readPortalEnv().appEnv === "staging";
  const firstName = message.name.trim().split(/\s+/)[0];
  const answers = answersOf(readAnswers(message.details));
  const written = message.message?.trim();
  const env = message.env === "staging" ? "staging" : "production";
  const back = messagesHref({ ...DEFAULT_MESSAGE_FILTERS, tab: tabOf(message.status), env });

  return (
    <div className="space-y-12">
      <div className="space-y-4">
        <BackLink fallbackHref={back} fallbackLabel="Messages" />
        <div className="space-y-2">
          <h1 className="page-title break-words">{message.name}</h1>
          <p className="text-muted-foreground">{MESSAGE_SUMMARY[message.kind](firstName)}</p>
          <MessageBadges message={message} />
        </div>
      </div>

      {message.kind === "takedown" &&
        !isClosed(message.status) &&
        (takenDown.length > 0 ? (
          <Alert>
            <CircleCheckIcon />
            <AlertTitle>The photo is down</AlertTitle>
            <AlertDescription>
              <p>Reply to let them know it&apos;s gone, then mark it handled.</p>
            </AlertDescription>
          </Alert>
        ) : (
          <Alert variant="destructive">
            <FlagIcon />
            <AlertTitle>Take the photo down first</AlertTitle>
            <AlertDescription>
              <p>Open the event it&apos;s on and take it off, then reply to let them know it&apos;s gone.</p>
            </AlertDescription>
            {hasRole(me.roles, "site_editor") && (
              <div className="col-start-2 pt-3 pb-1">
                <Button asChild variant="outline" className="text-foreground">
                  <Link href="/events">Open Events</Link>
                </Button>
              </div>
            )}
          </Alert>
        ))}

      <Columns>
        <Column>
          {takenDown.length > 0 && (
            <section aria-labelledby="taken-down-heading" className="space-y-4">
              <h2 id="taken-down-heading" className="section-title">
                {takenDown.length === 1 ? "Photo taken down" : "Photos taken down"}
              </h2>
              <ul className="space-y-4">
                {takenDown.map((photo) => (
                  <li key={photo.id} className="space-y-1">
                    <p className="break-words">{photo.alt}</p>
                    <p className="text-sm text-muted-foreground">
                      {[
                        formatDayLabel(laDateOf(photo.removedAt), today),
                        photo.removedBy ? names.get(photo.removedBy) : undefined,
                        photo.reason,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="message-heading" className="space-y-4">
            <h2 id="message-heading" className="section-title">
              {written ? "What they wrote" : "What they told us"}
            </h2>
            <div className="space-y-6">
              {written ? (
                <p className="text-lg leading-relaxed break-words whitespace-pre-line">{written}</p>
              ) : (
                answers.length === 0 && <p className="text-muted-foreground">They didn&apos;t write a message.</p>
              )}
              {answers.length > 0 && (
                <dl className="divide-y">
                  {answers.map(([label, value]) => (
                    <div key={label} className={DETAIL}>
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="min-w-0 break-words">{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Came in {sentAt(message.created_at)}.{" "}
              {message.notified_at
                ? "The youth inbox got an email about it."
                : "The email about it didn't go out, so the next daily digest lists it."}
            </p>
          </section>
        </Column>

        <Column>
          <section aria-labelledby="reach-heading" className="space-y-4">
            <h2 id="reach-heading" className="section-title">
              Reach {firstName}
            </h2>
            <dl className="divide-y">
              {message.email && (
                <div className={DETAIL}>
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="min-w-0 break-all">{message.email}</dd>
                </div>
              )}
              {message.phone && (
                <div className={DETAIL}>
                  <dt className="text-muted-foreground">Phone</dt>
                  <dd className="min-w-0 break-all">{message.phone}</dd>
                </div>
              )}
            </dl>
            <ContactButtons email={message.email} phone={message.phone} />
          </section>

          <MessageTriage
            message={message}
            meId={me.id}
            assignees={assignees}
            names={Object.fromEntries(names)}
            nowIso={now.toISOString()}
            readOnly={readOnly}
          />
        </Column>
      </Columns>
    </div>
  );
}
