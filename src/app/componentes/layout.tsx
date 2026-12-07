import { Suspense } from "react";
import { Sidebar, SidebarView, type NavGroup } from "@/components/docs/sidebar";
import { ThemeSync } from "@/components/docs/theme-sync";
import { CATEGORIES, hrefOf } from "@/lib/meta";
import { metas } from "@/registry/metas";

const groups: NavGroup[] = CATEGORIES.map((cat) => ({
  title: cat.name,
  slug: cat.slug,
  items: metas.filter((m) => m.category === cat.name).map((m) => ({ name: m.name, slug: m.slug, href: hrefOf(m) })),
})).filter((g) => g.items.length > 0);

export default function Layout({ children }: LayoutProps<"/componentes">) {
  return (
    <div className="mx-auto flex w-full max-w-[1440px] min-[1920px]:max-w-[1900px]">
      <ThemeSync />
      {/* usePathname precisa de Suspense com cacheComponents; o fallback é o mesmo menu sem item ativo */}
      <Suspense fallback={<SidebarView groups={groups} active={null} />}>
        <Sidebar groups={groups} />
      </Suspense>
      {children}
    </div>
  );
}
