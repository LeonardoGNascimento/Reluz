"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { CATEGORIES, hrefOf } from "@/lib/meta";
import { metas } from "@/registry/metas";
import { norm } from "./search-store";

/* Estado de aberto/fechado compartilhado: o botão do cabeçalho e o atalho ⌘K abrem o mesmo modal. */
let isOpen = false;
const subs = new Set<() => void>();
const subscribe = (cb: () => void) => {
  subs.add(cb);
  return () => subs.delete(cb);
};
function setOpen(v: boolean) {
  isOpen = v;
  subs.forEach((f) => f());
}
export const openPalette = () => setOpen(true);
const useOpen = () => useSyncExternalStore(subscribe, () => isOpen, () => false);
const noop = () => () => {};
/** true só no cliente, depois da hidratação: o portal nunca entra no HTML do servidor. */
const useMounted = () => useSyncExternalStore(noop, () => true, () => false);

type Item = { id: string; label: string; hint: string; group: string; href: string; slug?: string; text: string };

const PAGES: Item[] = [
  { id: "p-inicio", label: "Início", hint: "/", group: "Páginas", href: "/", text: "inicio home" },
  { id: "p-todos", label: "Todos os componentes", hint: "/componentes", group: "Páginas", href: "/componentes", text: "todos componentes catalogo" },
];

const COMPONENTS: Item[] = CATEGORIES.flatMap((c) =>
  metas
    .filter((m) => m.category === c.name)
    .map((m) => ({
      id: `c-${m.slug}`,
      label: m.name,
      hint: m.slug,
      group: c.name,
      href: hrefOf(m),
      slug: m.slug,
      text: norm(`${m.name} ${m.slug} ${c.name} ${m.description}`),
    })),
);

/** Busca: todas as palavras precisam aparecer; nome e slug pesam mais que a descrição. */
function search(q: string): Item[] {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return [...PAGES, ...COMPONENTS];
  const score = (it: Item) => {
    const head = norm(`${it.label} ${it.hint}`);
    if (!words.every((w) => it.text.includes(w) || head.includes(w))) return -1;
    return words.reduce((s, w) => s + (head.startsWith(w) ? 4 : head.includes(w) ? 2 : 1), 0);
  };
  return [...PAGES, ...COMPONENTS]
    .map((it) => [it, score(it)] as const)
    .filter(([, s]) => s >= 0)
    .sort((a, b) => b[1] - a[1])
    .map(([it]) => it);
}

