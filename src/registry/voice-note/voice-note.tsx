"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { motion, useReducedMotion } from "motion/react";

export type VoiceNoteProps = {
  /** Usa o microfone de verdade (pede permissão) e toca o que foi gravado. Sem isso, a onda é simulada. */
  microphone?: boolean;
  /** Quantas barras na onda. */
  bars?: number;
  /** Cor do botão e da onda enquanto grava. */
  accent?: string;
  /** Chamado ao parar a gravação, com a duração em segundos. */
  onRecorded?: (seconds: number) => void;
  className?: string;
  style?: CSSProperties;
};

type Phase = "idle" | "recording" | "ready";

/** Barras que entram na onda por segundo. */
const SPEED = 12;
const MIN_H = 4;
const MAX_H = 40;
const WIDTH_OPEN = 360;
const WIDTH_CLOSED = 64;
const BOX = { type: "spring", stiffness: 480, damping: 36 } as const;
const SHAPE = { type: "spring", stiffness: 650, damping: 51 } as const;

/** Voz simulada: rajadas de fala separadas por silêncio, sem nada aleatório. */
function simAmp(t: number) {
  if (t <= 0) return 0;
  const gate = Math.sin(2.7 * t + 1.03 + 0.35 * Math.sin(0.5 * t));
  if (gate <= 0) return 0;
  const body = 0.55 + 0.4 * Math.sin(0.9 * t - 1.15);
  const ripple = 0.78 + 0.22 * Math.sin(t * 15);
  return Math.min(1, Math.pow(gate, 1.6) * body * ripple * 1.2);
}

