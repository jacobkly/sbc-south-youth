import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RotateCcwIcon } from "lucide-react";
import { NarrowPage } from "@/components/portal/nav/app-shell";
import { BackLink } from "@/components/portal/nav/back-link";
import { PastHeading } from "@/components/portal/posts/past-heading";
import { PostActions } from "@/components/portal/posts/post-actions";
import { PostBadges } from "@/components/portal/posts/post-badges";
import { PostForm } from "@/components/portal/posts/post-form";
import { StatusWord, type Tone } from "@/components/portal/rows";
import { Button } from "@/components/portal/ui/button";
import { readPortalEnv } from "@/lib/env";
import { publicSiteUrl } from "@/lib/host";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { loadPostPhotos } from "@/lib/portal/photos/queries";
import { postState, whenLabel, type PostState } from "@/lib/portal/posts/list";
import { loadPost } from "@/lib/portal/posts/queries";
import { formValues } from "@/lib/portal/posts/save";
import { hasRole } from "@/lib/portal/roles";
import { supabaseEnv } from "@/lib/supabase/env";

export async function generateMetadata({ params }: PageProps<"/portal/posts/[id]">): Promise<Metadata> {
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "site_editor")) return { title: "Posts" };
  const post = await loadPost((await params).id);
  return { title: post?.title ?? "Posts" };
}

const STATE_LABELS: Record<PostState, string> = {
  live: "Up now",
  scheduled: "Scheduled",
  draft: "Draft",
  past: "Came down",
};

const STATE_TONES: Record<PostState, Tone> = {
  live: "good",
  scheduled: "review",
  draft: "muted",
  past: "muted",
};

export default async function PostPage({ params }: PageProps<"/portal/posts/[id]">) {
  // The actions check again, and RLS checks after them.
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "site_editor")) notFound();
  const post = await loadPost((await params).id);
  if (!post) notFound();

  const now = new Date();
  const state = postState(post, now);
  const env = readPortalEnv();
  // Staging shares production's data, so it doesn't change heads-ups.
  const readOnly = env.appEnv === "staging";

  const back = <BackLink fallbackHref="/posts" fallbackLabel="Posts" />;

  // One that's come down stays as it was. Posting it again makes a new one with the same words.
  if (state === "past") {
    return (
      <NarrowPage className="space-y-8">
        <div className="space-y-2">
          {back}
          <PastHeading>{post.title}</PastHeading>
          <p className="text-muted-foreground">{whenLabel(post, now)}.</p>
          <PostBadges post={post} />
        </div>

        {(post.body || post.link_url) && (
          <div className="space-y-2">
            {post.body && <p className="whitespace-pre-line">{post.body}</p>}
            {post.link_url && (
              <p className="text-sm text-muted-foreground">
                {post.link_label ?? "Learn more"}: <span className="break-all">{post.link_url}</span>
              </p>
            )}
          </div>
        )}

        <div className="space-y-2">
          <Button asChild>
            <Link href={`/posts/new?from=${post.id}`}>
              <RotateCcwIcon aria-hidden />
              Post it again
            </Link>
          </Button>
          <p className="text-sm text-muted-foreground">
            Makes a new heads-up with the same words, up now through the end of the week. You can change anything
            first.
          </p>
        </div>
      </NarrowPage>
    );
  }

  const { photo, choices } = await loadPostPhotos(post.id, null, now);

  return (
    <NarrowPage className="space-y-8">
      <div className="space-y-2">
        {back}
        <h1 className="page-title">Edit heads-up</h1>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
          <StatusWord tone={STATE_TONES[state]} hollow={state === "draft"}>
            {STATE_LABELS[state]}
          </StatusWord>
          <span>
            {whenLabel(post, now)}.{state === "draft" && " Only leaders see it until it's published."}
          </span>
        </p>
      </div>

      <PostForm
        id={post.id}
        initial={formValues(post, now)}
        photo={photo}
        choices={choices}
        supabaseUrl={supabaseEnv().url}
        state={state}
        liveStart={state === "live" ? post.starts_at : null}
        nowIso={now.toISOString()}
        siteUrl={publicSiteUrl(env.portalUrl)}
        showTemplates={false}
        readOnly={readOnly}
      />

      <PostActions id={post.id} state={state} readOnly={readOnly} />
    </NarrowPage>
  );
}
