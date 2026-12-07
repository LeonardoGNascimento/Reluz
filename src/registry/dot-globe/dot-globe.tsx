"use client";

import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";

/**
 * Máscara de terra em grade de 2,6° (138 x 69, de norte a sul, bits empacotados em base64).
 * Derivada do conjunto Natural Earth 110m "land" (domínio público, naturalearthdata.com), sem a Antártida.
 */
const LAND = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+AAAAAAAAAAAAAAAAAAN/v//4AAAEAAEAAAAAAAAAJ39///wANAAAABgAAAAAAAA82wD//gAAAAcAP+AOAAAAAHm98A//AAAABgD//sEAAAfAAPN/g/+AAA4AB/////8Ag///re1w/4AAH/r/v//////J/////nofA8Aec/////////A////8QgOAAB9//////////B9H//4HAAAAB8P///////xAAKA//8H4AAAQJ///////wHAAgAf//n+AAA4h///////gGAAAAv//3/AABd////////8EAAAAP///pAAAP////////8AAAAAH///4gAAP/+9/////0AAAAAH///gAAAP3w7/////kAAAAAH///AAAA8r2c////+AAAAAAD//8AAAB4lf8////UAAAAAAD//8AAAAXhN/////mYAAAAAA//4AAAA/gB/////hgAAAAAA//wAAAB/57/////wAAAAAAAfwQAAAB///9////wAAAAAAAHwAAAAH//98////gAAAAAAADwAAAAH//+/x///QAAAAAAADzEAAAP//+/wfPwAAAAAAAAB+HwAAH///fgeHwQAAAAAAAAHgAAAH///eAcD4QAAAAAAAABgAAAP///wAMA4YAAAAAAAAAj8AAH///+AMAQIAAAAAAAAAH8AAD///8AEBAIAAAAAAAAAH/gAB5//8AABhgAAAAAAAAAH/wAAAf/4AACjAAAAAAAAAAP/wAAA//gAABnAAAAAAAAAAP/+AAAf/gAAA3Q4AAAAAAAAP//gAAP/AAAAQAOgAAAAAAAH//wAAP/AAAAOANAAAAAAAAH//gAAP/gAAAAAAgAAAAAAAD//AAAP/gAAAABkAAAAAAAAD//AAAP/kAAAAHmAAAAAAAAA//AAAP+MAAAAP+AAAAAAAAA/+AAAP8MAAAA//AAAAAAAAA/8AAAP+IAAAB//gAAAAAAAA/4AAAH8AAAAD//wAAAAAAAA/wAAAH4AAAAB//wAAAAAAAB/gAAADwAAAAB//wAAAAAAAB/gAAADgAAAABwfgAAAAAAAB+AAAAAAAAAAAAHgAAAAAAAB4AAAAAAAAAAAAAACAAAAAABwAAAAAAAAAAAABAEAAAAAADwAAAAAAAAAAAAAAYAAAAAABgAAAAAAAAAAAAAAAAAAAAADgAAAAAAABAAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

export type GlobeArc = { from: [number, number]; to: [number, number] };

export type DotGlobeProps = {
  /** Lado do globo em px. */
  size?: number;
  /** Conexões entre cidades, em [lat, lng]. */
  arcs?: GlobeArc[];
  /** Rotações por minuto. 0 para. */
  speed?: number;
  /** Inclinação do eixo, em graus. */
  tilt?: number;
  /** Cor dos pontos. Padrão: a cor do texto. */
  color?: string;
  /** Cor dos arcos. */
  arcColor?: string;
  /** Arraste para girar, com inércia. */
  draggable?: boolean;
  className?: string;
  style?: CSSProperties;
};

// Cidades fictícias de partida: pares [lat, lng] bem espalhados pelo planeta.
const DEFAULT_ARCS: GlobeArc[] = [
  { from: [-23.5, -46.6], to: [38.7, -9.1] },
  { from: [40.7, -74], to: [51.5, -0.1] },
  { from: [51.5, -0.1], to: [25.2, 55.3] },
  { from: [35.7, 139.7], to: [-33.9, 151.2] },
  { from: [-33.9, 18.4], to: [6.5, 3.4] },
  { from: [1.35, 103.8], to: [25.2, 55.3] },
  { from: [34, -118], to: [35.7, 139.7] },
  { from: [6.5, 3.4], to: [-23.5, -46.6] },
];

