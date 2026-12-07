"use client";

import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

/* ------------------------------------------------------------------ tipos */

export type PromptModel = {
  id: string;
  name: string;
  /** Linha pequena sob o nome, no menu de modelos. */
  description?: string;
  /** Marca do modelo (um svg). Ocupa 14px no botão e 16px no menu. */
  icon?: ReactNode;
  /** Níveis de esforço, do menor para o maior. Sem eles o modelo não mostra o seletor. */
  efforts?: string[];
  /** Esforço inicial. Sem ele, o segundo nível. */
  defaultEffort?: string;
};

export type PromptCommand = {
  id: string;
  name: string;
  description?: string;
  /** Texto do campo depois de escolher o comando: "<nome>: <hint>". */
  hint?: string;
};

export type PromptAttachment = {
  id: string;
  name: string;
  /** Tamanho em bytes. */
  size?: number;
  /** MIME type. Imagens ganham miniatura quando há url. */
  type?: string;
  url?: string;
  file?: File;
};

export type PromptSubmit = {
  text: string;
  model: PromptModel;
  effort?: string;
  attachments: PromptAttachment[];
  command?: PromptCommand;
  /** Dispara quando a pessoa aperta Parar ou Esc enquanto a promise de onSubmit não termina. */
  signal: AbortSignal;
};

export type PromptInputHandle = {
  submit: () => void;
  stop: () => void;
  focus: () => void;
};

export type PromptInputProps = {
  /** Modelos do seletor. Sem eles, usa quatro modelos de exemplo. */
  models?: PromptModel[];
  /** Recebe o que foi escrito. Devolva uma promise para o botão virar Parar até ela terminar. */
  onSubmit?: (payload: PromptSubmit) => unknown;
  /** Chamado quando a pessoa aperta Parar ou Esc enquanto responde. */
  onStop?: () => void;
  /** Menu que abre com / no começo do texto. [] desliga. */
  commands?: PromptCommand[];
  value?: string;
  onValueChange?: (value: string) => void;
  attachments?: PromptAttachment[];
  onAttachmentsChange?: (attachments: PromptAttachment[]) => void;
  /** id do modelo inicial. */
  defaultModel?: string;
  /** Linha que brilha no topo enquanto responde. */
  respondingLabel?: (model: PromptModel) => string;
  placeholder?: string;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<PromptInputHandle>;
};

/* ---------------------------------------------------------------- padrões */

function Mark({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
      {children}
    </svg>
  );
}

export const DEFAULT_MODELS: PromptModel[] = [
  {
    id: "aurora",
    name: "Aurora Pro",
    description: "O mais capaz, para trabalho difícil",
    icon: (
      <Mark>
        <circle cx="12" cy="12" r="8" fill="none" stroke="#c2623a" strokeWidth="2.4" />
        <circle cx="12" cy="12" r="2.6" fill="#c2623a" />
      </Mark>
    ),
    efforts: ["Baixo", "Médio", "Alto", "Máx"],
    defaultEffort: "Alto",
  },
  {
    id: "brisa",
    name: "Brisa",
    description: "Rápido e bom em ferramentas",
    icon: (
      <Mark>
        <path d="M12 3.2 19.6 7.6v8.8L12 20.8 4.4 16.4V7.6Z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M8.6 12h6.8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </Mark>
    ),
    efforts: ["Baixo", "Médio", "Alto"],
    defaultEffort: "Médio",
  },
  {
    id: "cedro",
    name: "Cedro Visão",
    description: "Janela enorme, lê PDFs longos",
    icon: (
      <Mark>
        <circle cx="9.2" cy="12" r="5.4" fill="#2f7f86" fillOpacity="0.85" />
        <circle cx="14.8" cy="12" r="5.4" fill="#d9a23a" fillOpacity="0.85" />
      </Mark>
    ),
    efforts: ["Baixo", "Médio", "Alto"],
    defaultEffort: "Médio",
  },
  {
    id: "dune",
    name: "Dune Lite",
    description: "Barato para volume",
    icon: (
      <Mark>
        <path d="M3.5 15.5a8.5 8.5 0 0 1 17 0Z" fill="#5b7a3a" />
        <path d="M6.5 19.5h11" stroke="#5b7a3a" strokeWidth="2.2" strokeLinecap="round" />
      </Mark>
    ),
    efforts: ["Baixo", "Médio", "Alto"],
    defaultEffort: "Baixo",
  },
];

