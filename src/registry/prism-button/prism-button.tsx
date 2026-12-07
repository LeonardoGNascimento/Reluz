"use client";

import { useEffect, useRef, type ButtonHTMLAttributes, type CSSProperties } from "react";

export type PrismButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** O texto da pílula. */
  label?: string;
  /** Altura da pílula em px; no hover ela cresce 11%. */
  size?: number;
  /** Mostra o + à esquerda do texto. */
  icon?: boolean;
  /** Força o estado de hover (controlado). */
  hovered?: boolean;
  /** Congela a fita nesse instante (em segundos). Para pôster ou captura. */
  time?: number;
  /** Congela a transição de hover nesse instante (ms desde o início do hover). Implica `hovered`. */
  since?: number;
};

// Medidas em unidades de uma pílula de 288,3 de altura: tudo escala com `size`.
const UNIT = 288.3;
const GROW = 0.111;
const FONT_STACK = 'Inter, "Inter Variable", "SF Pro Display", "Helvetica Neue", Arial, sans-serif';

// Tempos do hover: a escala segue dois filtros em cascata (entrada e saída), a fita acende por uma rampa própria.
const SCALE_IN = { delay: 65, a: 105, b: 98 };
const SCALE_OUT = { delay: 35, a: 150, b: 40 };
const FX_IN = { delay: 128, dur: 230, pow: 1.7 };
const FX_OUT = { delay: 122, dur: 215, pow: 1.8 };
const REST_TIME = 0.35; // instante da fita com movimento reduzido

/**
 * Tabela de cores medida ao longo da borda da fita (3 linhas de 93 amostras RGB, uma a cada 0,5 px de uma pílula de 64 px):
 * 0 = lado esquerdo/centro, 1 = lado direito (mais frio), 2 = queda quente do lado oposto (fator 0..1, no vermelho).
 */
const LUT_W = 93;
const LUT_B64 =
  "AAABAAABAAABAAEBAAEBAAEBAAEBAAEBAAEBAAEBAQECAgEEBQEHCAAOCwEWEAIiEwQwFQg+FA5LEBhUCyVXBjVSBUVFClIzFVogJV0PN1wESlkCW1ILaEQbcTIych5LahBgWA9rPB9sHzlkCVFVC2JHKmdFU2RYc2R9fWecdm6maXqoYoumX5eTYJxpZ506c54Wf54BiZ8ClZ8Qm44Qm2sHmkYLliYWkA4qjQVXhwqPgxK+eyPafETqenPzf5/3g8T4jNv5oOv5svP5yPj42fn45fr47fv48/z49/z4+v34+/34/P33/f33/f33/f33/f33/f33/f33/v33/v33/v33/v32/f32/f32/f32/v32/v32/v32AQMIAQMJAQQLAQQMAQQMAQUNAQUOAQUOAQUPAQYRAQYRAQYRAQcUAQcUAQcUAgkYAgkZAQkXAgobAgwfAgsdAgseAg4kAg4kAg0jAxApAxErAxAqAxMvAxQyAxQxAxc2BBg3Bhc7DBtWExx1FhmMFCKkDTOwBkKoBF6jCHygEYKPI4CROYu6RI3SQojVPpnePK3hN7DSOLi+QMWxR8SiUsChZsjAdsbef7rwhbb4iL79gsz+e9z/c+n/b/P+cvj+ffr+j/v+o/3+tv3+xP3+zv3+1f792f7+2/7+3f7+3v7+3v7+3v7+3v7+3v7+3f793f793f793P7+3P7+2/7+2/7+2v7+2v792f7+2f792f792P7+2P79/////////f///v/////////////////////////////////////////+///+///9///7///4///z///s///f/v/O/v61/v2V/vtx/vdM/fIs/ekX+9oL+cYF9acC7YMB4l0AzzoAtCMAkxIAbQoASwUALwIAGwEADwAACAAABAAAAgAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}";
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform vec2 uSize;
uniform float uT;
uniform sampler2D uLut;
const float TAU = 6.28318530718;
const float K = 13.27;

