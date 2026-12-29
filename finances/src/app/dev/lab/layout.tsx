import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LAB_FONTS } from "./_lab/fonts";
import { LabProvider } from "./_lab/state";
import "./_lab/tokens.css";

export const metadata: Metadata = { title: "Style lab" };

export default function LabLayout({ children }: LayoutProps<"/dev/lab">) {
  // Dev-only: three looks for the redesign, with sample data.
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <LabProvider>
      <div className={LAB_FONTS}>{children}</div>
    </LabProvider>
  );
}
