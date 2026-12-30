import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AdminNotFound() {
  return (
    <div className="space-y-4 py-24 text-center">
      <h1 className="page-title">Not found</h1>
      <p className="text-muted-foreground">This page doesn&apos;t exist, or it was deleted.</p>
      <Button asChild>
        <Link href="/admin">Go home</Link>
      </Button>
    </div>
  );
}
