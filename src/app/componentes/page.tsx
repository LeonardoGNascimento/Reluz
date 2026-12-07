import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORIES, hrefOf } from "@/lib/meta";
import { metas } from "@/registry/metas";

export const metadata: Metadata = { title: "Componentes" };

export default function Page() {
  return (
    <>
      <main className="min-w-0 flex-1 px-4 pt-8 pb-24 md:px-10">
        <h1 className="text-3xl font-semibold tracking-tight">Componentes</h1>
        <p className="mt-2 max-w-[60ch] text-[15px] text-muted">
          {metas.length} componentes React com movimento. Abra um, ajuste nos controles e copie com a CLI.
        </p>
        {CATEGORIES.map((cat) => {
          const items = metas.filter((m) => m.category === cat.name);
          if (!items.length) return null;
          return (
            <section key={cat.slug} className="mt-12">
              <h2 className="text-lg font-semibold tracking-tight">{cat.name}</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((m) => (
                  <li key={m.slug}>
                    <Link
                      href={hrefOf(m)}
                      className="block h-full rounded-xl border border-border bg-panel p-4 transition-colors hover:border-fg/30"
                    >
                      <p className="text-[15px] font-medium">{m.name}</p>
                      <p className="mt-1 line-clamp-2 text-[13px] text-muted">{m.description}</p>
                      <p className="mt-3 font-mono text-[11.5px] text-faint">{m.slug}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </main>
    </>
  );
}
