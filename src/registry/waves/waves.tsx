"use client";

import { useEffect, useRef, type CSSProperties } from "react";

export type WavesProps = {
  /** Cor das linhas. */
  lineColor?: string;
  /** Cor que as linhas assumem onde o ponteiro ou um clique as empurra. Padrão: a cor das linhas. */
  accentColor?: string;
  /** Fundo atrás das linhas. */
  backgroundColor?: string;
  /** Linhas contínuas ou traços que correm ao longo delas. */
  lineStyle?: "solid" | "dashed";
  /** Espaço entre as linhas, em px. */
  spacing?: number;
  /** Largura das linhas, em px. */
  lineWidth?: number;
  /** Gira as linhas, em graus. 90 as deixa deitadas. */
  rotation?: number;
  /** Quanto as linhas balançam, em px. */
  amplitude?: number;
  /** Tamanho do padrão de ondas. Valores maiores fazem ondas mais largas e calmas. */
  scale?: number;
  /** Quanto as ondas torcem as linhas, reunindo-as em dobras. */
  twist?: number;
  /** Velocidade com que as ondas fluem. 0 as mantém paradas. */
  speed?: number;
  /** Escolhe um padrão de onda diferente. */
  variation?: number;
  /** O ponteiro arrasta as linhas junto. */
  mouseInteraction?: boolean;
  /** Raio ao redor do ponteiro que arrasta as linhas, em px. */
  mouseRadius?: number;
  /** Força do arrasto do ponteiro. */
  mouseStrength?: number;
  /** Quanto as linhas ultrapassam e balançam ao se acomodar, de 0 a 1. */
  bounce?: number;
  /** Tempo aproximado, em segundos, para as linhas voltarem ao lugar. */
  returnDuration?: number;
  /** Clicar afasta as linhas numa ondulação suave. */
  clickRipple?: boolean;
  /** Abre as linhas a partir do centro e faz as ondas crescerem na montagem. */
  intro?: boolean;
  /** Esmaece as bordas, de 0 a 1. */
  fade?: number;
  /** Opacidade do efeito inteiro. */
  opacity?: number;
  /** Desenha as linhas como tinta, para fundos claros. Desligado, as linhas somam luz. */
  lightMode?: boolean;
  /** Congela as ondas. */
  paused?: boolean;
  /** Densidade máxima de pixels. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

const SEG = 8; // distância vertical entre os nós de cada linha, em px
const LINE_ALPHA = 0.62;
const REVEAL_TIME = 0.42; // s: o centro abre até as bordas
const REVEAL_SOFT = 150; // px de borda suave na abertura
const GROW_START = 0.55; // s: as ondas começam a crescer
const GROW_TIME = 1.15; // s: duração do crescimento
const DRAG_GAIN = 8;
const MIN_GAP = 0.5; // px: distância mínima entre linhas vizinhas // velocidade (px/s) por px de movimento do ponteiro
const RIPPLE_SPEED = 430; // px/s de empurrão no clique
const DRIFT_X = 2.5; // px/s: o padrão desliza devagar
const DRIFT_Y = 1;
const DRIFT_T0 = 4; // s: a grade foi amostrada com o padrão 4 s depois da montagem

// Campo de deslocamento das linhas: grade 36 x 21 (passo de 25 px, de x = -60 e y = 0), valores de -99 a 99.
// É um campo suave com platôs; é amostrado com interpolação cúbica e espelhado fora da grade.
const FIELD_X0 = -60;
const FIELD_STEP = 25;
const FIELD_NX = 36;
const FIELD_NY = 21;
const FIELD = Float32Array.from(
  "99,97,94,92,94,98,98,89,66,31,-10,-48,-75,-91,-97,-99,-98,-96,-93,-88,-83,-80,-79,-83,-91,-98,-92,-56,1,51,84,98,86,91,91,91,97,95,89,86,88,94,99,93,70,34,-8,-46,-73,-89,-96,-98,-99,-99,-97,-95,-91,-86,-83,-82,-87,-94,-99,-86,-25,75,72,78,83,85,85,85,94,89,78,72,75,85,96,97,79,44,1,-38,-66,-83,-91,-95,-96,-98,-99,-99,-97,-93,-88,-85,-84,-88,-95,-99,-82,-38,15,60,82,79,79,79,85,77,60,50,53,66,85,98,91,61,18,-23,-53,-72,-81,-86,-89,-91,-94,-97,-99,-98,-94,-89,-85,-85,-89,-97,-97,-77,-30,23,65,68,67,67,74,55,32,20,22,36,61,88,98,81,42,1,-32,-54,-65,-70,-73,-76,-82,-89,-95,-98,-98,-95,-89,-85,-86,-91,-98,-95,-67,-17,35,45,46,46,20,19,-3,-15,-14,-1,25,60,91,97,70,31,-4,-27,-40,-46,-48,-52,-60,-71,-83,-93,-98,-98,-94,-88,-86,-88,-95,-99,-87,-49,4,34,33,33,-26,-28,-37,-49,-49,-38,-15,21,63,95,93,65,33,7,-6,-12,-14,-18,-28,-43,-62,-79,-92,-98,-98,-93,-89,-88,-93,-99,-94,-69,-21,12,12,12,-58,-59,-63,-76,-76,-68,-51,-21,21,67,95,93,71,48,35,30,29,25,13,-6,-31,-57,-79,-94,-99,-97,-93,-91,-94,-98,-97,-78,-36,-2,0,0,-73,-73,-75,-93,-93,-89,-78,-57,-23,22,68,95,97,86,76,72,72,69,58,37,7,-27,-59,-83,-95,-99,-97,-95,-96,-98,-97,-81,-44,9,8,8,-75,-75,-76,-99,-99,-98,-94,-83,-59,-22,23,65,90,98,98,98,98,97,92,78,49,10,-31,-64,-86,-97,-99,-98,-98,-99,-96,-81,-45,5,6,6,-74,-75,-75,-93,-93,-96,-99,-96,-83,-57,-19,21,55,76,86,88,89,91,96,98,84,49,3,-40,-72,-90,-97,-99,-99,-99,-94,-79,-44,6,6,6,-65,-66,-71,-76,-76,-82,-92,-99,-96,-80,-52,-17,16,40,52,56,57,61,72,89,98,82,39,-10,-52,-79,-92,-97,-98,-97,-92,-76,-41,7,8,8,-44,-44,-45,-51,-51,-60,-76,-91,-99,-93,-74,-45,-16,7,20,24,25,29,42,65,90,98,71,21,-27,-63,-83,-92,-95,-94,-87,-69,-35,8,6,6,-21,-19,-25,-25,-25,-36,-57,-79,-95,-98,-86,-63,-37,-16,-4,1,1,5,18,41,72,96,91,52,1,-41,-68,-82,-87,-85,-77,-57,-22,6,6,6,-14,-14,-14,-4,-4,-17,-40,-67,-89,-99,-92,-73,-49,-30,-18,-14,-14,-10,2,24,56,86,98,77,31,-14,-46,-65,-72,-70,-60,-37,-1,26,26,26,-12,-12,-7,6,5,-7,-30,-59,-85,-98,-94,-76,-53,-34,-23,-19,-18,-15,-4,16,45,76,96,92,60,18,-16,-38,-47,-45,-32,-8,30,41,43,43,-13,-13,-9,3,3,-9,-32,-61,-86,-99,-92,-72,-49,-29,-18,-14,-14,-11,-2,16,41,68,91,99,83,51,20,-1,-11,-8,7,33,67,69,68,68,-16,-15,-18,-11,-11,-23,-45,-71,-93,-98,-85,-60,-35,-15,-5,-1,-1,1,9,24,43,65,85,98,96,81,60,44,37,42,58,80,93,88,86,86,-34,-35,-42,-38,-38,-49,-68,-88,-98,-90,-66,-36,-11,7,17,20,20,22,27,37,50,66,81,92,98,98,92,87,86,91,97,97,81,70,68,68,-59,-59,-64,-74,-74,-82,-93,-99,-89,-64,-33,-3,19,34,42,45,45,46,49,54,62,70,78,86,91,95,96,96,93,86,70,49,25,0,-4,-4,-70,-71,-75,-84,-98,-99,-95,-82,-56,-26,4,29,47,58,64,66,66,67,68,70,72,75,78,80,80,79,74,65,52,34,15,-5,-24,-40,-53,-53".split(",").map((v) => Number(v) / 99),
);
const FIELD_CX = 394.5;
const FIELD_CY = 250;

const mirror = (i: number, n: number) => {
  const period = 2 * (n - 1);
  let m = ((i % period) + period) % period;
  if (m > n - 1) m = period - m;
  return m;
};
const cubic = (p0: number, p1: number, p2: number, p3: number, t: number) =>
  p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));

function fieldAt(sx: number, sy: number) {
  const fx = (sx - FIELD_X0) / FIELD_STEP;
  const fy = sy / FIELD_STEP;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const tx = fx - ix;
  const ty = fy - iy;
  const col: number[] = [0, 0, 0, 0];
  for (let r = 0; r < 4; r++) {
    const row = mirror(iy + r - 1, FIELD_NY) * FIELD_NX;
    col[r] = cubic(
      FIELD[row + mirror(ix - 1, FIELD_NX)],
      FIELD[row + mirror(ix, FIELD_NX)],
      FIELD[row + mirror(ix + 1, FIELD_NX)],
      FIELD[row + mirror(ix + 2, FIELD_NX)],
      tx,
    );
  }
  const g = cubic(col[0], col[1], col[2], col[3], ty);
  return g > 1 ? 1 : g < -1 ? -1 : g;
}

const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

export function Waves({
  lineColor = "#ffffff",
  accentColor,
  backgroundColor = "transparent",
  lineStyle = "solid",
  spacing = 10,
  lineWidth = 1,
  rotation = 0,
  amplitude = 32,
  scale = 1,
  twist = 1,
  speed = 1,
  variation = 0,
  mouseInteraction = true,
  mouseRadius = 175,
  mouseStrength = 1,
  bounce = 0.5,
  returnDuration = 1.4,
  clickRipple = true,
  intro = true,
  fade = 0,
  opacity = 1,
  lightMode = false,
  paused = false,
  dpr: dprProp,
  className,
  style,
}: WavesProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Props vivem num ref: mexer num valor não recria a malha (só espaçamento, rotação e amplitude).
  const props = useRef({
    lineColor, accentColor, backgroundColor, lineStyle, lineWidth, scale, twist, speed, variation,
    mouseInteraction, mouseRadius, mouseStrength, bounce, returnDuration, clickRipple, opacity, lightMode, paused,
  });
  const kick = useRef<() => void>(() => {});

  useEffect(() => {
    props.current = {
      lineColor, accentColor, backgroundColor, lineStyle, lineWidth, scale, twist, speed, variation,
      mouseInteraction, mouseRadius, mouseStrength, bounce, returnDuration, clickRipple, opacity, lightMode, paused,
    };
    kick.current();
  });

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = reducedMq.matches;

    let dpr = 1;
    let w = 0;
    let h = 0;
    let U = 0; // extensão no eixo perpendicular às linhas
    let V = 0; // extensão ao longo das linhas
    let nLines = 0;
    let ny = 0;
    let restU = new Float32Array(0);
    let P = new Float32Array(0); // deslocamento por mola
    let Vel = new Float32Array(0);
    let XC = new Float32Array(0); // posição atual de cada nó (u)
    let XB = new Float32Array(0); // posição sem a mola (repouso + onda): é ela que pesa o empurrão
    let active = false;
    let raf = 0;
    let visible = true;
    let running = false;
    let last = 0;
    let t = 0; // tempo de onda (escalado pela velocidade)
    let tIntro = 0; // tempo real desde a montagem
    const rad = (rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const pointer = { u: 0, v: 0, on: false };

    const build = () => {
      dpr = Math.min(dprProp ?? window.devicePixelRatio ?? 1, 2);
      // tamanho de layout: o rect encolhe dentro de um ancestral com transform
      w = wrap.clientWidth;
      h = wrap.clientHeight;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      const rotated = Math.abs(Math.sin(rad)) > 1e-3;
      const diag = Math.hypot(w, h);
      U = rotated ? diag : w;
      V = rotated ? diag : h;
      const sp = Math.max(2, spacing);
      const base = Math.floor(U / sp) + 1;
      const margin = Math.ceil((amplitude * 2 + 160) / sp);
      nLines = Math.min(base + margin * 2, 2400);
      const mid = (nLines - 1) / 2;
      ny = Math.ceil(V / SEG) + 1;
      restU = new Float32Array(nLines);
      for (let k = 0; k < nLines; k++) restU[k] = (k - mid) * sp;
      P = new Float32Array(nLines * ny);
      Vel = new Float32Array(nLines * ny);
      XC = new Float32Array(nLines * ny);
      XB = new Float32Array(nLines * ny);
      active = false;
    };

    // Parâmetros de amostragem do campo (escala, variação e deriva no tempo).
    const samp = { s: 1, ca: 1, sa: 0, flip: 1, dx: 0, dy: 0, twist: 1 };
    const prepWave = () => {
      const p = props.current;
      samp.s = 1 / Math.max(0.1, p.scale);
      const ang = p.variation * 0.6;
      samp.ca = Math.cos(ang);
      samp.sa = Math.sin(ang);
      samp.flip = Math.floor(p.variation) % 2 ? -1 : 1;
      samp.dx = (t - DRIFT_T0) * DRIFT_X;
      samp.dy = (t - DRIFT_T0) * DRIFT_Y;
      samp.twist = Math.max(0, p.twist);
    };
    // Valor da onda (-1..1) no ponto (u, v) do espaço das linhas, centrado.
    const waveAt = (u: number, v: number) => {
      const a = u * samp.s * samp.flip;
      const b = v * samp.s;
      const sx = FIELD_CX + a * samp.ca - b * samp.sa + samp.dx;
      const sy = FIELD_CY + a * samp.sa + b * samp.ca + samp.dy;
      let g = fieldAt(sx, sy);
      if (samp.twist !== 1) {
        const n = Math.max(-1, Math.min(1, (Math.asin(g) / (Math.PI / 2)) * samp.twist));
        g = Math.sin(n * Math.PI * 0.5);
      }
      return g;
    };

    const ease = (dt: number) => {
      const p = props.current;
      const zeta = Math.min(1, Math.max(0.12, 1 - 0.75 * p.bounce));
      const om = 3.7 / (zeta * Math.max(0.2, p.returnDuration));
      const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
      const h2 = dt / steps;
      let energy = 0;
      for (let s = 0; s < steps; s++) {
        for (let i = 0; i < P.length; i++) {
          const a = -om * om * P[i] - 2 * zeta * om * Vel[i];
          Vel[i] += a * h2;
          P[i] += Vel[i] * h2;
        }
      }
      for (let i = 0; i < P.length; i += 3) energy = Math.max(energy, Math.abs(P[i]), Math.abs(Vel[i]) * 0.12);
      if (energy < 0.02) {
        P.fill(0);
        Vel.fill(0);
        active = false;
      }
    };

    const draw = () => {
      const p = props.current;
      const cw = canvas.width;
      const ch = canvas.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, cw, ch);
      if (p.backgroundColor && p.backgroundColor !== "transparent") {
        ctx.fillStyle = p.backgroundColor;
        ctx.fillRect(0, 0, cw, ch);
      }
      ctx.setTransform(dpr * cos, dpr * sin, -dpr * sin, dpr * cos, (dpr * w) / 2, (dpr * h) / 2);
      ctx.globalCompositeOperation = p.lightMode ? "source-over" : "lighter";
      ctx.lineWidth = Math.max(0.1, p.lineWidth);
      ctx.lineJoin = "round";
      ctx.lineCap = "butt";

      const introOn = intro && !reduced;
      const reveal = introOn ? Math.min(1, tIntro / REVEAL_TIME) * (U / 2 + REVEAL_SOFT) : Infinity;
      const grow = introOn ? smooth((tIntro - GROW_START) / GROW_TIME) : 1;
      const amp = amplitude * grow;
      const dashed = p.lineStyle === "dashed";
      if (dashed) {
        ctx.setLineDash([14 * Math.max(1, p.lineWidth), 10 * Math.max(1, p.lineWidth)]);
        ctx.lineDashOffset = -t * 36;
      } else {
        ctx.setLineDash([]);
      }
      const accent = p.accentColor && p.accentColor !== p.lineColor ? p.accentColor : null;
      const baseAlpha = p.opacity * LINE_ALPHA;
      const halfW = Math.hypot(w, h) / 2;

      for (let k = 0; k < nLines; k++) {
        const ru = restU[k];
        const edge = Math.abs(ru);
        const ra = introOn ? Math.min(1, Math.max(0, (reveal - edge) / REVEAL_SOFT)) : 1;
        if (ra <= 0) continue;
        const row = k * ny;
        // descarta linhas inteiramente fora da área visível
        const xa = XC[row + (ny >> 1)];
        if (Math.abs(xa) > halfW + amp * 2 + 260 && !active) continue;
        ctx.globalAlpha = baseAlpha * ra;
        ctx.strokeStyle = p.lineColor;
        ctx.beginPath();
        for (let j = 0; j < ny; j++) {
          const y = -V / 2 + (j * V) / (ny - 1);
          const x = XC[row + j];
          if (j === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        if (accent && active) {
          ctx.strokeStyle = accent;
          for (let j = 0; j < ny - 1; j++) {
            const infl = Math.min(1, Math.abs(P[row + j]) / 36);
            if (infl < 0.04) continue;
            const ya = -V / 2 + (j * V) / (ny - 1);
            const yb = -V / 2 + ((j + 1) * V) / (ny - 1);
            ctx.globalAlpha = baseAlpha * ra * Math.min(1, infl * 1.4);
            ctx.beginPath();
            ctx.moveTo(XC[row + j], ya);
            ctx.lineTo(XC[row + j + 1], yb);
            ctx.stroke();
          }
        }
      }
    };

    // atualiza XC (posição atual de cada nó) a partir da onda e da mola
    const layout = () => {
      const introOn = intro && !reduced;
      const grow = introOn ? smooth((tIntro - GROW_START) / GROW_TIME) : 1;
      const amp = amplitude * grow;
      prepWave();
      for (let k = 0; k < nLines; k++) {
        const ru = restU[k];
        const row = k * ny;
        for (let j = 0; j < ny; j++) {
          const v = -V / 2 + (j * V) / (ny - 1);
          const g = waveAt(ru, v);
          const xb = ru + amp * (0.625 + g);
          XB[row + j] = xb;
          XC[row + j] = xb + P[row + j];
        }
      }
      // As linhas não se cruzam: onde a mola as comprimiria demais, elas se empilham.
      if (active) {
        for (let k = 1; k < nLines; k++) {
          const row = k * ny;
          const prev = row - ny;
          for (let j = 0; j < ny; j++) {
            const min = XC[prev + j] + MIN_GAP;
            if (XC[row + j] < min) XC[row + j] = min;
          }
        }
      }
    };

    const impulseDrag = (du: number) => {
      const p = props.current;
      const R = Math.max(10, p.mouseRadius);
      const R2 = R * R;
      const amount = Math.max(-70, Math.min(70, du)) * DRAG_GAIN * p.mouseStrength;
      for (let k = 0; k < nLines; k++) {
        const row = k * ny;
        for (let j = 0; j < ny; j++) {
          const dx = XB[row + j] - pointer.u;
          if (dx > R || dx < -R) continue;
          const dy = -V / 2 + (j * V) / (ny - 1) - pointer.v;
          const d2 = dx * dx + dy * dy;
          if (d2 >= R2) continue;
          const f = 1 - d2 / R2;
          Vel[row + j] += amount * f;
        }
      }
      active = true;
    };

    const impulseRipple = () => {
      const p = props.current;
      const R = Math.max(10, p.mouseRadius) * 0.95;
      const R2 = R * R;
      for (let k = 0; k < nLines; k++) {
        const row = k * ny;
        for (let j = 0; j < ny; j++) {
          const dx = XB[row + j] - pointer.u;
          if (dx > R || dx < -R) continue;
          const dy = -V / 2 + (j * V) / (ny - 1) - pointer.v;
          const d2 = dx * dx + dy * dy;
          if (d2 >= R2) continue;
          const f = 1 - d2 / R2;
          Vel[row + j] += Math.tanh(dx / 14) * f * f * RIPPLE_SPEED * p.mouseStrength;
        }
      }
      active = true;
    };

    // coordenadas do ponteiro no espaço das linhas (u, v), centrado
    const toLine = (clientX: number, clientY: number) => {
      const rect = wrap.getBoundingClientRect();
      // converte de tela para layout: o rect encolhe dentro de um ancestral com transform
      const sx = wrap.offsetWidth ? rect.width / wrap.offsetWidth : 1;
      const sy = wrap.offsetHeight ? rect.height / wrap.offsetHeight : 1;
      const hw = rect.width / sx / 2;
      const hh = rect.height / sy / 2;
      const px = (clientX - rect.left) / sx - hw;
      const py = (clientY - rect.top) / sy - hh;
      return {
        inside: px >= -hw && px <= hw && py >= -hh && py <= hh,
        u: px * cos + py * sin,
        v: -px * sin + py * cos,
      };
    };

    const onMove = (e: PointerEvent) => {
      const p = props.current;
      const q = toLine(e.clientX, e.clientY);
      if (!q.inside || reduced) {
        pointer.on = false;
        return;
      }
      if (p.mouseInteraction && pointer.on) {
        const du = q.u - pointer.u;
        if (du !== 0) {
          impulseDrag(du);
        }
      }
      pointer.u = q.u;
      pointer.v = q.v;
      pointer.on = true;
      kick.current();
    };
    const onDown = (e: PointerEvent) => {
      const p = props.current;
      const q = toLine(e.clientX, e.clientY);
      if (!q.inside || !p.clickRipple || reduced) return;
      pointer.u = q.u;
      pointer.v = q.v;
      impulseRipple();
      kick.current();
    };
    const onLeave = () => {
      pointer.on = false;
    };

    const frame = (now: number) => {
      raf = 0;
      const p = props.current;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (!reduced) {
        tIntro += dt;
        if (!p.paused) t += dt * p.speed;
        if (active) ease(dt);
      }
      layout();
      draw();
      const introDone = !intro || reduced || tIntro > REVEAL_TIME + GROW_START + GROW_TIME + 0.1;
      const needsLoop = !reduced && (!introDone || active || (!p.paused && p.speed !== 0));
      if (needsLoop && visible) raf = requestAnimationFrame(frame);
      else running = false;
    };

    const start = () => {
      if (running || !visible) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    kick.current = () => {
      if (!running && visible) {
        if (reduced) {
          layout();
          draw();
        } else start();
      }
    };

    build();
    if (reduced) tIntro = 99;
    layout();
    draw();
    start();

    const ro = new ResizeObserver(() => {
      build();
      layout();
      draw();
    });
    ro.observe(wrap);
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
      },
      { threshold: 0 },
    );
    io.observe(wrap);
    const onReduced = () => {
      reduced = reducedMq.matches;
      if (reduced) tIntro = 99;
      kick.current();
    };
    reducedMq.addEventListener("change", onReduced);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      running = false;
      ro.disconnect();
      io.disconnect();
      reducedMq.removeEventListener("change", onReduced);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", onLeave);
      kick.current = () => {};
    };
    // a malha é refeita só quando muda a geometria; o resto vem pelo ref de props
  }, [spacing, rotation, amplitude, intro, dprProp]);

  const f = Math.min(1, Math.max(0, fade));
  const fadeMask = f > 0 ? `${f * 32}%` : null;
  const mask = fadeMask
    ? `linear-gradient(to right, transparent, #000 ${fadeMask}, #000 calc(100% - ${fadeMask}), transparent), linear-gradient(to bottom, transparent, #000 ${fadeMask}, #000 calc(100% - ${fadeMask}), transparent)`
    : undefined;

  return (
    <div
      ref={wrapRef}
      className={className}
      aria-hidden
      style={{ overflow: "hidden", ...style }}
    >
      <canvas
        ref={canvasRef}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          maskImage: mask,
          WebkitMaskImage: mask,
          maskComposite: mask ? "intersect" : undefined,
          WebkitMaskComposite: mask ? "source-in" : undefined,
        }}
      />
    </div>
  );
}
