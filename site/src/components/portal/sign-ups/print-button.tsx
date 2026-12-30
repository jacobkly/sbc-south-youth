"use client";

import { PrinterIcon } from "lucide-react";
import { Button } from "@/components/portal/ui/button";

export function PrintButton() {
  return (
    <Button className="print:hidden" onClick={() => window.print()}>
      <PrinterIcon aria-hidden />
      Print
    </Button>
  );
}