vec3 lut(float row, float s, float lo, float hi) {
  float x = ((clamp(s, lo, hi) - lo) * 2.0 + 0.5) / ${LUT_W}.0;
  return texture2D(uLut, vec2(x, (row + 0.5) / 3.0)).rgb;
}

void main() {
  float u = gl_FragCoord.x / uRes.x;
  float v = 1.0 - gl_FragCoord.y / uRes.y;
  // Borda da fita: uma curva suave (polinômio) mais uma onda de 1 Hz que viaja para a direita.
  float c0 = ((((-7.028 * u + 19.5157) * u - 18.136) * u + 3.5079) * u + 2.3402) * u + 0.2781;
  float d0 = (((-35.14 * u + 78.0628) * u - 54.408) * u + 7.0158) * u + 2.3402;
  float amp = 0.0795 - 0.01 * u;
  float ph = TAU * uT - 0.62 - K * u;
  float edge = c0 + amp * sin(ph);
  float dEdge = d0 - 0.01 * sin(ph) - K * amp * cos(ph);
  float m = dEdge * uSize.y / uSize.x;
  float s = (v - edge) * 64.0 / sqrt(1.0 + 0.36 * m * m);
  float w = smoothstep(0.55, 0.85, u);
  vec3 near = mix(lut(0.0, s, -34.0, 12.0), lut(1.0, s, -34.0, 12.0), w);
  vec3 far = mix(lut(2.0, s - 19.3, -12.0, 10.0), vec3(1.0), smoothstep(0.2, 0.55, u));
  gl_FragColor = vec4(near * far, 1.0);
}`;

const smooth = (x: number) => x * x * (3 - 2 * x);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Resposta de dois filtros de primeira ordem em cascata a um degrau, depois de `delay` ms. */
function cascade(t: number, d: number, a: number, b: number) {
  const x = t - d;
  if (x <= 0) return 0;
  return 1 - (a * Math.exp(-x / a) - b * Math.exp(-x / b)) / (a - b);
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

type Painter = { draw: (time: number) => void; resize: (w: number, h: number, dpr: number) => void; dispose: () => void };

/** Monta o shader da fita no canvas. Qualquer falha devolve null (o botão fica só como pílula escura). */
function createPainter(canvas: HTMLCanvasElement, glow: HTMLCanvasElement): Painter | null {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const bin = atob(LUT_B64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, LUT_W, 3, 0, gl.RGB, gl.UNSIGNED_BYTE, bytes);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(gl.getUniformLocation(prog, "uLut"), 0);

  const uRes = gl.getUniformLocation(prog, "uRes");
  const uSize = gl.getUniformLocation(prog, "uSize");
  const uT = gl.getUniformLocation(prog, "uT");
  const glowCtx = glow.getContext("2d", { willReadFrequently: true });
  let css = [1, 1];

  return {
    resize(w, h, dpr) {
      css = [w, h];
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      glow.width = Math.max(1, Math.round((w * dpr) / 2));
      glow.height = Math.max(1, Math.round((h * dpr) / 2));
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    draw(time) {
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uSize, css[0], css[1]);
      gl.uniform1f(uT, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // o halo é a mesma imagem, em baixa resolução (o blur de CSS faz o resto)
      if (glowCtx) {
        glowCtx.drawImage(canvas, 0, 0, glow.width, glow.height);
        // o halo leva só a parte colorida da fita: o branco some e sobram o laranja e o azul das pontas
        const img = glowCtx.getImageData(0, 0, glow.width, glow.height);
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          const m = Math.min(d[i], d[i + 1], d[i + 2]);
          for (let c = 0; c < 3; c++) d[i + c] = Math.min(255, ((d[i + c] - m * 0.92) * 255) / (255 - m * 0.92 + 40) * 1.5);
        }
        glowCtx.putImageData(img, 0, 0);
      }
    },
    dispose() {
      // sem loseContext: o StrictMode remonta o canvas e reaproveita o contexto
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
}

const fill: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", pointerEvents: "none", opacity: "var(--fx, 0)" };

export function PrismButton({
  label = "Novo item",
  size = 56,
  icon = true,
  hovered,
  time,
  since,
  className,
  style,
  disabled,
  onPointerEnter,
  onPointerLeave,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onFocus,
  onBlur,
  ...rest
}: PrismButtonProps) {
  const btn = useRef<HTMLButtonElement>(null);
  const fx = useRef<HTMLCanvasElement>(null);
  const glow = useRef<HTMLCanvasElement>(null);
  const hover = useRef(false);
  const focus = useRef(false);
  const touch = useRef(false);
  const touchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const wake = useRef<() => void>(() => {});
  // props lidas pelo laço de animação sem recriá-lo
  const live = useRef({ hovered, time, since, disabled });
  useEffect(() => {
    live.current = { hovered, time, since, disabled };
    wake.current();
  }, [hovered, time, since, disabled]);

  useEffect(() => {
    const el = btn.current;
    const canvas = fx.current;
    const glowCanvas = glow.current;
    if (!el || !canvas || !glowCanvas) return;
    const painter = createPainter(canvas, glowCanvas);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!painter) el.dataset.prism = "plain";

    const fit = () => {
      painter?.resize(el.offsetWidth, el.offsetHeight, Math.min(window.devicePixelRatio || 1, 2));
      paint(true);
    };

    let raf = 0;
    let last = 0;
    let target = 0;
    let changedAt = 0;
    let eff = 0; // alvo já com o atraso aplicado
    let effFx = 0;
    let h1 = 0;
    let h2 = 0;
    let p = 0; // rampa da fita (0 apagada, 1 acesa)
    let shown = -1;

    const write = (h: number, f: number) => {
      el.style.setProperty("--s", (1 + GROW * h).toFixed(5));
      el.style.setProperty("--fx", f.toFixed(4));
    };
    const paint = (force = false) => {
      if (!painter) return;
      const f = Number(el.style.getPropertyValue("--fx")) || 0;
      if (f < 0.002 && !force) return;
      if (f < 0.002 && shown === 0) return;
      shown = f < 0.002 ? 0 : 1;
      const l = live.current;
      painter.draw(l.time ?? (reduced ? REST_TIME : performance.now() / 1000));
    };

    const tick = (ts: number) => {
      raf = 0;
      const l = live.current;
      const dt = last ? Math.min(64, ts - last) : 16;
      last = ts;
      const want = l.disabled ? 0 : l.since !== undefined ? 1 : l.hovered !== undefined ? (l.hovered ? 1 : 0) : hover.current || focus.current || touch.current ? 1 : 0;

      if (l.since !== undefined || reduced) {
        // modo fixo: o estado sai direto da função do tempo (ou do alvo, com movimento reduzido)
        const t = l.since ?? 0;
        const h = reduced ? want : cascade(t, SCALE_IN.delay, SCALE_IN.a, SCALE_IN.b);
        const f = reduced ? want : Math.pow(smooth(clamp01((t - FX_IN.delay) / FX_IN.dur)), FX_IN.pow);
        write(h, f);
        paint(true);
        // com `time` fixo ou movimento reduzido a imagem não muda mais; só a fita livre segue animando
        if (l.time === undefined && !reduced) raf = requestAnimationFrame(tick);
        return;
      }

      if (want !== target) {
        target = want;
        changedAt = ts;
      }
      const since = ts - changedAt;
      if (target !== eff && since >= (target ? SCALE_IN.delay : SCALE_OUT.delay)) eff = target;
      if (target !== effFx && since >= (target ? FX_IN.delay : FX_OUT.delay)) effFx = target;

      const sc = eff ? SCALE_IN : SCALE_OUT;
      h1 += (eff - h1) * (1 - Math.exp(-dt / sc.a));
      h2 += (h1 - h2) * (1 - Math.exp(-dt / sc.b));
      const ramp = effFx ? FX_IN : FX_OUT;
      p = clamp01(p + ((effFx ? 1 : -1) * dt) / ramp.dur);
      const f = Math.pow(smooth(p), effFx ? FX_IN.pow : FX_OUT.pow);
      write(h2, f);
      paint();

      const settled = target === 0 && eff === 0 && effFx === 0 && h2 < 0.0005 && p <= 0;
      if (settled) {
        write(0, 0);
        h1 = h2 = 0;
        last = 0;
        paint(true);
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    wake.current = start;
    write(0, 0);
    fit();
    start();

    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      painter?.dispose();
      wake.current = () => {};
    };
  }, []);

  useEffect(() => () => clearTimeout(touchTimer.current), []);

  const k = size / UNIT;
  const fontSize = 116.7 * k;
  const ring = `inset 0 0 0 ${Math.max(1, 1.6 * k).toFixed(3)}px #ffffff21`;

  const kick = () => wake.current();
  const endTouch = () => {
    if (!touch.current) return;
    clearTimeout(touchTimer.current);
    touchTimer.current = setTimeout(() => {
      touch.current = false;
      kick();
    }, 900);
  };
  const ringTo = (el: HTMLButtonElement, on: boolean) => {
    el.style.outline = on ? "2px solid #7fe9ff" : "";
    el.style.outlineOffset = on ? "4px" : "";
  };

  return (
    <button
      ref={btn}
      type="button"
      aria-label={label}
      disabled={disabled}
      className={className}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        if (e.pointerType === "touch") return;
        hover.current = true;
        kick();
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        hover.current = false;
        kick();
      }}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (e.pointerType !== "touch") return;
        clearTimeout(touchTimer.current);
        touch.current = true;
        kick();
      }}
      onPointerUp={(e) => {
        onPointerUp?.(e);
        endTouch();
      }}
      onPointerCancel={(e) => {
        onPointerCancel?.(e);
        endTouch();
      }}
      onFocus={(e) => {
        onFocus?.(e);
        let visible = true;
        try {
          visible = e.currentTarget.matches(":focus-visible");
        } catch {
          /* navegador sem :focus-visible */
        }
        focus.current = visible;
        ringTo(e.currentTarget, visible);
        kick();
      }}
      onBlur={(e) => {
        onBlur?.(e);
        focus.current = false;
        touch.current = false;
        ringTo(e.currentTarget, false);
        kick();
      }}
      {...rest}
      style={{
        position: "relative",
        isolation: "isolate",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        boxSizing: "border-box",
        height: size,
        maxWidth: "100%",
        padding: `0 ${(107.95 * k).toFixed(3)}px 0 ${(108.45 * k).toFixed(3)}px`,
        gap: 52.7 * k,
        border: 0,
        borderRadius: 999,
        background: "transparent",
        color: "#fafafa",
        fontFamily: FONT_STACK,
        whiteSpace: "nowrap",
        cursor: disabled ? "default" : "pointer",
        WebkitTapHighlightColor: "transparent",
        transform: "scale(var(--s, 1))",
        willChange: "transform",
        opacity: disabled ? 0.5 : undefined,
        ...style,
      }}
    >
      <canvas
        ref={glow}
        aria-hidden="true"
        style={{ ...fill, zIndex: -2, borderRadius: "inherit", filter: `blur(${(36 * k).toFixed(3)}px)` }}
      />
      <span aria-hidden="true" style={{ position: "absolute", inset: 0, zIndex: -1, overflow: "hidden", borderRadius: "inherit", background: "#060606" }}>
        <canvas ref={fx} style={fill} />
        <span style={{ position: "absolute", inset: 0, borderRadius: "inherit", boxShadow: ring, pointerEvents: "none" }} />
      </span>
      {icon && (
        <svg viewBox="0 0 65 65" aria-hidden="true" style={{ width: 65 * k, height: 65 * k, flex: "0 0 auto", display: "block" }}>
          <path d="M5.1 32.5H59.9M32.5 5.1V59.9" stroke="currentColor" strokeWidth={10.2} strokeLinecap="round" fill="none" />
        </svg>
      )}
      <span
        style={{
          display: "block",
          minWidth: 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          fontSize,
          fontWeight: 500,
          lineHeight: 1,
          letterSpacing: 0,
          fontVariationSettings: '"opsz" 32',
        }}
      >
        {label}
      </span>
    </button>
  );
}
