"use client";

import { useEffect, useRef, useState } from "react";
import {
  SwipeToast,
  SwipeToastCheckIcon,
  type SwipeToastProps,
} from "./swipe-toast";

const MESSAGES = [
  { title: "Deploy concluído", description: "A versão 2.4 está no ar.", action: "Ver" },
  {
    title: "Lia respondeu o cliente",
    description: "Arraste para baixo para dispensar.",
    action: "Abrir",
  },
  {
    title: "Arquivo arquivado",
    description: "relatorio-q3.pdf foi para o arquivo.",
    action: "Desfazer",
  },
  { title: "Testes passaram", description: "128 de 128, em 41 segundos.", action: "Detalhes" },
] as const;

const SPAWN_MS = 2600;

type Item = { id: number; msg: (typeof MESSAGES)[number] };

// profundidade 0 é a da frente; as de trás encolhem e sobem, como uma pilha de cartas
function layerStyle(depth: number) {
  if (depth === 0) return { transform: "translateY(0px) scale(1)", opacity: 1 };
  if (depth === 1) return { transform: "translateY(-12px) scale(0.94)", opacity: 0.75 };
  if (depth === 2) return { transform: "translateY(-22px) scale(0.88)", opacity: 0.4 };
  return { transform: "translateY(-30px) scale(0.82)", opacity: 0 };
}

/**
 * Mostra o aviso no palco: uma pilha que recebe um toast novo a cada poucos
 * segundos. No uso real, o componente é um único `<SwipeToast />` fixo no canto.
 */
export function Demo(props: SwipeToastProps) {
  const { width = 356, inline: _inline, open = true, ...rest } = props;
  void _inline;
  const [items, setItems] = useState<Item[]>([]);
  const next = useRef(0);

  useEffect(() => {
    if (!open) return;
    const push = () => {
      const id = next.current++;
      setItems((list) => [...list.slice(-3), { id, msg: MESSAGES[id % MESSAGES.length] }]);
    };
    // setTimeout 0: no StrictMode o efeito roda duas vezes e o primeiro push duplicaria o aviso
    const first = window.setTimeout(push, 0);
    const iv = window.setInterval(push, SPAWN_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(iv);
    };
  }, [open]);

  return (
    <div
      className="relative overflow-hidden"
      style={{ margin: -24, width: "calc(100% + 48px)", height: "calc(100% + 48px)" }}
    >
      <div className="absolute inset-0 flex items-end justify-center pb-10">
        <div className="relative" style={{ width: `min(${width + 4}px, calc(100% - 24px))`, height: 76 }}>
          {items.map((item, i) => {
            const depth = items.length - 1 - i;
            return (
              <div
                key={item.id}
                className="absolute inset-x-0 bottom-0 transition-[transform,opacity] duration-500 ease-[cubic-bezier(.16,1,.3,1)]"
                style={{ ...layerStyle(depth), zIndex: 10 - depth }}
              >
                <SwipeToast
                  {...rest}
                  width={width}
                  inline
                  icon={<SwipeToastCheckIcon />}
                  title={item.msg.title}
                  description={item.msg.description}
                  actionLabel={item.msg.action}
                  onClose={() => setItems((list) => list.filter((x) => x.id !== item.id))}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
