"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/registry/button/button";
import { Checkbox } from "@/registry/checkbox/checkbox";
import { Input } from "@/registry/input/input";
import { RadioGroup, RadioGroupItem } from "@/registry/radio-group/radio-group";
import { Select } from "@/registry/select/select";
import { Switch } from "@/registry/switch/switch";
import { Textarea } from "@/registry/textarea/textarea";
import { AMBER, H2, Lead, wrap } from "./shared";

const KIT = [
  { slug: "input", label: "Campo de texto" },
  { slug: "select", label: "Seleção" },
  { slug: "checkbox", label: "Caixa de seleção" },
  { slug: "radio-group", label: "Grupo de opções" },
  { slug: "switch", label: "Interruptor" },
  { slug: "textarea", label: "Área de texto" },
  { slug: "button", label: "Botão" },
];

const RUNNERS = [
  { value: "npx", label: "npx" },
  { value: "pnpm dlx", label: "pnpm dlx" },
  { value: "bunx", label: "bunx" },
  { value: "yarn dlx", label: "yarn dlx" },
];

const START = [
  { value: "kit", label: "Só o kit base", description: "Os sete controles do kit.", slugs: KIT.map((k) => k.slug) },
  { value: "form", label: "Um formulário", description: "Campo de texto, seleção, caixa de seleção e botão.", slugs: ["input", "select", "checkbox", "button"] },
  { value: "nada", label: "Eu escolho", description: "Começa vazio.", slugs: [] as string[] },
];

function Field({ label, htmlFor, hint, error, children }: { label: string; htmlFor?: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-reluz-fg">
        {label}
      </label>
      {children}
      {(error || hint) && <p className={`text-[13px] ${error ? "text-reluz-danger" : "text-reluz-muted"}`}>{error ?? hint}</p>}
    </div>
  );
}

