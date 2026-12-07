"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { LaserFlow } from "@/registry/laser-flow/laser-flow";
import { metas } from "@/registry/metas";
import { useAmber, useDark } from "./theme";
import { ArrowLink, display, wrap } from "./shared";

const SLUGS = ["laser-flow", "light-beams", "glare-card", "voice-orb", "magnify-dock", "dot-globe"];

const subNarrow = (cb: () => void) => {
  const mq = matchMedia("(max-width: 767px)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const getNarrow = () => matchMedia("(max-width: 767px)").matches;

/** Digita o comando, espera, apaga e passa para o próximo componente. Parado com movimento reduzido. */
function useTyped(paused: boolean) {
  const [i, setI] = useState(0);
  const [n, setN] = useState(SLUGS[0].length);
  const reduce = useRef(false);

  useEffect(() => {
    reduce.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    if (paused || reduce.current) return;
    const slug = SLUGS[i];
    let t: ReturnType<typeof setTimeout>;
    if (n < slug.length) t = setTimeout(() => setN(n + 1), 55);
    else if (n === slug.length) t = setTimeout(() => setN(n + 0.5), 2600);
    else
      t = setTimeout(() => {
        setI((i + 1) % SLUGS.length);
        setN(0);
      }, 120);
    return () => clearTimeout(t);
  }, [i, n, paused]);

  const slug = SLUGS[i];
  return { slug, text: slug.slice(0, Math.floor(n)), done: n >= slug.length };
}

export function Hero({ exports }: { exports: Record<string, string> }) {
  const surface = useRef<HTMLDivElement>(null);
  const narrow = useSyncExternalStore(subNarrow, getNarrow, () => false);
  const [hover, setHover] = useState(false);
  const [copied, setCopied] = useState(false);
  const { slug, text, done } = useTyped(hover || copied);
  const exportName = exports[slug] ?? "";
  const bp = narrow ? 0.8 : 0.7;
  const dark = useDark();
  const amber = useAmber();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`npx reluz-ui add ${slug}`);
    } catch {}
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <section className="relative">
      <LaserFlow
        className="h-[calc(100svh-3.5rem)] min-h-[600px] w-full md:max-h-[980px] md:min-h-[640px]"
        surfaceRef={surface}
        beamPosition={bp}
        color={amber}
        theme={dark ? "dark" : "light"}
        style={{ background: "var(--bg)" }}
        intensity={1.5}
        beamWidth={1.15}
        flare={1.25}
        spread={1.4}
        spill={0.9}
        fog={0.28}
        dust={1.3}
        streaks={1.1}
        dots={0.5}
        pulse={1.2}
        speed={1}
      >
        <div className={`${wrap} relative h-full`}>
          <div className="pt-[clamp(28px,7vh,84px)]">
            <h1
              className="max-w-[11ch] text-[clamp(44px,6.4vw,168px)] leading-[0.96] tracking-[-0.025em] md:max-w-[11.5ch]"
              style={{ ...display, color: "var(--lp-head)" }}
            >
              O movimento que faz um site parecer caro.
            </h1>
            <p className="mt-6 max-w-[19ch] text-[15px] leading-relaxed text-muted sm:max-w-[40ch] md:mt-8 md:text-base">
              {metas.length} componentes React (fundos, botões, texto e IA) que um comando copia para o seu projeto. O
              código passa a ser seu.
            </p>
            <div className="mt-5">
              <ArrowLink href="/componentes">Escolher um componente</ArrowLink>
            </div>
          </div>

        </div>
          <div
            ref={surface}
            onPointerEnter={() => setHover(true)}
            onPointerLeave={() => setHover(false)}
            className="absolute bottom-6 left-5 right-5 overflow-hidden md:bottom-[clamp(40px,10vh,96px)] md:left-auto md:right-auto md:w-[min(640px,46vw)]"
            style={{
              ...(narrow ? {} : { left: `calc(${bp * 100}% - min(320px, 23vw))` }),
              background: "var(--lp-term)",
              border: "1px solid var(--lp-line)",
              borderRadius: 10,
            }}
          >
            <div className="flex items-center justify-between border-b border-[color:var(--lp-line-soft)] px-4 py-2.5 font-mono text-[12px] text-faint">
              <span>~/meu-projeto</span>
              <button
                type="button"
                onClick={copy}
                className="rounded px-1.5 py-0.5 text-muted transition-colors hover:text-fg focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent"
                aria-label={`Copiar npx reluz-ui add ${slug}`}
              >
                {copied ? "copiado" : "copiar"}
              </button>
            </div>
            <div className="px-4 pb-4 pt-3 font-mono text-[14px] leading-7 md:px-5 md:pb-6 md:pt-4 md:text-[16px]">
              <p className="truncate text-fg">
                <span className="text-faint">$ </span>
                npx reluz-ui add <span className="text-accent">{text}</span>
                <span aria-hidden className="ml-px inline-block h-[1.1em] w-[7px] translate-y-[3px] bg-fg/80 motion-safe:animate-pulse" />
              </p>
              <p className="min-h-7 truncate text-[13px] text-muted transition-opacity duration-300 md:text-[14px]" style={{ opacity: done ? 1 : 0.4 }} aria-live="polite">
                + src/components/reluz/{slug}.tsx
              </p>
              <p className="mt-3 hidden min-h-6 truncate text-[12px] leading-6 text-faint transition-opacity duration-300 md:block md:text-[13px]" style={{ opacity: done ? 1 : 0.4 }}>
                import {"{ "}
                {exportName}
                {" }"} from &quot;@/components/reluz/{slug}&quot;;
              </p>
            </div>
          </div>
      </LaserFlow>
    </section>
  );
}
