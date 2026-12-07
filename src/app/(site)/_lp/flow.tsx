import { readFile } from "node:fs/promises";
import path from "node:path";
import { highlight } from "@/lib/highlight";
import { CopyCommand } from "./copy-command";
import { MagneticDemo } from "./magnetic-demo";
import { H2, Lead, wrap } from "./shared";

const SLUG = "magnetic-button";
const LINES = 26;

async function readSource() {
  "use cache";
  const src = await readFile(path.join(process.cwd(), `src/registry/${SLUG}/${SLUG}.tsx`), "utf8");
  const all = src.split("\n");
  const head = all.slice(0, LINES).join("\n");
  return { html: await highlight(head), total: all.length };
}

export async function Flow() {
  const { html, total } = await readSource();
  return (
    <section className={`${wrap} pb-24 md:pb-40`}>
      <H2 className="max-w-[14ch]">Abra o arquivo. Mude o que quiser.</H2>
      <Lead>
        {total} linhas de React que você lê de cima a baixo. Sem pacote por trás para atualizar e sem dependência nova.
      </Lead>

      <div className="mt-12 md:mt-16">
        <CopyCommand command={`npx reluz-ui add ${SLUG}`} />
      </div>

      <div className="mt-6 grid gap-x-12 gap-y-10 grid-cols-[minmax(0,1fr)] md:grid-cols-12 md:items-stretch">
        <div className="min-w-0 md:col-span-8">
          <div className="overflow-hidden rounded-[10px] border border-[color:var(--lp-line)] bg-[var(--lp-term)]">
            <div className="flex items-center justify-between border-b border-[color:var(--lp-line-soft)] px-4 py-2.5 font-mono text-[12px] text-muted">
              <span>src/components/reluz/{SLUG}.tsx</span>
              <span className="text-faint">{total} linhas</span>
            </div>
            <div className="relative">
              <div
                className="overflow-x-auto px-4 py-4 font-mono text-[12px] leading-[1.75] md:px-5 md:text-[12.5px] [&_pre]:m-0 [&_pre]:bg-transparent"
                style={{ maskImage: "linear-gradient(to bottom, #000 72%, transparent)" }}
                dangerouslySetInnerHTML={{ __html: html }}
              />
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-8 md:col-span-4">
          <div className="grid min-h-[220px] flex-1 place-items-center rounded-[10px] border border-[color:var(--lp-line)] bg-[var(--lp-term)]">
            <MagneticDemo />
          </div>
          <p className="max-w-[34ch] text-[14px] leading-relaxed text-muted">
            <span className="font-medium text-fg">O mesmo arquivo, rodando.</span> Aproxime o cursor do botão: ele acompanha.
          </p>
        </div>
      </div>
    </section>
  );
}
