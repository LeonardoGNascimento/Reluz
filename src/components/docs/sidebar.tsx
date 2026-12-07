"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavGroup = { title: string; items: { name: string; href: string }[] };

/** Visual do menu, sem hooks: renderiza no servidor (fallback) e no cliente. */
export function SidebarView({ groups, active }: { groups: NavGroup[]; active: string | null }) {
  return (
    <aside className="sticky top-14 hidden h-[calc(100svh-3.5rem)] w-60 shrink-0 overflow-y-auto overscroll-contain border-r border-border py-6 pr-4 pl-4 md:pl-6 lg:block">
      <div className="mb-6">
        <p className="mb-1.5 text-[13px] font-medium">Primeiros passos</p>
        <ul>
          <li className="py-1 text-[13px] text-faint">Introdução</li>
          <li className="py-1 text-[13px] text-faint">Instalação e CLI</li>
        </ul>
      </div>
      {groups.map((g) => (
        <div key={g.title} className="mb-6">
          <p className="mb-1.5 text-[13px] font-medium">{g.title}</p>
          <ul>
            {g.items.map((m) => (
              <li key={m.href}>
                <Link
                  href={m.href}
                  scroll={true}
                  aria-current={m.href === active ? "page" : undefined}
                  className="-mx-2 block rounded-md px-2 py-1 text-[13px] text-muted hover:text-fg aria-[current=page]:bg-subtle aria-[current=page]:font-medium aria-[current=page]:text-fg"
                >
                  {m.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </aside>
  );
}

/** Lê a rota atual. Fica no layout, então não remonta ao navegar e a rolagem do menu se mantém. */
export function Sidebar({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  return <SidebarView groups={groups} active={pathname} />;
}
