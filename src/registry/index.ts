"use client";
import { Demo as LaserFlowDemo } from "./laser-flow/demo";
import { LaserWorld } from "./laser-world/laser-world";
import { Demo as ButtonDemo } from "./button/demo";
import { Demo as ScrollExpandDemo } from "./scroll-expand/demo";
import { Demo as DotGlobeDemo } from "./dot-globe/demo";

import { Demo as ChromaticButtonDemo } from "./chromatic-button/demo";
import type { ComponentType } from "react";
import type { Values } from "@/lib/meta";
import { InkDrift } from "./ink-drift/ink-drift";
import { Demo as PrismButtonDemo } from "./prism-button/demo";
import { PixelTrail } from "./pixel-trail/pixel-trail";
import { DotField } from "./dot-field/dot-field";
import { LightBeams } from "./light-beams/light-beams";
import { Threads } from "./threads/threads";
import { Waves } from "./waves/waves";
import { DomeGallery } from "./dome-gallery/dome-gallery";
import { Demo as TextTrailCursorDemo } from "./text-trail-cursor/demo";
import { Demo as OdometerOtpDemo } from "./odometer-otp/demo";
import { MetalSegmented } from "./metal-segmented/metal-segmented";
import { Demo as MetalSwitchDemo } from "./metal-switch/demo";
import { HoldButton } from "./hold-button/hold-button";
import { Demo as ThemeSwapDemo } from "./theme-swap/demo";
import { MagneticButton } from "./magnetic-button/magnetic-button";
import { Demo as GlareCardDemo } from "./glare-card/demo";
import { Demo as SlideCommitDemo } from "./slide-commit/demo";
import { FlyingButton } from "./flying-button/flying-button";
import { AlertIsland } from "./alert-island/alert-island";
import { Demo as LatticeLoaderDemo } from "./lattice-loader/demo";
import { TicketCard } from "./ticket-card/ticket-card";
import { SplitFlap } from "./split-flap/split-flap";
import { RollingNumber } from "./rolling-number/rolling-number";
import { ClothBanner } from "./cloth-banner/cloth-banner";
import { GooeyTabs } from "./gooey-tabs/gooey-tabs";
import { Demo as ChatBubbleDemo } from "./chat-bubble/demo";
import { Demo as PromptInputDemo } from "./prompt-input/demo";
import { Demo as ReasoningDemo } from "./reasoning/demo";
import { Demo as AgentPlanDemo } from "./agent-plan/demo";
import { Demo as ToolCallDemo } from "./tool-call/demo";
import { UploadPill } from "./upload-pill/upload-pill";
import { CallPill } from "./call-pill/call-pill";
import { VoiceOrb } from "./voice-orb/voice-orb";
import { ShapeShifter } from "./shape-shifter/shape-shifter";
import { ReasoningTrace } from "./reasoning-trace/reasoning-trace";
import { ThoughtLine } from "./thought-line/thought-line";
import { TerminalSession } from "./terminal-session/terminal-session";
import { GooeySearch } from "./gooey-search/gooey-search";
import { Demo as GrooveButtonDemo } from "./groove-button/demo";

import { AgentNetwork } from "./agent-network/agent-network";
import { ToolRing } from "./tool-ring/tool-ring";

import { OrbitRings } from "./orbit-rings/orbit-rings";
import { VoiceNote } from "./voice-note/voice-note";
import { LogoSwirl } from "./logo-swirl/logo-swirl";
import { Demo as VoiceAuroraDemo } from "./voice-aurora/demo";

type AnyComponent =ComponentType<Record<string, unknown>>;

type Entry = {
  Component: AnyComponent;
  /** valores dos controles → props do componente (padrão: iguais) */
  toProps?: (v: Values) => Record<string, unknown>;
};

import { ElectroWave } from "./electro-wave/electro-wave";
import { LogoWall } from "./logo-wall/logo-wall";
import { WordChips } from "./word-chips/word-chips";
import { MemoBuddy } from "./memo-buddy/memo-buddy";
import { PearlShine } from "./pearl-shine/pearl-shine";
import { CircularText } from "./circular-text/circular-text";

