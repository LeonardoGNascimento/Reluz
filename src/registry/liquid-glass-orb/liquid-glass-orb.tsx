"use client";

import { useEffect, useImperativeHandle, useRef, type CSSProperties, type Ref } from "react";

export type LiquidGlassOrbState = "idle" | "listening" | "thinking" | "searching" | "speaking" | "success" | "error";
export type LiquidGlassOrbPreset = "monochrome" | "tide" | "azure" | "indigo" | "mint" | "coral" | "scarlet" | "fuchsia";

export type LiquidGlassOrbHandle = {
  /** Atualiza o envelope de voz (0 a 1) sem renderizar o React. */
  setAudioLevel: (level: number) => void;
  /** Recomeça a animação do zero (inclui a entrada). */
  reset: () => void;
};

export type LiquidGlassOrbProps = {
  /** Paleta pronta. Cores passadas por prop vencem a paleta. */
  preset?: LiquidGlassOrbPreset;
  /** Estado do agente. A troca de um estado para outro é interpolada. */
  state?: LiquidGlassOrbState;
  /** Envelope normalizado do microfone ou da voz do assistente, de 0 a 1. Vale em listening e speaking. */
  audioLevel?: number;
  /** Lido uma vez por quadro visível. Serve para ligar áudio ao vivo sem renderizar o React. */
  getAudioLevel?: () => number;
  /** Cresce de 8% ao tamanho total em 1,2 s ao ficar visível. */
  animateEntrance?: boolean;
  /** Padrão do vidro em thinking: espiral de dois braços, ondas concêntricas ou dobras curvas. */
  thinkingAnimation?: "spiral" | "ripples" | "folds";
  /** Padrão do vidro em searching: lente que acelera a cada volta, ou lente pequena em trajeto contínuo. */
  searchingAnimation?: "lens" | "small-lens";
  /** Mantém brancos e quase brancos da paleta claros e neutros sob o vidro. */
  preserveWhites?: boolean;
  /** Força da resposta à voz: tamanho, rugas e pulso. */
  intensity?: number;
  /** Velocidade do fluxo de cores. 0 segura o quadro. */
  speed?: number;
  /** Ciclo de morfose contínuo (drift), vórtice ou ondas. */
  flowType?: "drift" | "vortex" | "waves";
  /** Quanto o vidro se dobra em relevos fluidos, de 0 a 8. */
  distortion?: number;
  /** Mantém os pontos de distorção em movimento. Desligado, eles ficam fixos. */
  animateDistortion?: boolean;
  /** Densidade dos grupos de vidro, de 0 a 64. Padrão da paleta: 7,2 (Tide e Monochrome) ou 3. */
  clusterCount?: number;
  /** Quanto os grupos contribuem ao relevo, de 0 a 12. */
  clusterIntensity?: number;
  /** Escala dos grupos, de 0,25 a 32. */
  clusterSize?: number;
  /** Escala do padrão de cores. Maior = poças menores e mais numerosas. */
  scale?: number;
  /** Tamanho das manchas de cor dentro do fluxo. */
  spotSize?: number;
  /** Rotação da composição, em graus. */
  rotation?: number;
  /** Variação reproduzível da composição. */
  seed?: number;
  /** Segundo do fluxo em que a animação começa. */
  startTime?: number;
  /** Segura o quadro atual. */
  paused?: boolean;
  /** Largura máxima do orbe, em pixels. Encolhe junto com o container. */
  size?: number;
  /** Suaviza os ombros da superfície elevada. */
  softness?: number;
  /** Altura do relevo do vidro. */
  relief?: number;
  /** Quanto o vidro elevado desloca as cores que aparecem atrás dele. */
  refraction?: number;
  /** Baixo = reflexos finos e polidos. Alto = reflexos espalhados, acabamento fosco. */
  roughness?: number;
  /** Força das luzes de estúdio refletidas. */
  reflection?: number;
  /** Concentrações de luz transmitidas pelo relevo. */
  caustics?: number;
  /** Separa os canais vermelho e azul refratados ao longo das dobras. */
  dispersion?: number;
  /** Força do grão fino. 0 remove. */
  grain?: number;
  /** Tipo do grão. */
  grainMode?: "fine" | "coarse" | "rough" | "mono";
  /** Tamanho do grão em pixels CSS, igual em qualquer densidade de tela. */
  grainSize?: number;
  /** Esquerda: mais cor. Direita: mais fundo claro. */
  colorDistribution?: number;
  baseColor?: string;
  colorA?: string;
  colorB?: string;
  colorC?: string;
  /** Limite da densidade de pixels do canvas. */
  maxDpr?: number;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  ref?: Ref<LiquidGlassOrbHandle>;
};