const RAD = Math.PI / 180;
const STEP = 180 / 69; // graus entre pontos (grade 138 x 69)
const PERIOD = 3800; // ms de um ciclo de arco
const TRAVEL = 0.6; // fração do ciclo em que a cabeça viaja
const TAIL = 0.55; // comprimento da cauda (fração do arco)
const SEG = 28;

type Pt = { lat: number; lng: number };

function buildLand(): Pt[] {
  const out: Pt[] = [];
  const bin = typeof atob === "function" ? atob(LAND) : "";
  const bit = (i: number) => (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
  for (let r = 0; r < 69; r++) {
    for (let c = 0; c < 138; c++) {
      if (bit(r * 138 + c)) out.push({ lat: 90 - (r + 0.5) * STEP, lng: -180 + (c + 0.5) * STEP });
    }
  }
  return out;
}

function toRgb(color: string, fallback: [number, number, number]): [number, number, number] {
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const x = c.getContext("2d", { willReadFrequently: true });
    if (!x) return fallback;
    x.clearRect(0, 0, 1, 1);
    x.fillStyle = "#000";
    x.fillStyle = color;
    x.fillRect(0, 0, 1, 1);
    const d = x.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  } catch {
    return fallback;
  }
}

function unit(lat: number, lng: number): [number, number, number] {
  const cl = Math.cos(lat * RAD);
  return [cl * Math.sin(lng * RAD), Math.sin(lat * RAD), cl * Math.cos(lng * RAD)];
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export function DotGlobe({
  size = 420,
  arcs = DEFAULT_ARCS,
  speed = 1.6,
  tilt = 18,
  color,
  arcColor = "#a78bfa",
  draggable = true,
  className,
  style,
}: DotGlobeProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ speed, tilt, color, arcColor, draggable, arcs });
  const rot = useRef({ theta: 45 * RAD, vel: 0, dragging: false, lastX: 0, lastT: 0 });

  useEffect(() => {
    live.current = { speed, tilt, color, arcColor, draggable, arcs };
  });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const land = buildLand();
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0;
    let dpr = 1;
    let raf = 0;
    let visible = true;
    let last = 0;
    let t0 = 0;
    let ink: [number, number, number] = [30, 30, 30];
    let inkKey = "";

    const resize = () => {
      // tamanho de layout: o rect encolhe dentro de um ancestral com transform
      w = Math.max(1, Math.round(canvas.clientWidth));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(w * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    });
    io.observe(canvas);

    const frame = (now: number) => {
      raf = 0;
      if (!visible) return;
      if (!t0) t0 = now;
      const dt = last ? Math.min(now - last, 64) : 16;
      last = now;
      const p = live.current;
      const st = rot.current;
      const still = rm.matches;

      // cor atual (segue o tema sem recriar nada)
      const key = (p.color ?? "") + "|" + getComputedStyle(canvas).color;
      if (key !== inkKey) {
        inkKey = key;
        ink = toRgb(p.color ?? getComputedStyle(canvas).color, [30, 30, 30]);
      }
      const arcRgb = toRgb(p.arcColor, [167, 139, 250]);

      // rotação: automática + inércia do arrasto
      if (!st.dragging) {
        if (!still) st.theta += (p.speed * 6 * RAD * dt) / 1000;
        st.theta += st.vel * (dt / 1000);
        st.vel *= Math.exp(-3.4 * (dt / 1000));
        if (Math.abs(st.vel) < 1e-4) st.vel = 0;
      }

      const s = w / 420;
      const R = w * 0.45;
      const cx = w / 2;
      const cy = w / 2;
      const tl = p.tilt * RAD;
      const ct = Math.cos(tl);
      const sn = Math.sin(tl);
      const th = st.theta;
      const cth = Math.cos(th);
      const sth = Math.sin(th);
      const fade = still ? 1 : Math.min(1, (now - t0) / 700);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, w);
      ctx.globalAlpha = fade;
      const [ir, ig, ib] = ink;

      // esfera: borda cinza suave e halo externo
      const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.07);
      halo.addColorStop(0, `rgba(${ir},${ig},${ib},0)`);
      halo.addColorStop(0.925, `rgba(${ir},${ig},${ib},0.06)`);
      halo.addColorStop(1, `rgba(${ir},${ig},${ib},0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.07, 0, Math.PI * 2);
      ctx.fill();
      const body = ctx.createRadialGradient(cx, cy, R * 0.55, cx, cy, R);
      body.addColorStop(0, `rgba(${ir},${ig},${ib},0)`);
      body.addColorStop(0.75, `rgba(${ir},${ig},${ib},0.012)`);
      body.addColorStop(1, `rgba(${ir},${ig},${ib},0.09)`);
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      // pontos de terra, em 7 faixas de opacidade (lado de trás quase some)
      const buckets: number[][] = [[], [], [], [], [], [], []];
      for (let i = 0; i < land.length; i++) {
        const q = land[i];
        const cl = Math.cos(q.lat * RAD);
        const lg = q.lng * RAD;
        const x0 = cl * Math.sin(lg);
        const z0 = cl * Math.cos(lg);
        const y0 = Math.sin(q.lat * RAD);
        const x = x0 * cth + z0 * sth;
        const z1 = -x0 * sth + z0 * cth;
        const y = y0 * ct - z1 * sn;
        const z = y0 * sn + z1 * ct;
        const b = z < 0 ? 0 : 1 + Math.min(5, Math.floor(Math.sqrt(z) * 6));
        buckets[b].push(cx + x * R, cy - y * R);
      }
      const dot = Math.max(1, 1.25 * s);
      const sizes = [0.8, 0.6, 0.7, 0.8, 0.9, 1, 1.05];
      const alphas = [0.035, 0.2, 0.34, 0.46, 0.58, 0.7, 0.8];
      for (let b = 0; b < 7; b++) {
        const arr = buckets[b];
        ctx.fillStyle = `rgba(${ir},${ig},${ib},${alphas[b]})`;
        ctx.beginPath();
        const d = dot * sizes[b];
        for (let i = 0; i < arr.length; i += 2) ctx.rect(arr[i] - d / 2, arr[i + 1] - d / 2, d, d);
        ctx.fill();
      }

      // arcos
      const list = p.arcs;
      const [ar, ag, ab] = arcRgb;
      const proj = (v: [number, number, number], lift: number): [number, number, number] => {
        const x0 = v[0] * lift;
        const y0 = v[1] * lift;
        const z0 = v[2] * lift;
        const x = x0 * cth + z0 * sth;
        const z1 = -x0 * sth + z0 * cth;
        return [cx + x * R, cy - (y0 * ct - z1 * sn) * R, y0 * sn + z1 * ct];
      };
      const visibleAt = (pt: [number, number, number]) => {
        if (pt[2] >= 0) return true;
        const dx = pt[0] - cx;
        const dy = pt[1] - cy;
        return dx * dx + dy * dy > R * R * 1.02;
      };
      for (let i = 0; i < list.length; i++) {
        const a = unit(list[i].from[0], list[i].from[1]);
        const bb = unit(list[i].to[0], list[i].to[1]);
        const dotp = Math.min(1, Math.max(-1, a[0] * bb[0] + a[1] * bb[1] + a[2] * bb[2]));
        const ang = Math.acos(dotp);
        const sa = Math.sin(ang) || 1e-6;
        const height = 0.12 + 0.5 * (ang / Math.PI);
        const at = (u: number): [number, number, number] => {
          const k1 = Math.sin((1 - u) * ang) / sa;
          const k2 = Math.sin(u * ang) / sa;
          const v: [number, number, number] = [a[0] * k1 + bb[0] * k2, a[1] * k1 + bb[1] * k2, a[2] * k1 + bb[2] * k2];
          return proj(v, 1 + height * Math.sin(Math.PI * u));
        };
        const phase = ((now - t0 + (i * PERIOD) / list.length) % PERIOD) / PERIOD;
        let head: number;
        let tail: number;
        if (still) {
          head = 1;
          tail = 0;
        } else if (phase < TRAVEL) {
          head = easeInOut(phase / TRAVEL);
          tail = Math.max(0, head - TAIL);
        } else {
          head = 1;
          tail = 1 - TAIL + TAIL * easeInOut(Math.min(1, (phase - TRAVEL) / 0.32));
        }
        if (!still && phase > TRAVEL + 0.32) continue;

        // rastro fino do caminho todo
        if (!still) {
          const ga = phase < TRAVEL ? 0.1 : 0.1 * (1 - (phase - TRAVEL) / 0.32);
          ctx.strokeStyle = `rgba(${ar},${ag},${ab},${ga})`;
        } else ctx.strokeStyle = `rgba(${ar},${ag},${ab},0.35)`;
        ctx.lineWidth = 0.8 * s;
        ctx.lineCap = "round";
        let pen = false;
        ctx.beginPath();
        for (let k = 0; k <= 48; k++) {
          const q = at(k / 48);
          if (visibleAt(q)) {
            if (!pen) ctx.moveTo(q[0], q[1]);
            else ctx.lineTo(q[0], q[1]);
            pen = true;
          } else pen = false;
        }
        ctx.stroke();

        // cometa: segmentos com opacidade crescente rumo à cabeça
        if (!still && head > tail) {
          for (let k = 0; k < SEG; k++) {
            const u0 = tail + ((head - tail) * k) / SEG;
            const u1 = tail + ((head - tail) * (k + 1)) / SEG;
            const q0 = at(u0);
            const q1 = at(u1);
            if (!visibleAt(q0) || !visibleAt(q1)) continue;
            const f = (k + 1) / SEG;
            ctx.strokeStyle = `rgba(${ar},${ag},${ab},${(0.04 + 0.96 * Math.pow(f, 1.5)).toFixed(3)})`;
            ctx.lineWidth = (1 + 1.5 * f) * s;
            ctx.beginPath();
            ctx.moveTo(q0[0], q0[1]);
            ctx.lineTo(q1[0], q1[1]);
            ctx.stroke();
          }
        }

        // anel de chegada
        if (!still && phase >= TRAVEL * 0.92 && phase < TRAVEL + 0.32) {
          const e = at(1);
          if (visibleAt(e)) {
            const u = (phase - TRAVEL * 0.92) / (0.32 + TRAVEL * 0.08);
            ctx.strokeStyle = `rgba(${ar},${ag},${ab},${(0.9 * (1 - u)).toFixed(3)})`;
            ctx.lineWidth = 1 * s;
            ctx.beginPath();
            ctx.arc(e[0], e[1], (2.5 + 5 * u) * s, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const onMq = () => {
      if (!raf && visible) raf = requestAnimationFrame(frame);
    };
    rm.addEventListener("change", onMq);

    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      ro.disconnect();
      io.disconnect();
      rm.removeEventListener("change", onMq);
    };
  }, []);

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggable) return;
    const st = rot.current;
    st.dragging = true;
    st.vel = 0;
    st.lastX = e.clientX;
    st.lastT = performance.now();
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = rot.current;
    if (!st.dragging) return;
    const now = performance.now();
    const r = e.currentTarget.getBoundingClientRect();
    const radius = r.width * 0.45;
    const d = ((e.clientX - st.lastX) / radius) * 1.8;
    st.theta += d;
    const dtm = Math.max(1, now - st.lastT);
    st.vel = st.vel * 0.5 + ((d / dtm) * 1000) * 0.5;
    st.lastX = e.clientX;
    st.lastT = now;
  };
  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = rot.current;
    if (!st.dragging) return;
    st.dragging = false;
    if (performance.now() - st.lastT > 90) st.vel = 0;
    st.vel = Math.max(-9, Math.min(9, st.vel));
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };
  const onKey = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (!draggable) return;
    if (e.key === "ArrowLeft") rot.current.vel -= 1.2;
    else if (e.key === "ArrowRight") rot.current.vel += 1.2;
    else return;
    e.preventDefault();
  };

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label="Globo com conexões entre cidades"
      tabIndex={draggable ? 0 : undefined}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onKeyDown={onKey}
      className={`block aspect-square touch-none outline-offset-4 focus-visible:outline-2 focus-visible:outline-current ${draggable ? "cursor-grab active:cursor-grabbing" : ""} ${className ?? ""}`}
      style={{ width: size, maxWidth: "100%", ...style }}
    />
  );
}
