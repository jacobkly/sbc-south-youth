import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NarrowPage } from "@/components/portal/nav/app-shell";
import { BackLink } from "@/components/portal/nav/back-link";
import { PostForm } from "@/components/portal/posts/post-form";
import { readPortalEnv } from "@/lib/env";
import { publicSiteUrl } from "@/lib/host";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { loadPostPhotos } from "@/lib/portal/photos/queries";
import { loadPost } from "@/lib/portal/posts/queries";
import { againValues, formValues } from "@/lib/portal/posts/save";
import { hasRole } from "@/lib/portal/roles";
import { supabaseEnv } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "New heads-up",
};

export default async function NewPostPage({ searchParams }: PageProps<"/portal/posts/new">) {
  // The action checks again, and RLS checks after it.
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "site_editor")) notFound();

  // Posting one again starts from its words.
  const { from } = await searchParams;
  const source = typeof from === "string" ? await loadPost(from) : null;

  const now = new Date();
  const env = readPortalEnv();
  // Posting one again takes its photo along too.
  const { photo, choices } = await loadPostPhotos(null, source?.id ?? null, now);

  return (
    <NarrowPage className="space-y-8">
      <div className="space-y-2">
        <BackLink fallbackHref="/posts" fallbackLabel="Posts" />
        <h1 className="page-title">{source ? "Post it again" : "New heads-up"}</h1>
        <p className="text-muted-foreground">
          {source
            ? "The same words as before. Check the times, then publish."
            : "It shows on Events while it's up, and the top two show on Home too."}
        </p>
      </div>

      <PostForm
        id={null}
        initial={source ? againValues(source, now) : formValues(null, now)}
        photo={photo}
        choices={choices}
        supabaseUrl={supabaseEnv().url}
        state={null}
        liveStart={null}
        nowIso={now.toISOString()}
        siteUrl={publicSiteUrl(env.portalUrl)}
        showTemplates={!source}
        // Staging shares production's data, so it doesn't change heads-ups.
        readOnly={env.appEnv === "staging"}
      />
    </NarrowPage>
  );
}