type Palette = { base: string; a: string; b: string; c: string; clusters: number };

const PRESETS: Record<LiquidGlassOrbPreset, Palette> = {
  monochrome: { base: "#ffffff", a: "#000000", b: "#4d4d4d", c: "#a9a9a9", clusters: 7.2 },
  tide: { base: "#f2f8f9", a: "#06242f", b: "#1d6f87", c: "#9ad3dc", clusters: 7.2 },
  azure: { base: "#ffffff", a: "#06184f", b: "#2268e6", c: "#a5c9ff", clusters: 3 },
  indigo: { base: "#ffffff", a: "#150f40", b: "#4a3fc4", c: "#b2acf0", clusters: 3 },
  mint: { base: "#ffffff", a: "#06322a", b: "#2a9e7a", c: "#bdeedb", clusters: 3 },
  coral: { base: "#ffffff", a: "#4a150c", b: "#ee6238", c: "#ffc9b0", clusters: 3 },
  scarlet: { base: "#ffffff", a: "#3d050d", b: "#cf1a30", c: "#ffa3ad", clusters: 3 },
  fuchsia: { base: "#ffffff", a: "#3d0830", b: "#cc2a98", c: "#ffbde4", clusters: 3 },
};

const LABELS: Record<LiquidGlassOrbState, string> = {
  idle: "Pronto para conversar",
  listening: "Ouvindo",
  thinking: "Pensando",
  searching: "Pesquisando",
  speaking: "Falando",
  success: "Concluído",
  error: "Erro",
};

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uPx;        // pixels por unidade (raio do orbe)
uniform float uDpr;
uniform float uT, uTd;    // relógio do fluxo, relógio da distorção
uniform float uSeed, uScale, uSpot, uRot, uDist, uClCount, uClInt, uClSize, uSoft, uRelief, uRefr, uRough, uRefl, uCaus, uDisp;
uniform float uGrain, uGrainSize, uGrainMode, uColDist, uPreserve, uFlow;
uniform vec3 uBase, uA, uB, uC;
uniform float uIdle, uCalm;           // peso do vidro fluido; peso dos estados de ícone/pensando
uniform vec4 uIcon;                   // mic, busca, ok, erro
uniform float uThink, uThinkMode;     // peso, modo (0 espiral, 1 ondas, 2 dobras)
uniform vec3 uLens;                   // x, y, escala
uniform float uVoice, uVoiceT;

#define PI 3.14159265

float h21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
vec2 h22(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec2 rot(vec2 p, float a) { return rot(a) * p; }
float sstep(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }

float segD(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}

// ---------- vidro fluido (idle / speaking) ----------
float fluidHeight(vec2 p) {
  float tt = uTd;
  vec2 q = rot(p, uRot * PI / 180.0) * 1.05;
  float sd = uSeed * 0.37;
  vec2 w = q;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    w += uDist * 0.3 * vec2(sin(w.y * (1.7 + fi * 0.4) + tt * 0.55 + sd + fi * 1.9), cos(w.x * (1.5 + fi * 0.35) - tt * 0.45 + sd * 1.3 + fi));
  }
  // faixas diagonais dobradas
  float a = sin(dot(w, vec2(1.0, 1.7)) + sd);
  float b = sin(dot(w, vec2(1.9, -0.3)) - tt * 0.3 + sd * 2.0);
  float h = a * 0.55 + b * 0.25;
  h = h - 0.3 * abs(sin(dot(w, vec2(0.9, 2.2)) + tt * 0.2));
  h += 0.07 * sin(dot(w, vec2(6.0, 2.5)) + a * 2.0);
  // grupos: bolhas suaves em células com pontos que se movem
  if (uClCount > 0.01 && uClInt > 0.01) {
    vec2 cp = q * uClCount * 0.5 / max(uClSize * 0.08, 0.05);
    vec2 ci = floor(cp), cf = fract(cp);
    float acc = 0.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 g = vec2(float(x), float(y));
        vec2 o = h22(ci + g + sd);
        o = 0.5 + 0.4 * sin(tt * 0.4 + 6.2831 * o);
        vec2 dd = g + o - cf;
        acc += exp(-dot(dd, dd) * 3.2) * (h21(ci + g + sd + 7.0) - 0.35);
      }
    }
    h += uClInt * 0.075 * acc;
  }
  return h * uDist;
}

