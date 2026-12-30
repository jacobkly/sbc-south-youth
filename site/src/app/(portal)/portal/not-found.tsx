import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/portal/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function PortalNotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-5 py-10 text-center">
      <div className="space-y-2">
        <h1 className="page-title">Page not found</h1>
        <p className="text-muted-foreground">This page doesn&apos;t exist or was moved.</p>
      </div>
      <Button asChild>
        <Link href="/">Go home</Link>
      </Button>
    </main>
  );
}