export const DEFAULT_COMMANDS: PromptCommand[] = [
  { id: "resumir", name: "Resumir", description: "Encurta o texto ou os anexos", hint: "o quê?" },
  { id: "traduzir", name: "Traduzir", description: "Para outra língua", hint: "para qual língua?" },
  { id: "responder", name: "Responder lead", description: "Rascunho de resposta", hint: "qual lead?" },
  { id: "testes", name: "Rodar testes", description: "Roda a suíte e resume o resultado", hint: "qual pasta?" },
];

const EASE = [0.16, 1, 0.3, 1] as const;

/* ----------------------------------------------------------------- ícones */

const ArrowUp = () => (
  <svg width="16" height="16" fill="currentColor" viewBox="0 0 256 256" aria-hidden="true">
    <path d="M208.49,120.49a12,12,0,0,1-17,0L140,69V216a12,12,0,0,1-24,0V69L64.49,120.49a12,12,0,0,1-17-17l72-72a12,12,0,0,1,17,0l72,72A12,12,0,0,1,208.49,120.49Z" />
  </svg>
);
const Clip = () => (
  <svg width="16" height="16" fill="currentColor" viewBox="0 0 256 256" aria-hidden="true">
    <path d="M212.48,136.49l-82.06,82a60,60,0,0,1-84.85-84.88l98.16-97.89a40,40,0,0,1,56.56,56.59l-.17.16-95.8,92.22a12,12,0,1,1-16.64-17.3l95.71-92.12a16,16,0,0,0-22.7-22.56L62.53,150.57a36,36,0,0,0,50.93,50.91l82.06-82a12,12,0,0,1,17,17Z" />
  </svg>
);
const Caret = ({ className }: { className?: string }) => (
  <svg width="11" height="11" fill="currentColor" viewBox="0 0 256 256" className={className} aria-hidden="true">
    <path d="M216.49,104.49l-80,80a12,12,0,0,1-17,0l-80-80a12,12,0,0,1,17-17L128,159l71.51-71.52a12,12,0,0,1,17,17Z" />
  </svg>
);
const Cross = ({ size = 12 }: { size?: number }) => (
  <svg width={size} height={size} fill="currentColor" viewBox="0 0 256 256" aria-hidden="true">
    <path d="M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z" />
  </svg>
);
const FileIcon = () => (
  <svg width="16" height="16" fill="currentColor" viewBox="0 0 256 256" aria-hidden="true">
    <path d="M213.66,82.34l-56-56A8,8,0,0,0,152,24H56A16,16,0,0,0,40,40V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V88A8,8,0,0,0,213.66,82.34ZM160,51.31,188.69,80H160ZM200,216H56V40h88V88a8,8,0,0,0,8,8h48V216Zm-32-80a8,8,0,0,1-8,8H96a8,8,0,0,1,0-16h64A8,8,0,0,1,168,136Zm0,32a8,8,0,0,1-8,8H96a8,8,0,0,1,0-16h64A8,8,0,0,1,168,168Z" />
  </svg>
);
const Command = ({ size = 12 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3Z" />
  </svg>
);
const Check = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
const UpDown = () => (
  <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 13V3M2.5 5.5 5 3l2.5 2.5M11 3v10M8.5 10.5 11 13l2.5-2.5" />
  </svg>
);
const Enter = () => (
  <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M13 3.5v4.5H3.5M6 5.5 3.5 8 6 10.5" />
  </svg>
);

/* ---------------------------------------------------------------- auxiliares */

function useControllable<T>(value: T | undefined, initial: T, onChange?: (v: T) => void) {
  const [inner, setInner] = useState(initial);
  const controlled = value !== undefined;
  const set = useCallback(
    (v: T) => {
      if (!controlled) setInner(v);
      onChange?.(v);
    },
    [controlled, onChange],
  );
  return [controlled ? value : inner, set] as const;
}

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

function extOf(a: PromptAttachment) {
  const dot = a.name.lastIndexOf(".");
  if (dot > 0 && dot < a.name.length - 1) return a.name.slice(dot + 1).toUpperCase().slice(0, 5);
  return a.type?.split("/")[1]?.toUpperCase().slice(0, 5) ?? "ARQ";
}

function effortFor(model: PromptModel, wanted?: string) {
  const list = model.efforts;
  if (!list || list.length === 0) return undefined;
  if (wanted && list.includes(wanted)) return wanted;
  if (model.defaultEffort && list.includes(model.defaultEffort)) return model.defaultEffort;
  return list[Math.min(1, list.length - 1)];
}

function Slot({ size, children }: { size: number; children: ReactNode }) {
  return (
    <span className="grid shrink-0 place-items-center [&>svg]:h-full [&>svg]:w-full" style={{ width: size, height: size }}>
      {children}
    </span>
  );
}

const TOKENS = [
  "[--pi-surface:#fff] [--pi-raised:#fff] [--pi-sunk:#efeff1]",
  "[--pi-ink:#1d1d1f] [--pi-ink2:#515154] [--pi-ink3:#86868b]",
  "[--pi-line:rgb(0_0_0/0.08)] [--pi-line2:rgb(0_0_0/0.14)]",
  "[--pi-hover:rgb(29_29_31/0.06)] [--pi-hover5:rgb(29_29_31/0.05)] [--pi-kbd:rgb(29_29_31/0.07)]",
  "[--pi-pearl:#1d1d1f] [--pi-pearl-ink:#f5f5f7]",
  "[--pi-shadow:0_0_0_1px_#0000000f,0_1px_2px_#0000000a,0_24px_48px_-28px_#0003]",
  "dark:[--pi-surface:#141416] dark:[--pi-raised:#1b1b1e] dark:[--pi-sunk:#08080a]",
  "dark:[--pi-ink:#f5f5f7] dark:[--pi-ink2:#a1a1a6] dark:[--pi-ink3:#6e6e73]",
  "dark:[--pi-line:#ffffff14] dark:[--pi-line2:#ffffff24]",
  "dark:[--pi-hover:rgb(245_245_247/0.06)] dark:[--pi-hover5:rgb(245_245_247/0.05)] dark:[--pi-kbd:rgb(245_245_247/0.07)]",
  "dark:[--pi-pearl:#f4f1ea] dark:[--pi-pearl-ink:#141414]",
  "dark:[--pi-shadow:0_0_0_1px_#ffffff12,inset_0_1px_0_#ffffff0a,0_30px_60px_-30px_#000000e6]",
].join(" ");

const KBD =
  "rounded-[6px] bg-[var(--pi-kbd)] px-1.5 py-px font-mono text-[10.5px] text-[var(--pi-ink2)]";

/* --------------------------------------------------------------- componente */

export function PromptInput({
  models: modelsProp,
  onSubmit,
  onStop,
  commands = DEFAULT_COMMANDS,
  value,
  onValueChange,
  attachments: attachmentsProp,
  onAttachmentsChange,
  defaultModel,
  respondingLabel,
  placeholder = "Peça algo ao agente… use / para comandos",
  className,
  style,
  ref,
}: PromptInputProps) {
  const reduce = useReducedMotion();
  const uid = useId();
  const models = useMemo(() => (modelsProp && modelsProp.length > 0 ? modelsProp : DEFAULT_MODELS), [modelsProp]);

  const [text, setText] = useControllable(value, "", onValueChange);
  const [attachments, setAttachments] = useControllable<PromptAttachment[]>(attachmentsProp, [], onAttachmentsChange);
  const [modelId, setModelId] = useState(defaultModel ?? models[0].id);
  const [effortWanted, setEffortWanted] = useState<string | undefined>(undefined);
  const [command, setCommand] = useState<PromptCommand | null>(null);
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [slashDismissed, setSlashDismissed] = useState(false);
  const [active, setActive] = useState(0);
  const [dragging, setDragging] = useState(false);

  const model = models.find((m) => m.id === modelId) ?? models[0];
  const effort = effortFor(model, effortWanted ?? model.defaultEffort);

  const rootRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const modelBtnRef = useRef<HTMLButtonElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const urlsRef = useRef<Set<string>>(new Set());

  const menuId = `${uid}-modelos`;
  const slashId = `${uid}-comandos`;

  /* ----- comandos com / */
  const slashQuery = !command ? (/^\/(\S*)$/.exec(text)?.[1] ?? null) : null;
  const filtered = useMemo(() => {
    if (slashQuery === null) return [];
    const q = slashQuery.toLowerCase();
    return commands.filter((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q));
  }, [commands, slashQuery]);
  const slashOpen = slashQuery !== null && filtered.length > 0 && !slashDismissed;
  const activeIdx = Math.min(active, Math.max(0, filtered.length - 1));

  /* ----- altura do campo */
  useLayoutEffect(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = "auto";
    // vazio: sempre uma linha (o placeholder comprido não estica a caixa em telas estreitas)
    el.style.height = text === "" ? "52px" : `${Math.min(220, Math.max(52, el.scrollHeight))}px`;
  }, [text, command, busy]);

  /* ----- limpeza das miniaturas */
  useEffect(() => {
    const urls = urlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, []);

  /* ----- fechar o menu de modelos por fora */
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [menuOpen]);

  /* ----- anexos */
  const addFiles = useCallback(
    (files: FileList | File[]) => {
      const list = Array.from(files);
      if (list.length === 0) return;
      const made: PromptAttachment[] = list.map((file, i) => {
        let url: string | undefined;
        if (file.type.startsWith("image/")) {
          url = URL.createObjectURL(file);
          urlsRef.current.add(url);
        }
        return { id: `${Date.now().toString(36)}-${i}-${file.name}`, name: file.name, size: file.size, type: file.type, url, file };
      });
      setAttachments([...attachments, ...made]);
    },
    [attachments, setAttachments],
  );

  const removeAttachment = (id: string) => {
    const gone = attachments.find((a) => a.id === id);
    if (gone?.url && urlsRef.current.has(gone.url)) {
      URL.revokeObjectURL(gone.url);
      urlsRef.current.delete(gone.url);
    }
    setAttachments(attachments.filter((a) => a.id !== id));
  };

  /* ----- enviar / parar */
  const canSend = text.trim().length > 0 || attachments.length > 0;

  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
    onStop?.();
  }, [onStop]);

  const submit = useCallback(() => {
    if (busy || !canSend) return;
    const ac = new AbortController();
    const payload: PromptSubmit = {
      text: text.trim(),
      model,
      effort,
      attachments,
      command: command ?? undefined,
      signal: ac.signal,
    };
    setText("");
    setAttachments([]);
    setCommand(null);
    setSlashDismissed(false);
    const result = onSubmit?.(payload);
    if (result && typeof (result as PromiseLike<unknown>).then === "function") {
      abortRef.current = ac;
      setBusy(true);
      Promise.resolve(result)
        .catch(() => undefined)
        .finally(() => {
          if (abortRef.current === ac) {
            abortRef.current = null;
            setBusy(false);
          }
        });
    }
  }, [attachments, busy, canSend, command, effort, model, onSubmit, setAttachments, setText, text]);

  useImperativeHandle(ref, () => ({ submit, stop, focus: () => taRef.current?.focus() }), [submit, stop]);

  // Esc para parar, mesmo com o foco fora do campo.
  useEffect(() => {
    if (!busy) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") stop();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, stop]);

  const pick = (c: PromptCommand) => {
    setCommand(c);
    setText("");
    setSlashDismissed(false);
    taRef.current?.focus();
  };

  const onChangeText = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    setSlashDismissed(false);
    setActive(0);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (slashOpen) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive((activeIdx + 1) % filtered.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive((activeIdx - 1 + filtered.length) % filtered.length);
        return;
      }
      if ((e.key === "Enter" && !e.nativeEvent.isComposing) || e.key === "Tab") {
        e.preventDefault();
        pick(filtered[activeIdx]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setSlashDismissed(true);
        return;
      }
    }
    if (e.key === "Escape" && busy) {
      e.preventDefault();
      stop();
      return;
    }
    if (e.key === "Backspace" && command && text === "" && e.currentTarget.selectionStart === 0) {
      setCommand(null);
      return;
    }
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    if (e.clipboardData.files.length > 0) {
      e.preventDefault();
      addFiles(e.clipboardData.files);
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    setDragging(false);
    if (e.dataTransfer.files.length > 0) {
      e.preventDefault();
      addFiles(e.dataTransfer.files);
    }
  };

  const hasChips = command !== null || attachments.length > 0;
  const label = (respondingLabel ?? ((m: PromptModel) => `${m.name} está respondendo…`))(model);
  const d = reduce ? 0 : 0.35;
  const efforts = model.efforts ?? [];
  const effortIdx = effort ? efforts.indexOf(effort) : -1;
  const activeOptionId = slashOpen ? `${slashId}-${filtered[activeIdx].id}` : undefined;

  return (
    <div
      ref={rootRef}
      className={[
        "relative w-full max-w-[560px] text-[var(--pi-ink)]",
        TOKENS,
        className ?? "",
      ].join(" ")}
      style={style}
      onKeyDown={(e) => {
        if (e.key === "Escape" && menuOpen) {
          e.stopPropagation();
          setMenuOpen(false);
          modelBtnRef.current?.focus();
        }
      }}
    >
      {/* menu de comandos */}
      <AnimatePresence>
        {slashOpen && (
          <motion.div
            key="slash"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduce ? 0 : 4 }}
            transition={{ duration: reduce ? 0.12 : 0.2, ease: EASE }}
            style={{ transformOrigin: "50% 100%" }}
            className="absolute inset-x-2 bottom-full z-30 mb-2 rounded-[20px] border border-[var(--pi-line)] bg-[var(--pi-raised)] p-1.5 shadow-[var(--pi-shadow)]"
          >
            <div id={slashId} role="listbox" aria-label="Comandos">
              {filtered.map((c, i) => (
                <div
                  key={c.id}
                  id={`${slashId}-${c.id}`}
                  role="option"
                  aria-selected={i === activeIdx}
                  tabIndex={-1}
                  onPointerEnter={() => setActive(i)}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    pick(c);
                  }}
                  className={[
                    "flex h-10 cursor-pointer items-center gap-2.5 rounded-[14px] px-2.5",
                    i === activeIdx ? "bg-[var(--pi-hover)]" : "",
                  ].join(" ")}
                >
                  <span className="grid size-6 shrink-0 place-items-center rounded-[8px] bg-[var(--pi-sunk)] text-[var(--pi-ink2)]">
                    <Command />
                  </span>
                  <span className="shrink-0 text-[13.5px] font-semibold">{c.name}</span>
                  {c.description && <span className="min-w-0 truncate text-[12px] text-[var(--pi-ink3)]">{c.description}</span>}
                </div>
              ))}
            </div>
            <div className="mt-1 flex gap-3 border-t border-[var(--pi-line)] px-2.5 pb-0.5 pt-2 text-[11px] text-[var(--pi-ink3)]">
              <span className="flex items-center gap-1">
                <kbd className={KBD}>
                  <UpDown />
                </kbd>
                mover
              </span>
              <span className="flex items-center gap-1">
                <kbd className={KBD}>
                  <Enter />
                </kbd>
                escolher
              </span>
              <span className="flex items-center gap-1">
                <kbd className={KBD}>esc</kbd>
                fechar
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* caixa */}
      <div
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) {
            e.preventDefault();
            setDragging(true);
          }
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={[
          "relative isolate rounded-[28px] border bg-[var(--pi-surface)] p-1.5 shadow-[var(--pi-shadow)] transition-[border-color,box-shadow] duration-200 focus-within:border-[var(--pi-line2)]",
          dragging ? "border-[var(--pi-line2)]" : "border-[var(--pi-line)]",
        ].join(" ")}
      >
        {/* luz na borda de cima */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] rounded-[inherit] bg-[linear-gradient(180deg,#fff,transparent_42%)] p-[1.5px] dark:bg-[linear-gradient(180deg,#ffffff38,transparent_42%)]"
          style={{
            WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            WebkitMaskComposite: "xor",
            mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
          }}
        />

        {/* comando e anexos */}
        <AnimatePresence initial={false}>
          {hasChips && (
            <motion.div
              key="chips"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: d, ease: EASE }}
              className="overflow-hidden"
            >
              <ul className="flex flex-wrap gap-1.5 px-1.5 pt-1.5">
                <AnimatePresence initial={false} mode="popLayout">
                  {command && (
                    <motion.li
                      key="command"
                      layout
                      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: reduce ? 1 : 0.9 }}
                      transition={{ duration: d, ease: EASE }}
                      className="flex h-12 items-center gap-1.5 rounded-[14px] bg-[var(--pi-pearl)] pl-3 pr-1.5 text-[13px] font-semibold text-[var(--pi-pearl-ink)]"
                    >
                      <Command />
                      {command.name}
                      <button
                        type="button"
                        aria-label={`Tirar o comando ${command.name}`}
                        onClick={() => {
                          setCommand(null);
                          taRef.current?.focus();
                        }}
                        className="grid size-6 place-items-center rounded-full transition-colors hover:bg-[color-mix(in_srgb,var(--pi-pearl-ink)_10%,transparent)]"
                      >
                        <Cross />
                      </button>
                    </motion.li>
                  )}
                  {attachments.map((a) => (
                    <motion.li
                      key={a.id}
                      layout
                      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: reduce ? 1 : 0.9 }}
                      transition={{ duration: d, ease: EASE }}
                      className="flex h-12 max-w-[220px] items-center gap-2.5 rounded-[14px] border border-[var(--pi-line)] bg-[var(--pi-sunk)] py-1.5 pl-1.5 pr-1"
                    >
                      <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-[10px] bg-[var(--pi-raised)] text-[var(--pi-ink2)] shadow-[inset_0_0_0_1px_var(--pi-line)]">
                        {a.url && a.type?.startsWith("image/") ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={a.url} alt="" className="size-full object-cover" />
                        ) : (
                          <FileIcon />
                        )}
                      </span>
                      <span className="min-w-0 flex-1 leading-tight">
                        <span className="block truncate text-[12.5px] font-semibold">{a.name}</span>
                        <span className="block text-[11px] tabular-nums text-[var(--pi-ink3)]">
                          {extOf(a)}
                          {a.size != null ? ` · ${formatSize(a.size)}` : ""}
                        </span>
                      </span>
                      <button
                        type="button"
                        aria-label={`Remover ${a.name}`}
                        onClick={() => removeAttachment(a.id)}
                        className="grid size-6 shrink-0 place-items-center rounded-full text-[var(--pi-ink3)] transition-colors hover:bg-[var(--pi-hover)] hover:text-[var(--pi-ink)]"
                      >
                        <Cross size={11} />
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </motion.div>
          )}
        </AnimatePresence>

        {/* linha "respondendo" */}
        <AnimatePresence initial={false}>
          {busy && (
            <motion.div
              key="responding"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: d, ease: EASE }}
              className="overflow-hidden"
            >
              <div className="flex items-center gap-2 px-3 pb-1 pt-2 text-[12.5px]">
                {model.icon && <Slot size={13}>{model.icon}</Slot>}
                <span className="reluz-pi-shimmer min-w-0 truncate font-medium">{label}</span>
                <span className="ml-auto shrink-0 whitespace-nowrap text-[11px] text-[var(--pi-ink3)]">
                  <kbd className={KBD.replace("text-[var(--pi-ink2)]", "")}>esc</kbd>
                  <span className="hidden sm:inline"> para parar</span>
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <textarea
          ref={taRef}
          rows={1}
          value={text}
          onChange={onChangeText}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          placeholder={command ? `${command.name}: ${command.hint ?? "o quê?"}` : placeholder}
          aria-label="Mensagem para o agente"
          role="combobox"
          aria-expanded={slashOpen}
          aria-controls={slashOpen ? slashId : undefined}
          aria-activedescendant={activeOptionId}
          aria-autocomplete="list"
          className={`block w-full resize-none bg-transparent px-3.5 pb-1 pt-3 text-[15px] leading-[1.5] text-[var(--pi-ink)] outline-none placeholder:text-[var(--pi-ink3)] ${text === "" ? "overflow-hidden whitespace-nowrap" : ""}`}
          style={{ height: 52 }}
        />

        {/* barra de baixo */}
        <div className="flex items-center gap-1 px-0.5 pb-0.5">
          <input
            ref={fileRef}
            type="file"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            aria-label="Anexar arquivo"
            onClick={() => fileRef.current?.click()}
            className="grid size-8 place-items-center rounded-full text-[var(--pi-ink2)] transition-colors hover:bg-[var(--pi-hover)] hover:text-[var(--pi-ink)]"
          >
            <Clip />
          </button>

          <div className="relative">
            <button
              ref={modelBtnRef}
              type="button"
              aria-expanded={menuOpen}
              aria-haspopup="true"
              aria-controls={menuOpen ? menuId : undefined}
              onClick={() => setMenuOpen((o) => !o)}
              className={[
                "flex h-8 items-center gap-2 rounded-full px-2.5 text-[12.5px] transition-colors hover:bg-[var(--pi-hover)] hover:text-[var(--pi-ink)]",
                menuOpen ? "bg-[var(--pi-hover)] text-[var(--pi-ink)]" : "text-[var(--pi-ink2)]",
              ].join(" ")}
            >
              {model.icon && <Slot size={14}>{model.icon}</Slot>}
              <span className="relative inline-grid">
                <AnimatePresence initial={false}>
                  <motion.span
                    key={model.id}
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6, filter: "blur(3px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, filter: "blur(3px)" }}
                    transition={{ duration: reduce ? 0.1 : 0.25, ease: EASE }}
                    className="whitespace-nowrap font-semibold [grid-area:1/1]"
                  >
                    {model.name}
                  </motion.span>
                </AnimatePresence>
              </span>
              {effort && (
                <span className="flex items-center gap-1.5 text-[var(--pi-ink3)]">
                  <span aria-hidden="true" className="flex h-3 items-end gap-[2px]">
                    {efforts.map((e, i) => (
                      <span
                        key={e}
                        className={[
                          "w-[3px] rounded-full transition-colors duration-200",
                          i <= effortIdx ? "bg-[var(--pi-ink)]" : "bg-[color-mix(in_srgb,var(--pi-ink)_20%,transparent)]",
                        ].join(" ")}
                        style={{ height: `${((i + 1) / efforts.length) * 100}%` }}
                      />
                    ))}
                  </span>
                  <span className="hidden sm:inline">{effort}</span>
                </span>
              )}
              <Caret className={`text-[var(--pi-ink3)] transition-transform duration-300 ease-[cubic-bezier(.16,1,.3,1)] ${menuOpen ? "rotate-180" : ""}`} />
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  id={menuId}
                  key="menu"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: reduce ? 0.12 : 0.22, ease: EASE }}
                  style={{ transformOrigin: "0% 100%" }}
                  className="absolute bottom-full left-0 z-40 mb-2 w-[290px] max-w-[calc(100vw-3rem)] rounded-[22px] border border-[var(--pi-line)] bg-[var(--pi-raised)] p-1.5 shadow-[var(--pi-shadow)]"
                >
                  <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--pi-ink3)]">Modelo</p>
                  <div role="radiogroup" aria-label="Modelo">
                    {models.map((m) => {
                      const on = m.id === model.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          onClick={() => {
                            setEffortWanted(effort);
                            setModelId(m.id);
                          }}
                          className={[
                            "flex w-full items-center gap-3 rounded-[16px] px-2.5 py-2 text-left transition-colors hover:bg-[var(--pi-hover5)]",
                            on ? "bg-[var(--pi-hover5)]" : "",
                          ].join(" ")}
                        >
                          <span className="grid size-8 shrink-0 place-items-center rounded-[10px] border border-[var(--pi-line)] bg-[var(--pi-surface)]">
                            {m.icon && <Slot size={16}>{m.icon}</Slot>}
                          </span>
                          <span className="min-w-0 flex-1 leading-tight">
                            <span className="block text-[13.5px] font-semibold">{m.name}</span>
                            {m.description && <span className="block truncate text-[11.5px] text-[var(--pi-ink3)]">{m.description}</span>}
                          </span>
                          <span className="grid size-5 shrink-0 place-items-center">
                            <AnimatePresence initial={false}>
                              {on && (
                                <motion.span
                                  key="on"
                                  initial={{ opacity: 0, scale: reduce ? 1 : 0.5 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: reduce ? 1 : 0.5 }}
                                  transition={{ duration: 0.2, ease: EASE }}
                                  className="grid size-5 place-items-center rounded-full bg-[var(--pi-pearl)] text-[var(--pi-pearl-ink)]"
                                >
                                  <Check />
                                </motion.span>
                              )}
                            </AnimatePresence>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {efforts.length > 0 && (
                    <>
                      <div className="mx-3 my-1.5 h-px bg-[var(--pi-line)]" />
                      <p className="px-3 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--pi-ink3)]">Esforço</p>
                      <div role="radiogroup" aria-label="Esforço" className="relative mx-1.5 mb-1.5 flex h-8 rounded-full bg-[var(--pi-hover)] p-[3px]">
                        {efforts.map((e) => {
                          const on = e === effort;
                          return (
                            <button
                              key={e}
                              type="button"
                              role="radio"
                              aria-checked={on}
                              onClick={() => setEffortWanted(e)}
                              className={[
                                "relative flex-1 rounded-full text-[12px] font-semibold transition-colors",
                                on ? "text-[var(--pi-pearl-ink)]" : "text-[var(--pi-ink3)] hover:text-[var(--pi-ink)]",
                              ].join(" ")}
                            >
                              {on && (
                                <motion.span
                                  layoutId={`${uid}-effort`}
                                  transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 38 }}
                                  className="absolute inset-0 rounded-full bg-[var(--pi-pearl)] shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]"
                                />
                              )}
                              <span className="relative">{e}</span>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <span className="flex-1" />

          <button
            type="button"
            aria-label={busy ? "Parar" : "Enviar"}
            disabled={!busy && !canSend}
            onClick={busy ? stop : submit}
            className={[
              "relative grid size-9 shrink-0 place-items-center rounded-full transition-[background-color,color,transform] duration-200 active:scale-95",
              busy || canSend
                ? "bg-[var(--pi-pearl)] text-[var(--pi-pearl-ink)] shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]"
                : "bg-[var(--pi-hover)] text-[var(--pi-ink3)]",
            ].join(" ")}
          >
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={busy ? "stop" : "send"}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
                transition={{ duration: reduce ? 0.1 : 0.2, ease: EASE }}
                className="grid place-items-center"
              >
                {busy ? <span className="size-[11px] rounded-[3px] bg-current" /> : <ArrowUp />}
              </motion.span>
            </AnimatePresence>
            {busy && (
              <span
                aria-hidden="true"
                className="absolute -inset-[3px] rounded-full border-2 border-[color-mix(in_srgb,var(--pi-ink)_15%,transparent)] border-t-[color-mix(in_srgb,var(--pi-ink)_70%,transparent)] motion-safe:animate-spin"
              />
            )}
          </button>
        </div>
      </div>

      <style>{`
.reluz-pi-shimmer{display:inline-block;color:transparent;-webkit-background-clip:text;background-clip:text;
background-image:linear-gradient(90deg,transparent calc(50% - 16%),var(--pi-ink),transparent calc(50% + 16%)),linear-gradient(var(--pi-ink3),var(--pi-ink3));
background-size:250% 100%,auto;background-repeat:no-repeat,padding-box;animation:reluz-pi-shimmer 1.8s linear infinite}
@keyframes reluz-pi-shimmer{from{background-position:100% center,0 0}to{background-position:0% center,0 0}}
@media (prefers-reduced-motion:reduce){.reluz-pi-shimmer{animation:none;background-image:none;color:var(--pi-ink3)}}
`}</style>
    </div>
  );
}