import { Demo as LogoOrbitDemo } from "./logo-orbit/demo";
import { Demo as BrandLogoDemo } from "./brand-logo/demo";

import { Demo as RefractedTextDemo } from "./refracted-text/demo";
import { LiquidGlassLogo } from "./liquid-glass-logo/liquid-glass-logo";
import { LiquidGlassOrb } from "./liquid-glass-orb/liquid-glass-orb";
import { ElectricLogo } from "./electric-logo/electric-logo";
import { Demo as IslandDemo } from "./island/demo";
import { Demo as SwipeToastDemo } from "./swipe-toast/demo";
import { Demo as MascotDemo } from "./mascot/demo";
import { Demo as ShowcasePointerDemo } from "./showcase-pointer/demo";
import { GradientAscii } from "./gradient-ascii/gradient-ascii";
import { EncryptedCard } from "./encrypted-card/encrypted-card";
import { MagnifyDock } from "./magnify-dock/magnify-dock";
import { Demo as InputDemo } from "./input/demo";
import { Demo as TextareaDemo } from "./textarea/demo";
import { Demo as SelectDemo } from "./select/demo";
import { Demo as CheckboxDemo } from "./checkbox/demo";
import { Demo as SwitchDemo } from "./switch/demo";
import { Demo as RadioGroupDemo } from "./radio-group/demo";

import { Demo as OrbitingButtonDemo } from "./orbiting-button/demo";

