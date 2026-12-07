"use client";

import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { defaults, type ComponentMeta, type Values } from "@/lib/meta";
import { propsFor, registry } from "@/registry";
import { Controls } from "./controls";
import { Terminal, InstallLine } from "./terminal";
import { UsageCode } from "./usage-code";

type Props = {
  meta: ComponentMeta;
  source: string;
  sourceHtml: string;
};

const TABS = [
  { id: "preview", label: "Prévia" },
  { id: "code", label: "Código" },
] as const;

function literal(v: unknown): string {
  if (typeof v === "string") return `"${v}"`;
  if (Array.isArray(v)) return `[${v.map(literal).join(", ")}]`;
  return String(v);
}

function attr(k: string, v: unknown) {
  return typeof v === "string" ? `${k}=${literal(v)}` : `${k}={${literal(v)}}`;
}

function usage(meta: ComponentMeta, values: Values) {
  const base = propsFor(meta.slug, defaults(meta));
  const current = propsFor(meta.slug, values);
  const changed = Object.entries(current).filter(([k, v]) => literal(v) !== literal(base[k]));
  const attrs = changed.map(([k, v]) => attr(k, v));
  if (meta.usage.className) attrs.push(`className="${meta.usage.className}"`);
  const { exportName: name, usage: u } = meta;
  const open =
    attrs.length === 0
      ? [`    <${name}${u.children ? "" : " /"}>`]
      : attrs.length === 1 && attrs[0].length < 60
        ? [`    <${name} ${attrs[0]}${u.children ? "" : " /"}>`]
        : [`    <${name}`, ...attrs.map((a) => `      ${a}`), u.children ? `    >` : `    />`];
  const body = u.children ? [...u.children.split("\n").map((l) => `      ${l}`), `    </${name}>`] : [];
  return [
    `import { ${name} } from "@/components/reluz/${meta.slug}";`,
    ``,
    `export function Exemplo() {`,
    `  return (`,
    ...open,
    ...body,
    `  );`,
    `}`,
  ].join("\n");
}

export function Playground({ meta, source, sourceHtml }: Props) {
  const initial = useMemo(() => defaults(meta), [meta]);
  const [values, setValues] = useState<Values>(initial);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("preview");
  const { Component } = registry[meta.slug];
  const [run, setRun] = useState(0);
  const code = usage(meta, values);
  const lines = source.split("\n").length;

  return (
    <>
      <div className="grid gap-x-8 gap-y-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <div className="mb-3 flex items-center justify-between">
            <div role="tablist" className="flex gap-5">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  role="tab"
                  type="button"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className="relative py-1.5 text-[14px] text-muted transition-colors hover:text-fg aria-selected:text-fg focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent"
                >
                  <span>{t.label}</span>
                  {tab === t.id && (
                    <motion.span
                      layoutId="tab-line"
                      className="absolute inset-x-0 -bottom-px h-px bg-accent"
                      transition={{ type: "spring", duration: 0.35, bounce: 0.1 }}
                    />
                  )}
                </button>
              ))}
            </div>
            {tab === "preview" && meta.replay ? (
              <button
                type="button"
                onClick={() => setRun((n) => n + 1)}
                className="rounded px-1.5 py-0.5 font-mono text-[12px] text-muted transition-colors hover:text-fg focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent"
              >
                repetir
              </button>
            ) : null}
          </div>

          {tab === "preview" ? (
            <div
              className={`relative overflow-hidden rounded-[10px] border border-border bg-stage ${
                meta.preview === "center" ? "h-[460px] sm:h-[clamp(440px,64svh,860px)]" : "aspect-[4/3] sm:aspect-auto sm:h-[clamp(440px,64svh,860px)]"
              }`}
            >
              {meta.preview === "fill" ? (
                <div className="absolute inset-0">
                  <Component key={run} {...propsFor(meta.slug, values)} className="h-full w-full" />
                </div>
              ) : (
                <>
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0"
                    style={{ background: "radial-gradient(70% 60% at 50% 108%, var(--stage-glow), transparent 70%)" }}
                  />
                  <div className="absolute inset-0 grid place-items-center overflow-auto p-6">
                    <Component key={run} {...propsFor(meta.slug, values)} />
                  </div>
                </>
              )}
            </div>
          ) : (
            <Terminal
              title={`src/components/reluz/${meta.slug}.tsx`}
              copy={source}
              copyLabel="copiar código"
              className="sm:h-[clamp(440px,64svh,860px)]"
              bodyClassName="thin-scroll h-[460px] overflow-auto sm:h-[calc(100%-2.25rem)]"
            >
              <div
                className="p-4 font-mono text-[12.5px] leading-[1.75] [&_pre]:!bg-transparent"
                dangerouslySetInnerHTML={{ __html: sourceHtml }}
              />
            </Terminal>
          )}
          <p className="mt-2 font-mono text-[12px] text-faint">
            {tab === "code" ? `${lines} linhas` : meta.preview === "fill" ? "prévia ao vivo · mova o cursor" : "prévia ao vivo · interaja"}
          </p>
        </div>

        <div className="xl:sticky xl:top-[72px] xl:self-start xl:pt-[40px]">
          <Controls
            meta={meta}
            values={values}
            onChange={(k, v) => setValues((s) => ({ ...s, [k]: v }))}
            onPreset={(p) => setValues((s) => ({ ...s, ...p }))}
            onReset={() => setValues(initial)}
          />
        </div>
      </div>

      <section id="instalacao" className="mt-24 scroll-mt-20">
        <h2 className="font-display text-[clamp(28px,3vw,44px)] leading-[1.05] tracking-[-0.015em] text-fg">Instalação</h2>
        <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-muted">
          A CLI copia um arquivo para <code className="font-mono text-[13px] text-fg">src/components/reluz/</code>. O código é seu: mude o que quiser.
        </p>
        <Terminal title="~/meu-projeto" copy={`npx reluz-ui add ${meta.slug}`} className="mt-6 max-w-[760px]" bodyClassName="px-4 pb-5 pt-4 md:px-5">
          <InstallLine slug={meta.slug} />
          <p className="mt-1 truncate font-mono text-[13px] text-muted">+ src/components/reluz/{meta.slug}.tsx</p>
        </Terminal>
      </section>

      <section className="mt-24">
        <div className="flex max-w-[760px] flex-wrap items-baseline justify-between gap-x-6">
          <h2 className="font-display text-[clamp(28px,3vw,44px)] leading-[1.05] tracking-[-0.015em] text-fg">Uso</h2>
          <p className="font-mono text-[12px] text-faint">acompanha os controles</p>
        </div>
        <Terminal title="exemplo.tsx" copy={code} className="mt-6 max-w-[760px]">
          <UsageCode code={code} />
        </Terminal>
      </section>
    </>
  );
}
