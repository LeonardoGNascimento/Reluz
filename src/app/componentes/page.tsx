import type { Metadata } from "next";
import { Catalog } from "@/components/docs/catalog";
import { CATEGORIES } from "@/lib/meta";
import { metas } from "@/registry/metas";

export const metadata: Metadata = { title: "Componentes" };

export default function Page() {
  const cats = CATEGORIES.filter((c) => metas.some((m) => m.category === c.name)).length;
  return (
    <main className="min-w-0 flex-1 px-5 pt-10 pb-24 md:px-10 md:pt-14 lg:pb-32">
      <header className="mb-12 max-w-[820px] md:mb-14">
        <h1 className="font-display text-[clamp(48px,7vw,120px)] leading-[0.96] tracking-[-0.025em] text-fg">Componentes</h1>
        <p className="mt-6 max-w-[56ch] text-[16px] leading-relaxed text-muted md:text-[17px]">
          {metas.length} componentes em {cats} categorias. Passe o cursor numa linha para vê-lo rodando; abra para ajustar nos controles e copiar com a CLI.
        </p>
      </header>
      <Catalog />
    </main>
  );
}
