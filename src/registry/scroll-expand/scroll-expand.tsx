// Adaptado de React Bits (https://reactbits.dev), licença MIT, Copyright (c) David Haz.
"use client";

import { useEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";

export type ScrollExpandProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  /** URL da imagem ou do vídeo mostrado dentro do quadro. */
  src?: string;
  /** Se `src` é uma imagem ou um vídeo mudo em loop. */
  mediaType?: "image" | "video";
  /** Imagem de capa enquanto o vídeo carrega. */
  poster?: string;
  /** Texto alternativo da imagem. */
  alt?: string;
  /** Título que fica sobre o quadro e se afasta quando a mídia assume o palco. */
  title?: string;
  /** Dica pequena no rodapé, some nos primeiros pixels de rolagem. */
  scrollHint?: string;
  /** Largura inicial do quadro, em % do palco. */
  startWidth?: number;
  /** Altura inicial do quadro, em % do palco. */
  startHeight?: number;
  /** Raio dos cantos no início, em px. */
  startRadius?: number;
  /** Raio dos cantos no fim, em px. */
  endRadius?: number;
  /** Zoom inicial da mídia, que assenta em 1 durante a expansão. */
  mediaZoom?: number;
  /** Quanto de rolagem a expansão leva, em alturas do palco. */
  scrollDistance?: number;
  /** Rolagem extra com o quadro já aberto, em alturas do palco. */
  holdDistance?: number;
  /** Suavização do acompanhamento da rolagem, em segundos. 0 desliga. */
  smoothing?: number;
  /** Opacidade máxima do véu escuro sobre a mídia aberta, de 0 a 1. */
  overlayScrim?: number;
  /** Cor de fundo do palco ao redor do quadro. */
  background?: string;
  /** Usa a rolagem da página em vez da rolagem interna do componente. */
  useWindowScroll?: boolean;
  /** Com false o quadro já aparece aberto. */
  enabled?: boolean;
  /** Conteúdo que aparece sobre a mídia quando o quadro termina de abrir. */
  children?: ReactNode;
};

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};

type Cfg = {
  startWidth: number;
  startHeight: number;
  startRadius: number;
  endRadius: number;
  mediaZoom: number;
  scrollDistance: number;
  holdDistance: number;
  smoothing: number;
  overlayScrim: number;
  useWindowScroll: boolean;
  enabled: boolean;
};

function clipAt(c: Cfg, p: number) {
  const e = smoothstep(0, 1, p);
  const w = c.startWidth + (100 - c.startWidth) * e;
  const h = c.startHeight + (100 - c.startHeight) * e;
  const ix = Math.max(0, (100 - w) / 2);
  const iy = Math.max(0, (100 - h) / 2);
  const r = c.startRadius + (c.endRadius - c.startRadius) * e;
  return { e, clip: `inset(${iy}% ${ix}% ${iy}% ${ix}% round ${r}px)` };
}

