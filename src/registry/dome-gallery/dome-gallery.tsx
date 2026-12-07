// Adaptado de React Bits (https://reactbits.dev), licença MIT, Copyright (c) David Haz.
"use client";

import { useCallback, useEffect, useMemo, useRef, type CSSProperties, type HTMLAttributes } from "react";

export type DomeGalleryImage = string | { src: string; alt?: string };

export type DomeGalleryProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Imagens da cúpula: URLs ou `{ src, alt }`. Se faltarem, as que sobram se repetem. */
  images?: DomeGalleryImage[];
  /** Raio da cúpula como fração do lado de referência do palco. */
  fit?: number;
  /** Qual medida do palco serve de referência para o raio. */
  fitBasis?: "auto" | "min" | "max" | "width" | "height";
  /** Raio mínimo da cúpula, em px. */
  minRadius?: number;
  /** Raio máximo da cúpula, em px. */
  maxRadius?: number;
  /** Margem em volta da imagem aberta, como fração do menor lado do palco. */
  padFactor?: number;
  /** Cor do fundo e das bordas esfumadas. */
  overlayBlurColor?: string;
  /** Limite da inclinação vertical ao arrastar, em graus. */
  maxVerticalRotationDeg?: number;
  /** Pixels de arrasto por grau de rotação. Maior = giro mais lento. */
  dragSensitivity?: number;
  /** Duração da abertura e do fechamento da imagem, em ms. */
  enlargeTransitionMs?: number;
  /** Quantas colunas a cúpula tem (resolução da grade). */
  segments?: number;
  /** De 0 a 1: quanto o giro continua depois de soltar. */
  dragDampening?: number;
  /** Largura da imagem aberta (qualquer unidade CSS). */
  openedImageWidth?: string;
  /** Altura da imagem aberta (qualquer unidade CSS). */
  openedImageHeight?: string;
  /** Raio dos cantos de cada ladrilho. */
  imageBorderRadius?: string;
  /** Raio dos cantos da imagem aberta. */
  openedImageBorderRadius?: string;
  /** Imagens em tons de cinza. */
  grayscale?: boolean;
};

// fotos da galeria livre picsum.photos (licença Unsplash), sem rostos
const DEFAULT_IMAGES: DomeGalleryImage[] = [
  [164, "Canal com casas coloridas"],
  [188, "Telhados de uma cidade antiga"],
  [191, "Estrada de montanha entre nuvens"],
  [200, "Boi de pelo longo na praia"],
  [211, "Barco de velas atracado"],
  [216, "Trilha em um bosque"],
  [225, "Chá numa bancada de café"],
  [237, "Cachorro preto visto de cima"],
  [249, "Ponte iluminada ao anoitecer"],
  [292, "Temperos sobre uma tábua"],
  [301, "Alameda de folhas de outono"],
  [318, "Torre de ferro entre a multidão"],
  [360, "Flores alaranjadas"],
  [400, "Brotos verdes de perto"],
  [1015, "Fiorde azul entre rochas"],
  [1018, "Vale verde com estrada sinuosa"],
  [1039, "Cachoeira na floresta"],
  [1043, "Vale com paredões e pinheiros"],
  [1050, "Costa com mar turquesa"],
  [1067, "Centro de uma cidade ao pôr do sol"],
].map(([id, alt]) => ({ src: `https://picsum.photos/id/${id}/640/640`, alt: String(alt) }));

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);
const normalizeAngle = (d: number) => ((d % 360) + 360) % 360;
const wrapAngleSigned = (deg: number) => (((((deg + 180) % 360) + 360) % 360) - 180);

type Tile = { x: number; y: number; sizeX: number; sizeY: number; src: string; alt: string };

function buildItems(pool: DomeGalleryImage[], seg: number): Tile[] {
  const xCols = Array.from({ length: seg }, (_, i) => -37 + i * 2);
  const evenYs = [-4, -2, 0, 2, 4];
  const oddYs = [-3, -1, 1, 3, 5];
  const coords = xCols.flatMap((x, c) => (c % 2 === 0 ? evenYs : oddYs).map((y) => ({ x, y, sizeX: 2, sizeY: 2 })));
  if (pool.length === 0) return coords.map((c) => ({ ...c, src: "", alt: "" }));
  const norm = pool.map((im) => (typeof im === "string" ? { src: im, alt: "" } : { src: im.src || "", alt: im.alt || "" }));
  const used = coords.map((_, i) => norm[i % norm.length]);
  // evita a mesma imagem em dois ladrilhos seguidos
  for (let i = 1; i < used.length; i++) {
    if (used[i].src !== used[i - 1].src) continue;
    for (let j = i + 1; j < used.length; j++) {
      if (used[j].src !== used[i].src) {
        [used[i], used[j]] = [used[j], used[i]];
        break;
      }
    }
  }
  return coords.map((c, i) => ({ ...c, ...used[i] }));
}

