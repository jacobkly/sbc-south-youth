import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/portal/empty-state";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { PostKinds } from "@/components/portal/posts/post-kinds";
import { PostSection } from "@/components/portal/posts/post-list";
import { Button } from "@/components/portal/ui/button";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { groupPosts } from "@/lib/portal/posts/list";
import { loadPosts, PAST_LIMIT } from "@/lib/portal/posts/queries";
import { hasRole } from "@/lib/portal/roles";

export const metadata: Metadata = {
  title: "Posts",
};

export default async function PostsPage() {
  // Site editors and owners. RLS keeps everyone else from reading heads-ups anyway.
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "site_editor")) notFound();

  const now = new Date();
  const { current, past } = await loadPosts(now);
  const groups = groupPosts([...current, ...past], now);

  return (
    <div className="space-y-8">
      <SectionHeading quiet />

      <div className="space-y-2">
        <PostKinds current="/posts" />
        <p className="text-sm text-muted-foreground">Heads-ups on Home and Events.</p>
      </div>

      {/* On a PC the groups flow down two columns that the browser balances by height. */}
      <div className="@4xl/main:columns-2 @4xl/main:gap-16">
        {current.length === 0 && (
          <EmptyState
            className="break-inside-avoid pt-0 pb-12"
            id="empty-heading"
            title="Nothing's up right now"
            text="Post a heads-up when plans change, merch comes in, or something special is coming. It shows on Home and Events until it comes down."
          >
            <Button asChild>
              <Link href="/posts/new">Write a heads-up</Link>
            </Button>
          </EmptyState>
        )}
        <PostSection
          id="live"
          title="Up now"
          description="On Events. Pinned ones come first, and the first two are on Home too."
          posts={groups.live}
          now={now}
          onHome
        />
        <PostSection
          id="scheduled"
          title="Scheduled"
          description="These go up on their own when their time comes."
          posts={groups.scheduled}
          now={now}
        />
        <PostSection
          id="drafts"
          title="Drafts"
          description="Only leaders see these until they're published."
          posts={groups.draft}
          now={now}
        />
        <PostSection
          id="past"
          title="Came down"
          description={`The last ${PAST_LIMIT}. Open one to post it again.`}
          posts={groups.past}
          now={now}
        />
      </div>
    </div>
  );
}