function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function VoiceNote({
  microphone = false,
  bars = 38,
  accent = "#ff3b30",
  onRecorded,
  className,
  style,
}: VoiceNoteProps) {
  const reduced = useReducedMotion() ?? false;
  const count = Math.max(8, Math.round(bars));
  const [phase, setPhase] = useState<Phase>("idle");
  const [secs, setSecs] = useState(0);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [duration, setDuration] = useState(0);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);

  const phaseRef = useRef<Phase>("idle");
  const busy = useRef(false);
  const mounted = useRef(true);
  const barEls = useRef<(HTMLSpanElement | null)[]>([]);
  const raf = useRef(0);
  const startedAt = useRef(0);
  const log = useRef<[number, number][]>([]);
  const progRef = useRef(0);
  const durRef = useRef(0);
  const dragging = useRef(false);
  const mic = useRef<{ stream: MediaStream; ctx: AudioContext; recorder: MediaRecorder } | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const audioUrl = useRef<string | null>(null);
  const onRecordedRef = useRef(onRecorded);
  useEffect(() => {
    onRecordedRef.current = onRecorded;
  }, [onRecorded]);

  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  const releaseMic = useCallback(() => {
    const m = mic.current;
    if (!m) return;
    mic.current = null;
    m.stream.getTracks().forEach((t) => t.stop());
    void m.ctx.close().catch(() => {});
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      cancelAnimationFrame(raf.current);
      releaseMic();
      audio.current?.pause();
      if (audioUrl.current) URL.revokeObjectURL(audioUrl.current);
    };
  }, [releaseMic]);

  const ampFromLog = useCallback((t: number) => {
    if (t <= 0) return 0;
    const l = log.current;
    for (let i = l.length - 1; i >= 0; i--) {
      if (l[i][0] <= t) {
        const next = l[i + 1];
        if (!next) return l[i][1];
        const k = (t - l[i][0]) / Math.max(1e-6, next[0] - l[i][0]);
        return l[i][1] + (next[1] - l[i][1]) * k;
      }
    }
    return 0;
  }, []);

  const beginRecording = useCallback(
    (live: { analyser: AnalyserNode } | null) => {
      const buf = live ? new Float32Array(live.analyser.fftSize) : null;
      let level = 0;
      let lastSec = -1;
      log.current = [];
      startedAt.current = performance.now();
      go("recording");
      setSecs(0);
      const amp = (t: number) => (live ? ampFromLog(t) : simAmp(t));
      const tick = (now: number) => {
        const t = (now - startedAt.current) / 1000;
        if (live && buf) {
          live.analyser.getFloatTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
          const target = clamp01(Math.sqrt(sum / buf.length) * 5);
          level += (target - level) * (target > level ? 0.6 : 0.2);
          log.current.push([t, level]);
        }
        const els = barEls.current;
        for (let i = 0; i < els.length; i++) {
          const el = els[i];
          if (el) el.style.height = `${MIN_H + amp(t - (els.length - 1 - i) / SPEED) * (MAX_H - MIN_H - 4)}px`;
        }
        const s = Math.floor(t);
        if (s !== lastSec) {
          lastSec = s;
          setSecs(s);
        }
        raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    },
    [ampFromLog],
  );

  const start = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      if (microphone && typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined") {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          const ctx = new Ctx();
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 1024;
          ctx.createMediaStreamSource(stream).connect(analyser);
          const recorder = new MediaRecorder(stream);
          const chunks: Blob[] = [];
          recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
          recorder.onstop = () => {
            if (audioUrl.current) URL.revokeObjectURL(audioUrl.current);
            const url = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }));
            audioUrl.current = url;
            const el = new Audio(url);
            el.addEventListener("ended", () => finishPlayback());
            audio.current = el;
          };
          recorder.start();
          mic.current = { stream, ctx, recorder };
          if (!mounted.current) {
            releaseMic();
            return;
          }
          beginRecording({ analyser });
          return;
        } catch {
          /* sem permissão: segue com a onda simulada */
        }
      }
      if (mounted.current) beginRecording(null);
    } finally {
      busy.current = false;
    }
    // finishPlayback é estável (só usa refs e setters)
  }, [microphone, beginRecording, releaseMic]);

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    const dur = Math.max(0.5, (performance.now() - startedAt.current) / 1000);
    const amp = (t: number) => (mic.current ? ampFromLog(t) : simAmp(t));
    setPeaks(Array.from({ length: count }, (_, i) => amp(dur - (count - 1 - i) / SPEED)));
    durRef.current = dur;
    progRef.current = 0;
    setDuration(dur);
    setProgress(0);
    go("ready");
    const m = mic.current;
    if (m) {
      if (m.recorder.state !== "inactive") m.recorder.stop();
      releaseMic();
    }
    onRecordedRef.current?.(dur);
  }, [ampFromLog, count, releaseMic]);

  function finishPlayback() {
    cancelAnimationFrame(raf.current);
    progRef.current = 1;
    setProgress(1);
    setPlaying(false);
  }

  const seek = useCallback((p: number) => {
    const v = clamp01(p);
    progRef.current = v;
    setProgress(v);
    const a = audio.current;
    if (a) a.currentTime = v * durRef.current;
  }, []);

  const play = useCallback(() => {
    if (progRef.current >= 1) seek(0);
    setPlaying(true);
    const a = audio.current;
    if (a) void a.play().catch(() => {});
    let last = performance.now();
    let shown = -1;
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const p = a ? a.currentTime / durRef.current : progRef.current + dt / durRef.current;
      progRef.current = clamp01(p);
      if (progRef.current >= 1) {
        a?.pause();
        finishPlayback();
        return;
      }
      const pct = Math.round(progRef.current * 100);
      if (pct !== shown) {
        shown = pct;
        setProgress(progRef.current);
      }
      raf.current = requestAnimationFrame(tick);
    };
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(tick);
  }, [seek]);

  const pause = useCallback(() => {
    cancelAnimationFrame(raf.current);
    audio.current?.pause();
    setPlaying(false);
  }, []);

  const onButton = () => {
    if (phaseRef.current === "idle") void start();
    else if (phaseRef.current === "recording") stop();
    else if (playing) pause();
    else play();
  };

  const seekFromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (r.width > 0) seek((e.clientX - r.left) / r.width);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (phase !== "ready") return;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") seek(progRef.current + 0.05);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") seek(progRef.current - 0.05);
    else return;
    e.preventDefault();
  };

  const ready = phase === "ready";
  const recording = phase === "recording";
  const pct = Math.round(progress * 100);
  const shown = ready ? (playing || progress > 0 ? progress * duration : duration) : secs;
  const label = recording ? "Parar" : ready ? (playing ? "Pausar" : "Tocar") : "Gravar";
  const shape = recording ? { width: 16, height: 16, borderRadius: 4 } : ready ? { width: 0, height: 0, borderRadius: 0 } : { width: 18, height: 18, borderRadius: 9 };

  return (
    <motion.div
      className={className}
      initial={false}
      animate={{ maxWidth: phase === "idle" ? WIDTH_CLOSED : WIDTH_OPEN }}
      transition={reduced ? { duration: 0 } : BOX}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        height: 64,
        padding: 8,
        width: "100%",
        overflow: "hidden",
        borderRadius: 32,
        background: "color-mix(in srgb, currentColor 7%, transparent)",
        boxShadow: "inset 0 0 0 1px color-mix(in srgb, currentColor 10%, transparent)",
        ...style,
      }}
    >
      <button
        type="button"
        aria-label={label}
        onClick={onButton}
        className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
        style={{
          position: "relative",
          display: "grid",
          placeItems: "center",
          width: 48,
          height: 48,
          flex: "0 0 auto",
          padding: 0,
          border: 0,
          borderRadius: 24,
          background: ready ? "currentColor" : accent,
          color: "inherit",
          cursor: "pointer",
        }}
      >
        {recording && (
          <motion.span
            aria-hidden="true"
            initial={reduced ? false : { scale: 1, opacity: 0.7 }}
            animate={reduced ? { scale: 1, opacity: 0.5 } : { scale: [1, 1.18, 1], opacity: [0.7, 0, 0.7] }}
            transition={reduced ? { duration: 0 } : { duration: 1.4, times: [0, 0.4, 1], ease: "easeInOut", repeat: Infinity }}
            style={{ position: "absolute", inset: -6, borderRadius: 30, border: `2px solid ${accent}` }}
          />
        )}
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={shape}
          transition={reduced ? { duration: 0 } : SHAPE}
          style={{ display: "block", background: ready ? "transparent" : "#fff" }}
        />
        {ready && (
          <span aria-hidden="true" style={{ position: "absolute", display: "grid", placeItems: "center", mixBlendMode: "difference", color: "#fff" }}>
            {playing ? (
              <svg width="16" height="16" viewBox="0 0 16 16">
                <rect x="3" y="2" width="3.5" height="12" rx="1" fill="currentColor" />
                <rect x="9.5" y="2" width="3.5" height="12" rx="1" fill="currentColor" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 16 16">
                <path d="M4 2.5v11l9.5-5.5z" fill="currentColor" />
              </svg>
            )}
          </span>
        )}
      </button>

      {phase !== "idle" && (
        <motion.div
          initial={reduced ? false : { opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={reduced ? { duration: 0 } : BOX}
          style={{ display: "flex", flex: "1 1 0%", alignItems: "center", gap: 12, minWidth: 0 }}
        >
          <div
            role={ready ? "slider" : undefined}
            aria-label={ready ? "Posição do áudio" : undefined}
            aria-valuemin={ready ? 0 : undefined}
            aria-valuemax={ready ? 100 : undefined}
            aria-valuenow={ready ? pct : undefined}
            aria-valuetext={ready ? `${clock(progress * duration)} de ${clock(duration)}` : undefined}
            tabIndex={ready ? 0 : -1}
            onPointerDown={(e) => {
              if (!ready) return;
              dragging.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              seekFromPointer(e);
            }}
            onPointerMove={(e) => dragging.current && seekFromPointer(e)}
            onPointerUp={(e) => {
              dragging.current = false;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
            }}
            onPointerCancel={() => {
              dragging.current = false;
            }}
            onKeyDown={onKey}
            className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
            style={{
              position: "relative",
              display: "flex",
              flex: "1 1 0%",
              alignItems: "center",
              gap: 2,
              height: 40,
              minWidth: 0,
              cursor: ready ? "pointer" : "default",
              touchAction: "none",
              borderRadius: 4,
            }}
          >
            {Array.from({ length: count }, (_, i) => (
              <span
                key={i}
                ref={(el) => {
                  barEls.current[i] = el;
                  barEls.current.length = count;
                }}
                style={{
                  flex: "1 1 0%",
                  minWidth: 2,
                  borderRadius: 2,
                  background: recording ? accent : i / count < progress ? "currentColor" : "color-mix(in srgb, currentColor 28%, transparent)",
                  transition: "background 0.15s",
                  height: ready ? MIN_H + (peaks[i] ?? 0) * (MAX_H - MIN_H - 4) : MIN_H,
                }}
              />
            ))}
          </div>
          <span style={{ flex: "0 0 auto", width: 40, fontSize: 14, fontVariantNumeric: "tabular-nums", fontWeight: 600, opacity: 0.75 }}>{clock(shown)}</span>
        </motion.div>
      )}
    </motion.div>
  );
}
