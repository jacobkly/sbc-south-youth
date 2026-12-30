import { TriangleAlertIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/portal/ui/alert";

/** Shown on staging, which shares the live site's data. */
export function ReadOnlyNotice() {
  return (
    <Alert>
      <TriangleAlertIcon />
      <AlertDescription>This is the staging copy of the portal, so it can&apos;t change sign-ups.</AlertDescription>
    </Alert>
  );
}
