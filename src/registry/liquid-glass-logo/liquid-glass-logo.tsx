"use client";

import { useEffect, useImperativeHandle, useRef, type CSSProperties, type Ref } from "react";

export type LiquidGlassLogoHandle = {
  /** Recomeça a sequência do zero. */
  replay: () => void;
  /** Vai para um instante da sequência (em segundos, já na velocidade atual). */
  seek: (seconds: number) => void;
  pause: () => void;
  play: () => void;
};

export type LiquidGlassLogoProps = {
  /** URL da imagem do logo: SVG, PNG, WebP ou data URL. Padrão: marca "reluz". */
  logo?: string;
  /** Lado da placa de vidro, em pixels. Logo, lente e tudo mais encolhem juntos para caber no container. */
  logoSize?: number;
  /** Largura (ou altura) do logo como fração do lado da placa. */
  logoScale?: number;
  /** Escala do logo em repouso. Em 1 ele mantém o tamanho normal enquanto o vidro some. */
  finalLogoScale?: number;
  /** Apoia o logo numa placa de ícone arredondada. */
  tile?: boolean;
  /** Tema claro ou escuro para página, placa e logo. Cores passadas explicitamente vencem o tema. */
  theme?: "light" | "dark";
  /** Relevo arredondado do logo recolorido. 0 = chapado. Cores originais são sempre chapadas. */
  logoRelief?: number;
  /** Recolore a silhueta do logo. Use "original" para manter as cores da imagem. */
  logoColor?: string;
  /** Cor da placa por baixo da lente. */
  tileColor?: string;
  /** Fundo do container. Use "transparent" para ficar sobre a sua superfície. */
  background?: string;
  /** Profundidade óptica do vidro. Mais fundo, mais a imagem dobra e aumenta. */
  depth?: number;
  /** Separação entre comprimentos de onda nos chanfros do vidro. */
  dispersion?: number;
  /** Intensidade do fundo interno do vidro e dos brilhos divididos no canto inferior direito. */
  relief?: number;
  /** Luz concentrada no logo, no ombro da lente. */
  caustics?: number;
  /** Brilho dos contornos do vidro e das luzes de estúdio refletidas. */
  highlights?: number;
  /** Luz suave em volta do vidro e das bordas claras. */
  bloom?: number;
  /** Curvatura da superfície óptica: lentes mais fortes puxam a imagem para as bordas. */
  dropStrength?: number;
  /** Quanto o fio logo fora da borda toma a cor da placa. 0 = azul frio, 1 = igual à placa. */
  echoTint?: number;
  /** 0 desenha a parede interna inteira; 1 deixa só arcos nos cantos superior esquerdo e inferior direito. */
  innerWallFocus?: number;
  /** Tempo, em segundos, para os reflexos secundários da lente sumirem. */
  decay?: number;
  /** Velocidade da sequência. Em 1, a revelação dura 1,8 segundo. */
  speed?: number;
  /** Recomeça depois que o logo final ficou parado por `loopDelay`. */
  loop?: boolean;
  /** Segundos que o logo final fica parado antes de recomeçar. */
  loopDelay?: number;
  /** Segura o quadro atual. */
  paused?: boolean;
  /** Imagem desenhada atrás da animação, cobrindo o container. A placa fica translúcida. */
  backgroundImage?: string;
  /** Deslocamento horizontal da imagem, de -100 a 100 (% do quadro). */
  backgroundX?: number;
  /** Deslocamento vertical da imagem, de -100 a 100 (% do quadro). */
  backgroundY?: number;
  /** Zoom da imagem de fundo, de 1 a 3. */
  backgroundScale?: number;
  /** Cor da película entre a imagem e o logo. */
  backgroundTint?: string;
  /** Opacidade da película, de 0 a 1. */
  backgroundTintOpacity?: number;
  /** Limite da densidade de pixels do canvas. */
  maxDpr?: number;
  /** Altura do container (número em px ou qualquer valor CSS). */
  height?: number | string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  ref?: Ref<LiquidGlassLogoHandle>;
};

