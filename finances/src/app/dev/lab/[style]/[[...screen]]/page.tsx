import { notFound } from "next/navigation";
import type { Screen } from "../../_lab/state";
import { StyleA } from "../../_lab/style-a";
import { StyleB } from "../../_lab/style-b";
import { StyleC } from "../../_lab/style-c";

const SCREENS: Screen[] = ["home", "requests", "income", "payees", "reports", "activity"];
const STYLES = { a: StyleA, b: StyleB, c: StyleC };

export default async function StylePage({ params }: PageProps<"/dev/lab/[style]/[[...screen]]">) {
  const { style, screen: [screen = "home", ...rest] = [] } = await params;
  const Style = STYLES[style as keyof typeof STYLES];
  if (!Style || rest.length || !SCREENS.includes(screen as Screen)) notFound();
  return <Style screen={screen as Screen} />;
}
