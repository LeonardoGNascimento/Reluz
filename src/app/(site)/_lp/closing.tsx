"use client";

import Link from "next/link";
import { DotField } from "@/registry/dot-field/dot-field";
import { CopyCommand } from "./copy-command";
import { AMBER, ArrowLink, display, wrap } from "./shared";

const PRINCIPLES = [
  { t: "Um arquivo por componente", d: "Sem camada escondida: o que está no arquivo é tudo o que roda." },
  { t: "Só o que você já usa", d: "React, Motion e Tailwind. Os efeitos em WebGL e canvas são puros, sem dependências." },
  { t: "Acessível", d: "Funciona no teclado, com leitor de tela e com movimento reduzido. O efeito não deixa ninguém de fora." },
  { t: "Claro e escuro", d: "Todos acompanham o tema do seu site. Esta página fica no escuro de propósito." },
];

export function Principles() {
  return (
    <section className={`${wrap}`}>
      <div className="grid gap-x-10 gap-y-10 border-t border-white/[0.09] pt-8 sm:grid-cols-2 lg:grid-cols-4">
        {PRINCIPLES.map((p) => (
          <div key={p.t}>
            <h3 className="text-[22px] leading-snug text-[#f6f1e7]" style={display}>
              {p.t}
            </h3>
            <p className="mt-3 text-[14px] leading-relaxed text-[#9b978e]">{p.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Closing() {
  return (
    <section className="pt-24 md:pt-40">
      {/* Fecho: a luz agora vem do cursor (grade de pontos que acende sob a mão), não de outro feixe */}
      <DotField
        className="w-full"
        style={{ height: "clamp(560px, 80svh, 820px)" }}
        background="#050507"
        color="#2a2723"
        accent={AMBER}
        gap={22}
        size={1.6}
        radius={180}
        strength={1}
        ripple
        speed={0.6}
      >
        <div className={`${wrap} flex h-full flex-col justify-center gap-10 py-20 md:flex-row md:items-end md:justify-between md:py-[clamp(64px,12vh,128px)]`}>
          <div>
            <h2
              className="max-w-[9ch] text-[clamp(42px,6.4vw,170px)] leading-[0.98] tracking-[-0.025em] text-[#f6f1e7]"
              style={display}
            >
              Comece por um arquivo.
            </h2>
            <div className="mt-6">
              <ArrowLink href="/componentes" big>
                Ver os componentes
              </ArrowLink>
            </div>
          </div>
          <div
            className="w-full overflow-hidden md:w-[min(560px,42vw)]"
            style={{ background: "#09090c", border: "1px solid rgb(255 255 255 / 0.09)", borderRadius: 10 }}
          >
            <div className="border-b border-white/[0.06] px-4 py-2.5 font-mono text-[12px] text-[#85817a]">~/seu-projeto</div>
            <div className="px-4 pb-6 pt-4 font-mono text-[14px] leading-7 md:px-5 md:text-[16px]">
              <CopyCommand command="npx reluz-ui add " bare />
              <p className="mt-2 truncate text-[13px] text-[#85817a] md:text-[14px]">escolha o componente em /componentes</p>
            </div>
          </div>
        </div>
      </DotField>

      <footer className={`${wrap} flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-8 text-[13px] text-[#85817a]`}>
        <Link href="/" className="flex items-center gap-2 text-[#9b978e]">
          <span aria-hidden className="size-2.5 rounded-full bg-[#f2eee6]" />
          reluz
        </Link>
        <div className="flex items-center gap-6">
          <a href="https://github.com/LeonardoGNascimento/Lume" className="transition-colors hover:text-[#f2eee6]">
            GitHub
          </a>
          <a href="https://github.com/LeonardoGNascimento/Lume/blob/main/LICENSE" className="transition-colors hover:text-[#f2eee6]">Licença Apache 2.0</a>
        </div>
      </footer>
    </section>
  );
}