/** Duração da revelação em velocidade 1, em segundos. */
const DURATION = 1.8;

// Marca "reluz": círculo cheio com um pequeno furo de luz.
const RELUZ_LOGO =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><mask id="m"><rect width="200" height="200" fill="#fff"/><path d="M-10 168L-10 150L210 42L210 60Z" fill="#000"/><circle cx="64" cy="62" r="21" fill="#000"/><circle cx="142" cy="140" r="9" fill="#000"/></mask><rect width="200" height="200" rx="47" fill="#000" mask="url(#m)"/></svg>`,
  );

const THEMES = {
  light: { logoColor: "#09111b", tileColor: "#e4e6ea", background: "#e2e2e5" },
  dark: { logoColor: "#ffffff", tileColor: "#060c18", background: "#000000" },
} as const;

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uSize;
uniform float uT;
uniform sampler2D uLogo;
uniform vec3 uBg, uTile, uInk;
uniform float uBgAlpha, uTileAlpha, uTileOn, uRecolor;
uniform float uLogoScale, uFinalScale, uRelief;
uniform float uDepth, uDisp, uRelief2, uCaus, uHigh, uBloom, uDrop, uEcho, uWall, uDecay;

float sd(vec2 p, float h, float r) {
  vec2 q = abs(p) - vec2(h - r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float sstep(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
float eout(float x) { x = clamp(x, 0.0, 1.0); return 1.0 - pow(1.0 - x, 3.0); }
float band(float x, float c, float w) { float t = (x - c) / w; return exp(-t * t); }

vec4 texAt(vec2 s) {
  vec2 uv = vec2(s.x, -s.y) + 0.5;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec4(0.0);
  return texture2D(uLogo, uv);
}

// Plano de trás: placa + logo (com relevo quando recolorido).
vec3 plate(vec2 s, float soft) {
  vec4 t = texAt(s);
  t *= mix(1.0, 0.42, soft);
  vec3 ink = uRecolor > 0.5 ? uInk : t.rgb / max(t.a, 0.001);
  float e = 0.016;
  float gx = texAt(s + vec2(e, 0.0)).a - texAt(s - vec2(e, 0.0)).a;
  float gy = texAt(s + vec2(0.0, e)).a - texAt(s - vec2(0.0, e)).a;
  float shade = dot(vec2(gx, -gy), vec2(-0.7, 0.7));
  if (uRecolor > 0.5) ink = clamp(ink * (1.0 + uRelief * shade * 0.9) + uRelief * max(shade, 0.0) * 0.12, 0.0, 1.0);
  return mix(uTile, ink, t.a);
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uSize;
  float px = 1.0 / uSize;
  float T = uT;

  // ---- sequência: gota -> lente redonda -> placa quadrada ----
  float appear = sstep(0.0, 0.22, T);
  float R = mix(0.26, 0.36, eout(T / 0.45));
  R = mix(R, 0.44, sstep(0.4, 0.95, T));
  float m = sstep(0.85, 1.35, T);
  float wob = 1.0 + 0.025 * sin(T * 11.0) * exp(-T * 2.2) * (1.0 - m);
  float h = mix(R, 0.5, m) * wob;
  float r = mix(R, 0.235, m) * wob;
  float lens = 1.0 - sstep(1.05, 1.75, T) * 0.78; // força da refração
  float blur = 1.0 - sstep(0.2, 0.65, T);
  float mag = mix(1.0, mix(0.7, 1.05, sstep(0.3, 0.9, T)), 1.0 - sstep(0.9, 1.7, T));
  float scl = uLogoScale * mix(uFinalScale, mag, 1.0 - sstep(0.9, 1.7, T));

  float d = sd(p, h, r);
  vec2 e = vec2(0.002, 0.0);
  vec2 g = vec2(sd(p + e.xy, h, r) - sd(p - e.xy, h, r), sd(p + e.yx, h, r) - sd(p - e.yx, h, r));
  vec2 n = g / max(length(g), 1e-4);

  float bevel = 0.17;
  float df = clamp(-d / bevel, 0.0, 1.0);
  float bend = uDepth * 0.15 * lens * uDrop * pow(1.0 - df, 2.2);
  vec3 col = vec3(0.0);
  for (int c = 0; c < 3; c++) {
    float k = float(c) - 1.0;
    float bc = bend * (1.0 + k * 0.25 * uDisp);
    vec2 P = p + n * bc;
    vec3 v;
    if (blur > 0.01) {
      vec3 acc = vec3(0.0);
      for (int i = 0; i < 24; i++) {
        float a = float(i) * 2.399963;
        float rr = sqrt((float(i) + 0.5) / 24.0);
        acc += plate(P / scl + vec2(cos(a), sin(a)) * rr * blur * 0.16, blur);
      }
      v = acc / 24.0;
    } else v = plate(P / scl, 0.0);
    float outside = sstep(-0.004, 0.012, sd(P, h, r));
    v = mix(v, uBg, outside * 0.85);
    col[c] = c == 0 ? v.r : (c == 1 ? v.g : v.b);
  }

  // ---- brilhos do chanfro ----
  float hl = uHigh * (0.35 + 0.65 * lens);
  vec3 tl = vec3(0.0), br = vec3(0.0);
  float dTL = max(dot(n, vec2(-0.707, 0.707)), 0.0);
  float dBR = max(dot(n, vec2(0.707, -0.707)), 0.0);
  for (int c = 0; c < 3; c++) {
    float off = (float(c) - 1.0) * 0.011 * uDisp;
    float a = pow(dTL, 3.0) * band(d + off, -0.012, 0.011);
    float b = pow(dBR, 2.2) * band(d + off, -0.02, 0.014);
    if (c == 0) { tl.r = a; br.r = b; } else if (c == 1) { tl.g = a; br.g = b; } else { tl.b = a; br.b = b; }
  }
  vec3 white = vec3(0.92, 0.96, 1.0);
  col = mix(col, white, clamp(tl * hl * 0.9, 0.0, 1.0));
  vec3 blue = vec3(0.1, 0.38, 1.0);
  col = mix(col, blue, clamp(br.b * uRelief2 * 1.15, 0.0, 1.0));
  col = mix(col, vec3(0.75, 0.9, 1.0), clamp(br.g * band(d, -0.012, 0.012) * uRelief2 * hl, 0.0, 1.0) * 0.8);

  // anel claro do vidro: espesso na gota, fino depois
  float thick = 1.0 - sstep(0.35, 0.95, T);
  col = mix(col, vec3(0.84, 0.92, 1.0), clamp(band(d, -0.03, 0.026) * thick * 0.85 * uHigh, 0.0, 0.9));
  col = mix(col, vec3(0.97, 0.985, 1.0), clamp(band(d, -0.006, 0.007) * 0.5 * uHigh, 0.0, 0.6));

  // reflexos de estúdio nos cantos de cima: azul, branco, laranja
  float spL = pow(max(dot(n, normalize(vec2(-0.5, 0.9))), 0.0), 18.0) * band(d, -0.035, 0.045);
  float spR = pow(max(dot(n, normalize(vec2(0.5, 0.9))), 0.0), 18.0) * band(d, -0.035, 0.045);
  vec3 spCol = vec3(0.98, 0.97, 0.95);
  col = mix(col, mix(vec3(0.2, 0.45, 1.0), spCol, 0.7), clamp(spL * uCaus * hl * 0.8, 0.0, 0.85));
  col = mix(col, mix(vec3(1.0, 0.55, 0.15), spCol, 0.55), clamp(spR * uCaus * hl * 0.8, 0.0, 0.85));

  // cáusticas: luz no ombro da lente, mais forte para cima
  float lum = dot(col, vec3(0.333));
  float up = pow(max(n.y * 0.7 - n.x * 0.3, 0.0), 1.6);
  col = mix(col, vec3(1.0, 0.93, 0.8), clamp(uCaus * up * band(d, -0.055, 0.035) * lum * 0.75 * lens, 0.0, 0.8));

  // parede interna
  float arcs = mix(1.0, max(dTL, dBR) , uWall);
  col = mix(col, vec3(0.8, 0.86, 0.95), band(d, -0.085, 0.005) * 0.2 * hl * arcs * uRelief2);

  float inside = (1.0 - smoothstep(-0.5 * px, 0.8 * px, d)) * appear;
  float tileA = mix(1.0, uTileAlpha, 1.0);

  // fundo + fio de eco fora da borda + brilho suave
  vec3 outc = uBg;
  float halo = band(d, 0.007, 0.0045) * appear;
  float ring = band(d, 0.007 + 0.07 * eout((T - 1.0) / 1.2), 0.005) * exp(-max(T - 1.0, 0.0) / max(uDecay, 0.05)) * 0.3 * appear;
  vec3 echoC = mix(vec3(0.62, 0.8, 1.0), uTile, uEcho);
  float outA = uBgAlpha;
  float lumBg = dot(uBg, vec3(0.333));
  float glow = exp(-max(d, 0.0) / 0.03) * uBloom * 0.05 * appear * (1.0 - step(0.0, -d));
  outc = mix(outc, mix(vec3(1.0), uTile, 0.6), glow * (lumBg < 0.5 ? 1.0 : 0.0));
  outc = mix(outc, echoC, clamp((halo * 0.55 + ring) * uHigh, 0.0, 0.8));
  float echoA = clamp((halo * 0.55 + ring) * uHigh, 0.0, 0.8);
  outA = max(outA, echoA * 0.9);

  vec3 fin = mix(outc, col, inside * tileA);
  float finA = mix(outA, 1.0, inside * tileA);
  // dentro do vidro com placa translúcida (imagem de fundo)
  finA = mix(finA, max(finA, uTileAlpha), inside * (1.0 - tileA));
  gl_FragColor = vec4(fin * finA, finA);
}
`;