// ---------- ícones em baixo-relevo ----------
float shapeH(float sd, float bevel, float depth) {
  // sd < 0 dentro da forma
  float t = 1.0 - clamp(-sd / bevel, 0.0, 1.0);
  return -depth * (1.0 - t * t);
}
float moat(float sd) {
  float a = exp(-pow((sd - 0.105) / 0.011, 2.0));
  float b = exp(-pow((sd - 0.14) / 0.009, 2.0)) * 0.6;
  float dome = 1.0 - smoothstep(0.0, 0.3, sd);
  return (a + b) * 0.007 + dome * 0.06;
}

float micSd(vec2 p) {
  float head = segD(p, vec2(0.0, 0.48), vec2(0.0, 0.02)) - 0.14;
  vec2 c = vec2(0.0, 0.2);
  vec2 d = p - c;
  float arc;
  if (d.y < 0.0) arc = abs(length(d) - 0.4) - 0.1;
  else arc = min(length(p - vec2(-0.4, 0.2)), length(p - vec2(0.4, 0.2))) - 0.1;
  float stem = segD(p, vec2(0.0, -0.2), vec2(0.0, -0.5)) - 0.04;
  float base = segD(p, vec2(-0.2, -0.56), vec2(0.2, -0.56)) - 0.085;
  return min(min(head, arc), min(stem, base));
}
float searchSd(vec2 p) {
  vec2 c = vec2(-0.13, 0.24);
  float ring = abs(length(p - c) - 0.4) - 0.09;
  float handle = segD(p, c + vec2(0.31, -0.31), c + vec2(0.68, -0.7)) - 0.055;
  return min(ring, handle);
}
float checkSd(vec2 p) {
  float s1 = segD(p, vec2(-0.54, 0.02), vec2(-0.14, -0.38));
  float s2 = segD(p, vec2(-0.14, -0.38), vec2(0.6, 0.5));
  return min(s1, s2) - 0.115;
}
float crossSd(vec2 p) {
  float s1 = segD(p, vec2(-0.56, 0.5), vec2(0.54, -0.46));
  float s2 = segD(p, vec2(0.54, 0.5), vec2(-0.54, -0.46));
  return min(s1, s2) - 0.105;
}

float iconHeight(vec2 p) {
  float h = 0.0;
  if (uIcon.x > 0.001) {
    float sd = micSd(p);
    float pulse = 1.0 + uVoice * 0.35 * sin(uVoiceT * 7.0);
    h += uIcon.x * (shapeH(sd, 0.14, 0.32 * pulse) + moat(sd));
  }
  if (uIcon.y > 0.001) {
    vec2 q = (p - uLens.xy) / uLens.z;
    float sd = searchSd(q) * uLens.z;
    h += uIcon.y * (shapeH(sd, 0.09, 0.32) + moat(sd));
    float rr = length(q - vec2(-0.13, 0.24));
    h += uIcon.y * 0.012 * exp(-pow((rr - 0.17) / 0.015, 2.0));
  }
  if (uIcon.z > 0.001) {
    float sd = checkSd(p);
    h += uIcon.z * (shapeH(sd, 0.115, 0.32) + moat(sd));
  }
  if (uIcon.w > 0.001) {
    float sd = crossSd(p);
    h += uIcon.w * (shapeH(sd, 0.105, 0.32) + moat(sd));
  }
  return h;
}

