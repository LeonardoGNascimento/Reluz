import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Playground } from "@/components/docs/playground";
import { highlight } from "@/lib/highlight";
import { categorySlug } from "@/lib/meta";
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

async function Content({ params }: { params: Promise<Params> }) {
  const { categoria, slug } = await params;
  const meta = metaBySlug(slug);
  if (!meta || categorySlug(meta.category) !== categoria) notFound();
  const source = await loadSource(slug);
  const sourceHtml = await highlight(source);

  return (
    <>
      <main className="min-w-0 flex-1 px-4 pt-8 pb-24 md:px-10">
        <p className="text-[13px] text-muted">{meta.category}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{meta.name}</h1>
        <p className="mt-2 max-w-[60ch] text-[15px] text-muted">{meta.description}</p>

        <div className="mt-8">
          <Playground key={meta.slug} meta={meta} source={source} sourceHtml={sourceHtml} />
        </div>

        <section className="mt-12">
          <h2 className="text-lg font-semibold tracking-tight">Propriedades</h2>
          <div className="mt-4 overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[640px] text-left text-[13px]">
              <thead className="border-b border-border bg-subtle text-muted">
                <tr>
                  <th className="px-4 py-2 font-medium">Propriedade</th>
                  <th className="px-4 py-2 font-medium">Tipo</th>
                  <th className="px-4 py-2 font-medium">Padrão</th>
                  <th className="px-4 py-2 font-medium">Descrição</th>
                </tr>
              </thead>
              <tbody>
                {meta.props.map((p) => (
                  <tr key={p.name} className="border-b border-border last:border-b-0">
                    <td className="px-4 py-2.5 font-mono text-[12.5px]">{p.name}</td>
                    <td className="px-4 py-2.5 font-mono text-[12px] text-muted">{p.type}</td>
                    <td className="px-4 py-2.5 font-mono text-[12px] text-muted">{p.default}</td>
                    <td className="px-4 py-2.5 text-muted">{p.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {meta.notes.length > 0 && (
          <section className="mt-12">
            <h2 className="text-lg font-semibold tracking-tight">Observações</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-muted marker:text-faint">
              {meta.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}

export default function Page({ params }: PageProps<"/componentes/[categoria]/[slug]">) {
  return (
    <Suspense>
      <Content params={params} />
    </Suspense>
  );
}
