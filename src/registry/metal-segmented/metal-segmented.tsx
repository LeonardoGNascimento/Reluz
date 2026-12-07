"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";

export type MetalSegmentedOption = string | { value: string; label: string; icon?: ReactNode };

export type MetalSegmentedProps = {
  /** Opções do seletor; aceita texto simples ou objetos com ícone. */
  options?: MetalSegmentedOption[];
  /** Opção selecionada (modo controlado). */
  value?: string;
  /** Opção inicial (modo não controlado). */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Altura total em px. */
  size?: number;
  /** Quanto o marcador estica e solta a gota (0 a 1,5). */
  goo?: number;
  /** Rótulo acessível do grupo. */
  label?: string;
  /** Nome do campo, para enviar o valor num <form>. */
  name?: string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
};

const DEFAULT_OPTIONS: MetalSegmentedOption[] = ["Mensal", "Anual", "Vitalício"];
const PAD = 12; // folga do canvas ao redor do grupo, para a gota não ser cortada

const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform vec2 uRes;       // px do canvas
uniform float uDpr;
uniform vec2 uHead;      // centro x, largura (px css, coords do canvas)
uniform vec2 uTail;
uniform float uTailScale;
uniform float uCy;
uniform float uR;        // meia altura do marcador
uniform float uK;        // suavidade da união
uniform float uNeck;     // raio do pescoço, em fração do raio do marcador
uniform float uTime;
uniform float uMove;     // 0..1, agitação do metal em movimento
uniform vec2 uTrack;     // centro x e largura do limite interno do trilho