function tileRotation(offsetX: number, offsetY: number, sizeX: number, sizeY: number, segments: number) {
  const unit = 360 / segments / 2;
  return { rotateX: unit * (offsetY - (sizeY - 1) / 2), rotateY: unit * (offsetX + (sizeX - 1) / 2) };
}

const num = (el: HTMLElement, name: string, fallback: number) => {
  const n = parseFloat(el.dataset[name] ?? "");
  return Number.isFinite(n) ? n : fallback;
};

const CSS = `
.reluz-dg{position:relative;width:100%;height:100%;--radius:520px;--viewer-pad:72px;--circ:calc(var(--radius)*3.14);--rot-y:calc((360deg/var(--segments-x))/2);--rot-x:calc((360deg/var(--segments-y))/2);--item-width:calc(var(--circ)/var(--segments-x));--item-height:calc(var(--circ)/var(--segments-y))}
.reluz-dg *{box-sizing:border-box}
.reluz-dg .dg-sphere,.reluz-dg .dg-item,.reluz-dg .dg-tile{transform-style:preserve-3d}
.reluz-dg .dg-main{position:absolute;inset:0;display:grid;place-items:center;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;background:var(--overlay-blur-color)}
.reluz-dg .dg-stage{width:100%;height:100%;display:grid;place-items:center;perspective:calc(var(--radius)*2);perspective-origin:50% 50%;contain:layout paint size}
.reluz-dg .dg-sphere{transform:translateZ(calc(var(--radius)*-1));will-change:transform}
.reluz-dg .dg-veil,.reluz-dg .dg-veil-blur{position:absolute;inset:0;margin:auto;z-index:3;pointer-events:none}
.reluz-dg .dg-veil{background-image:radial-gradient(rgba(235,235,235,0) 65%,var(--overlay-blur-color) 100%)}
.reluz-dg .dg-veil-blur{-webkit-mask-image:radial-gradient(rgba(235,235,235,0) 70%,var(--overlay-blur-color) 90%);mask-image:radial-gradient(rgba(235,235,235,0) 70%,var(--overlay-blur-color) 90%);backdrop-filter:blur(3px)}
.reluz-dg .dg-item{width:calc(var(--item-width)*var(--item-size-x));height:calc(var(--item-height)*var(--item-size-y));position:absolute;top:-999px;bottom:-999px;left:-999px;right:-999px;margin:auto;transform-origin:50% 50%;backface-visibility:hidden;transition:transform 300ms;transform:rotateY(calc(var(--rot-y)*(var(--offset-x) + ((var(--item-size-x) - 1)/2)) + var(--rot-y-delta,0deg))) rotateX(calc(var(--rot-x)*(var(--offset-y) - ((var(--item-size-y) - 1)/2)) + var(--rot-x-delta,0deg))) translateZ(var(--radius))}
.reluz-dg .dg-tile{position:absolute;display:block;inset:10px;border-radius:var(--tile-radius,12px);background:var(--overlay-blur-color);overflow:hidden;backface-visibility:hidden;transition:transform 300ms;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;pointer-events:auto;transform:translateZ(0)}
.reluz-dg .dg-tile:focus{outline:none}
.reluz-dg .dg-tile:focus-visible{outline:2px solid #fff;outline-offset:-4px}
.reluz-dg .dg-tile img{width:100%;height:100%;object-fit:cover;pointer-events:none;backface-visibility:hidden;filter:var(--image-filter,none)}
.reluz-dg .dg-viewer{position:absolute;inset:0;z-index:20;pointer-events:none;display:flex;align-items:center;justify-content:center;padding:var(--viewer-pad)}
.reluz-dg .dg-frame{height:100%;aspect-ratio:1;border-radius:var(--enlarge-radius,32px);display:flex}
@media (max-aspect-ratio:1/1){.reluz-dg .dg-frame{height:auto;width:100%}}
.reluz-dg .dg-scrim{position:absolute;inset:0;z-index:10;background:rgba(0,0,0,.4);pointer-events:none;opacity:0;transition:opacity 500ms ease;backdrop-filter:blur(3px)}
.reluz-dg[data-enlarging='true'] .dg-scrim{opacity:1;pointer-events:all}
.reluz-dg .dg-enlarge{position:absolute;z-index:30;border-radius:var(--enlarge-radius,32px);overflow:hidden;transform-origin:top left;box-shadow:0 10px 30px rgba(0,0,0,.35)}
.reluz-dg .dg-enlarge img{width:100%;height:100%;object-fit:cover;filter:var(--image-filter,none)}
.reluz-dg .dg-closing img{filter:var(--image-filter,none)}
.reluz-dg .dg-edge{position:absolute;left:0;right:0;height:120px;z-index:5;pointer-events:none;background:linear-gradient(to bottom,transparent,var(--overlay-blur-color))}
.reluz-dg .dg-edge-top{top:0;transform:rotate(180deg)}
.reluz-dg .dg-edge-bottom{bottom:0}
@media (prefers-reduced-motion:reduce){.reluz-dg .dg-item,.reluz-dg .dg-tile,.reluz-dg .dg-scrim{transition:none}}
`;

