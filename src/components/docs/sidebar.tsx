"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { matches, setQuery, useQuery } from "./search-store";

export type NavItem = { name: string; slug: string; href: string };
export type NavGroup = { title: string; slug: string; items: NavItem[] };

/** Visual do menu. Renderiza no servidor (fallback do Suspense) e no cliente. */
export function SidebarView({ groups, active }: { groups: NavGroup[]; active: string | null }) {
  const q = useQuery();
  const router = useRouter();
  const searching = q.trim() !== "";
  const activeGroup = groups.find((g) => g.items.some((i) => i.href === active))?.slug;
  // escolhas manuais; sem escolha, só a categoria da página atual fica aberta
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const shown = groups
    .map((g) => ({ ...g, items: g.items.filter((i) => matches(i, q)) }))
    .filter((g) => g.items.length > 0);

  return (
    <aside className="thin-scroll sticky top-14 hidden h-[calc(100svh-3.5rem)] w-64 shrink-0 overflow-y-auto overscroll-contain py-6 pr-6 pl-5 md:pl-10 lg:block min-[1920px]:pl-16">
      <div className="relative mb-5">
        <svg viewBox="0 0 16 16" className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-faint" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="7" cy="7" r="4.5" />
          <path d="m10.5 10.5 3 3" strokeLinecap="round" />
        </svg>
        <input
          id="menu-search"
          type="search"
          value={q}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setQuery("");
              (e.target as HTMLInputElement).blur();
            } else if (e.key === "Enter" && shown[0]) {
              router.push(shown[0].items[0].href);
            }
          }}
          placeholder="Buscar"
          aria-label="Filtrar componentes"
          autoComplete="off"
          className="h-8 w-full rounded-md border border-border bg-transparent pr-9 pl-8 text-[13px] text-fg outline-none transition-colors placeholder:text-faint focus:border-accent focus:shadow-[0_0_0_1px_var(--accent)] [&::-webkit-search-cancel-button]:hidden"
        />
        <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 font-mono text-[11px] text-faint">⌘K</kbd>
      </div>

      <ul className="mb-5 text-[13px]">
        <li>
          <Link href="/" className="block py-1 text-muted transition-colors hover:text-fg">
            Início
          </Link>
        </li>
        <li>
          <Link
            href="/componentes"
            aria-current={active === "/componentes" ? "page" : undefined}
            className="block py-1 text-muted transition-colors hover:text-fg aria-[current=page]:text-accent"
          >
            Todos os componentes
          </Link>
        </li>
      </ul>

      <nav aria-label="Componentes">
        {shown.map((g) => {
          const isOpen = searching || (open[g.slug] ?? g.slug === activeGroup);
          return (
            <div key={g.slug} className="border-t border-border">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => !searching && setOpen((o) => ({ ...o, [g.slug]: !isOpen }))}
                className="flex w-full items-baseline justify-between py-2 text-left text-[13px] font-medium text-fg focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent"
              >
                <span>{g.title}</span>
                <span className="font-mono text-[11px] font-normal text-faint">{g.items.length}</span>
              </button>
              {isOpen && (
                <ul className="pb-2">
                  {g.items.map((m) => (
                    <li key={m.href}>
                      <Link
                        href={m.href}
                        scroll={true}
                        aria-current={m.href === active ? "page" : undefined}
                        className="-ml-2 block border-l border-transparent py-1 pl-2 text-[13px] text-muted transition-colors hover:text-fg aria-[current=page]:border-accent aria-[current=page]:text-accent"
                      >
                        {m.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
        {shown.length === 0 && <p className="py-3 text-[13px] text-faint">Nenhum componente com “{q}”.</p>}
        <div className="border-t border-border" />
      </nav>
    </aside>
  );
}

/** Lê a rota atual. Fica no layout, então não remonta ao navegar e a rolagem do menu se mantém. */
export function Sidebar({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  return <SidebarView groups={groups} active={pathname} />;
}
