import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { highlightSource } from "@/components/docs/highlight-docs";
import { Playground } from "@/components/docs/playground";
import { CATEGORIES, categorySlug, hrefOf } from "@/lib/meta";
import { metaBySlug, metas } from "@/registry/metas";

type Params = { categoria: string; slug: string };

export function generateStaticParams(): Params[] {
  return metas.map((m) => ({ categoria: categorySlug(m.category), slug: m.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const meta = metaBySlug((await params).slug);
  return meta ? { title: meta.name, description: meta.description } : {};
}

async function loadSource(slug: string) {
  "use cache";
  return readFile(path.join(process.cwd(), `src/registry/${slug}/${slug}.tsx`), "utf8");
}

/** Dependências reais do arquivo: o que ele importa de pacotes, mais a técnica de desenho. */
function dependencies(source: string) {
  const pkgs = new Set<string>(["react"]);
  for (const m of source.matchAll(/from\s+["']([^"'.][^"']*)["']/g)) pkgs.add(m[1].startsWith("motion") ? "motion" : m[1]);
  const out = [...pkgs];
  if (/getContext\(\s*["']webgl/.test(source)) out.push("WebGL puro");
  else if (/getContext\(\s*["']2d/.test(source)) out.push("canvas 2D");
  return out;
}

const ordered = CATEGORIES.flatMap((c) => metas.filter((m) => m.category === c.name));

const display = "font-display";

function Meta({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[12px] text-faint">{k}</dt>
      <dd className="mt-1 text-[14px] text-fg">{children}</dd>
    </div>
  );
}

async function Content({ params }: { params: Promise<Params> }) {
  const { categoria, slug } = await params;
  const meta = metaBySlug(slug);
  if (!meta || categorySlug(meta.category) !== categoria) notFound();
  const source = await loadSource(slug);
  const sourceHtml = await highlightSource(source);
  const deps = dependencies(source);
  const lines = source.split("\n").length;
  const at = ordered.findIndex((m) => m.slug === slug);
  const prev = at > 0 ? ordered[at - 1] : null;
  const next = at < ordered.length - 1 ? ordered[at + 1] : null;

  return (
    <main className="min-w-0 flex-1 px-5 pt-10 pb-24 md:px-10 md:pt-14 lg:pb-32">
      <header className="max-w-[820px]">
        <nav aria-label="Trilha" className="flex items-center gap-2 text-[13px] text-faint">
          <Link href="/componentes" className="transition-colors hover:text-fg">
            Componentes
          </Link>
          <span aria-hidden>/</span>
          <span>{meta.category}</span>
        </nav>
        <h1 className={`${display} mt-5 text-[clamp(42px,6vw,96px)] leading-[0.98] tracking-[-0.025em] text-fg`}>{meta.name}</h1>
        <p className="mt-6 max-w-[62ch] text-[16px] leading-relaxed text-muted md:text-[17px]">{meta.description}</p>
        <dl className="mt-8 grid grid-cols-2 gap-x-10 gap-y-5 border-t border-border pt-5 sm:flex sm:flex-wrap">
          <Meta k="Categoria">{meta.category}</Meta>
          <Meta k="Arquivo">
            <span className="font-mono text-[13px]">{meta.slug}.tsx</span>
          </Meta>
          <Meta k="Dependências">
            <span className="font-mono text-[13px]">{deps.join(" · ")}</span>
          </Meta>
          <Meta k="Tamanho">
            <span className="font-mono text-[13px]">{lines} linhas</span>
          </Meta>
        </dl>
      </header>

      <div className="mt-12 md:mt-14">
        <Playground key={meta.slug} meta={meta} source={source} sourceHtml={sourceHtml} />
      </div>

      <section className="mt-24">
        <h2 className={`${display} text-[clamp(28px,3vw,44px)] leading-[1.05] tracking-[-0.015em] text-fg`}>Propriedades</h2>
        <div role="table" aria-label="Propriedades" className="mt-8 max-w-[1100px]">
          <div role="row" className="hidden border-b border-border pb-2 text-[12px] text-faint md:grid md:grid-cols-[200px_minmax(0,1fr)_120px_minmax(0,1.5fr)] md:gap-x-6">
            <span role="columnheader">Propriedade</span>
            <span role="columnheader">Tipo</span>
            <span role="columnheader">Padrão</span>
            <span role="columnheader">Descrição</span>
          </div>
          {meta.props.map((p) => (
            <div
              key={p.name}
              role="row"
              className="grid gap-x-6 gap-y-1 border-b border-border py-4 md:grid-cols-[200px_minmax(0,1fr)_120px_minmax(0,1.5fr)]"
            >
              <span role="cell" className="font-mono text-[13px] text-fg">
                {p.name}
              </span>
              <span role="cell" className="font-mono text-[12px] break-words text-muted">
                {p.type}
              </span>
              <span role="cell" className="font-mono text-[12px] break-words text-faint">
                {p.default}
              </span>
              <span role="cell" className="text-[14px] leading-relaxed text-muted">
                {p.description}
              </span>
            </div>
          ))}
        </div>
      </section>

      {meta.notes.length > 0 && (
        <section className="mt-24">
          <h2 className={`${display} text-[clamp(28px,3vw,44px)] leading-[1.05] tracking-[-0.015em] text-fg`}>Observações</h2>
          <ul className="mt-8 max-w-[760px] divide-y divide-border border-y border-border">
            {meta.notes.map((n) => (
              <li key={n} className="py-4 text-[15px] leading-relaxed text-muted">
                {n}
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav aria-label="Componentes vizinhos" className="mt-28 grid gap-px overflow-hidden border-t border-border pt-0 sm:grid-cols-2">
        {prev ? (
          <Link href={hrefOf(prev)} className="group block border-b border-border py-8 pr-6 sm:border-b-0">
            <span className="text-[13px] text-faint">← Anterior</span>
            <span className={`${display} mt-2 block text-[clamp(26px,2.6vw,40px)] leading-[1.05] text-fg transition-colors group-hover:text-accent`}>{prev.name}</span>
            <span className="mt-1 block font-mono text-[12px] text-faint">{prev.slug}</span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={hrefOf(next)} className="group block py-8 sm:pl-6 sm:text-right">
            <span className="text-[13px] text-faint">Próximo →</span>
            <span className={`${display} mt-2 block text-[clamp(26px,2.6vw,40px)] leading-[1.05] text-fg transition-colors group-hover:text-accent`}>{next.name}</span>
            <span className="mt-1 block font-mono text-[12px] text-faint">{next.slug}</span>
          </Link>
        ) : null}
      </nav>
    </main>
  );
}

export default function Page({ params }: PageProps<"/componentes/[categoria]/[slug]">) {
  return (
    <Suspense>
      <Content params={params} />
    </Suspense>
  );
}