function hexToRgb(color: string): [number, number, number] {
  const c = color.trim();
  if (c.startsWith("#")) {
    const h = c.slice(1);
    const full = h.length === 3 ? h.split("").map((x) => x + x).join("") : h.padEnd(6, "0");
    const n = parseInt(full.slice(0, 6), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  const m = c.match(/[\d.]+/g);
  if (m && m.length >= 3) return [Number(m[0]) / 255, Number(m[1]) / 255, Number(m[2]) / 255];
  return [0, 0, 0];
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    if (!gl.isContextLost()) console.warn("LiquidGlassLogo: shader não compilou", gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function LiquidGlassLogo({
  logo,
  logoSize = 256,
  logoScale = 1,
  finalLogoScale = 1,
  tile = true,
  theme = "dark",
  logoRelief = 1,
  logoColor,
  tileColor,
  background,
  depth = 1.2,
  dispersion = 1,
  relief = 1,
  caustics = 1,
  highlights = 1,
  bloom = 0.55,
  dropStrength = 1,
  echoTint = 0.5,
  innerWallFocus = 0,
  decay = 1.4,
  speed = 1,
  loop = false,
  loopDelay = 1.6,
  paused = false,
  backgroundImage,
  backgroundX = 0,
  backgroundY = 0,
  backgroundScale = 1,
  backgroundTint = "#000000",
  backgroundTintOpacity = 0,
  maxDpr = 2,
  height,
  className,
  style,
  "aria-label": ariaLabel = "Logo",
  ref,
}: LiquidGlassLogoProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const th = THEMES[theme];
  const resolved = {
    logoColor: logoColor ?? th.logoColor,
    tileColor: tileColor ?? th.tileColor,
    background: background ?? th.background,
  };
  const hasBgImage = !!backgroundImage;

  const props = useRef({
    logoSize, logoScale, finalLogoScale, tile, logoRelief, depth, dispersion, relief, caustics, highlights, bloom,
    dropStrength, echoTint, innerWallFocus, decay, speed, loop, loopDelay, paused, hasBgImage, ...resolved,
  });
  const maxDprRef = useRef(maxDpr);
  const clock = useRef({ t: 0, playing: true, last: 0, held: 0 });
  const api = useRef({ wake: () => {}, reloadTexture: () => {}, draw: () => {} });

  useImperativeHandle(
    ref,
    () => ({
      replay: () => {
        clock.current.t = 0;
        clock.current.held = 0;
        clock.current.playing = true;
        api.current.wake();
      },
      seek: (s: number) => {
        clock.current.t = Math.max(0, s) * props.current.speed;
        clock.current.held = 0;
        api.current.wake();
      },
      pause: () => {
        clock.current.playing = false;
      },
      play: () => {
        clock.current.playing = true;
        api.current.wake();
      },
    }),
    [],
  );

  useEffect(() => {
    props.current = {
      logoSize, logoScale, finalLogoScale, tile, logoRelief, depth, dispersion, relief, caustics, highlights, bloom,
      dropStrength, echoTint, innerWallFocus, decay, speed, loop, loopDelay, paused, hasBgImage, ...resolved,
    };
    maxDprRef.current = maxDpr;
    api.current.wake();
  });

  const logoSrc = logo ?? RELUZ_LOGO;
  useEffect(() => {
    api.current.reloadTexture();
  }, [logoSrc, resolved.logoColor]);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: true, alpha: true });
    if (!gl || gl.isContextLost()) return;

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const names = [
      "uRes", "uSize", "uT", "uLogo", "uBg", "uTile", "uInk", "uBgAlpha", "uTileAlpha", "uTileOn", "uRecolor",
      "uLogoScale", "uFinalScale", "uRelief", "uDepth", "uDisp", "uRelief2", "uCaus", "uHigh", "uBloom", "uDrop",
      "uEcho", "uWall", "uDecay",
    ] as const;
    const U = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, n)])) as Record<
      (typeof names)[number],
      WebGLUniformLocation | null
    >;

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dpr = 1;
    let raf = 0;
    let visible = true;
    let ready = false;
    let disposed = false;
    let imgToken = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, maxDprRef.current);
      // tamanho de layout: o rect encolhe dentro de um ancestral com transform
      const width = wrap.clientWidth;
      const hh = wrap.clientHeight;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(hh * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const total = () => DURATION + 0.2;

    const draw = () => {
      const p = props.current;
      const c = clock.current;
      const [bg, tl, ink] = [p.background, p.tileColor, p.logoColor].map((x) => hexToRgb(x === "original" ? "#000" : x));
      const transparentBg = /transparent/.test(p.background) || p.hasBgImage;
      const minDim = Math.min(canvas.width, canvas.height);
      const size = Math.min(p.logoSize * dpr, minDim * 0.86);
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform1f(U.uSize, size);
      gl.uniform1f(U.uT, ready ? c.t : -1);
      gl.uniform1i(U.uLogo, 0);
      gl.uniform3fv(U.uBg, transparentBg ? tl : bg);
      gl.uniform3fv(U.uTile, tl);
      gl.uniform3fv(U.uInk, ink);
      gl.uniform1f(U.uBgAlpha, transparentBg ? 0 : 1);
      gl.uniform1f(U.uTileAlpha, p.hasBgImage ? 0.22 : p.tile ? 1 : 0);
      gl.uniform1f(U.uTileOn, p.tile ? 1 : 0);
      gl.uniform1f(U.uRecolor, p.logoColor === "original" ? 0 : 1);
      gl.uniform1f(U.uLogoScale, p.logoScale);
      gl.uniform1f(U.uFinalScale, p.finalLogoScale);
      gl.uniform1f(U.uRelief, p.logoRelief);
      gl.uniform1f(U.uDepth, p.depth);
      gl.uniform1f(U.uDisp, p.dispersion);
      gl.uniform1f(U.uRelief2, p.relief);
      gl.uniform1f(U.uCaus, p.caustics);
      gl.uniform1f(U.uHigh, p.highlights);
      gl.uniform1f(U.uBloom, p.bloom);
      gl.uniform1f(U.uDrop, p.dropStrength);
      gl.uniform1f(U.uEcho, p.echoTint);
      gl.uniform1f(U.uWall, p.innerWallFocus);
      gl.uniform1f(U.uDecay, p.decay);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    api.current.draw = draw;

    const loop = (now: number) => {
      raf = 0;
      const c = clock.current;
      const p = props.current;
      const dt = Math.min((now - c.last) / 1000, 0.1);
      c.last = now;
      if (c.playing && !p.paused && ready) {
        if (c.t < total()) {
          c.t += dt * p.speed;
        } else if (p.loop) {
          c.held += dt;
          if (c.held >= p.loopDelay) {
            c.t = 0;
            c.held = 0;
          }
        }
      }
      draw();
      const animating = c.playing && !p.paused && ready && (c.t < total() || p.loop);
      if (animating && visible && !reduced.matches) raf = requestAnimationFrame(loop);
    };

    const wake = () => {
      if (disposed) return;
      if (reduced.matches && ready && clock.current.t < total()) clock.current.t = total();
      if (raf) return;
      clock.current.last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    api.current.wake = wake;

    const reloadTexture = () => {
      const token = ++imgToken;
      const p = props.current;
      const img = new Image();
      if (!logoSrc.startsWith("data:")) img.crossOrigin = "anonymous";
      img.onload = () => {
        if (disposed || token !== imgToken) return;
        const N = 512;
        const cv = document.createElement("canvas");
        cv.width = cv.height = N;
        const cx = cv.getContext("2d");
        if (!cx) return;
        const k = Math.min(N / (img.naturalWidth || N), N / (img.naturalHeight || N));
        const w = (img.naturalWidth || N) * k;
        const hgt = (img.naturalHeight || N) * k;
        cx.drawImage(img, (N - w) / 2, (N - hgt) / 2, w, hgt);
        if (p.logoColor !== "original") {
          cx.globalCompositeOperation = "source-in";
          cx.fillStyle = "#fff";
          cx.fillRect(0, 0, N, N);
        }
        gl.bindTexture(gl.TEXTURE_2D, tex);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
        } catch {
          return;
        }
        ready = true;
        clock.current.t = 0;
        clock.current.held = 0;
        wake();
      };
      img.onerror = () => {
        /* sem imagem: nada a desenhar */
      };
      img.src = logoSrc;
    };
    api.current.reloadTexture = reloadTexture;

    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    ro.observe(wrap);
    io.observe(wrap);
    reduced.addEventListener("change", wake);
    resize();
    reloadTexture();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      reduced.removeEventListener("change", wake);
      api.current = { wake: () => {}, reloadTexture: () => {}, draw: () => {} };
      // Sem loseContext(): o StrictMode remonta e reaproveitaria um contexto perdido.
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={wrapRef}
      role="img"
      aria-label={ariaLabel}
      className={className}
      style={{
        position: "relative",
        overflow: "hidden",
        width: "100%",
        height: height ?? "100%",
        minHeight: 0,
        background: hasBgImage || resolved.background === "transparent" ? undefined : resolved.background,
        ...style,
      }}
    >
      {hasBgImage ? (
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `url(${backgroundImage})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            transform: `translate(${backgroundX}%, ${backgroundY}%) scale(${backgroundScale})`,
          }}
        />
      ) : null}
      {hasBgImage && backgroundTintOpacity > 0 ? (
        <div
          aria-hidden
          style={{ position: "absolute", inset: 0, background: backgroundTint, opacity: backgroundTintOpacity }}
        />
      ) : null}
      <canvas ref={canvasRef} aria-hidden style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
    </div>
  );
}
