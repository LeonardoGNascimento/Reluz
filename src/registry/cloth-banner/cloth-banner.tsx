"use client";

import { useEffect, useRef, type CSSProperties } from "react";

export type ClothBannerProps = {
  /** Texto bordado no tecido. */
  text?: string;
  /** Cor do tecido. */
  fabric?: string;
  /** Cor do texto. */
  ink?: string;
  /** Cor da costura tracejada. */
  stitch?: string;
  /** Cor do bastão, dos pinos e das cordinhas. */
  rod?: string;
  /** Força do vento. 0 = tecido parado até alguém mexer. */
  wind?: number;
  /** Peso do tecido (multiplica a gravidade). */
  weight?: number;
  /** Largura da faixa em relação ao container (0–1). */
  width?: number;
  /** Proporção altura/largura da faixa. */
  aspect?: number;
  /** Mostra bastão, pinos, prego e cordinhas. */
  hanger?: boolean;
  /** Permite pegar e arrastar o tecido. */
  interactive?: boolean;
  /** Fundo do container. */
  background?: string;
  /** Limite de densidade de pixels. */
  maxDpr?: number;
  className?: string;
  style?: CSSProperties;
};

const COLS = 24;
const ROWS = 14;
const STEP = 1 / 60;
const ITER = 6;
const FOCAL = 900;

