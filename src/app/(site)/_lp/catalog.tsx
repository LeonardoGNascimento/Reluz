import Link from "next/link";
import { CATEGORIES, hrefOf } from "@/lib/meta";
import { metas } from "@/registry/metas";
import { H2, Lead, wrap } from "./shared";

export function Catalog() {
  const groups = CATEGORIES.map((cat) => ({ cat, items: metas.filter((m) => m.category === cat.name) })).filter((g) => g.items.length > 0);
  return (
    <section className={`${wrap} pb-24 md:pb-40`}>
      <H2 className="max-w-[18ch]">Do fundo ao botão, escolha por onde começar.</H2>
      <Lead>
        {metas.length} componentes em {groups.length} categorias. Cada nome abre a página do componente, com prévia ao vivo,
        controles, código e props.
      </Lead>

      <div className="mt-12 md:mt-16">
        {groups.map(({ cat, items }) => (
          <div key={cat.slug} className="grid gap-x-10 gap-y-2 border-t border-white/[0.09] py-5 md:grid-cols-12 md:py-6">
            <div className="flex items-baseline gap-3 md:col-span-3">
              <h3 className="text-[15px] font-medium text-[#f2eee6]">{cat.name}</h3>
              <span className="font-mono text-[12px] text-[#85817a]">{items.length}</span>
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[16px] leading-snug text-[#9b978e] md:col-span-9 md:text-[17px]">
              {items.map((m) => (
                <li key={m.slug}>
                  <Link
                    href={hrefOf(m)}
                    className="transition-colors hover:text-[#ffd7a0] focus-visible:text-[#ffd7a0] focus-visible:outline-none focus-visible:underline"
                  >
                    {m.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="border-t border-white/[0.09]" />
      </div>
    </section>
  );
}
