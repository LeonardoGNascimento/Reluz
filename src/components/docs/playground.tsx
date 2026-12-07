"use client";

import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { defaults, type ComponentMeta, type Values } from "@/lib/meta";
import { propsFor, registry } from "@/registry";
import { Controls } from "./controls";
import { CopyButton } from "./copy-button";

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
  const install = `npx reluz-ui add ${meta.slug}`;

  return (
    <>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_288px]">
        <div className="min-w-0">
          <div className="mb-2 flex items-center justify-between">
            <div role="tablist" className="flex gap-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  role="tab"
                  type="button"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className="relative px-2.5 py-1.5 text-[13px] text-muted hover:text-fg aria-selected:text-fg"
                >
                  {tab === t.id && (
                    <motion.span
                      layoutId="tab-pill"
                      className="absolute inset-0 rounded-md bg-subtle"
                      transition={{ type: "spring", duration: 0.35, bounce: 0.15 }}
                    />
                  )}
                  <span className="relative">{t.label}</span>
                </button>
              ))}
            </div>
            {tab === "code" ? (
              <CopyButton text={source} label="Copiar código" />
            ) : meta.replay ? (
              <button
                type="button"
                onClick={() => setRun((n) => n + 1)}
                className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] text-muted hover:bg-subtle hover:text-fg"
              >
                <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9M2.5 2.5v2.5H5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Repetir
              </button>
            ) : null}
          </div>

          <div
            className={`relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-panel sm:aspect-[16/10] ${
              meta.preview === "center" ? "max-sm:aspect-auto max-sm:h-[460px]" : ""
            }`}
          >
            {tab === "preview" ? (
              meta.preview === "fill" ? (
                <div className="absolute inset-0">
                  <Component key={run} {...propsFor(meta.slug, values)} className="h-full w-full" />
                </div>
              ) : (
                <div className="absolute inset-0 grid place-items-center overflow-auto bg-subtle p-6">
                  <Component key={run} {...propsFor(meta.slug, values)} />
                </div>
              )
            ) : (
              <div
                className="absolute inset-0 overflow-auto p-4 font-mono text-[12.5px] leading-relaxed [&_pre]:!bg-transparent"
                dangerouslySetInnerHTML={{ __html: sourceHtml }}
              />
            )}
          </div>
        </div>

        <div className="xl:sticky xl:top-[72px] xl:self-start xl:pt-[42px]">
          <Controls
            meta={meta}
            values={values}
            onChange={(k, v) => setValues((s) => ({ ...s, [k]: v }))}
            onPreset={(p) => setValues((s) => ({ ...s, ...p }))}
            onReset={() => setValues(initial)}
          />
        </div>
      </div>

      <section id="instalacao" className="mt-14 scroll-mt-20">
        <h2 className="text-lg font-semibold tracking-tight">Instalação</h2>
        <p className="mt-1 text-sm text-muted">
          A CLI copia o arquivo para <code className="font-mono text-[13px] text-fg">components/reluz/</code>. O código é seu: mude o que quiser.
        </p>
        <div className="mt-4 flex items-center justify-between rounded-lg border border-border bg-panel py-1.5 pr-1.5 pl-4">
          <code className="font-mono text-[13px]">
            <span className="text-faint select-none">$ </span>
            {install}
          </code>
          <CopyButton text={install} />
        </div>
      </section>

      <section className="mt-12">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold tracking-tight">Uso</h2>
          <p className="text-[12px] text-faint">Acompanha os controles</p>
        </div>
        <div className="relative mt-4 rounded-lg border border-border bg-panel">
          <div className="absolute top-1.5 right-1.5">
            <CopyButton text={code} />
          </div>
          <pre className="overflow-x-auto p-4 font-mono text-[12.5px] leading-relaxed">
            <code>{code}</code>
          </pre>
        </div>
      </section>
    </>
  );
}