export function ClothBanner({
  text = "NOVO POR AQUI",
  fabric = "#22382f",
  ink = "#e7eee9",
  stitch = "#a9bdb2",
  rod = "#141816",
  wind = 0.6,
  weight = 1,
  width = 0.78,
  aspect = 0.56,
  hanger = true,
  interactive = true,
  background = "transparent",
  maxDpr = 2,
  className,
  style,
}: ClothBannerProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const props = useRef({ text, fabric, ink, stitch, rod, wind, weight, width, aspect, hanger, interactive });
  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    props.current = { text, fabric, ink, stitch, rod, wind, weight, width, aspect, hanger, interactive };
    wake.current();
  });

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const N = COLS * ROWS;
    const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N);
    const ox = new Float32Array(N), oy = new Float32Array(N), oz = new Float32Array(N);
    const rx = new Float32Array(N), ry = new Float32Array(N); // posição de repouso (para os pinos)
    const sx = new Float32Array(N), sy = new Float32Array(N); // projetado, em px do device
    const cons: number[] = []; // trios: a, b, comprimento
    const idx = (i: number, j: number) => j * COLS + i;

    const shadow = document.createElement("canvas");
    shadow.width = 128;
    shadow.height = 96;
    {
      const sctx = shadow.getContext("2d")!;
      sctx.filter = "blur(14px)";
      sctx.fillStyle = "rgba(0,0,0,0.55)";
      sctx.fillRect(26, 22, 76, 52);
    }

    const tex = document.createElement("canvas");
    const tctx = tex.getContext("2d")!;
    // tecido + luz do quadro atual (desenhar a luz por triângulo sobrepõe nas bordas e mostra a malha)
    const comp = document.createElement("canvas");
    const cctx = comp.getContext("2d")!;
    let texKey = "";
    let geomKey = "";

    let W = 0, H = 0, dpr = 1;
    let bw = 0, bh = 0, left = 0, top = 0;
    let time = 0, acc = 0, last = 0, raf = 0, still = 0;
    let visible = true, running = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const grab = { id: -1, x: 0, y: 0, pointer: -1 };

    const build = () => {
      const p = props.current;
      geomKey = `${p.width}|${p.aspect}`;
      bw = W * Math.min(Math.max(p.width, 0.2), 1);
      bh = bw * p.aspect;
      const maxH = H * 0.74;
      if (bh > maxH) {
        bh = maxH;
        bw = bh / p.aspect;
      }
      left = (W - bw) / 2;
      top = Math.max(H * 0.5 - bh * 0.42, bw * 0.16 + 12);
      cons.length = 0;
      for (let j = 0; j < ROWS; j++) {
        for (let i = 0; i < COLS; i++) {
          const k = idx(i, j);
          px[k] = ox[k] = rx[k] = left + (i / (COLS - 1)) * bw;
          py[k] = oy[k] = ry[k] = top + (j / (ROWS - 1)) * bh;
          pz[k] = oz[k] = 0;
        }
      }
      const dx = bw / (COLS - 1), dy = bh / (ROWS - 1), dd = Math.hypot(dx, dy);
      for (let j = 0; j < ROWS; j++) {
        for (let i = 0; i < COLS; i++) {
          if (i < COLS - 1) cons.push(idx(i, j), idx(i + 1, j), dx);
          if (j < ROWS - 1) cons.push(idx(i, j), idx(i, j + 1), dy);
          if (i < COLS - 1 && j < ROWS - 1) {
            cons.push(idx(i, j), idx(i + 1, j + 1), dd);
            cons.push(idx(i + 1, j), idx(i, j + 1), dd);
          }
          // dobra: liga a cada 2, deixa o tecido com corpo
          if (i < COLS - 2) cons.push(idx(i, j), idx(i + 2, j), dx * 2);
          if (j < ROWS - 2) cons.push(idx(i, j), idx(i, j + 2), dy * 2);
        }
      }
      texKey = "";
    };

    const paintTexture = () => {
      const p = props.current;
      const font = getComputedStyle(wrap).fontFamily || "sans-serif";
      const key = [p.text, p.fabric, p.ink, p.stitch, bw, bh, dpr, font].join("|");
      if (key === texKey) return;
      texKey = key;
      const tw = Math.max(2, Math.round(bw * dpr)), th = Math.max(2, Math.round(bh * dpr));
      tex.width = tw;
      tex.height = th;
      const s = tw / 400; // unidade relativa à largura
      tctx.fillStyle = p.fabric;
      tctx.fillRect(0, 0, tw, th);

      // trama do tecido
      tctx.globalAlpha = 0.05;
      tctx.fillStyle = "#000";
      for (let y = 0; y < th; y += Math.max(2, 3 * s)) tctx.fillRect(0, y, tw, Math.max(1, 0.8 * s));
      tctx.fillStyle = "#fff";
      for (let x = 0; x < tw; x += Math.max(2, 3 * s)) tctx.fillRect(x, 0, Math.max(1, 0.6 * s), th);
      tctx.globalAlpha = 1;

      // borda mais escura, como tecido com bainha
      const g = tctx.createRadialGradient(tw / 2, th / 2, Math.min(tw, th) * 0.3, tw / 2, th / 2, Math.max(tw, th) * 0.72);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(0,0,0,0.28)");
      tctx.fillStyle = g;
      tctx.fillRect(0, 0, tw, th);

      // costura
      const inset = 16 * s;
      tctx.strokeStyle = p.stitch;
      tctx.lineWidth = Math.max(1, 1.8 * s);
      tctx.setLineDash([7 * s, 5 * s]);
      tctx.lineCap = "round";
      tctx.beginPath();
      tctx.roundRect(inset, inset, tw - inset * 2, th - inset * 2, 6 * s);
      tctx.stroke();
      tctx.setLineDash([]);

      // texto com espaçamento largo, medido letra a letra
      const chars = [...p.text.toUpperCase()];
      if (chars.length) {
        let size = th * 0.2;
        const measure = () => {
          tctx.font = `700 ${size}px ${font}`;
          const gap = size * 0.42;
          const widths = chars.map((c) => tctx.measureText(c).width);
          return { widths, gap, total: widths.reduce((a, b) => a + b, 0) + gap * (chars.length - 1) };
        };
        let m = measure();
        const maxW = tw - inset * 2 - 28 * s;
        if (m.total > maxW) {
          size *= maxW / m.total;
          m = measure();
        }
        tctx.textBaseline = "middle";
        let x = (tw - m.total) / 2;
        const y = th / 2;
        chars.forEach((c, n) => {
          tctx.fillStyle = "rgba(0,0,0,0.35)";
          tctx.fillText(c, x + 1.2 * s, y + 1.6 * s);
          tctx.fillStyle = p.ink;
          tctx.fillText(c, x, y);
          x += m.widths[n] + m.gap;
        });
      }
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      // tamanho de layout: o rect encolhe dentro de um ancestral com transform
      W = Math.max(1, wrap.clientWidth);
      H = Math.max(1, wrap.clientHeight);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      build();
    };

    const noise = (t: number, u: number, v: number) =>
      Math.sin(t * 1.3 + u * 3.1 + v * 0.8) * 0.6 + Math.sin(t * 0.71 + v * 2.6 - u * 1.9) * 0.4 + Math.sin(t * 2.3 + u * 5.2) * 0.15;

    const simulate = () => {
      const p = props.current;
      const g = 1400 * p.weight * STEP * STEP;
      const wind = reduced.matches ? 0 : p.wind;
      const wz = wind * 1100 * STEP * STEP;
      let motion = 0;
      for (let j = 0; j < ROWS; j++) {
        const v = j / (ROWS - 1);
        for (let i = 0; i < COLS; i++) {
          const k = idx(i, j);
          if (j === 0) continue;
          const u = i / (COLS - 1);
          const vx = (px[k] - ox[k]) * 0.985, vy = (py[k] - oy[k]) * 0.985, vz = (pz[k] - oz[k]) * 0.985;
          ox[k] = px[k];
          oy[k] = py[k];
          oz[k] = pz[k];
          const n = wind ? noise(time, u, v) : 0;
          px[k] += vx + wz * 0.25 * n * v;
          py[k] += vy + g;
          pz[k] += vz + wz * n * (0.25 + 0.75 * v);
          motion += Math.abs(vx) + Math.abs(vy) + Math.abs(vz);
        }
      }
      if (grab.id >= 0) {
        px[grab.id] = grab.x;
        py[grab.id] = grab.y;
      }
      for (let it = 0; it < ITER; it++) {
        for (let c = 0; c < cons.length; c += 3) {
          const a = cons[c], b = cons[c + 1], rest = cons[c + 2];
          const dx = px[b] - px[a], dy = py[b] - py[a], dz = pz[b] - pz[a];
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
          const diff = (d - rest) / d;
          const pa = a < COLS || a === grab.id, pb = b < COLS || b === grab.id;
          if (pa && pb) continue;
          const wa = pa ? 0 : pb ? 1 : 0.5, wb = pb ? 0 : pa ? 1 : 0.5;
          px[a] += dx * diff * wa; py[a] += dy * diff * wa; pz[a] += dz * diff * wa;
          px[b] -= dx * diff * wb; py[b] -= dy * diff * wb; pz[b] -= dz * diff * wb;
        }
        for (let i = 0; i < COLS; i++) {
          px[i] = rx[i];
          py[i] = ry[i];
          pz[i] = 0;
        }
      }
      for (let k = 0; k < N; k++) {
        if (pz[k] > 300) pz[k] = 300;
        else if (pz[k] < -300) pz[k] = -300;
      }
      time += STEP;
      return motion / N;
    };

    // luz vindo de cima à esquerda, da frente
    const L = (() => {
      const l = [-0.35, -0.55, 0.76];
      const n = Math.hypot(l[0], l[1], l[2]);
      return [l[0] / n, l[1] / n, l[2] / n];
    })();
    const flat = L[2];

    // mapa de luz: 1 pixel por vértice, esticado com interpolação bilinear = sombreamento suave
    const shade = document.createElement("canvas");
    shade.width = COLS;
    shade.height = ROWS;
    const shctx = shade.getContext("2d")!;
    const shimg = shctx.createImageData(COLS, ROWS);
    const paintShade = () => {
      const d = shimg.data;
      for (let j = 0; j < ROWS; j++) {
        const j0 = Math.max(0, j - 1), j1 = Math.min(ROWS - 1, j + 1);
        for (let i = 0; i < COLS; i++) {
          const i0 = Math.max(0, i - 1), i1 = Math.min(COLS - 1, i + 1);
          const l = idx(i0, j), r = idx(i1, j), u = idx(i, j0), w = idx(i, j1);
          const ax = px[r] - px[l], ay = py[r] - py[l], az = pz[r] - pz[l];
          const bx = px[w] - px[u], by = py[w] - py[u], bz = pz[w] - pz[u];
          let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
          const len = Math.hypot(nx, ny, nz) || 1;
          nx /= len; ny /= len; nz /= len;
          if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
          const k = (j * COLS + i) * 4;
          const v = nx * L[0] + ny * L[1] + nz * L[2] - flat;
          if (v < 0) {
            d[k] = d[k + 1] = d[k + 2] = 0;
            d[k + 3] = Math.min(0.55, -v * 1.9) * 255;
          } else {
            d[k] = d[k + 1] = d[k + 2] = 255;
            d[k + 3] = Math.min(0.2, v * 1.0) * 255;
          }
        }
      }
      shctx.putImageData(shimg, 0, 0);
    };

    // transformação afim que leva o triângulo (u,v) da imagem ao triângulo (x,y) da tela
    const affine = (ua: number, va: number, ub: number, vb: number, uc: number, vc: number, x0: number, y0: number, x1: number, y1: number, x2: number, y2: number) => {
      const du1 = ub - ua, dv1 = vb - va, du2 = uc - ua, dv2 = vc - va;
      const det = du1 * dv2 - du2 * dv1;
      if (!det) return null;
      const dx1 = x1 - x0, dy1 = y1 - y0, dx2 = x2 - x0, dy2 = y2 - y0;
      const a = (dx1 * dv2 - dx2 * dv1) / det, c = (dx2 * du1 - dx1 * du2) / det;
      const b = (dy1 * dv2 - dy2 * dv1) / det, d = (dy2 * du1 - dy1 * du2) / det;
      return [a, b, c, d, x0 - a * ua - c * va, y0 - b * ua - d * va] as const;
    };

    // a, b, c = índices dos vértices; (ia,ja)… = posição na grade
    const tri = (a: number, b: number, c: number, ia: number, ja: number, ib: number, jb: number, ic: number, jc: number) => {
      const x0 = sx[a], y0 = sy[a], x1 = sx[b], y1 = sy[b], x2 = sx[c], y2 = sy[c];
      const tw = tex.width / (COLS - 1), th = tex.height / (ROWS - 1);
      const ua = ia * tw, va = ja * th, ub = ib * tw, vb = jb * th, uc = ic * tw, vc = jc * th;
      const m = affine(ua, va, ub, vb, uc, vc, x0, y0, x1, y1, x2, y2);
      if (!m) return;
      // triângulo um pouco maior que o real, para não aparecer fresta entre vizinhos
      const cx = (x0 + x1 + x2) / 3, cy = (y0 + y1 + y2) / 3;
      ctx.save();
      ctx.beginPath();
      for (const [x, y] of [[x0, y0], [x1, y1], [x2, y2]]) {
        const l = Math.hypot(x - cx, y - cy) || 1;
        ctx.lineTo(x + ((x - cx) / l) * 0.9, y + ((y - cy) / l) * 0.9);
      }
      ctx.closePath();
      ctx.clip();
      ctx.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
      // só o pedaço da textura que o triângulo usa (desenhar a textura inteira custa caro sem GPU)
      const u0 = Math.max(0, Math.floor(Math.min(ua, ub, uc)) - 1), v0 = Math.max(0, Math.floor(Math.min(va, vb, vc)) - 1);
      const u1 = Math.min(tex.width, Math.ceil(Math.max(ua, ub, uc)) + 1), v1 = Math.min(tex.height, Math.ceil(Math.max(va, vb, vc)) + 1);
      ctx.drawImage(comp, u0, v0, u1 - u0, v1 - v0, u0, v0, u1 - u0, v1 - v0);
      ctx.restore();
    };

    const draw = () => {
      const p = props.current;
      paintTexture();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cx = W / 2, cy = H / 2;
      for (let k = 0; k < N; k++) {
        const s = FOCAL / (FOCAL - pz[k]);
        sx[k] = (cx + (px[k] - cx) * s) * dpr;
        sy[k] = (cy + (py[k] - cy) * s) * dpr;
      }

      // sombra suave: sprite borrado gerado uma vez, esticado sob o tecido
      let minX = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (let i = 0; i < COLS; i++) {
        const k = idx(i, ROWS - 1);
        if (sx[k] < minX) minX = sx[k];
        if (sx[k] > maxX) maxX = sx[k];
        if (sy[k] > maxY) maxY = sy[k];
      }
      minX = Math.min(minX, sx[0]);
      maxX = Math.max(maxX, sx[COLS - 1]);
      const pad = 26 * dpr;
      ctx.globalAlpha = 0.5;
      ctx.drawImage(shadow, minX - pad + 8 * dpr, sy[0] - pad + 14 * dpr, maxX - minX + pad * 2, maxY - sy[0] + pad * 2);
      ctx.globalAlpha = 1;

      paintShade();
      if (comp.width !== tex.width || comp.height !== tex.height) {
        comp.width = tex.width;
        comp.height = tex.height;
      }
      cctx.drawImage(tex, 0, 0);
      cctx.imageSmoothingEnabled = true;
      cctx.drawImage(shade, 0.5, 0.5, COLS - 1, ROWS - 1, 0, 0, comp.width, comp.height);
      for (let j = 0; j < ROWS - 1; j++) {
        for (let i = 0; i < COLS - 1; i++) {
          const a = idx(i, j), b = idx(i + 1, j), c = idx(i + 1, j + 1), d = idx(i, j + 1);
          tri(a, b, c, i, j, i + 1, j, i + 1, j + 1);
          tri(a, c, d, i, j, i + 1, j + 1, i, j + 1);
        }
      }

      if (p.hanger) {
        const l = sx[0], r = sx[COLS - 1], y = sy[0];
        const nailY = y - bw * 0.16 * dpr;
        const line = getComputedStyle(wrap).color || p.rod; // cordinhas seguem a cor do texto da página
        ctx.strokeStyle = line;
        ctx.globalAlpha = 0.4;
        ctx.lineWidth = 1.2 * dpr;
        ctx.beginPath();
        ctx.moveTo(l, y);
        ctx.lineTo(W * dpr * 0.5, nailY);
        ctx.lineTo(r, y);
        ctx.stroke();
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = line;
        ctx.beginPath();
        ctx.arc(W * dpr * 0.5, nailY, 3 * dpr, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = p.rod;
        ctx.fillStyle = p.rod;
        ctx.lineCap = "round";
        ctx.lineWidth = 7 * dpr;
        ctx.beginPath();
        ctx.moveTo(l - 4 * dpr, y);
        ctx.lineTo(r + 4 * dpr, y);
        ctx.stroke();
        for (const x of [l - 4 * dpr, r + 4 * dpr]) {
          ctx.beginPath();
          ctx.arc(x, y, 7 * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
        // filete de brilho: dá forma ao bastão mesmo sobre fundo escuro
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.lineWidth = 1.2 * dpr;
        ctx.beginPath();
        ctx.moveTo(l - 2 * dpr, y - 2.2 * dpr);
        ctx.lineTo(r + 2 * dpr, y - 2.2 * dpr);
        ctx.stroke();
        for (const x of [l - 4 * dpr, r + 4 * dpr]) {
          ctx.beginPath();
          ctx.arc(x, y, 6.4 * dpr, Math.PI * 1.1, Math.PI * 1.75);
          ctx.stroke();
        }
      }
    };

    const loop = (now: number) => {
      acc += Math.min((now - last) / 1000, 0.1);
      last = now;
      let motion = 0, steps = 0;
      while (acc >= STEP && steps < 4) {
        motion = simulate();
        acc -= STEP;
        steps++;
      }
      draw();
      const p = props.current;
      const calm = (reduced.matches || p.wind === 0) && grab.id < 0 && motion < 0.004;
      still = calm ? still + 1 : 0;
      if (still > 45 || !visible) {
        running = false;
        return;
      }
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (running || !visible) return;
      running = true;
      still = 0;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    wake.current = () => {
      const p = props.current;
      if (`${p.width}|${p.aspect}` !== geomKey) {
        build();
        for (let n = 0; n < 90; n++) simulate();
      }
      if (running) return;
      draw();
      start();
    };

    const toLocal = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const sx = canvas.offsetWidth ? r.width / canvas.offsetWidth : 1;
      const sy = canvas.offsetHeight ? r.height / canvas.offsetHeight : 1;
      return { x: (e.clientX - r.left) / sx, y: (e.clientY - r.top) / sy };
    };
    const onDown = (e: PointerEvent) => {
      if (!props.current.interactive) return;
      const { x, y } = toLocal(e);
      let best = -1, bestD = 44 * 44;
      for (let k = COLS; k < N; k++) {
        const dx = sx[k] / dpr - x, dy = sy[k] / dpr - y;
        const d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; best = k; }
      }
      if (best < 0) return;
      grab.id = best;
      grab.x = px[best];
      grab.y = py[best];
      grab.pointer = e.pointerId;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
      start();
    };
    const onMove = (e: PointerEvent) => {
      if (grab.id < 0) {
        if (props.current.interactive) {
          const { x, y } = toLocal(e);
          const inside = x > left - 20 && x < left + bw + 20 && y > top - 10 && y < top + bh * 1.1;
          canvas.style.cursor = inside ? "grab" : "default";
        }
        return;
      }
      const { x, y } = toLocal(e);
      grab.x = x;
      grab.y = y;
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== grab.pointer) return;
      grab.id = -1;
      grab.pointer = -1;
      canvas.style.cursor = "grab";
    };

    const ro = new ResizeObserver(() => {
      resize();
      draw();
      start();
    });
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    ro.observe(wrap);
    io.observe(wrap);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    reduced.addEventListener("change", start);
    document.fonts?.ready.then(() => {
      texKey = "";
      wake.current();
    });

    resize();
    // assenta o tecido antes do primeiro quadro
    for (let n = 0; n < 90; n++) simulate();
    draw();
    start();

    return () => {
      cancelAnimationFrame(raf);
      running = false;
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      reduced.removeEventListener("change", start);
      wake.current = () => {};
    };
  }, [maxDpr]);

  return (
    <div
      ref={wrapRef}
      role="img"
      aria-label={`Faixa de tecido: ${text}`}
      className={className}
      style={{ position: "relative", overflow: "hidden", background, ...style }}
    >
      <canvas
        ref={canvasRef}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          display: "block",
          touchAction: interactive ? "none" : "auto",
        }}
      />
    </div>
  );
}