float thinkHeight(vec2 p) {
  float r = length(p);
  float ang = atan(p.y, p.x);
  float t = uT;
  float h = 0.0;
  if (uThinkMode < 0.5) {
    // espiral de dois braços
    float ph = 2.0 * ang + r * 9.0 - t * 1.6;
    h = 0.09 * sin(ph) * smoothstep(0.0, 0.25, r);
  } else if (uThinkMode < 1.5) {
    // ondas concêntricas
    h = 0.045 * sin(r * 12.5 - t * 1.7) * smoothstep(0.0, 0.18, r);
    h += 0.035 * exp(-pow((fract(t * 0.18) * 1.05 - r) / 0.07, 2.0));
    h += 0.03 * cos(3.0 * ang + t * 0.9) * exp(-r * 3.2);
    h -= 0.04 * exp(-pow((r - 0.37 - 0.05 * sin(t * 1.1)) / 0.012, 2.0));
  } else {
    // dobras curvas varrendo o orbe
    vec2 d = rot(p, t * 0.18) ;
    h = 0.09 * sin(d.x * 7.0 + 2.2 * sin(d.y * 3.0 + t * 0.9) - t * 1.5);
  }
  return h;
}

float totalHeight(vec2 p) {
  float h = 0.0;
  if (uIdle > 0.001) h += uIdle * fluidHeight(p);
  if (uCalm > 0.001) {
    float r = length(p);
    h += uCalm * 0.05 * sin(dot(p, vec2(1.3, 0.9)) * 2.0 + uTd * 0.2) * 0.5;
  }
  h += iconHeight(p);
  if (uThink > 0.001) h += uThink * thinkHeight(p);
  return h;
}

// ---------- campo de cores que escoa atrás do vidro ----------
vec3 field(vec2 uv) {
  float t = uT;
  vec2 q = rot(uv, uRot * PI / 180.0);
  float sc = uScale * 5.0 / max(uSpot, 0.2);
  sc = mix(sc, sc * 0.28, uCalm);
  if (uFlow > 1.5) {
    q.x += 0.35 * sin(q.y * 2.0 + t * 0.8);
    q.y += 0.2 * sin(q.x * 1.6 - t * 0.6);
  } else if (uFlow > 0.5) {
    float r = length(q);
    q = rot(q, (1.2 - r) * 1.4 + t * 0.25);
  }
  vec2 s = q * sc + uSeed * 0.131;
  float tt = t * 0.22;
  float n1 = vnoise(s + vec2(sin(tt), cos(tt * 0.8)) * 1.6);
  float n2 = vnoise(s * 1.35 + vec2(7.3, 2.1) + vec2(cos(tt * 0.9), sin(tt)) * 1.4);
  float n3 = vnoise(s * 0.8 + vec2(3.7, 9.1) + vec2(sin(tt * 0.7), cos(tt * 1.1)) * 1.2);
  vec3 col = uA;
  col = mix(col, uB, sstep(0.3, 0.68, n1));
  col = mix(col, uC, sstep(0.42, 0.8, n2));
  float lightArea = 0.4 + 0.5 * uColDist;
  col = mix(col, uBase, sstep(0.52 - 0.25 * uColDist, 0.9, n3) * clamp(lightArea + 0.3, 0.0, 1.0));
  // estados calmos: degradê grande, mais claro para a direita e para baixo
  float g = sstep(-0.15, 1.0, dot(uv, vec2(0.72, -0.62)));
  vec3 calm = mix(mix(uB, uC, 0.2) * 0.85, uBase, g);
  col = mix(col, mix(calm, col, 0.18), uCalm);
  return col;
}

