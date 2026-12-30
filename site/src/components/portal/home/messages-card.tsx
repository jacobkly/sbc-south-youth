import { Suspense } from "react";
import { LinkRow } from "@/components/portal/rows";
import { Skeleton } from "@/components/portal/ui/skeleton";
import { newMessagesText } from "@/lib/portal/messages/list";
import { loadNewMessageCount } from "@/lib/portal/messages/queries";

async function NewMessages() {
  const count = await loadNewMessageCount();
  if (count === 0) return <>{newMessagesText(count)}</>;
  return <span className="font-medium text-info">{newMessagesText(count)}</span>;
}

/** Messages on Home, for people with the role, with how many are new. */
export function HomeMessages() {
  return (
    <li>
      <LinkRow
        href="/messages"
        title="Messages"
        detail={
          <Suspense fallback={<Skeleton className="mt-1 h-4 w-44" />}>
            <NewMessages />
          </Suspense>
        }
      />
    </li>
  );
}
