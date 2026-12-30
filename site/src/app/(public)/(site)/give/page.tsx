import type { Metadata } from "next";
import { buttonClasses } from "@/components/button";
import { CopyButton } from "@/components/site/copy-button";
import { OutLink } from "@/components/site/out-link";
import { PageBody, PageHead } from "@/components/site/page-parts";
import { QrCode } from "@/components/site/qr-code";
import { give } from "@/content/give";
import { pages } from "@/content/pages";
import { cashAppUrl } from "@/lib/cash-app";
import { readServerEnv } from "@/lib/env";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata(pages.give);

export default function GivePage() {
  const { giveCashtag } = readServerEnv();

  return (
    <>
      <PageHead title={pages.give.heading} />
      <PageBody ribbon={false}>
        <div className="grid max-w-[38em] justify-items-start gap-6">
          <p>{give.why}</p>
          {giveCashtag ? <CashApp cashtag={giveCashtag} /> : <p>{give.notYet}</p>}
        </div>
      </PageBody>
    </>
  );
}

function CashApp({ cashtag }: { cashtag: string }) {
  const url = cashAppUrl(cashtag);
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <OutLink href={url} className={buttonClasses()}>
          Give with Cash App
        </OutLink>
        <CopyButton text={cashtag} label={`Copy ${cashtag}`} />
      </div>
      <QrCode value={url} label={`QR code that opens Cash App to ${cashtag}`} className="hidden w-44 md:block" />
    </>
  );
}