// ---------- estúdio refletido ----------
vec3 studio(vec2 r, float rough) {
  float w = 1.0 + rough * 2.2;
  float gy = 0.5 + 0.5 * clamp(r.y, -1.0, 1.0);
  vec3 c = vec3(0.12 + 0.34 * gy * gy);
  c += vec3(0.97, 0.98, 1.0) * 1.0 * exp(-pow(length((r - vec2(0.42, 0.2)) * vec2(0.9, 0.7)) / (0.55 * w), 2.0));
  c += vec3(0.05, 0.14, 1.0) * 1.9 * exp(-pow(length((r - vec2(-0.45, 0.5)) * vec2(1.3, 0.6)) / (0.38 * w), 2.0));
  c += vec3(0.05, 0.1, 0.8) * 1.0 * exp(-pow(length((r - vec2(-0.8, 0.0)) * vec2(1.0, 0.8)) / (0.32 * w), 2.0));
  c += vec3(1.0, 0.6, 0.2) * 0.06 * exp(-pow(length((r - vec2(0.15, -0.7)) * vec2(0.9, 1.6)) / (0.2 * w), 2.0));
  c += vec3(1.0, 0.14, 0.08) * 0.12 * exp(-pow(length((r - vec2(-0.4, -0.5)) * vec2(1.4, 1.4)) / (0.18 * w), 2.0));
  c += vec3(0.95, 0.98, 1.0) * 1.2 * exp(-pow(length((r - vec2(0.05, 0.95)) * vec2(0.5, 1.5)) / (0.3 * w), 2.0));
  c += vec3(0.9, 0.93, 1.0) * 0.7 * exp(-pow(length((r - vec2(0.75, -0.45)) * vec2(1.4, 1.0)) / (0.28 * w), 2.0));
  return c;
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uPx;
  float rr = length(p);
  float aa = 1.5 / uPx;
  float mask = 1.0 - smoothstep(1.0 - aa, 1.0, rr);
  if (mask <= 0.0) { gl_FragColor = vec4(0.0); return; }

  float e = (0.9 + uSoft * 1.6) / uPx;
  float hx = totalHeight(p + vec2(e, 0.0)) - totalHeight(p - vec2(e, 0.0));
  float hy = totalHeight(p + vec2(0.0, e)) - totalHeight(p - vec2(0.0, e));
  vec2 slope = vec2(hx, hy) / (2.0 * e);
  slope *= uRelief * 0.22;
  vec3 N = normalize(vec3(-slope, 1.0));
  float steep = clamp(length(slope), 0.0, 4.0);

  vec3 col;
  float spread = uDisp * (0.06 + 0.045 * uCalm);
  for (int c = 0; c < 3; c++) {
    float k = float(c) - 1.0;
    vec2 off = slope * uRefr * 0.55 * (1.0 + k * uDisp * 0.32);
    vec3 f = field(p + off);
    vec2 r = N.xy * 2.0 * (1.0 + k * spread * 2.4);
    vec3 env = studio(r, uRough);
    float lum = dot(f, vec3(0.333));
    // brancos preservados: pouca tinta nas áreas claras
    float keep = uPreserve * sstep(0.7, 0.96, lum);
    float ch = c == 0 ? f.r : (c == 1 ? f.g : f.b);
    ch = mix(ch, lum, keep);
    float ev = c == 0 ? env.r : (c == 1 ? env.g : env.b);
    float fr = smoothstep(0.03, 0.7, steep) * 0.92;
    float tr = ch * (0.9 + 0.1 * N.z) * (1.0 - 0.3 * smoothstep(0.1, 1.0, steep));
    float v = mix(tr, ev * uRefl * 0.85, fr) * (1.0 - 0.28 * uThink) * (1.0 - 0.25 * uIdle);
    v += uCaus * 0.05 * steep * steep * ch;
    if (c == 0) col.r = v; else if (c == 1) col.g = v; else col.b = v;
  }

  // sombra suave nos vales e borda do vidro
  col *= 1.0 - 0.1 * smoothstep(0.82, 1.0, rr);

  // grão
  float gs = max(uGrainSize, 0.25) * uDpr;
  vec2 gp = floor(gl_FragCoord.xy / gs);
  float gr = h21(gp + uSeed);
  float gr2 = h21(gp * 1.37 + 11.0 + uSeed);
  if (uGrainMode < 0.5) {
    col += uGrain * 0.9 * step(0.9, gr) * (gr - 0.88) * 7.0;
  } else if (uGrainMode < 1.5) {
    vec2 gq = floor(gl_FragCoord.xy / (gs * 2.6));
    float g1 = h21(gq + uSeed);
    col += uGrain * 0.9 * step(0.93, g1) * (g1 - 0.9) * 8.0;
  } else if (uGrainMode < 2.5) {
    col += uGrain * 0.35 * (gr - 0.5) * (0.5 + gr2);
  } else {
    col += uGrain * 0.3 * (gr - 0.5);
  }

  col = clamp(col, 0.0, 1.0);
  gl_FragColor = vec4(col * mask, mask);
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
    if (!gl.isContextLost()) console.warn("LiquidGlassOrb: shader não compilou", gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOut4 = (x: number) => 1 - Math.pow(1 - clamp01(x), 4);

/** Fase 0..1 de uma volta da lente: desacelera (power3.out) e volta a acelerar antes de fechar. */
function lensPhase(u: number) {
  const N = 48;
  const vel = (x: number) => 0.18 + 2.9 * Math.pow(1 - Math.min(x / 0.78, 1), 3) + 1.1 * Math.pow(clamp01((x - 0.78) / 0.22), 2);
  let total = 0;
  let acc = 0;
  for (let i = 0; i < N; i++) {
    const x = (i + 0.5) / N;
    total += vel(x);
    if (x < u) acc += vel(x);
  }
  return acc / total;
}

export function LiquidGlassOrb({
  preset = "monochrome",
  state = "idle",
  audioLevel = 0.55,
  getAudioLevel,
  animateEntrance = true,
  thinkingAnimation = "ripples",
  searchingAnimation = "lens",
  preserveWhites = true,
  intensity = 1,
  speed = 1.5,
  flowType = "drift",
  distortion = 0.8,
  animateDistortion = true,
  clusterCount,
  clusterIntensity = 3,
  clusterSize = 22.5,
  scale = 0.23,
  spotSize = 1.15,
  rotation = 0,
  seed = 145,
  startTime = 18,
  paused = false,
  size = 250,
  softness = 0.31,
  relief = 2.94,
  refraction = 0.65,
  roughness = 0,
  reflection = 1.3,
  caustics = 0,
  dispersion = 1,
  grain = 0.3,
  grainMode = "fine",
  grainSize = 1,
  colorDistribution = 0,
  baseColor,
  colorA,
  colorB,
  colorC,
  maxDpr = 2,
  className,
  style,
  "aria-label": ariaLabel,
  ref,
}: LiquidGlassOrbProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const pal = PRESETS[preset] ?? PRESETS.monochrome;
  const resolved = {
    base: baseColor ?? pal.base,
    a: colorA ?? pal.a,
    b: colorB ?? pal.b,
    c: colorC ?? pal.c,
    clusters: clusterCount ?? pal.clusters,
  };

  const props = useRef({
    state, audioLevel, getAudioLevel, thinkingAnimation, searchingAnimation, preserveWhites, intensity, speed, flowType,
    distortion, animateDistortion, clusterIntensity, clusterSize, scale, spotSize, rotation, seed, startTime, paused,
    softness, relief, refraction, roughness, reflection, caustics, dispersion, grain, grainMode, grainSize,
    colorDistribution, animateEntrance, ...resolved,
  });
  const maxDprRef = useRef(maxDpr);
  const live = useRef({ level: 0, external: false });
  const clock = useRef({ t: 0, td: 0, last: 0, entrance: 0, started: false, voiceT: 0, lens: 0, w: { idle: 1, calm: 0, mic: 0, search: 0, check: 0, cross: 0, think: 0 }, vl: 0, lx: 0, ly: 0, ls: 1 });
  const api = useRef({ wake: () => {}, restart: () => {} });

  useImperativeHandle(
    ref,
    () => ({
      setAudioLevel: (l: number) => {
        live.current.level = clamp01(l);
        live.current.external = true;
        api.current.wake();
      },
      reset: () => api.current.restart(),
    }),
    [],
  );

  useEffect(() => {
    props.current = {
      state, audioLevel, getAudioLevel, thinkingAnimation, searchingAnimation, preserveWhites, intensity, speed, flowType,
      distortion, animateDistortion, clusterIntensity, clusterSize, scale, spotSize, rotation, seed, startTime, paused,
      softness, relief, refraction, roughness, reflection, caustics, dispersion, grain, grainMode, grainSize,
      colorDistribution, animateEntrance, ...resolved,
    };
    maxDprRef.current = maxDpr;
    api.current.wake();
  });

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

    const U = new Map<string, WebGLUniformLocation | null>();
    const u = (n: string) => {
      if (!U.has(n)) U.set(n, gl.getUniformLocation(prog, n));
      return U.get(n) ?? null;
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dpr = 1;
    let raf = 0;
    let visible = true;
    let disposed = false;
    let ready = false;
    let cssW = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, maxDprRef.current);
      const r = wrap.getBoundingClientRect();
      // O getBoundingClientRect inclui a escala da entrada; offsetWidth não.
      cssW = wrap.offsetWidth || r.width;
      const px = Math.max(1, Math.round(cssW * dpr));
      canvas.width = px;
      canvas.height = px;
      gl.viewport(0, 0, px, px);
    };

    const draw = () => {
      const p = props.current;
      const c = clock.current;
      const w = c.w;
      const set1 = (n: string, v: number) => gl.uniform1f(u(n), v);
      const set3 = (n: string, v: [number, number, number]) => gl.uniform3f(u(n), v[0], v[1], v[2]);
      gl.uniform2f(u("uRes"), canvas.width, canvas.height);
      set1("uPx", canvas.width / 2);
      set1("uDpr", dpr);
      set1("uT", c.t);
      set1("uTd", c.td);
      set1("uSeed", p.seed);
      set1("uScale", p.scale);
      set1("uSpot", p.spotSize);
      set1("uRot", p.rotation);
      set1("uDist", p.distortion);
      set1("uClCount", p.clusters);
      set1("uClInt", p.clusterIntensity);
      set1("uClSize", p.clusterSize);
      set1("uSoft", p.softness);
      set1("uRelief", p.relief);
      set1("uRefr", p.refraction);
      set1("uRough", p.roughness);
      set1("uRefl", p.reflection);
      set1("uCaus", p.caustics);
      set1("uDisp", p.dispersion);
      set1("uGrain", p.grain);
      set1("uGrainSize", p.grainSize);
      set1("uGrainMode", ["fine", "coarse", "rough", "mono"].indexOf(p.grainMode));
      set1("uColDist", p.colorDistribution);
      set1("uPreserve", p.preserveWhites ? 1 : 0);
      set1("uFlow", ["drift", "vortex", "waves"].indexOf(p.flowType));
      set3("uBase", hexToRgb(p.base));
      set3("uA", hexToRgb(p.a));
      set3("uB", hexToRgb(p.b));
      set3("uC", hexToRgb(p.c));
      set1("uIdle", w.idle);
      set1("uCalm", w.calm);
      gl.uniform4f(u("uIcon"), w.mic, w.search, w.check, w.cross);
      set1("uThink", w.think);
      set1("uThinkMode", ["spiral", "ripples", "folds"].indexOf(p.thinkingAnimation));
      gl.uniform3f(u("uLens"), c.lx, c.ly, c.ls);
      set1("uVoice", c.vl);
      set1("uVoiceT", c.voiceT);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const applyCss = () => {
      const c = clock.current;
      const p = props.current;
      const ent = p.animateEntrance && !reduced.matches ? easeOut4(c.entrance / 1.2) : 1;
      const es = p.animateEntrance && !reduced.matches ? 0.08 + 0.92 * ent : 1;
      const vs = 1 + 0.045 * c.vl * p.intensity * (p.state === "speaking" ? 1 : p.state === "listening" ? 0.7 : 0);
      wrap.style.opacity = p.animateEntrance && !reduced.matches ? String(clamp01(c.entrance / 0.35)) : "1";
      wrap.style.transform = `scale(${(es * vs).toFixed(4)})`;
    };

    const lensPos = (t: number, mode: string): [number, number, number] => {
      if (mode === "small-lens") {
        const a = t * 0.9 + 0.5 * Math.sin(t * 0.5);
        const x = 0.26 * Math.cos(a) * Math.cos(Math.PI / 4) - 0.1 * Math.sin(a) * Math.sin(Math.PI / 4);
        const y = 0.26 * Math.cos(a) * Math.sin(Math.PI / 4) + 0.1 * Math.sin(a) * Math.cos(Math.PI / 4);
        return [x * 0.6, y * 0.6, 0.72];
      }
      const lap = 2.6;
      const ph = t / lap;
      const n = Math.floor(ph);
      const a = (n + lensPhase(ph - n)) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const A = 0.1;
      const B = 0.035;
      const x = A * ca * Math.SQRT1_2 - B * sa * Math.SQRT1_2;
      const y = A * ca * Math.SQRT1_2 + B * sa * Math.SQRT1_2;
      return [x, y, 1];
    };

    const step = (now: number) => {
      raf = 0;
      const c = clock.current;
      const p = props.current;
      const dt = Math.min((now - c.last) / 1000, 0.1);
      c.last = now;

      const frozen = p.paused || reduced.matches;
      const level =
        p.getAudioLevel && visible
          ? clamp01(p.getAudioLevel())
          : live.current.external
            ? live.current.level
            : p.audioLevel;

      // pesos por estado, com suavização
      const s = p.state;
      const target = {
        idle: s === "idle" || s === "speaking" ? 1 : 0,
        calm: s === "idle" || s === "speaking" ? 0 : 1,
        mic: s === "listening" ? 1 : 0,
        search: s === "searching" ? 1 : 0,
        check: s === "success" ? 1 : 0,
        cross: s === "error" ? 1 : 0,
        think: s === "thinking" ? 1 : 0,
      };
      const k = 1 - Math.exp(-dt * 7);
      let settled = true;
      for (const key of Object.keys(target) as (keyof typeof target)[]) {
        const d = target[key] - c.w[key];
        if (Math.abs(d) > 0.002) settled = false;
        c.w[key] += d * (frozen ? 1 : k);
        if (Math.abs(target[key] - c.w[key]) <= 0.002) c.w[key] = target[key];
      }

      // voz: envelope suavizado; no estado speaking, modulado por sílabas simuladas quando o nível é só o prop
      const talking = s === "speaking" || s === "listening";
      let envv = 0;
      if (talking) {
        const syll = live.current.external || p.getAudioLevel ? 1 : 0.55 + 0.45 * Math.sin(c.voiceT * 5.3) * Math.sin(c.voiceT * 2.1 + 1);
        envv = level * syll;
      }
      c.vl += (envv - c.vl) * (1 - Math.exp(-dt * 14));

      if (!frozen) {
        const boost = s === "speaking" ? 1 + c.vl * 0.5 * p.intensity : 1;
        c.t += dt * p.speed * boost;
        if (p.animateDistortion) c.td += dt * p.speed * boost;
        c.voiceT += dt;
        if (p.animateEntrance && c.entrance < 1.2) c.entrance += dt;
      } else if (c.entrance < 1.2) {
        c.entrance = 1.2;
      }

      // lente de busca
      const lp = lensPos(c.t / Math.max(p.speed, 0.0001), p.searchingAnimation);
      c.lx = lp[0];
      c.ly = lp[1];
      c.ls = lp[2];

      applyCss();
      if (ready) draw();

      const animating =
        !frozen && (p.speed > 0 || c.entrance < 1.2 || !settled || c.vl > 0.002 || p.state === "searching" || p.state === "thinking");
      if (animating && visible) raf = requestAnimationFrame(step);
      else if (!settled && visible) raf = requestAnimationFrame(step);
    };

    const wake = () => {
      if (disposed || raf) return;
      clock.current.last = performance.now();
      raf = requestAnimationFrame(step);
    };
    api.current.wake = wake;
    api.current.restart = () => {
      const c = clock.current;
      c.t = props.current.startTime;
      c.td = props.current.startTime;
      c.entrance = 0;
      wake();
    };

    const ro = new ResizeObserver(() => {
      resize();
      wake();
    });
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    clock.current.t = props.current.startTime;
    clock.current.td = props.current.startTime;
    clock.current.entrance = 0;
    const w0 = clock.current.w;
    const s0 = props.current.state;
    w0.idle = s0 === "idle" || s0 === "speaking" ? 1 : 0;
    w0.calm = 1 - w0.idle;
    w0.mic = s0 === "listening" ? 1 : 0;
    w0.search = s0 === "searching" ? 1 : 0;
    w0.check = s0 === "success" ? 1 : 0;
    w0.cross = s0 === "error" ? 1 : 0;
    w0.think = s0 === "thinking" ? 1 : 0;
    ro.observe(wrap);
    io.observe(wrap);
    reduced.addEventListener("change", wake);
    resize();
    ready = true;
    wake();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      reduced.removeEventListener("change", wake);
      api.current = { wake: () => {}, restart: () => {} };
      // Sem loseContext(): o StrictMode remonta e reaproveitaria um contexto perdido.
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      role="img"
      aria-label={ariaLabel ?? `Assistente de IA: ${LABELS[state]}`}
      data-state={state}
      className={className}
      style={{
        width: `min(100%, ${size}px)`,
        aspectRatio: "1 / 1",
        borderRadius: "50%",
        overflow: "hidden",
        position: "relative",
        opacity: animateEntrance ? 0 : 1,
        transform: animateEntrance ? "scale(0.08)" : undefined,
        willChange: "transform",
        ...style,
      }}
    >
      <canvas ref={canvasRef} aria-hidden style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
    </div>
  );
}
