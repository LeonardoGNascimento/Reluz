"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { PromptInput, type PromptAttachment, type PromptInputHandle, type PromptSubmit } from "./prompt-input";

export type DemoProps = {
  /** Roteiro sozinho: digita, anexa, envia e mostra a resposta chegando, em ciclo. */
  autoplay?: boolean;
  defaultModel?: string;
};

type Msg = { id: number; role: "user" | "assistant"; text: string; files?: string[] };

const PROMPT = "Responde o lead da Nina com a proposta do plano Pro e oferece uma call na quinta.";
const REPLY =
  "Rascunho pronto: “Oi, Nina! Separei a proposta do plano Pro (em anexo). Fica R$ 289/mês com 5 atendentes e o agente de atendimento. Quinta às 15h funciona para uma call rápida?”";
const FILE: PromptAttachment = { id: "proposta", name: "proposta-plano-pro.pdf", type: "application/pdf", size: 242 * 1024 };

const BUBBLE_IN = { initial: { opacity: 0, y: 8, scale: 0.98 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: -4 } };

export function Demo({ autoplay = true, defaultModel }: DemoProps) {
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<PromptAttachment[]>([]);
  const [thread, setThread] = useState<Msg[]>([]);
  const [manual, setManual] = useState(false);
  const ref = useRef<PromptInputHandle>(null);
  const timers = useRef<number[]>([]);
  const seq = useRef(0);

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((id) => window.clearTimeout(id));
  }, []);

  /* o envio de verdade: cada resposta chega aos poucos e o botão vira Parar até terminar */
  const onSubmit = useCallback(
    (p: PromptSubmit) =>
      new Promise<void>((resolve) => {
        const uid = ++seq.current;
        const id = uid * 2;
        setThread((t) => [...t, { id, role: "user", text: p.text, files: p.attachments.map((a) => a.name) }]);
        let shown = 0;
        let iv = 0;
        const finish = () => {
          window.clearInterval(iv);
          resolve();
        };
        p.signal.addEventListener("abort", finish, { once: true });
        later(() => {
          if (p.signal.aborted) return;
          setThread((t) => [...t, { id: id + 1, role: "assistant", text: "" }]);
          iv = window.setInterval(() => {
            shown = Math.min(REPLY.length, shown + 2);
            setThread((t) => t.map((m) => (m.id === id + 1 ? { ...m, text: REPLY.slice(0, shown) } : m)));
            if (shown >= REPLY.length) {
              window.clearInterval(iv);
              later(finish, 450);
            }
          }, 28);
        }, 650);
      }),
    [later],
  );

  /* roteiro: digita, anexa, envia, espera a resposta, limpa e recomeça (ciclo de 11 s) */
  useEffect(() => {
    if (!autoplay || manual) return;
    const ts: number[] = [];
    let iv = 0;
    const at = (fn: () => void, ms: number) => ts.push(window.setTimeout(fn, ms));
    const cycle = () => {
      setThread([]);
      setText("");
      setAttachments([]);
      let n = 0;
      iv = window.setInterval(() => {
        n += 1;
        setText(PROMPT.slice(0, n));
        if (n >= PROMPT.length) window.clearInterval(iv);
      }, 32);
      at(() => setAttachments([FILE]), 1100);
      at(() => ref.current?.submit(), 4400);
      at(() => setThread([]), 10050);
      at(cycle, 11000);
    };
    at(cycle, 0);
    return () => {
      window.clearInterval(iv);
      ts.forEach((id) => window.clearTimeout(id));
    };
  }, [autoplay, manual]);

  return (
    <div
      className="flex w-full max-w-[560px] flex-col justify-end gap-3 sm:min-h-[380px]"
      onPointerDownCapture={() => setManual(true)}
      onKeyDownCapture={() => setManual(true)}
    >
      <div className="flex max-h-[84px] flex-col justify-end gap-2.5 overflow-hidden text-[#1d1d1f] [--d-fail:#c27a72] [--d-line:rgb(0_0_0/0.08)] [--d-pearl:#1d1d1f] [--d-pearl-ink:#f5f5f7] [--d-raised:#fff] dark:text-[#f5f5f7] dark:[--d-line:#ffffff14] dark:[--d-pearl:#f4f1ea] dark:[--d-pearl-ink:#141414] dark:[--d-raised:#1b1b1e] sm:max-h-none sm:min-h-[150px] sm:overflow-visible">
        <AnimatePresence initial={false}>
          {thread.map((m) =>
            m.role === "user" ? (
              <motion.div
                key={m.id}
                {...BUBBLE_IN}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: "100% 100%" }}
                className="ml-auto flex max-w-[86%] flex-col items-end gap-1.5"
              >
                {m.files?.map((f) => (
                  <span
                    key={f}
                    className="flex items-center gap-2 rounded-[14px] border border-[var(--d-line)] bg-[var(--d-raised)] px-3 py-2 text-[12.5px] font-semibold"
                  >
                    <span className="rounded-[6px] bg-[color-mix(in_srgb,var(--d-fail)_15%,transparent)] px-1.5 py-px font-mono text-[10px] text-[var(--d-fail)]">
                      {f.split(".").pop()?.toUpperCase()}
                    </span>
                    {f}
                  </span>
                ))}
                <div className="rounded-[18px] rounded-br-[6px] bg-[var(--d-pearl)] px-3.5 py-2.5 text-[14px] leading-[1.5] text-[var(--d-pearl-ink)]">{m.text}</div>
              </motion.div>
            ) : (
              <motion.div
                key={m.id}
                {...BUBBLE_IN}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: "0% 100%" }}
                className="flex max-w-[90%] items-start gap-2.5"
              >
                <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border border-[var(--d-line)] bg-[var(--d-raised)]">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2f9e63" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5Z" />
                  </svg>
                </span>
                <div className="rounded-[18px] rounded-bl-[6px] border border-[var(--d-line)] bg-[var(--d-raised)] px-3.5 py-2.5 text-[14px] leading-[1.5]">{m.text}</div>
              </motion.div>
            ),
          )}
        </AnimatePresence>
      </div>
      <PromptInput
        ref={ref}
        defaultModel={defaultModel}
        value={text}
        onValueChange={setText}
        attachments={attachments}
        onAttachmentsChange={setAttachments}
        onSubmit={onSubmit}
      />
    </div>
  );
}
