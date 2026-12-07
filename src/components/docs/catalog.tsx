"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CATEGORIES, defaults, hrefOf } from "@/lib/meta";
import { propsFor, registry } from "@/registry";
import { metas } from "@/registry/metas";
import { matches, setQuery, useQuery } from "./search-store";
import { InstallLine, Terminal } from "./terminal";

const FEATURED = "laser-flow";

/** Tamanho do palco da página do componente (desktop). A prévia do catálogo renderiza nesse tamanho
 *  e reduz por escala: cada componente aparece igual à sua página, sem depender do tamanho da caixa. */
const STAGE_W = 800;
const STAGE_H = 640;

/** Prévia viva de UM componente por vez: no máximo um contexto WebGL na página. */
function Stage({ slug }: { slug: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / STAGE_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const meta = metas.find((m) => m.slug === slug);
  const entry = registry[slug];
  if (!meta || !entry) return null;
  const { Component } = entry;
  const props = propsFor(slug, defaults(meta));
  return (
    <div
      ref={box}
      className="relative overflow-hidden rounded-[10px] border border-border bg-stage"
      style={{ aspectRatio: `${STAGE_W} / ${STAGE_H}` }}
    >
      {scale > 0 && (
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})` }}
        >
          {meta.preview === "fill" ? (
            <div className="absolute inset-0">
              <Component key={slug} {...props} className="h-full w-full" />
            </div>
          ) : (
            <>
              <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(70% 60% at 50% 108%, var(--stage-glow), transparent 70%)" }} />
              <div className="absolute inset-0 grid place-items-center overflow-hidden p-6">
                <Component key={slug} {...props} />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function Catalog() {
  const q = useQuery();
  const input = useRef<HTMLInputElement>(null);
  const [hover, setHover] = useState(FEATURED);
  const [live, setLive] = useState(FEATURED);

  // monta a prévia só depois que o cursor para: passar rápido pela lista não cria contextos
  useEffect(() => {
    const t = setTimeout(() => setLive(hover), 220);
    return () => clearTimeout(t);
  }, [hover]);

  const groups = CATEGORIES.map((cat) => ({
    cat,
    items: metas.filter((m) => m.category === cat.name && matches(m, q)),
  })).filter((g) => g.items.length > 0);
  const liveMeta = metas.find((m) => m.slug === live) ?? metas[0];

  return (
    <div className="grid gap-x-12 xl:grid-cols-[minmax(0,1fr)_minmax(360px,440px)] min-[1920px]:grid-cols-[minmax(0,1fr)_minmax(440px,560px)]">
      <div className="min-w-0">
        <div className="relative max-w-[560px]">
          <svg viewBox="0 0 16 16" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="7" cy="7" r="4.5" />
            <path d="m10.5 10.5 3 3" strokeLinecap="round" />
          </svg>
          <input
            id="catalog-search"
            ref={input}
            type="search"
            value={q}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder="Buscar por nome ou slug"
            aria-label="Buscar componentes"
            autoComplete="off"
            className="h-11 w-full rounded-[10px] border border-border bg-transparent pr-3 pl-10 text-[15px] text-fg outline-none transition-colors placeholder:text-faint focus:border-accent focus:shadow-[0_0_0_1px_var(--accent)] [&::-webkit-search-cancel-button]:hidden"
          />
        </div>

        <div className="mt-12">
          {groups.map(({ cat, items }) => (
            <section key={cat.slug} id={cat.slug} aria-labelledby={`cat-${cat.slug}`} className="grid scroll-mt-20 gap-x-8 gap-y-3 border-t border-border py-7 md:grid-cols-[170px_minmax(0,1fr)]">
              <div className="flex items-baseline gap-3 md:block">
                <h2 id={`cat-${cat.slug}`} className="font-display text-[28px] leading-none tracking-[-0.01em] text-fg">
                  {cat.name}
                </h2>
                <p className="font-mono text-[12px] text-faint md:mt-2">{items.length}</p>
              </div>
              <ul>
                {items.map((m) => {
                  const on = hover === m.slug;
                  return (
                    <li key={m.slug}>
                      <Link
                        href={hrefOf(m)}
                        onPointerEnter={() => setHover(m.slug)}
                        onFocus={() => setHover(m.slug)}
                        className="group grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 gap-y-0.5 border-b border-border/60 py-3 last:border-b-0 focus-visible:outline-none"
                      >
                        <span className={`text-[17px] transition-colors ${on ? "text-accent" : "text-fg"} group-focus-visible:underline`}>
                          {m.name}
                          <span aria-hidden className={`ml-2 inline-block transition-all ${on ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0"}`}>
                            →
                          </span>
                        </span>
                        <span className="col-span-2 row-start-2 line-clamp-1 text-[14px] leading-snug text-muted">{m.description}</span>
                        <span className="font-mono text-[12px] text-faint">{m.slug}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {groups.length === 0 && (
            <p className="border-t border-border py-10 text-[15px] text-muted">
              Nenhum componente com “{q}”.{" "}
              <button type="button" onClick={() => setQuery("")} className="text-accent underline underline-offset-4">
                Limpar busca
              </button>
            </p>
          )}
          <div className="border-t border-border" />
        </div>
      </div>

      <aside aria-label="Prévia" className="hidden xl:block">
        <div className="sticky top-20">
          <Stage slug={live} />
          <div className="mt-5">
            <Link href={hrefOf(liveMeta)} className="group font-display text-[32px] leading-[1.05] tracking-[-0.015em] text-fg transition-colors hover:text-accent">
              {liveMeta.name}
              <span aria-hidden className="ml-2 inline-block text-[24px] transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </Link>
            <p className="mt-3 line-clamp-3 text-[14px] leading-relaxed text-muted">{liveMeta.description}</p>
          </div>
          <Terminal title="~/meu-projeto" copy={`npx reluz-ui add ${liveMeta.slug}`} className="mt-5" bodyClassName="px-4 py-3.5">
            <InstallLine slug={liveMeta.slug} />
          </Terminal>
        </div>
      </aside>
    </div>
  );
}