export function ScrollExpand({
  src = "",
  mediaType = "image",
  poster = "",
  alt = "",
  title = "",
  scrollHint = "",
  startWidth = 42,
  startHeight = 58,
  startRadius = 24,
  endRadius = 0,
  mediaZoom = 1.35,
  scrollDistance = 1.2,
  holdDistance = 0.35,
  smoothing = 0.1,
  overlayScrim = 0.45,
  background = "#120f17",
  useWindowScroll = false,
  enabled = true,
  children,
  className,
  style,
  ...rest
}: ScrollExpandProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLImageElement & HTMLVideoElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!root || !track || !stage) return;

    const c: Cfg = {
      startWidth,
      startHeight,
      startRadius,
      endRadius,
      mediaZoom,
      scrollDistance,
      holdDistance,
      smoothing,
      overlayScrim,
      useWindowScroll,
      enabled,
    };
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const apply = (p: number) => {
      const frame = frameRef.current;
      const media = mediaRef.current;
      if (!frame || !media) return;
      const { e, clip } = clipAt(c, p);
      frame.style.clipPath = clip;
      media.style.transform = `scale(${c.mediaZoom + (1 - c.mediaZoom) * e})`;
      if (scrimRef.current) scrimRef.current.style.opacity = `${c.overlayScrim * e}`;
      if (titleRef.current) {
        const out = smoothstep(0.4, 0.88, p);
        titleRef.current.style.opacity = `${1 - out}`;
        titleRef.current.style.transform = `translate3d(0, ${-28 * out}px, 0) scale(${1 + 0.06 * out})`;
      }
      if (hintRef.current) {
        const gone = smoothstep(0, 0.12, p);
        hintRef.current.style.opacity = `${1 - gone}`;
        hintRef.current.style.transform = `translate3d(0, ${8 * gone}px, 0)`;
      }
      if (overlayRef.current) {
        const inn = smoothstep(0.68, 1, p);
        overlayRef.current.style.opacity = `${inn}`;
        overlayRef.current.style.transform = `translate3d(0, ${18 * (1 - inn)}px, 0)`;
      }
    };

    let raf = 0;
    let current = 0;
    let target = 0;
    let stageH = 0;
    let running = false;

    const measure = () => {
      stageH = c.useWindowScroll ? window.innerHeight : root.clientHeight;
      if (stageH <= 0) return;
      stage.style.height = `${stageH}px`;
      track.style.height = `${stageH * (1 + Math.max(0, c.scrollDistance) + Math.max(0, c.holdDistance))}px`;
      const w = root.clientWidth || stageH;
      stage.style.setProperty("--se-title-size", `${clamp(w * 0.075, 20, 84)}px`);
    };

    const readProgress = () => {
      if (!c.enabled) return 1;
      const span = stageH * Math.max(0.01, c.scrollDistance);
      if (c.useWindowScroll) return clamp(-track.getBoundingClientRect().top / span, 0, 1);
      return clamp(root.scrollTop / span, 0, 1);
    };

    const tick = () => {
      const k = c.smoothing <= 0 ? 1 : 1 - Math.exp(-1 / (60 * c.smoothing));
      current += (target - current) * k;
      if (Math.abs(target - current) < 0.0004) {
        current = target;
        running = false;
      }
      apply(current);
      raf = running ? requestAnimationFrame(tick) : 0;
    };

    const kick = () => {
      if (running) return;
      running = true;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      target = readProgress();
      if (c.smoothing <= 0 || reduceMotion) {
        current = target;
        apply(current);
        return;
      }
      kick();
    };

    const onResize = () => {
      measure();
      target = readProgress();
      current = target;
      apply(current);
    };

    measure();
    target = readProgress();
    current = target;
    apply(current);

    const scroller: HTMLElement | Window = useWindowScroll ? window : root;
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    const ro = new ResizeObserver(onResize);
    ro.observe(root);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      ro.disconnect();
    };
  }, [
    startWidth,
    startHeight,
    startRadius,
    endRadius,
    mediaZoom,
    scrollDistance,
    holdDistance,
    smoothing,
    overlayScrim,
    useWindowScroll,
    enabled,
  ]);

  // estado inicial (progresso 0) vem do render, para o servidor e o 1º quadro já saírem certos
  const p0 = enabled ? 0 : 1;
  const init = clipAt({ startWidth, startHeight, startRadius, endRadius } as Cfg, p0);
  const mediaClass =
    "absolute inset-0 h-full w-full object-cover origin-center select-none [-webkit-user-drag:none] will-change-transform";
  const mediaStyle: CSSProperties = { transform: `scale(${mediaZoom + (1 - mediaZoom) * init.e})` };

  return (
    <div
      ref={rootRef}
      {...(useWindowScroll ? {} : { tabIndex: 0, role: "region", "aria-label": title || "Conteúdo com rolagem" })}
      className={[
        "relative h-full w-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white/70",
        useWindowScroll
          ? ""
          : "overflow-x-hidden overflow-y-auto overscroll-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className ?? "",
      ]
        .join(" ")
        .trim()}
      style={{ background, ...style }}
      {...rest}
    >
      <div ref={trackRef} className="relative w-full">
        <div
          ref={stageRef}
          className="sticky top-0 w-full overflow-hidden"
          style={{ "--se-title-size": "4rem" } as CSSProperties}
        >
          <div ref={frameRef} className="absolute inset-0 will-change-[clip-path]" style={{ clipPath: init.clip }}>
            {mediaType === "video" ? (
              <video
                ref={mediaRef}
                className={mediaClass}
                style={mediaStyle}
                src={src}
                poster={poster}
                autoPlay
                muted
                loop
                playsInline
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img ref={mediaRef} className={mediaClass} style={mediaStyle} src={src} alt={alt} draggable={false} />
            )}
            <div
              ref={scrimRef}
              className="pointer-events-none absolute inset-0"
              style={{
                background: "linear-gradient(to top, rgba(0,0,0,0.75), rgba(0,0,0,0.1) 45%, rgba(0,0,0,0.35))",
                opacity: overlayScrim * init.e,
              }}
            />
            {children ? (
              <div
                ref={overlayRef}
                className="absolute inset-0 flex flex-col items-center justify-center p-[6%] text-center text-white will-change-[opacity,transform]"
                style={{ opacity: p0, transform: `translate3d(0, ${18 * (1 - p0)}px, 0)` }}
              >
                {children}
              </div>
            ) : null}
          </div>
          {title ? (
            <div
              ref={titleRef}
              className="pointer-events-none absolute inset-0 m-0 flex items-center justify-center px-[6%] text-center leading-none font-bold tracking-[-0.03em] text-white will-change-[opacity,transform]"
              style={{
                fontSize: "var(--se-title-size)",
                textShadow: "0 2px 24px rgba(0,0,0,0.45)",
                opacity: 1 - smoothstep(0.4, 0.88, p0),
              }}
            >
              {title}
            </div>
          ) : null}
          {scrollHint ? (
            <div
              ref={hintRef}
              aria-hidden
              className="pointer-events-none absolute right-0 bottom-5 left-0 text-center text-[13px] tracking-[0.02em] text-white/55 will-change-[opacity,transform]"
              style={{ opacity: 1 - smoothstep(0, 0.12, p0) }}
            >
              {scrollHint}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
