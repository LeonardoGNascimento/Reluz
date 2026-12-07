import { laserFlowMeta } from "./laser-flow/meta";
import { laserWorldMeta } from "./laser-world/meta";
import { buttonMeta } from "./button/meta";
import { scrollExpandMeta } from "./scroll-expand/meta";
import { dotGlobeMeta } from "./dot-globe/meta";
import { chromaticButtonMeta } from "./chromatic-button/meta";
import type { ComponentMeta } from "@/lib/meta";
import { pixelTrailMeta } from "./pixel-trail/meta";
import { prismButtonMeta } from "./prism-button/meta";
import { inkDriftMeta } from "./ink-drift/meta";
import { dotFieldMeta } from "./dot-field/meta";
import { lightBeamsMeta } from "./light-beams/meta";
import { threadsMeta } from "./threads/meta";
import { wavesMeta } from "./waves/meta";
import { holdButtonMeta } from "./hold-button/meta";
import { themeSwapMeta } from "./theme-swap/meta";
import { magneticButtonMeta } from "./magnetic-button/meta";
import { glareCardMeta } from "./glare-card/meta";
import { slideCommitMeta } from "./slide-commit/meta";
import { flyingButtonMeta } from "./flying-button/meta";
import { alertIslandMeta } from "./alert-island/meta";
import { ticketCardMeta } from "./ticket-card/meta";
import { splitFlapMeta } from "./split-flap/meta";
import { rollingNumberMeta } from "./rolling-number/meta";
import { clothBannerMeta } from "./cloth-banner/meta";
import { gooeyTabsMeta } from "./gooey-tabs/meta";
import { chatBubbleMeta } from "./chat-bubble/meta";
import { promptInputMeta } from "./prompt-input/meta";
import { reasoningMeta } from "./reasoning/meta";
import { showcasePointerMeta } from "./showcase-pointer/meta";
import { agentPlanMeta } from "./agent-plan/meta";
import { toolCallMeta } from "./tool-call/meta";
import { uploadPillMeta } from "./upload-pill/meta";
import { callPillMeta } from "./call-pill/meta";
import { agentNetworkMeta } from "./agent-network/meta";
import { voiceOrbMeta } from "./voice-orb/meta";
import { latticeLoaderMeta } from "./lattice-loader/meta";
import { shapeShifterMeta } from "./shape-shifter/meta";
import { reasoningTraceMeta } from "./reasoning-trace/meta";
import { terminalSessionMeta } from "./terminal-session/meta";
import { gooeySearchMeta } from "./gooey-search/meta";
import { grooveButtonMeta } from "./groove-button/meta";
import { thoughtLineMeta } from "./thought-line/meta";

/** Ordem dentro de cada categoria = ordem desta lista. */
import { wordChipsMeta } from "./word-chips/meta";
import { memoBuddyMeta } from "./memo-buddy/meta";
import { orbitRingsMeta } from "./orbit-rings/meta";
import { voiceNoteMeta } from "./voice-note/meta";
import { logoSwirlMeta } from "./logo-swirl/meta";
import { voiceAuroraMeta } from "./voice-aurora/meta";
import { pearlShineMeta } from "./pearl-shine/meta";
import { circularTextMeta } from "./circular-text/meta";

import { logoOrbitMeta } from "./logo-orbit/meta";
import { brandLogoMeta } from "./brand-logo/meta";
import { electroWaveMeta } from "./electro-wave/meta";
import { logoWallMeta } from "./logo-wall/meta";

import { toolRingMeta } from "./tool-ring/meta";

import { refractedTextMeta } from "./refracted-text/meta";
import { liquidGlassLogoMeta } from "./liquid-glass-logo/meta";
import { liquidGlassOrbMeta } from "./liquid-glass-orb/meta";
import { electricLogoMeta } from "./electric-logo/meta";
import { islandMeta } from "./island/meta";
import { mascotMeta } from "./mascot/meta";

import { orbitingButtonMeta } from "./orbiting-button/meta";
import { swipeToastMeta } from "./swipe-toast/meta";
import { gradientAsciiMeta } from "./gradient-ascii/meta";
import { domeGalleryMeta } from "./dome-gallery/meta";
import { encryptedCardMeta } from "./encrypted-card/meta";
import { magnifyDockMeta } from "./magnify-dock/meta";
import { inputMeta } from "./input/meta";
import { textareaMeta } from "./textarea/meta";
import { selectMeta } from "./select/meta";
import { checkboxMeta } from "./checkbox/meta";
import { radioGroupMeta } from "./radio-group/meta";
import { textTrailCursorMeta } from "./text-trail-cursor/meta";
import { odometerOtpMeta } from "./odometer-otp/meta";
import { metalSegmentedMeta } from "./metal-segmented/meta";
import { metalSwitchMeta } from "./metal-switch/meta";
import { switchMeta } from "./switch/meta";

export const metas: ComponentMeta[] = [
  refractedTextMeta,
  inkDriftMeta,
  dotFieldMeta,
  lightBeamsMeta,
  holdButtonMeta,
  magneticButtonMeta,
  glareCardMeta,
  ticketCardMeta,
  splitFlapMeta,
  rollingNumberMeta,
  voiceOrbMeta,
  latticeLoaderMeta,
  agentNetworkMeta,
  shapeShifterMeta,
  reasoningTraceMeta,
  clothBannerMeta,
  uploadPillMeta,
  callPillMeta,
  terminalSessionMeta,
  gooeySearchMeta,
  grooveButtonMeta,
  thoughtLineMeta,
  gooeyTabsMeta,
  wordChipsMeta,
  memoBuddyMeta,
  pearlShineMeta,
  circularTextMeta,
  logoOrbitMeta,
  brandLogoMeta,
  electroWaveMeta,
  logoWallMeta,
  toolRingMeta,
  liquidGlassLogoMeta,
  liquidGlassOrbMeta,
  electricLogoMeta,
  islandMeta,
  logoSwirlMeta,
  voiceAuroraMeta,
  mascotMeta,
  orbitRingsMeta,
  chatBubbleMeta,
  promptInputMeta,
  agentPlanMeta,
  voiceNoteMeta,
  toolCallMeta,
  reasoningMeta,
  showcasePointerMeta,
  pixelTrailMeta,
  orbitingButtonMeta,
  prismButtonMeta,
  themeSwapMeta,
  chromaticButtonMeta,
  slideCommitMeta,
  flyingButtonMeta,
  alertIslandMeta,
  dotGlobeMeta,
  laserWorldMeta,
  scrollExpandMeta,
  swipeToastMeta,
  laserFlowMeta,
  threadsMeta,
  wavesMeta,
  gradientAsciiMeta,
  domeGalleryMeta,
  textTrailCursorMeta,
  encryptedCardMeta,
  magnifyDockMeta,
  buttonMeta,
  inputMeta,
  textareaMeta,
  selectMeta,
  checkboxMeta,
  switchMeta,
  radioGroupMeta,
  odometerOtpMeta,
  metalSwitchMeta,
  metalSegmentedMeta,
];

export function metaBySlug(slug: string) {
  return metas.find((m) => m.slug === slug);
}