export function CommandPalette() {
  const open = useOpen();
  const mounted = useMounted();
  const router = useRouter();
  const reduce = useReducedMotion();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const uid = useId();
  const results = useMemo(() => search(q), [q]);
  const current = results[Math.min(active, results.length - 1)];

  // ⌘K / Ctrl+K abre e fecha em qualquer página.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!isOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Ao abrir: guarda o foco, trava a rolagem, foca o campo. Ao fechar: devolve tudo.
  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    requestAnimationFrame(() => input.current?.focus());
    return () => {
      document.documentElement.style.overflow = overflow;
      returnFocus.current?.focus?.();
      setQ("");
      setActive(0);
      setCopied(null);
    };
  }, [open]);

  // Mantém o item ativo visível ao navegar pelo teclado.
  useEffect(() => {
    if (!current) return;
    list.current?.querySelector(`[data-id="${current.id}"]`)?.scrollIntoView({ block: "nearest" });
  }, [current]);

  const go = (it: Item | undefined) => {
    if (!it) return;
    setOpen(false);
    router.push(it.href);
  };

  const copy = async (it: Item | undefined) => {
    if (!it?.slug) return;
    await navigator.clipboard.writeText(`npx reluz-ui add ${it.slug}`).catch(() => {});
    setCopied(it.slug);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const n = results.length;
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (n ? (a + 1) % n : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (n ? (a - 1 + n) % n : 0));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(Math.max(0, n - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (e.metaKey || e.ctrlKey) copy(current);
      else go(current);
    } else if (e.key === "Tab") {
      e.preventDefault(); // o foco fica no campo; a lista é navegada pelas setas
    }
  };

  // Agrupa preservando a ordem dos resultados.
  const groups: { name: string; items: Item[] }[] = [];
  for (const it of results) {
    const g = groups.find((x) => x.name === it.group);
    if (g) g.items.push(it);
    else groups.push({ name: it.group, items: [it] });
  }
  const indexOf = (it: Item) => results.indexOf(it);
  const listId = `${uid}-list`;

  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="palette"
          className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[12vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          transition={{ duration: 0.14 }}
        >
          <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={() => setOpen(false)} aria-hidden />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Buscar componentes"
            className="relative w-full max-w-[620px] overflow-hidden rounded-xl border border-border bg-panel shadow-[0_24px_80px_-20px_rgb(0_0_0/0.6)]"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0.1 } } : { opacity: 0, y: -4, scale: 0.99, transition: { duration: 0.12, ease: "easeIn" } }}
            transition={{ type: "spring", stiffness: 520, damping: 38, mass: 0.6 }}
          >
            <div className="flex items-center gap-3 border-b border-border px-4">
              <svg viewBox="0 0 16 16" className="size-4 shrink-0 text-faint" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                <circle cx="7" cy="7" r="4.5" />
                <path d="m10.5 10.5 3 3" strokeLinecap="round" />
              </svg>
              <input
                ref={input}
                role="combobox"
                aria-expanded="true"
                aria-controls={listId}
                aria-activedescendant={current ? `${uid}-${current.id}` : undefined}
                aria-autocomplete="list"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setActive(0);
                  setCopied(null);
                }}
                onKeyDown={onKeyDown}
                placeholder="Buscar componente, categoria ou efeito…"
                spellCheck={false}
                className="h-14 w-full bg-transparent text-[15px] text-fg outline-none placeholder:text-faint"
              />
              <kbd className="shrink-0 rounded border border-border px-1.5 py-0.5 font-mono text-[10.5px] text-faint">esc</kbd>
            </div>

            <div ref={list} id={listId} role="listbox" aria-label="Resultados" className="max-h-[min(440px,56vh)] overflow-y-auto overscroll-contain p-2">
              {results.length === 0 ? (
                <p className="px-3 py-10 text-center text-[13px] text-muted">
                  Nada encontrado para <span className="text-fg">“{q}”</span>.
                </p>
              ) : (
                groups.map((g) => (
                  <div key={g.name} role="group" aria-label={g.name} className="mb-1 last:mb-0">
                    <p className="px-3 pt-2 pb-1.5 font-mono text-[11px] text-faint">{g.name}</p>
                    {g.items.map((it) => {
                      const i = indexOf(it);
                      const on = it === current;
                      return (
                        <div
                          key={it.id}
                          id={`${uid}-${it.id}`}
                          data-id={it.id}
                          role="option"
                          aria-selected={on}
                          onMouseMove={() => active !== i && setActive(i)}
                          onClick={() => go(it)}
                          className="flex cursor-pointer items-center justify-between gap-4 rounded-md px-3 py-2 text-[14px] text-muted aria-selected:bg-[var(--accent-soft)] aria-selected:text-fg"
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${on ? "bg-accent" : "bg-border"}`} />
                            <span className="truncate">{it.label}</span>
                          </span>
                          <span className="shrink-0 font-mono text-[11.5px] text-faint">
                            {copied && copied === it.slug ? <span className="text-accent">comando copiado</span> : it.hint}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-border px-4 py-2.5 font-mono text-[11px] text-faint">
              <span>
                <kbd className="text-muted">↑↓</kbd> navegar
              </span>
              <span>
                <kbd className="text-muted">enter</kbd> abrir
              </span>
              <span>
                <kbd className="text-muted">⌘ enter</kbd> copiar npx reluz-ui add
              </span>
              <span className="ml-auto">{results.length} resultados</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
