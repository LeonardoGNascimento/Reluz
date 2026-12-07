"use client";

import { useEffect, useId, useRef, type CSSProperties } from "react";

export type PixelTrailProps = {
  /** Quantidade de pixels no lado maior. */
  gridSize?: number;
  /** Diâmetro do pincel do rastro, como fração do lado maior. */
  trailSize?: number;
  /** Quanto tempo dura cada parte do rastro, em ms. */
  maxAge?: number;
  /** Pontos intermediários que preenchem as lacunas em movimentos rápidos. */
  interpolate?: number;
  /** Curva de como o rastro se apaga (entrada e saída em 0..1). */
  easingFunction?: (x: number) => number;
  /** Cor do pixel. Qualquer cor CSS; "currentColor" herda a cor do texto. */
  color?: string;
  /** Segunda cor para a qual o rastro muda conforme envelhece. */
  trailColor?: string;
  /** Funde pixels vizinhos em bolhas. `false` deixa os pixels separados. */
  gooeyFilter?: { strength: number } | false;
  /** Formato de cada pixel quando o gooey está desligado. */
  shape?: "square" | "circle" | "diamond";
  /** Espaço entre pixels, como fração do pixel. */
  gap?: number;
  /** Como os pixels somem: esmaecendo, encolhendo ou em padrão de dither. */
  decay?: "fade" | "shrink" | "dither";
  /** O quanto o rastro continua derivando na direção do movimento (0 a 1). */
  flow?: number;
  /** Faz o rastro cair ao esmaecer; negativo sobe (-1 a 1). */
  gravity?: number;
  /** Cintilação dos pixels que esmaecem (0 a 1). */
  sparkle?: number;
  /** Relevo em cada degrau, núcleo e realces (0 a 1). */
  shine?: number;
  /** Brilho suave ao redor do rastro (0 a 1). */
  glow?: number;
  /** Ao clicar, um anel de rastro se espalha a partir do cursor. */
  clickBurst?: boolean;
  /** Imagem revelada pelo rastro: cada pixel assume a cor da imagem. */
  imageSrc?: string;
  /** Demonstração automática: um cursor fantasma desenha o rastro sozinho até o cursor real entrar. */
  demo?: boolean;
  /** Onde o ponteiro é escutado: só no container ou na página inteira. */
  scope?: "container" | "window";
  /** Limite de densidade de pixels (máx. 2). */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

type Stamp = { x: number; y: number; vx: number; vy: number; t: number; burst: boolean; f: number };

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const MAX_STAMPS = 420;

function parseColor(ctx: CanvasRenderingContext2D, css: string): [number, number, number] {
  // o canvas normaliza qualquer cor CSS para #rrggbb ou rgba(...)
  ctx.fillStyle = "#000";
  ctx.fillStyle = css;
  const v = String(ctx.fillStyle);
  if (v.startsWith("#")) {
    const n = parseInt(v.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m = v.match(/[\d.]+/g);
  return m ? [Number(m[0]), Number(m[1]), Number(m[2])] : [0, 0, 0];
}

export function PixelTrail({
  gridSize = 40,
  trailSize = 0.1,
  maxAge = 250,
  interpolate = 5,
  easingFunction,
  color = "currentColor",
  trailColor,
  gooeyFilter = { strength: 2 },
  shape = "square",
  gap = 0.08,
  decay = "fade",
  flow = 0,
  gravity = 0,
  sparkle = 0,
  shine = 0.6,
  glow = 0.4,
  clickBurst = false,
  imageSrc,
  demo = false,
  scope = "container",
  dpr,
  className,
  style,
}: PixelTrailProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const gooRef = useRef<HTMLCanvasElement>(null);
  const blurRef = useRef<SVGFEGaussianBlurElement>(null);
  const shineRef = useRef<HTMLCanvasElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const goo = gooeyFilter === false ? null : gooeyFilter;
  const gooStrength = goo ? Math.max(0.2, goo.strength) : 0;

  // as props mudam sem recriar o laço: o laço lê sempre o valor mais recente
  const cfg = useRef({
    gridSize, trailSize, maxAge, interpolate, easingFunction, color, trailColor, goo: gooStrength, shape,
    gap, decay, flow, gravity, sparkle, shine, glow, clickBurst, scope,
  });
  useEffect(() => {
    cfg.current = {
      gridSize, trailSize, maxAge, interpolate, easingFunction, color, trailColor, goo: gooStrength, shape,
      gap, decay, flow, gravity, sparkle, shine, glow, clickBurst, scope,
    };
  });

  useEffect(() => {
    const root = rootRef.current;
    const gc = gooRef.current;
    const sc = shineRef.current;
    if (!root || !gc || !sc) return;
    const gctx = gc.getContext("2d");
    const sctx = sc.getContext("2d");
    if (!gctx || !sctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let W = 0, H = 0, ratio = 1;
    let cols = 0, rows = 0, cell = 1, offX = 0, offY = 0;
    let field = new Float32Array(0);
    const stamps: Stamp[] = [];
    let raf = 0;
    let visible = true;
    let last: { x: number; y: number; t: number } | null = null;
    let force = 0;
    let imgCells: Uint8ClampedArray | null = null;
    let img: HTMLImageElement | null = null;

    // demonstração: cursor fantasma numa curva lissajous lenta
    let userActive = false; // o cursor de verdade está em cima
    let resumeAt = 0; // o fantasma só retoma depois deste instante
    let ghostOn = false;
    let ph = 0.8; // fase da curva
    let gt = 0;
    let lastUser: { x: number; y: number } | null = null;
    let off = { x: 0, y: 0 }; // distância entre o ponto de saída do cursor e a curva
    let offT = 0;
    const RESUME_MS = 1500;

    const curve = (p: number) => {
      const nx = 0.62 * Math.sin(p * 0.71) + 0.38 * Math.sin(p * 1.37 + 1.2);
      const ny = 0.62 * Math.sin(p * 0.93 + 2.1) + 0.38 * Math.sin(p * 0.53 + 0.7);
      const mx = Math.max(cell * 2, W * 0.08), my = Math.max(cell * 2, H * 0.08);
      return { x: W / 2 + nx * (W / 2 - mx), y: H / 2 + ny * (H / 2 - my) };
    };

    const layout = () => {
      // tamanho de layout (clientWidth), imune a transform: scale() nos ancestrais
      W = Math.max(1, root.clientWidth);
      H = Math.max(1, root.clientHeight);
      ratio = Math.min(2, dpr ?? window.devicePixelRatio ?? 1);
      for (const c of [gc, sc]) {
        c.width = Math.round(W * ratio);
        c.height = Math.round(H * ratio);
      }
      const n = Math.max(2, Math.round(cfg.current.gridSize));
      cell = Math.max(W, H) / n;
      cols = Math.ceil(W / cell);
      rows = Math.ceil(H / cell);
      offX = 0;
      offY = 0;
      field = new Float32Array(cols * rows);
      imgCells = null;
      blurRef.current?.setAttribute("stdDeviation", (cell * 0.06 * cfg.current.goo).toFixed(2));
      sampleImage();
      kick();
    };

    const sampleImage = () => {
      if (!img || !img.complete || !img.naturalWidth) return;
      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const o = off.getContext("2d");
      if (!o) return;
      // "cover": a imagem preenche a área inteira
      const s = Math.max(cols / img.naturalWidth, rows / img.naturalHeight);
      const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
      o.imageSmoothingQuality = "high";
      o.drawImage(img, (cols - dw) / 2, (rows - dh) / 2, dw, dh);
      imgCells = o.getImageData(0, 0, cols, rows).data;
    };

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const local = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      // o retângulo é visual (escalado por transform); converte para o espaço de layout
      const sx = root.offsetWidth ? r.width / root.offsetWidth : 1;
      const sy = root.offsetHeight ? r.height / root.offsetHeight : 1;
      return { x: (e.clientX - r.left) / sx, y: (e.clientY - r.top) / sy, inside: e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom };
    };

    const addStamp = (s: Stamp) => {
      stamps.push(s);
      if (stamps.length > MAX_STAMPS) stamps.splice(0, stamps.length - MAX_STAMPS);
    };

    const userLeft = () => {
      last = null;
      if (userActive) {
        userActive = false;
        resumeAt = performance.now() + RESUME_MS;
        kick();
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!visible) return;
      const p = local(e);
      if (!p.inside) {
        userLeft();
        return;
      }
      if (!userActive) {
        // o cursor de verdade assume: o fantasma para na hora
        userActive = true;
        ghostOn = false;
        last = null;
      }
      lastUser = { x: p.x, y: p.y };
      emit(p, performance.now());
    };

    const emit = (p: { x: number; y: number }, now: number) => {
      const c = cfg.current;
      if (!last || now - last.t > 120) {
        // primeiro ponto, ou retomou depois de parar: não liga com o ponto antigo
        last = { x: p.x, y: p.y, t: now };
        force = 0;
      }
      const dt = Math.max(8, now - last.t);
      const vx = ((p.x - last.x) / dt) * 16;
      const vy = ((p.y - last.y) / dt) * 16;
      // a força acompanha a velocidade (suavizada): começar devagar deixa o pincel pequeno
      const speed = Math.hypot(p.x - last.x, p.y - last.y) / dt;
      force += (Math.min(1.5, 0.2 + speed * 1.28) - force) * 0.4;
      const n = Math.max(0, Math.round(c.interpolate));
      const steps = Math.max(1, Math.min(n + 1, Math.ceil(Math.hypot(p.x - last.x, p.y - last.y) / (cell * 0.35)) || 1));
      for (let i = 1; i <= steps; i++) {
        const k = i / steps;
        addStamp({ x: last.x + (p.x - last.x) * k, y: last.y + (p.y - last.y) * k, vx, vy, t: now - (1 - k) * Math.min(dt, 16), burst: false, f: force });
      }
      last = { x: p.x, y: p.y, t: now };
      kick();
    };

    const onLeave = () => userLeft();

    const onDown = (e: PointerEvent) => {
      const c = cfg.current;
      if (!c.clickBurst || reduce.matches || !visible) return;
      const p = local(e);
      if (!p.inside) return;
      const now = performance.now();
      const n = 28;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        addStamp({ x: p.x, y: p.y, vx: Math.cos(a) * 0.9, vy: Math.sin(a) * 0.9, t: now, burst: true, f: 1 });
      }
      kick();
    };

    const frame = () => {
      const now = performance.now();
      raf = 0;
      const c = cfg.current;
      const reduced = reduce.matches;

      // cursor fantasma
      const ghostWanted = demo && !reduced && visible && !userActive;
      if (ghostWanted && now >= resumeAt) {
        if (!ghostOn) {
          ghostOn = true;
          last = null;
          force = 0;
          gt = now;
          offT = now;
          // retoma de onde o cursor saiu: o desvio até a curva se desfaz aos poucos
          if (lastUser) {
            const g = curve(ph);
            off = { x: lastUser.x - g.x, y: lastUser.y - g.y };
          } else off = { x: 0, y: 0 };
        }
        const dt = Math.min(50, now - gt);
        gt = now;
        // ritmo orgânico: o fantasma acelera e desacelera
        ph += dt * 0.001 * (1.15 + 0.4 * Math.sin(now * 0.00037) + 0.2 * Math.sin(now * 0.00091 + 1));
        const g = curve(ph);
        const u = Math.min(1, (now - offT) / 1600);
        const k = 1 - u * u * u * (u * (u * 6 - 15) + 10);
        emit({ x: Math.min(W, Math.max(0, g.x + off.x * k)), y: Math.min(H, Math.max(0, g.y + off.y * k)) }, now);
      } else if (!ghostWanted) {
        ghostOn = false;
      }
      const life = reduced ? Math.min(c.maxAge, 140) : Math.max(30, c.maxAge);
      const ease = c.easingFunction ?? ((x: number) => x);
      const radius = Math.max(cell * 0.6, c.trailSize * Math.max(W, H) * 0.5);
      const flowK = reduced ? 0 : c.flow;
      const gravK = reduced ? 0 : c.gravity;

      // cor atual (currentColor lido do DOM a cada quadro: acompanha a troca de tema)
      const resolved = c.color === "currentColor" ? getComputedStyle(root).color : c.color;
      const base = parseColor(gctx, resolved);
      const tail = c.trailColor ? parseColor(gctx, c.trailColor) : null;

      // descarta o que já expirou
      let w = 0;
      for (let i = 0; i < stamps.length; i++) if (now - stamps[i].t < life) stamps[w++] = stamps[i];
      stamps.length = w;

      field.fill(0);
      const age = new Float32Array(cols * rows);
      const life2 = new Float32Array(cols * rows);
      const soft = cell * 0.4;
      for (const s of stamps) {
        const a = (now - s.t) / life;
        if (a < 0) continue;
        // sobe em 30% da vida e desce no resto; a curva do usuário vale na descida
        const lifeV = (a < 0.3 ? Math.sin((a / 0.3) * Math.PI * 0.5) : Math.pow(Math.min(1, Math.max(0, ease(1 - (a - 0.3) / 0.7))), 1.25)) * s.f;
        if (lifeV <= 0.012) continue;
        const sec = (now - s.t) / 1000;
        let px = s.x, py = s.y;
        if (s.burst) {
          px += s.vx * (now - s.t) * 0.18;
          py += s.vy * (now - s.t) * 0.18;
        } else {
          px += s.vx * flowK * (now - s.t) * 0.06;
          py += s.vy * flowK * (now - s.t) * 0.06;
        }
        py += gravK * sec * sec * 900;
        // o pincel encolhe e esmaece conforme o ponto envelhece
        let rs = radius * lifeV, af = 1;
        if (c.decay === "fade") af = Math.min(1, Math.max(0, (lifeV - 0.03) / 0.3));
        if (s.burst) rs *= 0.6;
        rs = Math.max(rs, cell * 0.55);
        const reach = rs + soft;
        const c0 = Math.max(0, Math.floor((px - reach) / cell)), c1 = Math.min(cols - 1, Math.floor((px + reach) / cell));
        const r0 = Math.max(0, Math.floor((py - reach) / cell)), r1 = Math.min(rows - 1, Math.floor((py + reach) / cell));
        for (let ry = r0; ry <= r1; ry++) {
          for (let cx = c0; cx <= c1; cx++) {
            const d = Math.hypot((cx + 0.5) * cell - px, (ry + 0.5) * cell - py);
            const w = Math.min(1, Math.max(0, (rs - d) / soft + 0.5)) * af;
            if (w <= 0) continue;
            const idx = ry * cols + cx;
            if (w > field[idx]) {
              field[idx] = w;
              age[idx] = a;
              life2[idx] = lifeV;
            }
          }
        }
      }

      gctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      sctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      gctx.clearRect(0, 0, W, H);
      sctx.clearRect(0, 0, W, H);

      const useGoo = c.goo > 0;
      const inset = useGoo ? 0 : (c.gap * cell) / 2;
      const shineAmt = Math.max(0, Math.min(1, c.shine));
      let any = false;
      const tick = Math.floor(now / 70);

      for (let ry = 0; ry < rows; ry++) {
        for (let cx = 0; cx < cols; cx++) {
          const idx = ry * cols + cx;
          const v = field[idx];
          if (v <= 0.02) continue;
          let alpha = 1;
          let scale = 1;
          if (c.decay === "fade") alpha = v;
          else if (c.decay === "shrink") scale = Math.min(1, 0.35 + v * 0.9);
          else if (life2[idx] < (BAYER[(ry & 3) * 4 + (cx & 3)] + 0.5) / 16 * 0.9) continue;
          if (c.sparkle > 0 && v < 0.85 && !reduced) {
            const h = Math.sin((cx * 12.9898 + ry * 78.233 + tick * 37.719) * 1.0) * 43758.5453;
            if (h - Math.floor(h) < c.sparkle * 0.7) continue;
          }
          any = true;
          let col = base;
          if (imgCells) {
            const o = (Math.min(rows - 1, ry) * cols + cx) * 4;
            col = [imgCells[o], imgCells[o + 1], imgCells[o + 2]];
          }
          if (tail) {
            const m = Math.min(1, age[idx]);
            col = [col[0] + (tail[0] - col[0]) * m, col[1] + (tail[1] - col[1]) * m, col[2] + (tail[2] - col[2]) * m];
          }
          const x = offX + cx * cell, y = offY + ry * cell;
          const size = (cell - inset * 2) * scale;
          const cxm = x + cell / 2, cym = y + cell / 2;
          gctx.globalAlpha = alpha;
          gctx.fillStyle = `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`;
          if (useGoo) {
            gctx.fillRect(cxm - (cell * scale) / 2, cym - (cell * scale) / 2, cell * scale, cell * scale);
          } else if (c.shape === "circle") {
            gctx.beginPath();
            gctx.arc(cxm, cym, size / 2, 0, Math.PI * 2);
            gctx.fill();
          } else if (c.shape === "diamond") {
            const h = size / 2 * 1.12;
            gctx.beginPath();
            gctx.moveTo(cxm, cym - h);
            gctx.lineTo(cxm + h, cym);
            gctx.lineTo(cxm, cym + h);
            gctx.lineTo(cxm - h, cym);
            gctx.closePath();
            gctx.fill();
          } else {
            gctx.fillRect(cxm - size / 2, cym - size / 2, size, size);
          }

          // relevo: junta fina entre pixels, interior que clareia no centro e realce nas bordas
          if (shineAmt > 0 && v > 0.6 && (useGoo || c.shape === "square")) {
            const sz = cell * scale;
            const sx = cxm - sz / 2, sy = cym - sz / 2;
            const seam = Math.max(1, c.gap * cell * 0.9);
            const up = ry > 0 && field[idx - cols] > 0.6;
            const dn = ry < rows - 1 && field[idx + cols] > 0.6;
            const lf = cx > 0 && field[idx - 1] > 0.6;
            const rt = cx < cols - 1 && field[idx + 1] > 0.6;
            sctx.globalAlpha = 1;
            sctx.fillStyle = `rgba(255,255,255,${(0.02 + 0.06 * (life2[idx] > 0.7 ? 1 : 0.3)) * shineAmt})`;
            sctx.fillRect(sx + seam, sy + seam, sz - seam * 2, sz - seam * 2);
            sctx.fillStyle = `rgba(0,0,0,${0.32 * shineAmt})`;
            if (up) sctx.fillRect(sx, sy - seam / 2, sz, seam);
            if (lf) sctx.fillRect(sx - seam / 2, sy, seam, sz);
            if (!up) {
              sctx.fillStyle = `rgba(255,255,255,${0.2 * shineAmt})`;
              sctx.fillRect(sx + seam, sy + 0.5, sz - seam * 2, seam * 0.8);
            }
            if (!dn) {
              sctx.fillStyle = `rgba(0,0,0,${0.35 * shineAmt})`;
              sctx.fillRect(sx, sy + sz - seam, sz, seam);
            }
            if (!rt) {
              sctx.fillStyle = `rgba(0,0,0,${0.25 * shineAmt})`;
              sctx.fillRect(sx + sz - seam, sy, seam, sz);
            }
          }
        }
      }
      gctx.globalAlpha = 1;
      sctx.globalAlpha = 1;

      if ((any || stamps.length || ghostWanted) && !raf) raf = requestAnimationFrame(frame);
    };

    const target: HTMLElement | Window = cfg.current.scope === "window" ? window : root;
    target.addEventListener("pointermove", onMove as EventListener, { passive: true });
    target.addEventListener("pointerdown", onDown as EventListener, { passive: true });
    target.addEventListener("pointerleave", onLeave as EventListener);

    const ro = new ResizeObserver(layout);
    ro.observe(root);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!visible) {
        last = null;
        ghostOn = false;
      } else kick();
    });
    io.observe(root);

    // imagem opcional
    const src = imageSrc ?? "";
    if (src) {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = () => {
        img = im;
        sampleImage();
        kick();
      };
      im.src = src;
    }

    layout();
    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      ro.disconnect();
      io.disconnect();
      target.removeEventListener("pointermove", onMove as EventListener);
      target.removeEventListener("pointerdown", onDown as EventListener);
      target.removeEventListener("pointerleave", onLeave as EventListener);
    };
    // o laço lê as props por `cfg`; só refaz a montagem quando muda o que não cabe lá
  }, [imageSrc, scope, dpr, gridSize, gooStrength, demo]);

  const gooId = `pt-goo-${uid}`;
  const shadow = glow > 0 ? `drop-shadow(0 ${(3 + glow * 4).toFixed(1)}px ${(6 + glow * 14).toFixed(1)}px color-mix(in srgb, currentColor ${Math.round(glow * 85)}%, transparent))` : "";
  const gooFilter = goo_filter(gooStrength > 0 ? `url(#${gooId})` : "", shadow);

  return (
    <div
      ref={rootRef}
      className={className}
      style={{ position: "relative", overflow: "hidden", ...style }}
    >
      {gooStrength > 0 ? (
        <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
          <defs>
            <filter id={gooId} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
              <feGaussianBlur ref={blurRef} in="SourceGraphic" stdDeviation="4" result="b" />
              <feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 8 -3" />
            </filter>
          </defs>
        </svg>
      ) : null}
      <canvas
        ref={gooRef}
        aria-hidden="true"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", filter: gooFilter || undefined }}
      />
      <canvas
        ref={shineRef}
        aria-hidden="true"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", mixBlendMode: "normal" }}
      />
    </div>
  );
}

function goo_filter(a: string, b: string) {
  return [a, b].filter(Boolean).join(" ");
}