export function Basics() {
  const uid = useId();
  const [name, setName] = useState("");
  const [runner, setRunner] = useState("npx");
  const [start, setStart] = useState("kit");
  const [picked, setPicked] = useState<Set<string>>(new Set(KIT.map((k) => k.slug)));
  const [note, setNote] = useState("");
  const [useCd, setUseCd] = useState(true);
  const [error, setError] = useState<string | undefined>();
  const [out, setOut] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const choose = (v: string) => {
    setStart(v);
    const s = START.find((x) => x.value === v);
    if (s) setPicked(new Set(s.slugs));
  };

  const toggle = (slug: string, on: boolean) => {
    setStart("nada");
    setPicked((prev) => {
      const next = new Set(prev);
      if (on) next.add(slug);
      else next.delete(slug);
      return next;
    });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const dir = name.trim().replace(/\s+/g, "-");
    if (!dir) {
      setError("Dê um nome ao projeto.");
      return;
    }
    if (picked.size === 0) {
      setError(undefined);
      setOut("# marque ao menos um componente");
      return;
    }
    setError(undefined);
    const slugs = KIT.filter((k) => picked.has(k.slug)).map((k) => k.slug);
    const lines = [
      ...(note.trim() ? note.trim().split("\n").map((l) => `# ${l}`) : []),
      ...(useCd ? [`cd ${dir}`] : []),
      `${runner} reluz-ui add ${slugs.join(" ")}`,
    ];
    setOut(lines.join("\n"));
    setCopied(false);
  };

  const copy = async () => {
    if (!out) return;
    try {
      await navigator.clipboard.writeText(out);
    } catch {}
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <section className={`${wrap} pb-24 md:pb-40`}>
      <H2 className="max-w-[16ch]">E o básico também.</H2>
      <Lead>
        Além dos efeitos, a reluz tem um kit base em construção: os controles que todo formulário usa, no mesmo padrão. Este formulário é feito com eles e monta o comando para você.
      </Lead>

      <div className="mt-12 grid gap-x-12 gap-y-10 md:mt-16 grid-cols-[minmax(0,1fr)] md:grid-cols-12">
        <form onSubmit={submit} noValidate className="rounded-[10px] border border-white/[0.09] bg-[#09090c] p-5 md:col-span-7 md:p-8">
          <div className="grid gap-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <Field label="Nome do projeto" htmlFor={`${uid}-name`} error={error}>
                <Input
                  id={`${uid}-name`}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError(undefined);
                  }}
                  placeholder="meu-app"
                  invalid={!!error}
                  clearable
                  aria-describedby={error ? `${uid}-name-msg` : undefined}
                />
              </Field>
              <Field label="Gerenciador de pacotes" htmlFor={`${uid}-runner`}>
                <Select id={`${uid}-runner`} options={RUNNERS} value={runner} onValueChange={setRunner} />
              </Field>
            </div>

            <div className="flex flex-col gap-2">
              <span id={`${uid}-start`} className="text-sm font-medium text-reluz-fg">
                Começar por
              </span>
              <RadioGroup value={start} onValueChange={choose} aria-labelledby={`${uid}-start`} variant="card">
                {START.map((s) => (
                  <RadioGroupItem key={s.value} value={s.value} label={s.label} description={s.description} />
                ))}
              </RadioGroup>
            </div>

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-1 text-sm font-medium text-reluz-fg">Componentes</legend>
              <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
                {KIT.map((k) => (
                  <Checkbox key={k.slug} label={k.label} checked={picked.has(k.slug)} onCheckedChange={(on) => toggle(k.slug, on)} />
                ))}
              </div>
            </fieldset>

            <Field label="Nota" htmlFor={`${uid}-note`} hint="Vira comentário no comando.">
              <Textarea id={`${uid}-note`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} autoResize minRows={2} maxRows={4} placeholder="Para que serve este projeto?" />
            </Field>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <Switch checked={useCd} onCheckedChange={setUseCd} label="Entrar na pasta do projeto" />
              <Button type="submit" variant="primary" size="lg">
                Gerar comando
              </Button>
            </div>
          </div>
        </form>

        <div className="md:col-span-5">
          <div className="md:sticky md:top-24">
            <div className="overflow-hidden rounded-[10px] border border-white/[0.09] bg-[#09090c]">
              <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5 font-mono text-[12px] text-[#85817a]">
                <span>~/{name.trim().replace(/\s+/g, "-") || "meu-app"}</span>
                <button
                  type="button"
                  onClick={copy}
                  disabled={!out}
                  className="rounded px-1.5 py-0.5 text-[#9b978e] transition-colors hover:text-[#f2eee6] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#ffd7a0] disabled:opacity-40"
                >
                  {copied ? "copiado" : "copiar"}
                </button>
              </div>
              <pre aria-live="polite" className="min-h-[150px] overflow-x-auto whitespace-pre-wrap break-words px-4 py-4 font-mono text-[13px] leading-7 text-[#f2eee6] md:px-5 md:text-[14px]">
                {out ? (
                  out.split("\n").map((l, i) => (
                    <span key={i} className="block" style={{ color: l.startsWith("#") ? "#85817a" : undefined }}>
                      {l.startsWith("#") ? l : <><span className="text-[#85817a]">$ </span>{l.replace(/reluz-ui add (.*)$/, "reluz-ui add ")}{l.includes("reluz-ui add") && <span style={{ color: AMBER }}>{l.replace(/^.*reluz-ui add /, "")}</span>}</>}
                    </span>
                  ))
                ) : (
                  <span className="text-[#85817a]">Preencha e gere o comando.</span>
                )}
              </pre>
              <div className="border-t border-white/[0.06] px-4 pb-5 pt-4 md:px-5">
                <p className="font-mono text-[12px] text-[#85817a]">entram em src/components/reluz/</p>
                <ul className="mt-3 grid gap-x-4 gap-y-1 font-mono text-[13px] leading-6 text-[#9b978e]">
                  {KIT.filter((k) => picked.has(k.slug)).map((k) => (
                    <li key={k.slug} className="truncate">
                      <span style={{ color: AMBER }}>+</span> {k.slug}.tsx
                    </li>
                  ))}
                  {picked.size === 0 && <li className="text-[#85817a]">nenhum arquivo</li>}
                </ul>
              </div>
            </div>
            <p className="mt-4 max-w-[38ch] text-[14px] leading-relaxed text-[#9b978e]">
              Tudo aqui funciona com o teclado: Tab para andar, setas no select e no grupo de opções, espaço para marcar.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