export function DomeGallery({
  images = DEFAULT_IMAGES,
  fit = 0.5,
  fitBasis = "auto",
  minRadius = 600,
  maxRadius = Infinity,
  padFactor = 0.25,
  overlayBlurColor = "#120f17",
  maxVerticalRotationDeg = 5,
  dragSensitivity = 20,
  enlargeTransitionMs = 300,
  segments = 35,
  dragDampening = 2,
  openedImageWidth = "400px",
  openedImageHeight = "400px",
  imageBorderRadius = "30px",
  openedImageBorderRadius = "30px",
  grayscale = true,
  className,
  style,
  ...rest
}: DomeGalleryProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const sphereRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const focusedElRef = useRef<HTMLElement | null>(null);
  const originalTileRef = useRef<{ left: number; top: number; width: number; height: number } | null>(null);

  const rotationRef = useRef({ x: 0, y: 0 });
  const startRotRef = useRef({ x: 0, y: 0 });
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastMoveRef = useRef<{ x: number; y: number; t: number; vx: number; vy: number } | null>(null);
  const draggingRef = useRef(false);
  const movedRef = useRef(false);
  const inertiaRAF = useRef<number | null>(null);
  const openingRef = useRef(false);
  const openStartedAtRef = useRef(0);
  const lastDragEndAt = useRef(0);

  const items = useMemo(() => buildItems(images, segments), [images, segments]);

  // sem movimento quando o sistema pede menos animação
  const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const enlargeMs = () => (reduced() ? 0 : enlargeTransitionMs);

  const applyTransform = (xDeg: number, yDeg: number) => {
    const el = sphereRef.current;
    if (el) el.style.transform = `translateZ(calc(var(--radius) * -1)) rotateX(${xDeg}deg) rotateY(${yDeg}deg)`;
  };

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0].contentRect;
      const w = Math.max(1, cr.width);
      const h = Math.max(1, cr.height);
      const minDim = Math.min(w, h);
      const aspect = w / h;
      let basis: number;
      switch (fitBasis) {
        case "min": basis = minDim; break;
        case "max": basis = Math.max(w, h); break;
        case "width": basis = w; break;
        case "height": basis = h; break;
        default: basis = aspect >= 1.3 ? w : minDim;
      }
      const radius = clamp(Math.min(basis * fit, h * 1.35), minRadius, maxRadius);
      root.style.setProperty("--radius", `${Math.round(radius)}px`);
      root.style.setProperty("--viewer-pad", `${Math.max(8, Math.round(minDim * padFactor))}px`);
      applyTransform(rotationRef.current.x, rotationRef.current.y);

      const overlay = viewerRef.current?.querySelector<HTMLElement>(".dg-enlarge");
      if (overlay && frameRef.current && mainRef.current) {
        const frameR = frameRef.current.getBoundingClientRect();
        const mainR = mainRef.current.getBoundingClientRect();
        // escala do ancestral com transform: os rects vêm encolhidos, left/top/width/height são de layout
        const ls = mainRef.current.offsetWidth ? mainR.width / mainRef.current.offsetWidth : 1;
        if (openedImageWidth && openedImageHeight) {
          const tmp = document.createElement("div");
          tmp.style.cssText = `position:absolute;width:${openedImageWidth};height:${openedImageHeight};visibility:hidden;`;
          document.body.appendChild(tmp);
          const tr = tmp.getBoundingClientRect();
          document.body.removeChild(tmp);
          overlay.style.left = `${(frameR.left - mainR.left) / ls + (frameR.width / ls - tr.width) / 2}px`;
          overlay.style.top = `${(frameR.top - mainR.top) / ls + (frameR.height / ls - tr.height) / 2}px`;
        } else {
          overlay.style.left = `${(frameR.left - mainR.left) / ls}px`;
          overlay.style.top = `${(frameR.top - mainR.top) / ls}px`;
          overlay.style.width = `${frameR.width / ls}px`;
          overlay.style.height = `${frameR.height / ls}px`;
        }
      }
    });
    ro.observe(root);
    return () => ro.disconnect();
  }, [fit, fitBasis, minRadius, maxRadius, padFactor, openedImageWidth, openedImageHeight]);

  useEffect(() => {
    applyTransform(rotationRef.current.x, rotationRef.current.y);
  }, []);

  const stopInertia = useCallback(() => {
    if (inertiaRAF.current) {
      cancelAnimationFrame(inertiaRAF.current);
      inertiaRAF.current = null;
    }
  }, []);

  const startInertia = useCallback(
    (vx: number, vy: number) => {
      if (reduced()) return;
      const MAX_V = 1.4;
      let vX = clamp(vx, -MAX_V, MAX_V) * 80;
      let vY = clamp(vy, -MAX_V, MAX_V) * 80;
      let frames = 0;
      const d = clamp(dragDampening ?? 0.6, 0, 1);
      const frictionMul = 0.94 + 0.055 * d;
      const stopThreshold = 0.015 - 0.01 * d;
      const maxFrames = Math.round(90 + 270 * d);
      const step = () => {
        vX *= frictionMul;
        vY *= frictionMul;
        if ((Math.abs(vX) < stopThreshold && Math.abs(vY) < stopThreshold) || ++frames > maxFrames) {
          inertiaRAF.current = null;
          return;
        }
        const nextX = clamp(rotationRef.current.x - vY / 200, -maxVerticalRotationDeg, maxVerticalRotationDeg);
        const nextY = wrapAngleSigned(rotationRef.current.y + vX / 200);
        rotationRef.current = { x: nextX, y: nextY };
        applyTransform(nextX, nextY);
        inertiaRAF.current = requestAnimationFrame(step);
      };
      stopInertia();
      inertiaRAF.current = requestAnimationFrame(step);
    },
    [dragDampening, maxVerticalRotationDeg, stopInertia],
  );

  // arrastar: ponteiros na janela enquanto o botão está pressionado
  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (focusedElRef.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    stopInertia();
    draggingRef.current = true;
    movedRef.current = false;
    startRotRef.current = { ...rotationRef.current };
    startPosRef.current = { x: e.clientX, y: e.clientY };
    lastMoveRef.current = { x: e.clientX, y: e.clientY, t: performance.now(), vx: 0, vy: 0 };
    const id = e.pointerId;

    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== id || focusedElRef.current || !startPosRef.current || !lastMoveRef.current) return;
      const dx = ev.clientX - startPosRef.current.x;
      const dy = ev.clientY - startPosRef.current.y;
      if (!movedRef.current && dx * dx + dy * dy > 16) movedRef.current = true;
      const nextX = clamp(startRotRef.current.x - dy / dragSensitivity, -maxVerticalRotationDeg, maxVerticalRotationDeg);
      const nextY = wrapAngleSigned(startRotRef.current.y + dx / dragSensitivity);
      if (rotationRef.current.x !== nextX || rotationRef.current.y !== nextY) {
        rotationRef.current = { x: nextX, y: nextY };
        applyTransform(nextX, nextY);
      }
      // velocidade do último trecho, em px/ms
      const now = performance.now();
      const last = lastMoveRef.current;
      const dt = now - last.t;
      if (dt > 0) lastMoveRef.current = { x: ev.clientX, y: ev.clientY, t: now, vx: (ev.clientX - last.x) / dt, vy: (ev.clientY - last.y) / dt };
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      if (!draggingRef.current) return;
      draggingRef.current = false;
      const last = lastMoveRef.current;
      let vx = last ? last.vx : 0;
      let vy = last ? last.vy : 0;
      if (Math.abs(vx) < 0.001 && Math.abs(vy) < 0.001 && startPosRef.current) {
        vx = clamp(((ev.clientX - startPosRef.current.x) / dragSensitivity) * 0.02, -1.2, 1.2);
        vy = clamp(((ev.clientY - startPosRef.current.y) / dragSensitivity) * 0.02, -1.2, 1.2);
      }
      if (Math.abs(vx) > 0.005 || Math.abs(vy) > 0.005) startInertia(vx, vy);
      if (movedRef.current) lastDragEndAt.current = performance.now();
      movedRef.current = false;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const closeViewer = useCallback(() => {
    if (performance.now() - openStartedAtRef.current < 250) return;
    const el = focusedElRef.current;
    const root = rootRef.current;
    if (!el || !root) return;
    const parent = el.parentElement as HTMLElement;
    const overlay = viewerRef.current?.querySelector<HTMLElement>(".dg-enlarge");
    if (!overlay) return;
    const ms = enlargeMs();
    const refDiv = parent.querySelector(".dg-tile-ref");
    const orig = originalTileRef.current;
    const reset = () => {
      parent.style.setProperty("--rot-y-delta", "0deg");
      parent.style.setProperty("--rot-x-delta", "0deg");
    };
    if (!orig) {
      overlay.remove();
      refDiv?.remove();
      reset();
      el.style.visibility = "";
      el.style.zIndex = "0";
      focusedElRef.current = null;
      root.removeAttribute("data-enlarging");
      openingRef.current = false;
      return;
    }
    const cur = overlay.getBoundingClientRect();
    const rr = root.getBoundingClientRect();
    const ls = root.offsetWidth ? rr.width / root.offsetWidth : 1; // escala de um ancestral com transform
    const anim = document.createElement("div");
    anim.className = "dg-closing";
    anim.style.cssText = `position:absolute;left:${(cur.left - rr.left) / ls}px;top:${(cur.top - rr.top) / ls}px;width:${cur.width / ls}px;height:${cur.height / ls}px;z-index:9999;border-radius:var(--enlarge-radius,32px);overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.35);transition:all ${ms}ms ease-out;pointer-events:none;margin:0;transform:none;`;
    const img = overlay.querySelector("img");
    if (img) {
      const c = img.cloneNode() as HTMLImageElement;
      c.style.cssText = "width:100%;height:100%;object-fit:cover;";
      anim.appendChild(c);
    }
    overlay.remove();
    root.appendChild(anim);
    void anim.getBoundingClientRect();
    requestAnimationFrame(() => {
      anim.style.left = `${(orig.left - rr.left) / ls}px`;
      anim.style.top = `${(orig.top - rr.top) / ls}px`;
      anim.style.width = `${orig.width / ls}px`;
      anim.style.height = `${orig.height / ls}px`;
      anim.style.opacity = "0";
    });
    const cleanup = () => {
      anim.remove();
      originalTileRef.current = null;
      refDiv?.remove();
      parent.style.transition = "none";
      el.style.transition = "none";
      reset();
      requestAnimationFrame(() => {
        el.style.visibility = "";
        el.style.opacity = "0";
        el.style.zIndex = "0";
        focusedElRef.current = null;
        root.removeAttribute("data-enlarging");
        requestAnimationFrame(() => {
          parent.style.transition = "";
          el.style.transition = "opacity 300ms ease-out";
          requestAnimationFrame(() => {
            el.style.opacity = "1";
            setTimeout(() => {
              el.style.transition = "";
              el.style.opacity = "";
              openingRef.current = false;
            }, 300);
          });
        });
      });
    };
    if (ms === 0) cleanup();
    else anim.addEventListener("transitionend", cleanup, { once: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enlargeTransitionMs]);

  useEffect(() => {
    const scrim = scrimRef.current;
    if (!scrim) return;
    scrim.addEventListener("click", closeViewer);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeViewer();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      scrim.removeEventListener("click", closeViewer);
      window.removeEventListener("keydown", onKey);
    };
  }, [closeViewer]);

  const openItemFromElement = useCallback(
    (el: HTMLElement) => {
      if (openingRef.current) return;
      const root = rootRef.current;
      const main = mainRef.current;
      const frame = frameRef.current;
      const viewer = viewerRef.current;
      const parent = el.parentElement as HTMLElement | null;
      if (!root || !main || !frame || !viewer || !parent) return;
      openingRef.current = true;
      openStartedAtRef.current = performance.now();
      const ms = enlargeMs();
      focusedElRef.current = el;
      el.setAttribute("data-focused", "true");
      const pr = tileRotation(num(parent, "offsetX", 0), num(parent, "offsetY", 0), num(parent, "sizeX", 2), num(parent, "sizeY", 2), segments);
      const parentY = normalizeAngle(pr.rotateY);
      const globalY = normalizeAngle(rotationRef.current.y);
      let rotY = -(parentY + globalY) % 360;
      if (rotY < -180) rotY += 360;
      const rotX = -pr.rotateX - rotationRef.current.x;
      parent.style.setProperty("--rot-y-delta", `${rotY}deg`);
      parent.style.setProperty("--rot-x-delta", `${rotX}deg`);
      const refDiv = document.createElement("div");
      refDiv.className = "dg-tile dg-tile-ref";
      refDiv.style.opacity = "0";
      refDiv.style.transform = `rotateX(${-pr.rotateX}deg) rotateY(${-pr.rotateY}deg)`;
      parent.appendChild(refDiv);
      void refDiv.offsetHeight;

      const tileR = refDiv.getBoundingClientRect();
      const mainR = main.getBoundingClientRect();
      const frameR = frame.getBoundingClientRect();
      const ls = main.offsetWidth ? mainR.width / main.offsetWidth : 1; // escala de um ancestral com transform
      if (tileR.width <= 0 || tileR.height <= 0) {
        openingRef.current = false;
        focusedElRef.current = null;
        parent.removeChild(refDiv);
        return;
      }
      originalTileRef.current = { left: tileR.left, top: tileR.top, width: tileR.width, height: tileR.height };
      el.style.visibility = "hidden";
      el.style.zIndex = "0";
      const overlay = document.createElement("div");
      overlay.className = "dg-enlarge";
      overlay.style.position = "absolute";
      overlay.style.left = `${(frameR.left - mainR.left) / ls}px`;
      overlay.style.top = `${(frameR.top - mainR.top) / ls}px`;
      overlay.style.width = `${frameR.width / ls}px`;
      overlay.style.height = `${frameR.height / ls}px`;
      overlay.style.opacity = "0";
      overlay.style.zIndex = "30";
      overlay.style.willChange = "transform, opacity";
      overlay.style.transformOrigin = "top left";
      overlay.style.transition = `transform ${ms}ms ease, opacity ${ms}ms ease`;
      const img = document.createElement("img");
      img.src = parent.dataset.src || el.querySelector("img")?.src || "";
      img.alt = parent.dataset.alt || "";
      overlay.appendChild(img);
      viewer.appendChild(overlay);
      const sx0 = tileR.width / frameR.width;
      const sy0 = tileR.height / frameR.height;
      overlay.style.transform = `translate(${(tileR.left - frameR.left) / ls}px, ${(tileR.top - frameR.top) / ls}px) scale(${isFinite(sx0) && sx0 > 0 ? sx0 : 1}, ${isFinite(sy0) && sy0 > 0 ? sy0 : 1})`;

      setTimeout(() => {
        if (!overlay.parentElement) return;
        overlay.style.opacity = "1";
        overlay.style.transform = "translate(0px, 0px) scale(1, 1)";
        root.setAttribute("data-enlarging", "true");
      }, 16);

      if (openedImageWidth || openedImageHeight) {
        const onFirstEnd = (ev: TransitionEvent) => {
          if (ev.propertyName !== "transform") return;
          overlay.removeEventListener("transitionend", onFirstEnd);
          const prevTransition = overlay.style.transition;
          overlay.style.transition = "none";
          const w = openedImageWidth || `${frameR.width / ls}px`;
          const h = openedImageHeight || `${frameR.height / ls}px`;
          overlay.style.width = w;
          overlay.style.height = h;
          const nr = overlay.getBoundingClientRect();
          overlay.style.width = `${frameR.width / ls}px`;
          overlay.style.height = `${frameR.height / ls}px`;
          void overlay.offsetWidth;
          overlay.style.transition = `left ${ms}ms ease, top ${ms}ms ease, width ${ms}ms ease, height ${ms}ms ease`;
          const left = (frameR.left - mainR.left) / ls + (frameR.width - nr.width) / 2 / ls;
          const top = (frameR.top - mainR.top) / ls + (frameR.height - nr.height) / 2 / ls;
          requestAnimationFrame(() => {
            overlay.style.left = `${left}px`;
            overlay.style.top = `${top}px`;
            overlay.style.width = w;
            overlay.style.height = h;
          });
          overlay.addEventListener("transitionend", () => { overlay.style.transition = prevTransition; }, { once: true });
        };
        if (ms === 0) {
          // sem transição não há transitionend: aplica o tamanho final direto
          overlay.style.transition = "none";
          overlay.style.width = openedImageWidth || `${frameR.width / ls}px`;
          overlay.style.height = openedImageHeight || `${frameR.height / ls}px`;
          const nr = overlay.getBoundingClientRect();
          overlay.style.left = `${(frameR.left - mainR.left) / ls + (frameR.width - nr.width) / 2 / ls}px`;
          overlay.style.top = `${(frameR.top - mainR.top) / ls + (frameR.height - nr.height) / 2 / ls}px`;
        } else overlay.addEventListener("transitionend", onFirstEnd);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enlargeTransitionMs, openedImageHeight, openedImageWidth, segments],
  );

  const onTileClick = (e: React.MouseEvent<HTMLElement>) => {
    if (draggingRef.current || movedRef.current || openingRef.current) return;
    if (performance.now() - lastDragEndAt.current < 80) return;
    openItemFromElement(e.currentTarget);
  };
  const onTilePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "touch") return;
    if (draggingRef.current || movedRef.current || openingRef.current) return;
    if (performance.now() - lastDragEndAt.current < 80) return;
    openItemFromElement(e.currentTarget);
  };
  const onTileKey = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (!openingRef.current && !focusedElRef.current) openItemFromElement(e.currentTarget);
  };

  useEffect(() => stopInertia, [stopInertia]);

  const vars = {
    "--segments-x": segments,
    "--segments-y": segments,
    "--overlay-blur-color": overlayBlurColor,
    "--tile-radius": imageBorderRadius,
    "--enlarge-radius": openedImageBorderRadius,
    "--image-filter": grayscale ? "grayscale(1)" : "none",
  } as CSSProperties;

  return (
    <div ref={rootRef} className={`reluz-dg ${className ?? ""}`.trim()} style={{ ...vars, ...style }} {...rest}>
      <style>{CSS}</style>
      <main ref={mainRef} className="dg-main" onPointerDown={onPointerDown}>
        <div className="dg-stage">
          <div ref={sphereRef} className="dg-sphere">
            {items.map((it, i) => (
              <div
                key={`${it.x},${it.y},${i}`}
                className="dg-item"
                data-src={it.src}
                data-alt={it.alt}
                data-offset-x={it.x}
                data-offset-y={it.y}
                data-size-x={it.sizeX}
                data-size-y={it.sizeY}
                style={
                  {
                    "--offset-x": it.x,
                    "--offset-y": it.y,
                    "--item-size-x": it.sizeX,
                    "--item-size-y": it.sizeY,
                  } as CSSProperties
                }
              >
                <div
                  className="dg-tile"
                  role="button"
                  tabIndex={0}
                  aria-label={it.alt ? `Abrir imagem: ${it.alt}` : "Abrir imagem"}
                  onClick={onTileClick}
                  onPointerUp={onTilePointerUp}
                  onKeyDown={onTileKey}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={it.src} draggable={false} alt={it.alt} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="dg-veil" />
        <div className="dg-veil-blur" />
        <div className="dg-edge dg-edge-top" />
        <div className="dg-edge dg-edge-bottom" />
        <div className="dg-viewer" ref={viewerRef}>
          <div ref={scrimRef} className="dg-scrim" />
          <div ref={frameRef} className="dg-frame" />
        </div>
      </main>
    </div>
  );
}
