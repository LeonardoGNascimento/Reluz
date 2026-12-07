import type { Metadata } from "next";
import { hrefOf } from "@/lib/meta";
import { metaBySlug, metas } from "@/registry/metas";
import { Basics } from "./_lp/basics";
import { Catalog } from "./_lp/catalog";
import { Closing, Principles } from "./_lp/closing";
import { Flow } from "./_lp/flow";
import { Hero } from "./_lp/hero";
import { Showcase, type Info } from "./_lp/showcase";

export const metadata: Metadata = {
  title: "reluz — componentes React com movimento",
  description: "Componentes React com movimento. Um comando copia um arquivo para o seu projeto; o código passa a ser seu.",
};

const HERO_SLUGS = ["laser-flow", "light-beams", "glare-card", "voice-orb", "magnify-dock", "dot-globe"];
const SHOW_SLUGS = ["voice-orb", "dot-globe", "glare-card", "split-flap", "magnify-dock"];

export default function Page() {
  const exports: Record<string, string> = {};
  for (const s of HERO_SLUGS) exports[s] = metaBySlug(s)?.exportName ?? "";
  const info: Info = {};
  for (const s of SHOW_SLUGS) {
    const m = metaBySlug(s);
    if (m) info[s] = { name: m.name, href: hrefOf(m) };
  }
  return (
    <main className="overflow-x-clip">
      <Hero exports={exports} />
      <Showcase info={info} total={metas.length} />
      <Flow />
      <Catalog />
      <Basics />
      <Principles />
      <Closing />
    </main>
  );
}
