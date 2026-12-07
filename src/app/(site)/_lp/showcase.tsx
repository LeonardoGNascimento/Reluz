"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { VoiceOrb, type VoiceOrbState } from "@/registry/voice-orb/voice-orb";
import { DotGlobe } from "@/registry/dot-globe/dot-globe";
import { Demo as GlareCardDemo } from "@/registry/glare-card/demo";
import { MagnifyDock } from "@/registry/magnify-dock/magnify-dock";
import { SplitFlap } from "@/registry/split-flap/split-flap";
import { AMBER, ArrowLink, H2, Lead, wrap } from "./shared";

export type Info = Record<string, { name: string; href: string }>;

const subNarrow = (cb: () => void) => {
  const mq = matchMedia("(max-width: 767px)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const getNarrow = () => matchMedia("(max-width: 767px)").matches;

function Caption({ info, slug, line }: { info: Info; slug: string; line: string }) {
  const m = info[slug];
  return (
    <div className="mt-4 flex items-baseline justify-between gap-6 border-t border-white/[0.09] pt-4">
      <div>
        <h3 className="text-[15px] font-medium text-[#f2eee6]">{m.name}</h3>
        <p className="mt-1 max-w-[42ch] text-[14px] leading-relaxed text-[#9b978e]">{line}</p>
      </div>
      <Link
        href={m.href}
        className="shrink-0 font-mono text-[12px] text-[#85817a] transition-colors hover:text-[#ffd7a0] focus-visible:text-[#ffd7a0] focus-visible:outline-none"
        aria-label={`Abrir a página de ${m.name}`}
      >
        {slug} →
      </Link>
    </div>
  );
}

const ORB_STATES: { id: VoiceOrbState; label: string }[] = [
  { id: "idle", label: "repouso" },
  { id: "listening", label: "ouvindo" },
  { id: "thinking", label: "pensando" },
  { id: "speaking", label: "falando" },
];

function Orb({ info }: { info: Info }) {
  const [state, setState] = useState<VoiceOrbState>("idle");
  const narrow = useSyncExternalStore(subNarrow, getNarrow, () => false);
  return (
    <figure>
      <div className="grid place-items-center overflow-hidden py-2">
        <VoiceOrb state={state} size={narrow ? 300 : 440} color={AMBER} density={1500} />
      </div>
      <div className="mb-3 flex justify-center gap-1" role="group" aria-label="Estado do orbe">
        {ORB_STATES.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={state === s.id}
            onClick={() => setState(s.id)}
            className={`rounded-md px-3 py-1.5 text-[13px] transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#ffd7a0] ${
              state === s.id ? "bg-white/10 text-[#f6f1e7]" : "text-[#9b978e] hover:text-[#f2eee6]"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
      <Caption info={info} slug="voice-orb" line="Um assistente de voz em pontos: respira, escuta, pensa e fala. Troque o estado acima." />
    </figure>
  );
}

const PHRASES = ["RELUZ", "MOVIMENTO", "UM ARQUIVO", "SEU CODIGO"];

function Flap({ info }: { info: Info }) {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (hold) return;
    const t = setTimeout(() => setI((v) => (v + 1) % PHRASES.length), 3600);
    return () => clearTimeout(t);
  }, [i, hold]);
  return (
    <figure>
      <button
        type="button"
        onClick={() => setI((v) => (v + 1) % PHRASES.length)}
        onPointerEnter={() => setHold(true)}
        onPointerLeave={() => setHold(false)}
        className="block w-full cursor-pointer text-left focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#ffd7a0]"
        aria-label={`Trocar a palavra do painel (agora: ${PHRASES[i]})`}
      >
        <SplitFlap text={PHRASES[i]} length={10} size={64} tone="dark" />
      </button>
      <Caption info={info} slug="split-flap" line="Letras que viram como num painel de aeroporto. Clique para trocar a palavra." />
    </figure>
  );
}

export function Showcase({ info, total }: { info: Info; total: number }) {
  return (
    <section className={`${wrap} pb-24 pt-24 md:pb-40 md:pt-40`}>
      <H2 className="max-w-[16ch]">Cinco dos {total}, rodando agora.</H2>
      <Lead>Nada aqui é imagem. Mova o cursor, arraste, segure: cada um responde.</Lead>

      <div className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-16 md:mt-20 md:grid-cols-12 md:gap-y-20">
        <div className="min-w-0 md:col-span-7">
          <Orb info={info} />
        </div>

        <div className="min-w-0 md:col-span-5 md:self-center">
          <figure>
            <div className="grid place-items-center text-[#f2eee6]">
              <DotGlobe size={400} color="#f2eee6" arcColor={AMBER} className="max-w-full" />
            </div>
            <Caption info={info} slug="dot-globe" line="Arraste para girar, com inércia. Os arcos ligam cidades." />
          </figure>
        </div>

        <div className="min-w-0 md:col-span-5 md:self-center">
          <Flap info={info} />
        </div>

        <div className="min-w-0 md:col-span-7">
          <figure>
            <div className="grid place-items-center py-2">
              <GlareCardDemo />
            </div>
            <Caption info={info} slug="glare-card" line="Inclina e reflete a luz seguindo o ponteiro." />
          </figure>
        </div>

        <figure className="md:col-span-12">
          <div className="flex min-h-[130px] items-end justify-center overflow-x-clip pb-2">
            <MagnifyDock />
          </div>
          <Caption info={info} slug="magnify-dock" line="Os ícones crescem conforme o cursor chega perto." />
        </figure>
      </div>

      <div className="mt-12 md:mt-14">
        <ArrowLink href="/componentes" big>
          Ver todos os componentes
        </ArrowLink>
      </div>
    </section>
  );
}