export const registry: Record<string, Entry> = {
  "refracted-text": { Component: RefractedTextDemo as AnyComponent },
  "ink-drift": {
    Component: InkDrift as AnyComponent,
    toProps: ({ colorA, colorB, colorC, ...rest }) => ({ ...rest, colors: [colorA, colorB, colorC] }),
  },
  "dot-field": { Component: DotField as AnyComponent },
  "light-beams": { Component: LightBeams as AnyComponent },
  threads: { Component: Threads as AnyComponent },
  waves: { Component: Waves as AnyComponent },
  "dome-gallery": { Component: DomeGallery as AnyComponent },
  "hold-button": { Component: HoldButton as AnyComponent },
  "theme-swap": { Component: ThemeSwapDemo as AnyComponent },
  "magnetic-button": { Component: MagneticButton as AnyComponent },
  "glare-card": { Component: GlareCardDemo as AnyComponent },
  "lattice-loader": { Component: LatticeLoaderDemo as AnyComponent },
  "ticket-card": { Component: TicketCard as AnyComponent },
  "split-flap": { Component: SplitFlap as AnyComponent },
  "rolling-number": { Component: RollingNumber as AnyComponent },
  "agent-network": { Component: AgentNetwork as AnyComponent },
  "voice-orb": { Component: VoiceOrb as AnyComponent },
  "shape-shifter": { Component: ShapeShifter as AnyComponent },
  "reasoning-trace": { Component: ReasoningTrace as AnyComponent },
  "thought-line": { Component: ThoughtLine as AnyComponent },
  "cloth-banner": { Component: ClothBanner as AnyComponent },
  "gooey-tabs": { Component: GooeyTabs as AnyComponent },
  "chat-bubble": { Component: ChatBubbleDemo as AnyComponent },
  "prompt-input": { Component: PromptInputDemo as AnyComponent },
  reasoning: { Component: ReasoningDemo as AnyComponent },
  "agent-plan": { Component: AgentPlanDemo as AnyComponent },
  "tool-call": { Component: ToolCallDemo as AnyComponent },
  "upload-pill": { Component: UploadPill as AnyComponent },
  "call-pill": { Component: CallPill as AnyComponent },
  "terminal-session": { Component: TerminalSession as AnyComponent },
  "gooey-search": { Component: GooeySearch as AnyComponent },
  "groove-button": { Component: GrooveButtonDemo as AnyComponent },
  "word-chips": { Component: WordChips as AnyComponent },
  "memo-buddy": { Component: MemoBuddy as AnyComponent },
  "pearl-shine": { Component: PearlShine as AnyComponent },
  "circular-text": { Component: CircularText as AnyComponent },
  "logo-orbit": { Component: LogoOrbitDemo as AnyComponent },
  "brand-logo": { Component: BrandLogoDemo as AnyComponent },
  "electro-wave": { Component: ElectroWave as AnyComponent },
  "logo-wall": { Component: LogoWall as AnyComponent },
  "liquid-glass-logo": { Component: LiquidGlassLogo as AnyComponent },
  "liquid-glass-orb": { Component: LiquidGlassOrb as AnyComponent },
  "tool-ring": { Component: ToolRing as AnyComponent },
  island: { Component: IslandDemo as AnyComponent },
  "swipe-toast": { Component: SwipeToastDemo as AnyComponent },
  mascot: { Component: MascotDemo as AnyComponent },
  "electric-logo": { Component: ElectricLogo as AnyComponent },
  "logo-swirl": {
    Component: LogoSwirl as AnyComponent,
    toProps: ({ material1, material2, ...rest }) => ({ ...rest, materials: [material1, material2] }),
  },
  "orbit-rings": {
    Component: OrbitRings as AnyComponent,
    toProps: ({ innerCount, outerCount, ...rest }) => ({ ...rest, rings: [innerCount, outerCount] }),
  },
  "voice-aurora": { Component: VoiceAuroraDemo as AnyComponent },
  "voice-note": { Component: VoiceNote as AnyComponent },
  "showcase-pointer": {
    Component: ShowcasePointerDemo as AnyComponent,
    toProps: ({ color1, color2, color3, name1, name2, name3, easing, curvature, overshoot, reachTime, reachScale, maxReach, landingSpread, dragPace, ...rest }) => ({
      ...rest,
      cursors: [
        { color: color1, name: name1 },
        { color: color2, name: name2 },
        { color: color3, name: name3 },
      ],
      motion: { easing, curvature, overshoot, reachTime, reachScale, maxReach, landingSpread, dragPace },
    }),
  },
  "pixel-trail": { Component: PixelTrail as AnyComponent },
  "orbiting-button": { Component: OrbitingButtonDemo as AnyComponent },
  "prism-button": { Component: PrismButtonDemo as AnyComponent },
  "chromatic-button": { Component: ChromaticButtonDemo as AnyComponent },
  "slide-commit": { Component: SlideCommitDemo as AnyComponent },
  "flying-button": { Component: FlyingButton as AnyComponent },
  "alert-island": { Component: AlertIsland as AnyComponent },
  "dot-globe": { Component: DotGlobeDemo as AnyComponent },
  "laser-world": { Component: LaserWorld as AnyComponent },
  button: { Component: ButtonDemo as AnyComponent },
  "scroll-expand": { Component: ScrollExpandDemo as AnyComponent },
  "laser-flow": { Component: LaserFlowDemo as AnyComponent },
  "gradient-ascii": { Component: GradientAscii as AnyComponent },
  "encrypted-card": { Component: EncryptedCard as AnyComponent },
  "magnify-dock": { Component: MagnifyDock as AnyComponent },
  input: { Component: InputDemo as AnyComponent },
  textarea: { Component: TextareaDemo as AnyComponent },
  select: { Component: SelectDemo as AnyComponent },
  checkbox: { Component: CheckboxDemo as AnyComponent },
  switch: { Component: SwitchDemo as AnyComponent },
  "radio-group": { Component: RadioGroupDemo as AnyComponent },
  "text-trail-cursor": { Component: TextTrailCursorDemo as AnyComponent },
  "odometer-otp": { Component: OdometerOtpDemo as AnyComponent },
  "metal-segmented": { Component: MetalSegmented as AnyComponent },
  "metal-switch": { Component: MetalSwitchDemo as AnyComponent },
};

export function propsFor(slug: string, values: Values) {
  const entry = registry[slug];
  return entry.toProps ? entry.toProps(values) : { ...values };
}