float pill(vec2 p, float cx, float w, float r){
  vec2 q = abs(p - vec2(cx, uCy));
  float a = max(w * 0.5 - r, 0.0);
  return length(vec2(max(q.x - a, 0.0), q.y)) - r;
}
float smin(float a, float b, float k){
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float map(vec2 p){
  float dh = pill(p, uHead.x, uHead.y, uR);
  float rt = uR * uTailScale;
  float dt = pill(p, uTail.x, uTail.y * uTailScale, rt);
  // ponte fina entre cabeça e cauda: o pescoço do esticamento
  vec2 a = vec2(uTail.x, uCy), b = vec2(uHead.x, uCy);
  vec2 pa = p - a, ba = b - a;
  float hh = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
  float db = length(pa - ba * hh) - uR * uNeck;
  return smin(smin(dh, dt, uK), db, uK * 0.8);
}
float height(vec2 p){
  float d = map(p);
  float t = clamp(-d / (uR * 0.92), 0.0, 1.0);
  return uR * sqrt(max(1.0 - (1.0 - t) * (1.0 - t), 0.0));
}
float band(float s){
  // listras horizontais: borda clara, faixa escura, centro claro, faixa escura, borda clara
  float c = mix(0.66, 0.40, smoothstep(-1.0, -0.62, s));
  c = mix(c, 1.0, smoothstep(-0.62, -0.05, s));
  c = mix(c, 0.34, smoothstep(0.05, 0.58, s));
  c = mix(c, 0.74, smoothstep(0.58, 1.0, s));
  return c;
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  float d = max(map(p), pill(p, uTrack.x, uTrack.y, uR));
  float aa = 0.9;
  float cover = 1.0 - smoothstep(-aa * 0.5, aa * 0.5, d);
  if (cover <= 0.001) { gl_FragColor = vec4(0.0); return; }
  float e = 0.8;
  float hx = height(p + vec2(e, 0.0)) - height(p - vec2(e, 0.0));
  float hy = height(p + vec2(0.0, e)) - height(p - vec2(0.0, e));
  vec3 n = normalize(vec3(-hx, -hy, 2.0 * e * 2.6));
  float q = clamp((p.y - uCy) / uR, -1.0, 1.0);
  float ph = uTime * 0.7;
  float s = q + 0.22 * n.y + 0.09 * sin(p.x * 0.07 + ph) + (0.04 + 0.12 * uMove) * sin(p.x * 0.16 - ph * 1.6);
  float c = band(clamp(s, -1.0, 1.0));
  vec3 col = vec3(c * 0.96, c * 0.975, c);
  float spec = pow(max(dot(n, normalize(vec3(-0.35, -0.55, 0.75))), 0.0), 40.0);
  col += vec3(0.25) * spec;
  float rim = smoothstep(-2.0, 0.0, d);
  col = mix(col, vec3(0.34, 0.35, 0.39), rim * 0.5);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0) * cover, cover);
}
`;

type Rect = { x: number; w: number };
type Spring = { x: number; v: number };

function stepSpring(s: Spring, target: number, k: number, c: number, dt: number) {
  const a = -k * (s.x - target) - c * s.v;
  s.v += a * dt;
  s.x += s.v * dt;
}

export function MetalSegmented({
  options = DEFAULT_OPTIONS,
  value,
  defaultValue,
  onValueChange,
  size = 46,
  goo = 1,
  label,
  name,
  disabled = false,
  className,
  style,
}: MetalSegmentedProps) {
  const items = options.map((o) => (typeof o === "string" ? { value: o, label: o, icon: undefined as ReactNode } : { icon: undefined as ReactNode, ...o }));
  const uid = useId();
  const isControlled = value !== undefined;
  const [inner, setInner] = useState(defaultValue ?? items[1]?.value ?? items[0]?.value ?? "");
  const current = isControlled ? value : inner;
  const activeIndex = Math.max(0, items.findIndex((i) => i.value === current));

  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [fallback, setFallback] = useState(false);
  const [fbRect, setFbRect] = useState<Rect>({ x: 0, w: 0 });

  // estado vivo lido pelo laço de animação (atualizado em efeitos, nunca no render)
  const live = useRef({ rects: [] as Rect[], active: 0, goo, size, kick: () => {}, snap: false });
  useEffect(() => {
    live.current.active = activeIndex;
    live.current.goo = goo;
    live.current.size = size;
    live.current.kick();
  }, [activeIndex, goo, size]);

  const measure = useCallback(() => {
    const rects = btnRefs.current.map((b) => ({ x: b?.offsetLeft ?? 0, w: b?.offsetWidth ?? 0 }));
    live.current.rects = rects;
    const r = rects[live.current.active];
    if (r) setFbRect((p) => (p.x === r.x && p.w === r.w ? p : r));
    live.current.kick();
  }, []);

  useLayoutEffect(() => {
    measure();
  });

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    btnRefs.current.forEach((b) => b && ro.observe(b));
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
  }, [measure, items.length]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) {
      setFallback(true);
      return;
    }
    const mk = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = mk(gl.VERTEX_SHADER, VERT);
    const fs = mk(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) {
      setFallback(true);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setFallback(true);
      return;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const u = {
      res: U("uRes"), dpr: U("uDpr"), head: U("uHead"), tail: U("uTail"), tailScale: U("uTailScale"),
      cy: U("uCy"), track: U("uTrack"), r: U("uR"), k: U("uK"), neck: U("uNeck"), time: U("uTime"), move: U("uMove"),
    };
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const reduceMq = typeof matchMedia !== "undefined" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
    const hx: Spring = { x: 0, v: 0 }, hw: Spring = { x: 0, v: 0 };
    const tx: Spring = { x: 0, v: 0 }, tw: Spring = { x: 0, v: 0 };
    let inited = false;
    let raf = 0, last = 0, visible = true, t = 0, move = 0;
    // a cauda só parte um instante depois da cabeça: é isso que estica o pescoço
    let seen = -1, prev = { x: 0, w: 0 }, cur = { x: 0, w: 0 }, switchAt = 0;

    const draw = () => {
      const L = live.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(1, Math.round((root.offsetWidth + PAD * 2) * dpr));
      const ch = Math.max(1, Math.round((root.offsetHeight + PAD * 2) * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      gl.viewport(0, 0, cw, ch);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const g = Math.min(Math.max(L.goo, 0), 1.5);
      const headX = hx.x + PAD, headW = Math.max(hw.x, 8);
      // a cauda segue a cabeça; com goo 0 as duas coincidem
      const tailX = headX + (tx.x + PAD - headX) * Math.min(g, 1.5);
      const tailW = Math.max(headW + (tw.x - headW) * Math.min(g, 1.5), 8);
      const gap = Math.abs(tailX - headX);
      const ref = Math.max(headW, 40);
      const far = Math.min(gap / (ref * 1.7), 1);
      const tailScale = 1 - 0.7 * far * Math.min(g, 1);
      const r = (L.size - 8) / 2;
      const k = Math.max(r * 0.4 * g * (1 - far * 0.5), 1);
      gl.uniform2f(u.res, cw, ch);
      gl.uniform1f(u.dpr, dpr);
      gl.uniform2f(u.head, headX, headW);
      gl.uniform2f(u.tail, tailX, tailW);
      gl.uniform1f(u.tailScale, tailScale);
      gl.uniform2f(u.track, PAD + root.offsetWidth / 2, root.offsetWidth - 8);
      gl.uniform1f(u.cy, PAD + root.offsetHeight / 2);
      gl.uniform1f(u.r, r);
      gl.uniform1f(u.k, k);
      gl.uniform1f(u.neck, 0.5 - 0.22 * far);
      gl.uniform1f(u.time, t);
      gl.uniform1f(u.move, move);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const tick = (now: number) => {
      raf = 0;
      const L = live.current;
      const rc = L.rects[L.active];
      if (!rc) return;
      const target = { x: rc.x + rc.w / 2, w: rc.w };
      if (L.active !== seen) {
        prev = seen < 0 ? target : { x: tx.x, w: tw.x };
        seen = L.active;
        switchAt = t;
      }
      cur = target;
      const tailTarget = t - switchAt < 0.05 ? prev : cur;
      const dt = Math.min((now - last) / 1000 || 0.016, 0.034);
      last = now;
      t += dt;
      if (!inited || reduceMq?.matches) {
        hx.x = tx.x = target.x; hw.x = tw.x = target.w;
        hx.v = tx.v = hw.v = tw.v = 0;
        inited = true;
      } else {
        const sub = 3, h = dt / sub;
        for (let i = 0; i < sub; i++) {
          stepSpring(hx, target.x, 800, 50, h);
          stepSpring(hw, target.w, 800, 50, h);
          stepSpring(tx, tailTarget.x, 105, 15, h);
          stepSpring(tw, tailTarget.w, 105, 15, h);
        }
      }
      const speed = Math.abs(hx.v) + Math.abs(tx.v);
      move += (Math.min(speed / 500, 1) - move) * Math.min(dt * 8, 1);
      draw();
      const settled =
        Math.abs(hx.x - target.x) < 0.05 && Math.abs(tx.x - target.x) < 0.05 &&
        Math.abs(hw.x - target.w) < 0.05 && Math.abs(tw.x - target.w) < 0.05 &&
        Math.abs(hx.v) + Math.abs(tx.v) < 0.5 && move < 0.01;
      if (!settled && visible) raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!raf && visible) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    const liveRef = live.current;
    liveRef.kick = kick;
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) kick();
      },
      { rootMargin: "80px" },
    );
    io.observe(root);
    kick();
    return () => {
      liveRef.kick = () => {};
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  const select = (idx: number, focus = false) => {
    const item = items[idx];
    if (!item || disabled) return;
    if (focus) btnRefs.current[idx]?.focus();
    if (item.value === current) return;
    if (!isControlled) setInner(item.value);
    onValueChange?.(item.value);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = items.length;
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (activeIndex + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (activeIndex - 1 + n) % n;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    if (next < 0) return;
    e.preventDefault();
    select(next, true);
  };

  const rootStyle = { "--ms-h": `${size}px`, ...style } as CSSProperties;

  return (
    <div
      ref={rootRef}
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      data-metal={fallback ? "css" : "gl"}
      onKeyDown={onKeyDown}
      className={`ms-root ${className ?? ""}`}
      style={rootStyle}
    >
      <style>{CSS}</style>
      <canvas ref={canvasRef} className="ms-canvas" aria-hidden="true" />
      <span className="ms-fallback" aria-hidden="true" style={{ left: fbRect.x, width: fbRect.w }} />
      {items.map((it, i) => (
        <button
          key={`${uid}-${it.value}`}
          ref={(el) => {
            btnRefs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={i === activeIndex}
          tabIndex={i === activeIndex ? 0 : -1}
          disabled={disabled}
          className="ms-item"
          onClick={() => select(i)}
        >
          {it.icon}
          {it.label}
        </button>
      ))}
      {name ? <input type="hidden" name={name} value={current} /> : null}
    </div>
  );
}

const CSS = `
.ms-root {
  --ms-h: 46px;
  position: relative; display: inline-flex; align-items: stretch; padding: 4px; border-radius: 999px;
  background: light-dark(#ebecef, #18181b);
  box-shadow: inset 0 1px 3px light-dark(#0000001c, #000000a0), inset 0 -1px 0 light-dark(#ffffff, #ffffff10), 0 1px 0 light-dark(#ffffffaa, #ffffff08);
  isolation: isolate; max-width: 100%;
}
.ms-root[aria-disabled="true"] { opacity: 0.55; }
.ms-canvas { position: absolute; left: -${PAD}px; top: -${PAD}px; width: calc(100% + ${PAD * 2}px); height: calc(100% + ${PAD * 2}px); pointer-events: none; z-index: 0; }
.ms-item {
  position: relative; z-index: 1; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  height: calc(var(--ms-h) - 8px); padding: 0 calc(var(--ms-h) * 0.42); border: 0; border-radius: 999px; background: none;
  color: light-dark(#6a6b72, #8e8e96); font: inherit; font-size: calc(var(--ms-h) * 0.32); font-weight: 600; letter-spacing: -0.01em;
  white-space: nowrap; cursor: pointer; outline: none; transition: color 0.3s ease; -webkit-tap-highlight-color: transparent;
}
.ms-item:hover:not(:disabled) { color: light-dark(#0b0b0c, #f5f5f7); }
.ms-item[aria-checked="true"] { color: #0b0b0c; transition-delay: 0.08s; }
.ms-item:disabled { cursor: not-allowed; }
.ms-item:focus-visible { box-shadow: 0 0 0 2px light-dark(#0b0b0c55, #ffffff66); }
.ms-item svg { width: 1.15em; height: 1.15em; }
.ms-fallback { position: absolute; z-index: 0; top: 4px; height: calc(var(--ms-h) - 8px); border-radius: 999px; display: none;
  background: conic-gradient(from 210deg, #f4f5f7, #9aa0a8 18%, #fdfdfd 30%, #6b7078 44%, #e9ebee 58%, #8d939b 72%, #ffffff 86%, #f4f5f7);
  transition: left 0.4s cubic-bezier(0.34, 1.3, 0.64, 1), width 0.4s cubic-bezier(0.34, 1.3, 0.64, 1); }
.ms-root[data-metal="css"] .ms-fallback { display: block; }
.ms-root[data-metal="css"] .ms-canvas { display: none; }
@media (prefers-reduced-motion: reduce) { .ms-fallback { transition: none; } }
`;
