"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { ChatBubble, type ChatBubbleProps } from "./chat-bubble";

/** Pílula "digitando…" de três pontos, só da demo. */
function Typing() {
  return (
    <span className="inline-flex rounded-[18px] rounded-bl-[6px] bg-white px-4 py-2.5 text-[#86868b] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] dark:bg-[#1b1b1e] dark:text-[#6e6e73] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]">
      <span role="status" aria-label="digitando" className="inline-flex items-center" style={{ gap: 4.2, height: 18 }}>
        {[0, 0.16, 0.32].map((d) => (
          <i
            key={d}
            className="block rounded-full motion-safe:animate-[reluz-typing_1.2s_ease-in-out_infinite]"
            style={{ width: 6, height: 6, background: "currentColor", animationDelay: `${d}s` }}
          />
        ))}
        <style>{"@keyframes reluz-typing{0%,60%,100%{transform:translateY(0);opacity:.35}30%{transform:translateY(-45%);opacity:1}}"}</style>
      </span>
    </span>
  );
}

export function Demo({ color, animate = true }: ChatBubbleProps) {
  const reduce = useReducedMotion();
  // 0 = nada, 1 = pergunta, 2 = digitando, 3 = resposta
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!animate || reduce) {
      const t = setTimeout(() => setStep(3), 0);
      return () => clearTimeout(t);
    }
    const ids = [setTimeout(() => setStep(1), 0), setTimeout(() => setStep(2), 700), setTimeout(() => setStep(3), 2200)];
    return () => ids.forEach(clearTimeout);
  }, [animate, reduce]);

  return (
    <div className="flex w-full max-w-[600px] flex-col gap-2.5">
      {step >= 1 && (
        <ChatBubble side="out" color={color} meta="agora" animate={animate}>
          o que mudou hoje?
        </ChatBubble>
      )}
      {step === 2 && <Typing />}
      {step >= 3 && (
        <ChatBubble side="in" meta="Assistente" animate={animate}>
          Hoje foram <b>3 PRs</b>, CI verde no main e <b>1 deploy</b>. O #57 já pode ser revisado.
        </ChatBubble>
      )}
    </div>
  );
}
