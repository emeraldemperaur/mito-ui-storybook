"use client";

import React, {
  createContext,
  useContext,
  forwardRef,
  useImperativeHandle,
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  type JSX,
  type ReactNode,
  type CSSProperties,
} from "react";
import { Slot } from "@radix-ui/react-slot";
import { adjustColor, getNearestParentBackground, resolveThemeSafeEnvBg } from "../../utils/Vinci";
import { useGlobalUIContext } from "../Layout/GlobalUIContext";

/* -------------------------------------------------------------------------- */
/* STRICT ENTERPRISE TYPES & MCP CONTEXT-INJECTION CONTRACTS                  */
/* -------------------------------------------------------------------------- */

/**
- @type MediaControlsDesignVariant
- @description Supported enterprise architectural design variants governing surface depth, borders, and tactile lighting.
 */
export type MediaControlsDesignVariant = "material" | "outline" | "neumorphic" | "skeuomorphic";

/**
- @type MediaControlsLayout
- @description Structural layout arrangement of the `MediaControls` deck.
- - `'stacked'`: Classic two-tier layout with circular transport buttons and micro-labels above a full-width progress bar and timestamps.
- - `'inline'`: Widescreen single-row transport bar suited for video player overlays and persistent bottom docks.
- - `'minimal'`: Compact transport strip suited for mini-players, picture-in-picture frames, or cards.
 */
export type MediaControlsLayout = "stacked" | "inline" | "minimal";

/**
- @type MediaControlsSize
- @description Proportional scale preset controlling transport button diameters, icon dimensions, and typography.
 */
export type MediaControlsSize = "sm" | "md" | "lg";

/**
- @type MediaControlAction
- @description Canonical action identifiers emitted by transport and utility buttons to `onClick`, `onHover`, and `onLongClick` handlers.
 */
export type MediaControlAction =
  | "back"
  | "rewind"
  | "play"
  | "pause"
  | "stop"
  | "forward"
  | "skip"
  | "mute"
  | "unmute"
  | "speed"
  | "custom";

/**
- @type NeumorphicPulseBehavior
- @description Controls when the dual concentric neumorphic wave rings radiate outward behind `MediaPlayPauseButton`.
- - `'playing'`: Pulses continuously while `isPlaying` is `true` and pauses smoothly when `isPlaying` is `false`.
- - `'always'`: Pulses continuously regardless of play/pause state.
- - `'never'`: Disables the expanding wave rings.
 */
export type NeumorphicPulseBehavior = "playing" | "always" | "never";

/**
- @interface MediaChapter
- @description Chapter marker descriptor for home media server (Plex, Jellyfin) and long-form audio/video timelines.
 */
export interface MediaChapter {
  /** Unique identifier for the chapter segment. */
  id: string;
  /** Human-readable chapter title displayed inside the progress hover/scrub tooltip. */
  title: string;
  /** Start offset of the chapter in seconds from `0`. */
  startTimeSeconds: number;
}

/**
- @interface MediaNowPlayingMeta
- @description Optional track, episode, or stream metadata header rendered inside `MediaControls`.
 */
export interface MediaNowPlayingMeta {
  /** Primary track, episode, or movie title. */
  title: ReactNode;
  /** Secondary artist, showrunner, album, or season/episode subtitle. */
  subtitle?: ReactNode;
  /** Square or poster thumbnail image URL. */
  artworkUrl?: string;
  /** Technical codec or home media server stream pill (e.g., `'FLAC 24-bit'`, `'Direct Play • 4K HDR'`). */
  streamLabel?: ReactNode;
}

/**
- @interface MediaTelemetrySnapshot
- @description Complete playback telemetry state snapshot emitted to lifecycle callbacks and `getTelemetry()`.
 */
export interface MediaTelemetrySnapshot {
  /** Indicates whether media playback is currently active. */
  isPlaying: boolean;
  /** Current playback position in seconds. */
  currentTime: number;
  /** Total media duration in seconds. */
  duration: number;
  /** Buffered media horizon in seconds. */
  bufferedTime: number;
  /** Normalized playback completion percentage (`0` to `100`). */
  progressPercent: number;
  /** Current audio volume level (`0` to `1`). */
  volume: number;
  /** Indicates whether audio output is muted. */
  muted: boolean;
  /** Current playback speed multiplier (e.g., `1`, `1.25`, `1.5`, `2`). */
  playbackRate: number;
  /** Currently active `MediaChapter` at `currentTime`, if `chapters` were supplied. */
  activeChapter?: MediaChapter;
}

/**
- @interface MediaThemeProps
- @description Shared aesthetic, color, typography, glassmorphism, and 3D lighting props supported on both `MediaControls` and standalone subcomponents.
 */
export interface MediaThemeProps {
  /** Enterprise architectural design variant (`'material'`, `'outline'`, `'neumorphic'`, `'skeuomorphic'`). @default 'material' */
  design?: MediaControlsDesignVariant;
  /** Backwards-compatible alias for `design`. When `design` is explicitly provided, `design` takes precedence. */
  variant?: MediaControlsDesignVariant;
  /** Toggles hyper-realistic opaque-translucent Apotheosis frosted glassmorphism across surfaces and buttons. @default false */
  trueGlass?: boolean;
  /** Explicit CSS `box-shadow` override applied to the host container or standalone control. */
  dropShadow?: string;
  /** Custom primary CSS `font-family` string applied to labels and metadata. @default '"Bodoni Moda Variable", "Inter", -apple-system, sans-serif' */
  fontFamily?: string;
  /** Custom monospace CSS `font-family` string applied to `MM:SS` timestamps and telemetry pills. @default '"Google Sans Code", ui-monospace, SFMono-Regular, Menlo, monospace' */
  monoFontFamily?: string;
  /** Forces dark mode rendering independent of global UI context or OS preference. @default false */
  darkMode?: boolean;
  /** Dynamic light/dark mode brand accent color mapping overriding global UI context tokens. */
  darkModeColors?: { light: string; dark: string };
  /** Explicit primary brand accent color override (Play icon, progress bar gradient, active rings) in light mode. */
  accentColor?: string;
  /** Explicit primary brand accent color override specifically for dark mode contexts. */
  darkAccentColor?: string;
  /** Explicit container/button surface background color override for light mode contexts. */
  backgroundColor?: string;
  /** Explicit container/button surface background color override specifically for dark mode contexts. */
  darkBackgroundColor?: string;
  /** Explicit primary text and icon color override for light mode contexts. */
  textColor?: string;
  /** Explicit primary text and icon color override specifically for dark mode contexts. */
  darkTextColor?: string;
  /** Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic shadow spread and offset. @default 8 */
  elevation?: number;
  /** Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity. @default 1 */
  neuIntensity?: number;
  /** Global lighting angle dictating X/Y shadow trajectories for Neumorphic and Skeuomorphic surfaces. @default 'top-left' */
  lightSource?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  /** Proportional control scale (`'sm'`, `'md'`, `'lg'`). @default 'md' */
  size?: MediaControlsSize;
}

/**
- @interface MediaControlsHandle
- @description Imperative ref API exposed by `MediaControls` for programmatic player orchestration, remote controls, and media server sync.
 */
export interface MediaControlsHandle {
  /** Starts media playback and syncs any bound `mediaRef`. */
  play: () => void;
  /** Pauses media playback and syncs any bound `mediaRef`. */
  pause: () => void;
  /** Toggles between play and pause states. */
  togglePlay: () => void;
  /** Halts playback and resets `currentTime` back to `0`. */
  stop: () => void;
  /** Seeks to an exact timestamp in seconds (clamped between `0` and `duration`). */
  seek: (timeSeconds: number) => void;
  /** Seeks backward by `seekStepSeconds` (or a custom delta in seconds). */
  rewind: (seconds?: number) => void;
  /** Seeks forward by `seekStepSeconds` (or a custom delta in seconds). */
  fastForward: (seconds?: number) => void;
  /** Sets the audio volume level (`0` to `1`) and unmutes if greater than `0`. */
  setVolume: (volume: number) => void;
  /** Toggles the muted state on or off. */
  toggleMute: () => void;
  /** Sets the playback speed multiplier (e.g., `1`, `1.5`, `2`). */
  setPlaybackRate: (rate: number) => void;
  /** Returns a full synchronous `MediaTelemetrySnapshot` of current player state. */
  getTelemetry: () => MediaTelemetrySnapshot;
}

/* -------------------------------------------------------------------------- */
/* DOWNSTREAM TIME & MEDIA ELEMENT CONVENIENCE UTILITIES                      */
/* -------------------------------------------------------------------------- */

/**
- @function formatMediaTime
- @description Formats a duration or position in seconds into `'MM:SS'` or `'H:MM:SS'` (e.g., `923` -> `'15:23'`).
 */
export const formatMediaTime = (seconds?: number, forceHours = false): string => {
  if (seconds === undefined || seconds === null || !Number.isFinite(seconds) || seconds < 0) {
    return forceHours ? "0:00:00" : "00:00";
  }
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");

  if (hrs > 0 || forceHours) {
    return `${hrs}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
};

/**
- @function parseMediaTime
- @description Parses a `'MM:SS'` or `'HH:MM:SS'` string into total numeric seconds for downstream cue/chapter syncing.
 */
export const parseMediaTime = (timecode: string): number => {
  if (!timecode || typeof timecode !== "string") return 0;
  const clean = timecode.trim().replace(/^-/, "");
  const parts = clean.split(":").map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
};

/**
- @function resolveActiveChapter
- @description Finds the active `MediaChapter` corresponding to a given playback timestamp in seconds.
 */
export const resolveActiveChapter = (
  chapters: MediaChapter[] | undefined,
  timeSeconds: number
): MediaChapter | undefined => {
  if (!chapters || chapters.length === 0) return undefined;
  let active: MediaChapter | undefined;
  for (const ch of chapters) {
    if (timeSeconds >= ch.startTimeSeconds) {
      if (!active || ch.startTimeSeconds >= active.startTimeSeconds) {
        active = ch;
      }
    }
  }
  return active;
};

/* -------------------------------------------------------------------------- */
/* SCOPED ENTERPRISE CSS ENGINE (SHARED BY COMPOSITE & STANDALONE CONTROLS)   */
/* -------------------------------------------------------------------------- */

const NOISE_SVG = `url("data:image/svg+xml;utf8,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E")`;

const safeAdjustColor = (color: string, delta: number, fallback: string): string => {
  try {
    if (color.startsWith("#") || color.startsWith("rgb")) {
      return adjustColor(color, delta);
    }
    return fallback;
  } catch {
    return fallback;
  }
};

const ensureReadableAccentOnLight = (color: string): string => {
  const c = color.trim();
  if (!c.startsWith("#")) return color;
  const hex = c.slice(1);
  const full =
    hex.length === 3
      ? hex.split("").map((ch) => ch + ch).join("")
      : hex.slice(0, 6);
  if (full.length !== 6) return color;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq > 145 ? safeAdjustColor(c, -48, "#1e293b") : color;
};

const MEDIA_CONTROLS_STYLES = `
  .mito-mctrl-scope,
  .mito-mctrl-scope *,
  .mito-mctrl-scope *::before,
  .mito-mctrl-scope *::after {
    box-sizing: border-box;
  }

  .mito-mctrl-scope {
    --mctrl-disc-sm: 36px;
    --mctrl-disc-md: 44px;
    --mctrl-disc-lg: 54px;
    --mctrl-hero-sm: 50px;
    --mctrl-hero-md: 64px;
    --mctrl-hero-lg: 76px;
    --mctrl-label-gap: 0.42rem;
    --mctrl-label-lh: 0.82rem;
    font-family: var(--mito-mctrl-font, "Bodoni Moda Variable", "Inter", -apple-system, sans-serif);
    color: var(--mito-mctrl-text, #1e293b);
    -webkit-font-smoothing: antialiased;
  }

  .mito-mctrl-size-sm {
    --mctrl-disc: var(--mctrl-disc-sm);
    --mctrl-hero: var(--mctrl-hero-sm);
    --mctrl-icon-scale: 0.85;
  }
  .mito-mctrl-size-md {
    --mctrl-disc: var(--mctrl-disc-md);
    --mctrl-hero: var(--mctrl-hero-md);
    --mctrl-icon-scale: 1;
  }
  .mito-mctrl-size-lg {
    --mctrl-disc: var(--mctrl-disc-lg);
    --mctrl-hero: var(--mctrl-hero-lg);
    --mctrl-icon-scale: 1.16;
  }

  /* --------------------------------------------- */
  /* ROOT CONTAINER & MULTI-VARIANT DECK SURFACES  */
  /* --------------------------------------------- */
  .mito-mctrl-root {
    position: relative;
    width: 100%;
    max-width: 100%;
    display: flex;
    flex-direction: column;
    gap: 1.35rem;
    padding: clamp(1.25rem, 3vw, 2rem);
    border-radius: 24px;
    background-color: var(--mito-mctrl-surface);
    isolation: isolate;
    transition: background-color 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease;
  }

  .mito-mctrl-root.mito-mctrl-layout-inline {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    padding: 0.9rem 1.35rem;
    gap: 1.15rem;
    border-radius: 20px;
  }

  .mito-mctrl-root.mito-mctrl-layout-minimal {
    padding: 0.75rem 1rem;
    gap: 0.75rem;
    border-radius: 18px;
  }

  /* Counterweight unlabeled controls (Play/Pause hero & Volume bar) so all circular medallions share one horizontal center axis */
  .mito-mctrl-root.has-deck-labels {
    --mctrl-label-offset: calc(var(--mctrl-label-gap) + var(--mctrl-label-lh));
  }
  .mito-mctrl-root.has-deck-labels .mito-mctrl-buttons-row > .mito-mctrl-btn.no-visible-label,
  .mito-mctrl-root.has-deck-labels .mito-mctrl-buttons-row > .mito-mctrl-standalone > .mito-mctrl-btn.no-visible-label,
  .mito-mctrl-root.has-deck-labels .mito-mctrl-aux-bar > .mito-mctrl-btn.no-visible-label,
  .mito-mctrl-root.has-deck-labels .mito-mctrl-aux-bar > .mito-mctrl-standalone > .mito-mctrl-btn.no-visible-label,
  .mito-mctrl-root.has-deck-labels .mito-mctrl-volume {
    margin-bottom: var(--mctrl-label-offset);
  }

  /* Variant 1: Material */
  .mito-mctrl-root.mito-mctrl-design-material {
    border: 1px solid color-mix(in srgb, var(--mito-mctrl-accent) 18%, var(--mito-mctrl-border));
    box-shadow: var(
      --mito-mctrl-custom-shadow,
      0 2px 4px color-mix(in srgb, var(--mito-mctrl-accent) 10%, rgba(0,0,0,0.04)),
      0 8px 18px color-mix(in srgb, var(--mito-mctrl-accent) 12%, rgba(0,0,0,0.06)),
      0 20px 42px rgba(0, 0, 0, 0.08)
    );
  }
  .mito-mctrl-dark.mito-mctrl-root.mito-mctrl-design-material {
    box-shadow: var(
      --mito-mctrl-custom-shadow,
      0 18px 44px rgba(0, 0, 0, 0.55),
      0 4px 14px color-mix(in srgb, var(--mito-mctrl-accent) 16%, rgba(0,0,0,0.35))
    );
  }

  /* Variant 2: Outline */
  .mito-mctrl-root.mito-mctrl-design-outline {
    border: 1.5px solid var(--mito-mctrl-border);
    box-shadow: var(--mito-mctrl-custom-shadow, none);
  }

  /* Variant 3: Neumorphic (Precision-machined specular rim + parent-adaptive extrusion) */
  .mito-mctrl-root.mito-mctrl-design-neumorphic {
    background-color: var(--mito-mctrl-env-bg, var(--mito-mctrl-surface));
    border: 1px solid rgba(255, 255, 255, 0.82);
    border-radius: 26px;
    box-shadow: var(
      --mito-mctrl-custom-shadow,
      inset 1px 1px 0 rgba(255, 255, 255, 0.9),
      inset -1px -1px 0 rgba(15, 23, 42, 0.06),
      var(--mito-mctrl-x, 8px) var(--mito-mctrl-y, 8px) var(--mito-mctrl-blur, 16px) var(--mito-mctrl-shadow-dark, rgba(163, 177, 198, 0.55)),
      calc(var(--mito-mctrl-x, 8px) * -1) calc(var(--mito-mctrl-y, 8px) * -1) var(--mito-mctrl-blur, 16px) var(--mito-mctrl-shadow-light, rgba(255, 255, 255, 0.88))
    );
  }
  .mito-mctrl-dark.mito-mctrl-root.mito-mctrl-design-neumorphic {
    border: 1px solid rgba(255, 255, 255, 0.07);
    box-shadow: var(
      --mito-mctrl-custom-shadow,
      inset 1px 1px 0 rgba(255, 255, 255, 0.06),
      var(--mito-mctrl-x, 8px) var(--mito-mctrl-y, 8px) var(--mito-mctrl-blur, 16px) var(--mito-mctrl-shadow-dark, rgba(0, 0, 0, 0.55)),
      calc(var(--mito-mctrl-x, 8px) * -1) calc(var(--mito-mctrl-y, 8px) * -1) var(--mito-mctrl-blur, 16px) var(--mito-mctrl-shadow-light, rgba(255, 255, 255, 0.06))
    );
  }

  /* Variant 4: Skeuomorphic */
  .mito-mctrl-root.mito-mctrl-design-skeuomorphic {
    background-color: var(--mito-mctrl-env-bg, var(--mito-mctrl-surface));
    background-image: linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.48) 0%,
      rgba(255, 255, 255, 0.12) 20%,
      rgba(0, 0, 0, 0.02) 72%,
      rgba(0, 0, 0, 0.14) 100%
    );
    border: 1px solid rgba(0, 0, 0, 0.22);
    border-top: 1px solid rgba(255, 255, 255, 0.85);
    box-shadow: var(
      --mito-mctrl-custom-shadow,
      inset 0 2px 2px rgba(255, 255, 255, 0.85),
      inset 0 -2px 3px rgba(0, 0, 0, 0.08),
      0 20px 42px rgba(0, 0, 0, 0.22),
      0 4px 10px rgba(0, 0, 0, 0.12)
    );
  }
  .mito-mctrl-dark.mito-mctrl-root.mito-mctrl-design-skeuomorphic {
    background-image: linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.14) 0%,
      rgba(255, 255, 255, 0.03) 22%,
      rgba(0, 0, 0, 0.24) 72%,
      rgba(0, 0, 0, 0.48) 100%
    );
    border: 1px solid rgba(0, 0, 0, 0.68);
    border-top: 1px solid rgba(255, 255, 255, 0.18);
    box-shadow: var(
      --mito-mctrl-custom-shadow,
      inset 0 1px 1px rgba(255, 255, 255, 0.18),
      inset 0 -2px 4px rgba(0, 0, 0, 0.45),
      0 24px 50px rgba(0, 0, 0, 0.65)
    );
  }

  /* Apotheosis TrueGlass Modifier */
  .mito-mctrl-glass.mito-mctrl-root,
  .mito-mctrl-standalone.mito-mctrl-glass .mito-mctrl-disc {
    background: var(--mito-mctrl-glass-bg) !important;
    background-image: linear-gradient(
      135deg,
      rgba(255, 255, 255, 0.24) 0%,
      rgba(255, 255, 255, 0.04) 60%,
      rgba(255, 255, 255, 0.12) 100%
    ) !important;
    backdrop-filter: blur(24px) saturate(1.75);
    -webkit-backdrop-filter: blur(24px) saturate(1.75);
    border: 1px solid var(--mito-mctrl-glass-border) !important;
    box-shadow: var(
      --mito-mctrl-custom-shadow,
      0 22px 48px rgba(0, 0, 0, 0.2),
      inset 0 1px 1px rgba(255, 255, 255, 0.35)
    ) !important;
  }

  .mito-mctrl-noise {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: ${NOISE_SVG};
    mix-blend-mode: overlay;
    border-radius: inherit;
    z-index: 0;
  }

  /* --------------------------------------------- */
  /* NOW PLAYING TRACK HEADER                      */
  /* --------------------------------------------- */
  .mito-mctrl-track-header {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.9rem;
    width: 100%;
  }
  .mito-mctrl-layout-inline .mito-mctrl-track-header {
    width: auto;
    min-width: 180px;
    max-width: 260px;
  }
  .mito-mctrl-track-main {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    min-width: 0;
  }
  .mito-mctrl-artwork {
    width: 44px;
    height: 44px;
    border-radius: 10px;
    object-fit: cover;
    flex-shrink: 0;
    border: 1px solid var(--mito-mctrl-border);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.16);
  }
  .mito-mctrl-track-titles {
    display: flex;
    flex-direction: column;
    gap: 0.14rem;
    min-width: 0;
  }
  .mito-mctrl-track-title {
    margin: 0;
    font-size: 0.95rem;
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .mito-mctrl-track-sub {
    margin: 0;
    font-size: 0.76rem;
    color: var(--mito-mctrl-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .mito-mctrl-badges-right {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    flex-shrink: 0;
  }
  .mito-mctrl-stream-pill,
  .mito-mctrl-live-pill {
    font-family: var(--mito-mctrl-mono);
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    padding: 0.2rem 0.52rem;
    border-radius: 999px;
    border: 1px solid var(--mito-mctrl-border);
    background: rgba(128, 128, 128, 0.08);
    white-space: nowrap;
  }
  .mito-mctrl-live-pill {
    color: #ef4444;
    border-color: rgba(239, 68, 68, 0.4);
    background: rgba(239, 68, 68, 0.12);
    display: inline-flex;
    align-items: center;
    gap: 0.32rem;
  }
  .mito-mctrl-live-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #ef4444;
    box-shadow: 0 0 6px #ef4444;
  }

  /* --------------------------------------------- */
  /* TRANSPORT BUTTONS ROW & MEDALLIONS            */
  /* --------------------------------------------- */
  .mito-mctrl-deck-center {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: clamp(0.55rem, 2vw, 1.35rem);
    width: 100%;
    overflow: visible;
  }
  .mito-mctrl-layout-inline .mito-mctrl-deck-center {
    width: auto;
    gap: 0.65rem;
  }

  .mito-mctrl-buttons-row {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: clamp(0.4rem, 1.8vw, 1.15rem);
    overflow: visible;
  }

  .mito-mctrl-btn {
    position: relative;
    background: transparent;
    border: none;
    padding: 0.2rem 0.3rem;
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--mctrl-label-gap);
    color: var(--mito-mctrl-text);
    font-family: inherit;
    cursor: pointer;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
    outline: none;
    overflow: visible;
    transition: opacity 0.2s ease, color 0.2s ease;
  }
  .mito-mctrl-btn:disabled {
    opacity: 0.42;
    cursor: not-allowed;
    pointer-events: none;
  }
  .mito-mctrl-btn:focus-visible .mito-mctrl-disc {
    outline: 2px solid var(--mito-mctrl-accent);
    outline-offset: 4px;
  }

  .mito-mctrl-disc {
    position: relative;
    z-index: 2;
    width: var(--mctrl-disc, 44px);
    height: var(--mctrl-disc, 44px);
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition:
      transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
      box-shadow 0.22s ease,
      background-color 0.22s ease,
      border-color 0.22s ease,
      color 0.22s ease;
  }
  .mito-mctrl-disc svg {
    transform: scale(var(--mctrl-icon-scale, 1));
    flex-shrink: 0;
  }

  .mito-mctrl-btn-label {
    position: relative;
    z-index: 3;
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.03em;
    color: var(--mito-mctrl-muted);
    line-height: var(--mctrl-label-lh);
    height: var(--mctrl-label-lh);
    display: inline-flex;
    align-items: center;
    transition: color 0.2s ease;
    white-space: nowrap;
  }
  .mito-mctrl-btn:hover:not(:disabled) .mito-mctrl-btn-label {
    color: var(--mito-mctrl-text);
  }

  /* Tier 1: Outer Edge Buttons (Back, Skip) */
  .mito-mctrl-design-material .mito-mctrl-tier-subtle .mito-mctrl-disc {
    background: transparent;
    color: var(--mito-mctrl-muted);
  }
  .mito-mctrl-design-material .mito-mctrl-tier-subtle:hover .mito-mctrl-disc {
    background: color-mix(in srgb, var(--mito-mctrl-accent) 12%, transparent);
    color: var(--mito-mctrl-accent);
    transform: translateY(-1px);
  }

  /* Tier 2: Inner Seek / Stop Buttons (Rewind, Stop, Forward) */
  .mito-mctrl-design-material .mito-mctrl-tier-secondary .mito-mctrl-disc {
    background: linear-gradient(
      225deg,
      color-mix(in srgb, var(--mito-mctrl-surface) 88%, var(--mito-mctrl-accent)) 0%,
      color-mix(in srgb, var(--mito-mctrl-accent) 22%, var(--mito-mctrl-surface)) 100%
    );
    border: 1px solid color-mix(in srgb, var(--mito-mctrl-accent) 18%, transparent);
    color: var(--mito-mctrl-text);
    box-shadow: 0 4px 10px color-mix(in srgb, var(--mito-mctrl-accent) 12%, rgba(0, 0, 0, 0.06));
  }
  .mito-mctrl-design-material .mito-mctrl-tier-secondary:hover .mito-mctrl-disc {
    color: var(--mito-mctrl-accent);
    border-color: color-mix(in srgb, var(--mito-mctrl-accent) 42%, transparent);
    transform: translateY(-1.5px);
  }

  /* Tier 3: Center Hero Play / Pause Medallion */
  .mito-mctrl-tier-hero .mito-mctrl-disc {
    width: var(--mctrl-hero, 64px);
    height: var(--mctrl-hero, 64px);
    color: var(--mito-mctrl-accent);
  }
  .mito-mctrl-design-neumorphic .mito-mctrl-buttons-row > .mito-mctrl-tier-hero {
    margin-inline: 0.35rem;
  }
  .mito-mctrl-design-material .mito-mctrl-tier-hero .mito-mctrl-disc {
    background: linear-gradient(
      225deg,
      var(--mito-mctrl-hero-hi, #ffffff) 0%,
      color-mix(in srgb, var(--mito-mctrl-surface) 85%, var(--mito-mctrl-accent)) 100%
    );
    border: 1px solid color-mix(in srgb, var(--mito-mctrl-accent) 26%, var(--mito-mctrl-border));
    box-shadow:
      -2px 2px 4px color-mix(in srgb, var(--mito-mctrl-accent) 18%, rgba(0,0,0,0.08)),
      2px -2px 4px rgba(255, 255, 255, 0.3),
      -6px 6px 14px color-mix(in srgb, var(--mito-mctrl-accent) 16%, rgba(0,0,0,0.1)),
      0 10px 24px rgba(0, 0, 0, 0.1);
  }
  .mito-mctrl-dark.mito-mctrl-design-material .mito-mctrl-tier-hero .mito-mctrl-disc {
    background: linear-gradient(
      225deg,
      color-mix(in srgb, var(--mito-mctrl-accent) 26%, #1e2432) 0%,
      #141821 100%
    );
    box-shadow:
      0 10px 26px rgba(0, 0, 0, 0.5),
      0 0 20px color-mix(in srgb, var(--mito-mctrl-accent) 22%, transparent);
  }
  .mito-mctrl-design-material .mito-mctrl-btn:active .mito-mctrl-disc {
    transform: scale(0.95);
  }

  /* Outline Variant Medallions */
  .mito-mctrl-design-outline .mito-mctrl-disc {
    background: transparent;
    border: 1.5px solid var(--mito-mctrl-border);
    color: var(--mito-mctrl-text);
  }
  .mito-mctrl-design-outline .mito-mctrl-tier-subtle .mito-mctrl-disc {
    border-color: transparent;
    color: var(--mito-mctrl-muted);
  }
  .mito-mctrl-design-outline .mito-mctrl-tier-hero .mito-mctrl-disc {
    border: 2px solid var(--mito-mctrl-accent);
    color: var(--mito-mctrl-accent);
  }
  .mito-mctrl-design-outline .mito-mctrl-btn:hover .mito-mctrl-disc {
    border-color: var(--mito-mctrl-accent);
    color: var(--mito-mctrl-accent);
    background: color-mix(in srgb, var(--mito-mctrl-accent) 10%, transparent);
  }
  .mito-mctrl-design-outline .mito-mctrl-btn:active .mito-mctrl-disc {
    transform: scale(0.96);
  }

  /* Skeuomorphic Variant Medallions */
  .mito-mctrl-design-skeuomorphic .mito-mctrl-disc {
    background-color: var(--mito-mctrl-env-bg, var(--mito-mctrl-surface));
    background-image: linear-gradient(
      to top,
      rgba(0, 0, 0, 0.14) 0%,
      rgba(255, 255, 255, 0) 75%,
      rgba(255, 255, 255, 0.72) 100%
    );
    border: 1px solid rgba(0, 0, 0, 0.24);
    color: var(--mito-mctrl-text);
    box-shadow:
      0 3px 3px rgba(255, 255, 255, 0.65),
      0 6px 10px rgba(0, 0, 0, 0.18),
      0 -2px 4px rgba(255, 255, 255, 0.8),
      inset 0 0 2px rgba(0, 0, 0, 0.14);
  }
  .mito-mctrl-dark.mito-mctrl-design-skeuomorphic .mito-mctrl-disc {
    background-image: linear-gradient(
      to top,
      rgba(0, 0, 0, 0.45) 0%,
      rgba(255, 255, 255, 0) 75%,
      rgba(255, 255, 255, 0.18) 100%
    );
    border: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow:
      0 6px 12px rgba(0, 0, 0, 0.55),
      0 -2px 4px rgba(255, 255, 255, 0.05),
      inset 0 1px 1px rgba(255, 255, 255, 0.16);
  }
  .mito-mctrl-design-skeuomorphic .mito-mctrl-tier-hero .mito-mctrl-disc {
    color: var(--mito-mctrl-accent);
  }
  .mito-mctrl-design-skeuomorphic .mito-mctrl-btn:hover .mito-mctrl-disc {
    color: var(--mito-mctrl-accent);
  }
  .mito-mctrl-design-skeuomorphic .mito-mctrl-btn:active .mito-mctrl-disc,
  .mito-mctrl-design-skeuomorphic .mito-mctrl-tier-hero .mito-mctrl-disc.is-pressed-in {
    transform: translateY(1.5px);
    box-shadow:
      inset 0 2px 6px rgba(0, 0, 0, 0.35),
      inset 0 0 14px rgba(0, 0, 0, 0.18);
  }

  /* --------------------------------------------- */
  /* NEUMORPHIC MEDALLIONS + MYACODE PULSING WAVES */
  /* --------------------------------------------- */
  .mito-mctrl-design-neumorphic .mito-mctrl-disc {
    background-color: var(--mito-mctrl-env-bg, var(--mito-mctrl-surface));
    color: var(--mito-mctrl-text);
    border: 1px solid rgba(255, 255, 255, 0.78);
    box-shadow:
      3px 3px 7px var(--mito-mctrl-shadow-dark, rgba(148, 163, 184, 0.52)),
      -3px -3px 7px var(--mito-mctrl-shadow-light, rgba(255, 255, 255, 0.92)),
      inset 0 1px 0 rgba(255, 255, 255, 0.85);
  }
  .mito-mctrl-dark.mito-mctrl-design-neumorphic .mito-mctrl-disc {
    color: var(--mito-mctrl-muted);
    border: 1px solid rgba(255, 255, 255, 0.07);
    box-shadow:
      4px 4px 8px var(--mito-mctrl-shadow-dark, rgba(0, 0, 0, 0.58)),
      -3px -3px 7px var(--mito-mctrl-shadow-light, rgba(255, 255, 255, 0.06));
  }
  .mito-mctrl-design-neumorphic .mito-mctrl-tier-hero .mito-mctrl-disc {
    color: var(--mito-mctrl-accent);
    box-shadow:
      4px 4px 9px var(--mito-mctrl-shadow-dark, rgba(148, 163, 184, 0.58)),
      -4px -4px 9px var(--mito-mctrl-shadow-light, rgba(255, 255, 255, 0.95)),
      inset 0 1px 0 rgba(255, 255, 255, 0.9);
  }
  .mito-mctrl-dark.mito-mctrl-design-neumorphic .mito-mctrl-tier-hero .mito-mctrl-disc {
    box-shadow:
      5px 5px 10px var(--mito-mctrl-shadow-dark, rgba(0, 0, 0, 0.62)),
      -3px -3px 8px var(--mito-mctrl-shadow-light, rgba(255, 255, 255, 0.07));
  }
  .mito-mctrl-design-neumorphic .mito-mctrl-btn:hover .mito-mctrl-disc {
    color: var(--mito-mctrl-accent);
    transform: translateY(-1px);
  }
  .mito-mctrl-design-neumorphic .mito-mctrl-btn:active .mito-mctrl-disc,
  .mito-mctrl-design-neumorphic .mito-mctrl-disc.is-pressed-in {
    transform: translateY(0);
    box-shadow:
      inset 3px 3px 6px var(--mito-mctrl-shadow-dark, rgba(148, 163, 184, 0.62)),
      inset -3px -3px 6px var(--mito-mctrl-shadow-light, rgba(255, 255, 255, 0.88));
  }

  /* Prevent opaque light-surface glow when trueGlass is active on Neumorphic */
  .mito-mctrl-glass.mito-mctrl-design-neumorphic .mito-mctrl-disc {
    background: rgba(255, 255, 255, 0.1) !important;
    border: 1px solid var(--mito-mctrl-glass-border) !important;
    box-shadow:
      0 4px 10px rgba(0, 0, 0, 0.22),
      inset 0 1px 0 rgba(255, 255, 255, 0.25) !important;
  }
  .mito-mctrl-glass:not(.mito-mctrl-dark).mito-mctrl-design-neumorphic .mito-mctrl-disc {
    background: rgba(255, 255, 255, 0.72) !important;
    border: 1px solid rgba(15, 23, 42, 0.12) !important;
    box-shadow:
      0 4px 10px rgba(15, 23, 42, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 0.92) !important;
  }
  .mito-mctrl-glass.mito-mctrl-design-neumorphic .mito-mctrl-track-well {
    background: rgba(128, 128, 128, 0.22);
    box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.28);
  }

  /* Stacked Grid Stage for MyaCode's Dual Pulsing Neumorphic Waves */
  .mito-mctrl-pulse-stage {
    position: relative;
    display: inline-grid;
    grid-template-rows: 1fr;
    grid-template-columns: 1fr;
    place-items: center;
    overflow: visible;
  }
  .mito-mctrl-pulse-stage > .mito-mctrl-disc {
    grid-row: 1 / 2;
    grid-column: 1 / 2;
    z-index: 3;
  }
  .mito-mctrl-wave-ring {
    grid-row: 1 / 2;
    grid-column: 1 / 2;
    width: var(--mctrl-hero, 64px);
    height: var(--mctrl-hero, 64px);
    border-radius: 50%;
    filter: blur(1px);
    pointer-events: none;
    z-index: 1;
    box-shadow:
      4px 4px 8px var(--mito-mctrl-shadow-dark, rgba(163, 177, 198, 0.65)),
      -4px -4px 8px var(--mito-mctrl-shadow-light, rgba(255, 255, 255, 0.85));
  }
  .mito-mctrl-wave-1 {
    background: linear-gradient(
      to bottom right,
      var(--mito-mctrl-shadow-dark, rgba(163, 177, 198, 0.55)) 0%,
      var(--mito-mctrl-shadow-light, rgba(255, 255, 255, 0.85)) 100%
    );
    animation: mitoMctrlWaves 4s linear infinite;
  }
  .mito-mctrl-wave-2 {
    background: transparent;
    animation: mitoMctrlWaves 4s linear 2s infinite;
  }
  .mito-mctrl-wave-ring.is-paused {
    animation-play-state: paused;
  }

  @keyframes mitoMctrlWaves {
    0% {
      transform: scale(1);
      opacity: 1;
    }
    50% {
      opacity: 1;
    }
    100% {
      transform: scale(2);
      opacity: 0;
    }
  }

  /* Smooth Play <-> Pause Icon Crossfade */
  .mito-mctrl-icon-swap {
    position: relative;
    width: 24px;
    height: 24px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .mito-mctrl-icon-layer {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: opacity 0.2s linear, transform 0.2s ease;
  }
  .mito-mctrl-icon-layer.is-hidden {
    opacity: 0;
    transform: scale(0.78);
    pointer-events: none;
  }
  .mito-mctrl-icon-layer.is-visible {
    opacity: 1;
    transform: scale(1);
  }

  /* --------------------------------------------- */
  /* PROGRESS SECTION, SCRUB TRACK & TIMESTAMPS    */
  /* --------------------------------------------- */
  .mito-mctrl-progress-section {
    position: relative;
    z-index: 2;
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .mito-mctrl-layout-inline .mito-mctrl-progress-section {
    flex: 1 1 240px;
    flex-direction: row;
    align-items: center;
    gap: 0.75rem;
  }

  .mito-mctrl-track-hitbox {
    position: relative;
    width: 100%;
    height: 24px;
    display: flex;
    align-items: center;
    cursor: pointer;
    touch-action: none;
    user-select: none;
    outline: none;
  }
  .mito-mctrl-track-hitbox.is-disabled {
    opacity: 0.5;
    cursor: not-allowed;
    pointer-events: none;
  }
  .mito-mctrl-track-hitbox:focus-visible .mito-mctrl-track-well {
    outline: 2px solid var(--mito-mctrl-accent);
    outline-offset: 3px;
  }

  .mito-mctrl-track-well {
    position: relative;
    width: 100%;
    height: 10px;
    border-radius: 999px;
    background: rgba(128, 128, 128, 0.12);
    overflow: hidden;
    box-shadow:
      inset -1px 1px 2px rgba(0, 0, 0, 0.14),
      inset 1px -1px 2px rgba(255, 255, 255, 0.25);
  }
  .mito-mctrl-design-outline .mito-mctrl-track-well {
    background: transparent;
    border: 1px solid var(--mito-mctrl-border);
    box-shadow: none;
  }
  .mito-mctrl-design-neumorphic .mito-mctrl-track-well {
    background: var(--mito-mctrl-env-bg, transparent);
    box-shadow:
      inset 2px 2px 5px var(--mito-mctrl-shadow-dark, rgba(163, 177, 198, 0.68)),
      inset -2px -2px 5px var(--mito-mctrl-shadow-light, rgba(255, 255, 255, 0.85));
  }
  .mito-mctrl-design-skeuomorphic .mito-mctrl-track-well {
    background: rgba(0, 0, 0, 0.18);
    border-bottom: 1px solid rgba(255, 255, 255, 0.45);
    box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.42);
  }
  .mito-mctrl-dark.mito-mctrl-design-skeuomorphic .mito-mctrl-track-well {
    background: rgba(0, 0, 0, 0.55);
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  }

  .mito-mctrl-track-buffered {
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    border-radius: inherit;
    background: color-mix(in srgb, var(--mito-mctrl-accent) 22%, rgba(128, 128, 128, 0.2));
    pointer-events: none;
    transition: width 0.2s ease;
  }

  .mito-mctrl-track-fill {
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    border-radius: inherit;
    background: linear-gradient(
      90deg,
      var(--mito-mctrl-accent-hi, var(--mito-mctrl-accent)) 0%,
      var(--mito-mctrl-accent) 55%,
      var(--mito-mctrl-accent-lo, var(--mito-mctrl-accent)) 100%
    );
    pointer-events: none;
  }

  .mito-mctrl-chapter-tick {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 2px;
    background: rgba(255, 255, 255, 0.65);
    z-index: 2;
    pointer-events: none;
  }

  .mito-mctrl-thumb {
    position: absolute;
    top: 50%;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: #ffffff;
    border: 2px solid var(--mito-mctrl-accent);
    transform: translate(-50%, -50%) scale(0.92);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28);
    pointer-events: none;
    z-index: 3;
    transition: transform 0.15s ease, box-shadow 0.15s ease;
  }
  .mito-mctrl-track-hitbox:hover .mito-mctrl-thumb,
  .mito-mctrl-track-hitbox.is-scrubbing .mito-mctrl-thumb {
    transform: translate(-50%, -50%) scale(1.1);
  }
  .mito-mctrl-design-neumorphic .mito-mctrl-thumb {
    border: none;
    background: var(--mito-mctrl-shadow-light, #ffffff);
    box-shadow: 0 2px 5px var(--mito-mctrl-shadow-dark, rgba(0, 0, 0, 0.28));
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .mito-mctrl-design-neumorphic .mito-mctrl-thumb::after {
    content: "";
    width: 7px;
    height: 7px;
    border-radius: 50%;
    box-shadow:
      inset 1.5px 1.5px 3px var(--mito-mctrl-shadow-dark, rgba(163, 177, 198, 0.7)),
      inset -1.5px -1.5px 3px var(--mito-mctrl-shadow-light, rgba(255, 255, 255, 0.9));
  }

  .mito-mctrl-tooltip {
    position: absolute;
    bottom: calc(100% + 6px);
    transform: translateX(-50%);
    padding: 0.24rem 0.52rem;
    border-radius: 7px;
    background: var(--mito-mctrl-surface);
    color: var(--mito-mctrl-accent);
    border: 1px solid var(--mito-mctrl-border);
    font-family: var(--mito-mctrl-mono);
    font-size: 0.68rem;
    font-weight: 700;
    white-space: nowrap;
    pointer-events: none;
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.18);
    z-index: 10;
  }
  .mito-mctrl-design-neumorphic .mito-mctrl-tooltip {
    background: var(--mito-mctrl-env-bg, var(--mito-mctrl-surface));
    border: none;
    box-shadow:
      3px 3px 6px var(--mito-mctrl-shadow-dark, rgba(163, 177, 198, 0.6)),
      -2px -2px 5px var(--mito-mctrl-shadow-light, rgba(255, 255, 255, 0.85));
  }

  .mito-mctrl-times-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
  }
  .mito-mctrl-time {
    font-family: var(--mito-mctrl-mono);
    font-size: 0.76rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--mito-mctrl-muted);
    user-select: none;
  }
  .mito-mctrl-time.is-clickable {
    cursor: pointer;
    transition: color 0.18s ease;
  }
  .mito-mctrl-time.is-clickable:hover {
    color: var(--mito-mctrl-accent);
  }

  /* --------------------------------------------- */
  /* VOLUME & SPEED AUXILIARY CONTROLS             */
  /* --------------------------------------------- */
  .mito-mctrl-aux-bar {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
  }
  .mito-mctrl-volume {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
  }
  .mito-mctrl-vol-slider {
    -webkit-appearance: none;
    appearance: none;
    width: 76px;
    height: 7px;
    border-radius: 999px;
    background: linear-gradient(
      90deg,
      var(--mito-mctrl-accent) 0%,
      var(--mito-mctrl-accent) var(--mctrl-vol-pct, 100%),
      rgba(128, 128, 128, 0.18) var(--mctrl-vol-pct, 100%),
      rgba(128, 128, 128, 0.18) 100%
    );
    outline: none;
    cursor: pointer;
  }
  .mito-mctrl-design-neumorphic .mito-mctrl-vol-slider {
    box-shadow:
      inset 1.5px 1.5px 3.5px var(--mito-mctrl-shadow-dark, rgba(163, 177, 198, 0.65)),
      inset -1.5px -1.5px 3.5px var(--mito-mctrl-shadow-light, rgba(255, 255, 255, 0.85));
  }
  .mito-mctrl-vol-slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 15px;
    height: 15px;
    border-radius: 50%;
    background: #ffffff;
    border: 2px solid var(--mito-mctrl-accent);
    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.24);
    cursor: pointer;
    transition: transform 0.15s ease;
  }
  .mito-mctrl-vol-slider::-webkit-slider-thumb:hover {
    transform: scale(1.12);
  }
  .mito-mctrl-design-neumorphic .mito-mctrl-vol-slider::-webkit-slider-thumb {
    border: 2px solid var(--mito-mctrl-accent);
    background: var(--mito-mctrl-shadow-light, #ffffff);
  }
  .mito-mctrl-vol-slider::-moz-range-thumb {
    width: 15px;
    height: 15px;
    border-radius: 50%;
    background: #ffffff;
    border: 2px solid var(--mito-mctrl-accent);
    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.24);
    cursor: pointer;
  }
  .mito-mctrl-speed-badge {
    font-family: var(--mito-mctrl-mono);
    font-size: 0.72rem;
    font-weight: 700;
  }

  /* --------------------------------------------- */
  /* RESPONSIVE VIEWPORT ADAPTATION                */
  /* --------------------------------------------- */
  @media (max-width: 640px) {
    .mito-mctrl-root {
      padding: 1.15rem 1rem;
      gap: 1.05rem;
    }
    .mito-mctrl-deck-center {
      flex-wrap: wrap;
      gap: 0.65rem;
    }
    .mito-mctrl-vol-slider {
      width: 56px;
    }
    .mito-mctrl-root.mito-mctrl-layout-inline {
      flex-direction: column;
      align-items: stretch;
    }
    .mito-mctrl-layout-inline .mito-mctrl-track-header {
      max-width: 100%;
    }
  }

  @media (max-width: 420px) {
    .mito-mctrl-buttons-row {
      gap: 0.25rem;
    }
    .mito-mctrl-btn {
      padding: 0.15rem 0.2rem;
    }
    .mito-mctrl-btn-label {
      font-size: 0.64rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .mito-mctrl-wave-1,
    .mito-mctrl-wave-2 {
      animation: none;
      opacity: 0;
    }
  }
`;

/* -------------------------------------------------------------------------- */
/* INTERNAL THEME & INTERACTION HOOKS (FOR ROOT + STANDALONE SUBCOMPONENTS)   */
/* -------------------------------------------------------------------------- */

interface MediaControlsContextValue {
  design: MediaControlsDesignVariant;
  darkMode: boolean;
  trueGlass: boolean;
  size: MediaControlsSize;
  showLabels: boolean;
  pulseBehavior: NeumorphicPulseBehavior;
  longPressDelay: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  bufferedTime: number;
  volume: number;
  muted: boolean;
  playbackRate: number;
  isLive: boolean;
  chapters?: MediaChapter[];
  forceHours: boolean;
  disabled: boolean;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  stop: () => void;
  seek: (seconds: number) => void;
  rewind: () => void;
  fastForward: () => void;
  previousTrack: () => void;
  nextTrack: () => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  cycleSpeed: () => void;
}

const MediaControlsContext = createContext<MediaControlsContextValue | undefined>(undefined);

/**
- @function useOptionalMediaControlsContext
- @description Non-throwing context reader allowing every `MediaControls` subcomponent to function either inside `<MediaControls>` or completely standalone.
 */
export const useOptionalMediaControlsContext = (): MediaControlsContextValue | undefined =>
  useContext(MediaControlsContext);

interface ResolvedSurfaceResult {
  resolvedDesign: MediaControlsDesignVariant;
  resolvedDark: boolean;
  resolvedTrueGlass: boolean;
  resolvedSize: MediaControlsSize;
  cssVars: CSSProperties;
}

function useResolvedSurfaceVars(
  config: MediaThemeProps,
  hostRef: React.RefObject<HTMLElement | null>,
  enabled: boolean
): ResolvedSurfaceResult {
  const globalContext = useGlobalUIContext();
  const {
    design,
    variant,
    darkMode,
    trueGlass,
    size,
    darkAccentColor,
    accentColor,
    darkModeColors,
    darkBackgroundColor,
    backgroundColor,
    darkTextColor,
    textColor,
    elevation = 8,
    neuIntensity = 1,
    lightSource = "top-left",
    fontFamily,
    monoFontFamily,
    dropShadow,
  } = config;

  const resolvedDesign: MediaControlsDesignVariant = design || variant || "material";
  const resolvedDark = Boolean(darkMode);
  const resolvedTrueGlass = Boolean(trueGlass);
  const resolvedSize: MediaControlsSize = size || "md";

  const rawAccent = resolvedDark
    ? darkAccentColor ||
      accentColor ||
      darkModeColors?.dark ||
      globalContext.themeColors?.dark ||
      "#f97316"
    : accentColor ||
      darkModeColors?.light ||
      globalContext.themeColors?.light ||
      "#ea580c";

  const isAmbient3D = resolvedDesign === "neumorphic" || resolvedDesign === "skeuomorphic";
  const resolvedAccent =
    !resolvedDark && resolvedDesign === "neumorphic"
      ? ensureReadableAccentOnLight(rawAccent)
      : rawAccent;

  const defaultSurface = isAmbient3D
    ? resolvedDark
      ? "#1b1f27"
      : "#e4ebf5"
    : resolvedDark
      ? "#12151c"
      : "#fffdf7";

  const resolvedSurface = resolvedDark
    ? darkBackgroundColor || backgroundColor || defaultSurface
    : backgroundColor || defaultSurface;

  const resolvedText = resolvedDark
    ? darkTextColor || textColor || "#f8fafc"
    : textColor || "#1e293b";

  const [neuVars, setNeuVars] = useState<CSSProperties>({});

  useEffect(() => {
    if (!enabled || !isAmbient3D || !hostRef.current) {
      setNeuVars({});
      return;
    }

    const explicitBg = resolvedDark
      ? darkBackgroundColor || backgroundColor
      : backgroundColor;

    const sampledParent =
      !explicitBg && typeof document !== "undefined"
        ? getNearestParentBackground(hostRef.current.parentElement || document.body)
        : null;

    const envBg =
      explicitBg || resolveThemeSafeEnvBg(sampledParent, resolvedSurface, resolvedDark);

    const x = lightSource.includes("left") ? elevation : -elevation;
    const y = lightSource.includes("top") ? elevation : -elevation;
    const blur = elevation * 2;

    setNeuVars({
      "--mito-mctrl-env-bg": envBg,
      "--mito-mctrl-shadow-dark": adjustColor(envBg, -22 * neuIntensity),
      "--mito-mctrl-shadow-light": adjustColor(envBg, 22 * neuIntensity),
      "--mito-mctrl-x": `${x}px`,
      "--mito-mctrl-y": `${y}px`,
      "--mito-mctrl-blur": `${blur}px`,
    } as CSSProperties);
  }, [
    enabled,
    isAmbient3D,
    hostRef,
    resolvedDark,
    backgroundColor,
    darkBackgroundColor,
    resolvedSurface,
    lightSource,
    elevation,
    neuIntensity,
  ]);

  const cssVars = useMemo((): CSSProperties => {
    if (!enabled) return {};
    return {
      "--mito-mctrl-font":
        fontFamily || '"Bodoni Moda Variable", "Inter", -apple-system, sans-serif',
      "--mito-mctrl-mono":
        monoFontFamily ||
        '"Google Sans Code", ui-monospace, SFMono-Regular, Menlo, monospace',
      "--mito-mctrl-surface": resolvedSurface,
      "--mito-mctrl-text": resolvedText,
      "--mito-mctrl-muted": resolvedDark ? "rgba(226, 232, 240, 0.68)" : "#64748b",
      "--mito-mctrl-accent": resolvedAccent,
      "--mito-mctrl-accent-hi": safeAdjustColor(resolvedAccent, 26, resolvedAccent),
      "--mito-mctrl-accent-lo": safeAdjustColor(resolvedAccent, -20, resolvedAccent),
      "--mito-mctrl-hero-hi": resolvedDark ? "#242936" : "#ffffff",
      "--mito-mctrl-border": resolvedDark
        ? "rgba(255, 255, 255, 0.14)"
        : "rgba(15, 23, 42, 0.12)",
      "--mito-mctrl-glass-bg": resolvedDark
        ? "rgba(15, 18, 26, 0.62)"
        : "rgba(255, 255, 255, 0.64)",
      "--mito-mctrl-glass-border": resolvedDark
        ? "rgba(255, 255, 255, 0.16)"
        : "rgba(255, 255, 255, 0.65)",
      ...(dropShadow ? { "--mito-mctrl-custom-shadow": dropShadow } : {}),
      ...neuVars,
    } as CSSProperties;
  }, [
    enabled,
    fontFamily,
    monoFontFamily,
    dropShadow,
    resolvedSurface,
    resolvedText,
    resolvedDark,
    resolvedAccent,
    neuVars,
  ]);

  return {
    resolvedDesign,
    resolvedDark,
    resolvedTrueGlass,
    resolvedSize,
    cssVars,
  };
}

function usePressAndHoverHandlers<T extends HTMLElement, P>(options: {
  disabled?: boolean;
  longPressDelay?: number;
  payload: P;
  onPrimaryAction?: () => void;
  onClick?: (e: React.MouseEvent<T>, payload: P) => void;
  onHover?: (e: React.MouseEvent<T>, payload: P) => void;
  onLongClick?: (e: React.MouseEvent<T> | React.TouchEvent<T>, payload: P) => void;
  onMouseDown?: React.MouseEventHandler<T>;
  onMouseUp?: React.MouseEventHandler<T>;
  onMouseEnter?: React.MouseEventHandler<T>;
  onMouseLeave?: React.MouseEventHandler<T>;
  onTouchStart?: React.TouchEventHandler<T>;
  onTouchEnd?: React.TouchEventHandler<T>;
}) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressFiredRef = useRef<boolean>(false);
  const delay = options.longPressDelay ?? 500;

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTimer(), [clearTimer]);

  return {
    onMouseDown: (e: React.MouseEvent<T>) => {
      longPressFiredRef.current = false;
      if (!options.disabled && options.onLongClick) {
        clearTimer();
        timerRef.current = setTimeout(() => {
          longPressFiredRef.current = true;
          options.onLongClick?.(e, options.payload);
        }, delay);
      }
      options.onMouseDown?.(e);
    },
    onMouseUp: (e: React.MouseEvent<T>) => {
      clearTimer();
      options.onMouseUp?.(e);
    },
    onMouseLeave: (e: React.MouseEvent<T>) => {
      clearTimer();
      options.onMouseLeave?.(e);
    },
    onMouseEnter: (e: React.MouseEvent<T>) => {
      if (!options.disabled) {
        options.onHover?.(e, options.payload);
      }
      options.onMouseEnter?.(e);
    },
    onTouchStart: (e: React.TouchEvent<T>) => {
      longPressFiredRef.current = false;
      if (!options.disabled && options.onLongClick) {
        clearTimer();
        timerRef.current = setTimeout(() => {
          longPressFiredRef.current = true;
          options.onLongClick?.(e, options.payload);
        }, delay);
      }
      options.onTouchStart?.(e);
    },
    onTouchEnd: (e: React.TouchEvent<T>) => {
      clearTimer();
      options.onTouchEnd?.(e);
    },
    onClick: (e: React.MouseEvent<T>) => {
      if (options.disabled) return;
      if (longPressFiredRef.current) {
        longPressFiredRef.current = false;
        e.preventDefault();
        return;
      }
      options.onPrimaryAction?.();
      options.onClick?.(e, options.payload);
    },
  };
}

/* -------------------------------------------------------------------------- */
/* COMPOSITE & STANDALONE TRANSPORT BUTTON PRIMITIVES                         */
/* -------------------------------------------------------------------------- */

/**
- @interface MediaControlButtonProps
- @description Strongly-typed prop contract for extensible transport buttons (`Back`, `Rewind`, `Stop`, `Forward`, `Skip`, and custom actions).
 */
export interface MediaControlButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick">,
    MediaThemeProps {
  /** Canonical action identifier emitted to `onClick`, `onHover`, and `onLongClick`. @default 'custom' */
  actionName?: MediaControlAction;
  /** Visual prominence tier governing medallion surface treatment (`'subtle'`, `'secondary'`, or `'hero'`). @default 'secondary' */
  tier?: "subtle" | "secondary" | "hero";
  /** Text caption displayed beneath the circular icon medallion when `showLabel` is enabled. */
  label?: ReactNode;
  /** Toggles visibility of `label` beneath the icon medallion (inherits from `MediaControls` when omitted). */
  showLabel?: boolean;
  /** Custom icon ReactNode overriding the built-in vector glyph. */
  icon?: ReactNode;
  /** Marks the medallion as pressed/active (e.g., Loop or Mute active states). @default false */
  isActive?: boolean;
  /** Hold duration in milliseconds required before `onLongClick` triggers. @default 500 */
  longPressDelay?: number;
  /** Click handler invoked on tap/click (automatically suppressed if `onLongClick` already fired on the same press). */
  onClick?: (e: React.MouseEvent<HTMLButtonElement>, action: MediaControlAction) => void;
  /** Hover handler invoked when the pointer enters the button. */
  onHover?: (e: React.MouseEvent<HTMLButtonElement>, action: MediaControlAction) => void;
  /** Long-press handler invoked when the user presses and holds the button for `longPressDelay` ms. */
  onLongClick?: (
    e: React.MouseEvent<HTMLButtonElement> | React.TouchEvent<HTMLButtonElement>,
    action: MediaControlAction
  ) => void;
  /** Internal or custom primary action executed prior to `onClick`. */
  onTrigger?: () => void;
  /** Delegates rendering to the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
- @component MediaControlButton
- @description Base enterprise transport button supporting standalone or composite mounting, 4 architectural variants,
- optional micro-labels, and `onClick` / `onHover` / `onLongClick` interaction hooks.
 */
export const MediaControlButton = forwardRef<HTMLButtonElement, MediaControlButtonProps>(
  (
    {
      actionName = "custom",
      tier = "secondary",
      label,
      showLabel,
      icon,
      isActive = false,
      longPressDelay,
      onClick,
      onHover,
      onLongClick,
      onTrigger,
      asChild = false,
      design,
      variant,
      trueGlass,
      dropShadow,
      fontFamily,
      monoFontFamily,
      darkMode,
      darkModeColors,
      accentColor,
      darkAccentColor,
      backgroundColor,
      darkBackgroundColor,
      textColor,
      darkTextColor,
      elevation,
      neuIntensity,
      lightSource,
      size,
      disabled,
      className = "",
      style,
      onMouseDown,
      onMouseUp,
      onMouseEnter,
      onMouseLeave,
      onTouchStart,
      onTouchEnd,
      children,
      ...props
    },
    ref
  ): JSX.Element => {
    const ctx = useOptionalMediaControlsContext();
    const standaloneWrapRef = useRef<HTMLSpanElement | null>(null);

    const hasLocalThemeOverride = Boolean(
      !ctx ||
        design ||
        variant ||
        darkMode !== undefined ||
        backgroundColor ||
        darkBackgroundColor ||
        textColor ||
        darkTextColor ||
        accentColor ||
        darkAccentColor ||
        trueGlass !== undefined ||
        size
    );

    const surface = useResolvedSurfaceVars(
      {
        design: design ?? variant ?? ctx?.design,
        darkMode: darkMode ?? ctx?.darkMode,
        trueGlass: trueGlass ?? ctx?.trueGlass,
        dropShadow,
        fontFamily,
        monoFontFamily,
        darkModeColors,
        accentColor,
        darkAccentColor,
        backgroundColor,
        darkBackgroundColor,
        textColor,
        darkTextColor,
        elevation,
        neuIntensity,
        lightSource,
        size: size ?? ctx?.size,
      },
      standaloneWrapRef,
      hasLocalThemeOverride
    );

    const isDisabled = Boolean(disabled ?? ctx?.disabled);
    const shouldShowLabel =
      showLabel !== undefined ? showLabel : (ctx?.showLabels ?? Boolean(label));
    const willRenderLabel = Boolean(shouldShowLabel && label);

    const handlers = usePressAndHoverHandlers<HTMLButtonElement, MediaControlAction>({
      disabled: isDisabled,
      longPressDelay: longPressDelay ?? ctx?.longPressDelay ?? 500,
      payload: actionName,
      onPrimaryAction: onTrigger,
      onClick,
      onHover,
      onLongClick,
      onMouseDown,
      onMouseUp,
      onMouseEnter,
      onMouseLeave,
      onTouchStart,
      onTouchEnd,
    });

    const Comp = asChild ? Slot : "button";
    const ariaText =
      props["aria-label"] || (typeof label === "string" ? label : actionName);

    const buttonNode = (
      <Comp
        ref={ref}
        type="button"
        disabled={isDisabled}
        aria-label={ariaText}
        aria-pressed={isActive || undefined}
        className={`mito-mctrl-btn mito-mctrl-tier-${tier} ${
          willRenderLabel ? "has-visible-label" : "no-visible-label"
        } ${className}`.trim()}
        style={!hasLocalThemeOverride ? style : undefined}
        {...handlers}
        {...props}
      >
        <span className={`mito-mctrl-disc ${isActive ? "is-pressed-in" : ""}`}>
          {icon || children}
        </span>
        {willRenderLabel && <span className="mito-mctrl-btn-label">{label}</span>}
      </Comp>
    );

    if (!hasLocalThemeOverride && ctx) {
      return buttonNode;
    }

    return (
      <span
        ref={standaloneWrapRef}
        className={`mito-mctrl-scope mito-mctrl-standalone mito-mctrl-design-${
          surface.resolvedDesign
        } mito-mctrl-size-${surface.resolvedSize} ${
          surface.resolvedDark ? "mito-mctrl-dark" : ""
        } ${surface.resolvedTrueGlass ? "mito-mctrl-glass" : ""}`.trim()}
        style={{ display: "inline-flex", ...surface.cssVars, ...style }}
      >
        {!ctx && <style dangerouslySetInnerHTML={{ __html: MEDIA_CONTROLS_STYLES }} />}
        {buttonNode}
      </span>
    );
  }
);
MediaControlButton.displayName = "MediaControlButton";

/**
- @interface MediaPlayPauseButtonProps
- @description Props for the standalone-capable `MediaPlayPauseButton` featuring the Neumorphic dual-wave pulse effect.
 */
export interface MediaPlayPauseButtonProps
  extends Omit<MediaControlButtonProps, "actionName" | "label" | "showLabel"> {
  /** Controlled boolean indicating whether playback is currently active. */
  isPlaying?: boolean;
  /** Initial playing state when mounted standalone in uncontrolled mode. @default false */
  defaultPlaying?: boolean;
  /** Callback fired with the next `isPlaying` boolean whenever toggled. */
  onTogglePlay?: (nextPlaying: boolean) => void;
  /** Accessible `aria-label` / tooltip text announced when paused (`isPlaying === false`). Visual text is omitted so the medallion and neumorphic wave groove stay unobstructed. @default 'Play' */
  playLabel?: string;
  /** Accessible `aria-label` / tooltip text announced when playing (`isPlaying === true`). Visual text is omitted so the medallion and neumorphic wave groove stay unobstructed. @default 'Pause' */
  pauseLabel?: string;
  /** Custom icon overriding the default Play triangle vector. */
  playIcon?: ReactNode;
  /** Custom icon overriding the default Pause bars vector. */
  pauseIcon?: ReactNode;
  /** Controls when the dual concentric neumorphic wave rings pulse (`'playing'`, `'always'`, or `'never'`). @default 'playing' */
  pulseBehavior?: NeumorphicPulseBehavior;
}

/**
- @component MediaPlayPauseButton
- @description Hero Play/Pause icon medallion usable either inside `<MediaControls>` or completely standalone.
- Renders cleanly without a visual text label so the circular silhouette and dual staggered neumorphic wave rings remain unobstructed.
 */
export const MediaPlayPauseButton = forwardRef<HTMLButtonElement, MediaPlayPauseButtonProps>(
  (
    {
      isPlaying: controlledPlaying,
      defaultPlaying = false,
      onTogglePlay,
      playLabel = "Play",
      pauseLabel = "Pause",
      playIcon,
      pauseIcon,
      pulseBehavior,
      longPressDelay,
      onClick,
      onHover,
      onLongClick,
      design,
      variant,
      trueGlass,
      dropShadow,
      fontFamily,
      monoFontFamily,
      darkMode,
      darkModeColors,
      accentColor,
      darkAccentColor,
      backgroundColor,
      darkBackgroundColor,
      textColor,
      darkTextColor,
      elevation,
      neuIntensity,
      lightSource,
      size,
      disabled,
      className = "",
      style,
      title,
      onMouseDown,
      onMouseUp,
      onMouseEnter,
      onMouseLeave,
      onTouchStart,
      onTouchEnd,
      ...props
    },
    ref
  ): JSX.Element => {
    const ctx = useOptionalMediaControlsContext();
    const standaloneWrapRef = useRef<HTMLSpanElement | null>(null);
    const [localPlaying, setLocalPlaying] = useState<boolean>(defaultPlaying);

    const activePlaying =
      controlledPlaying !== undefined
        ? controlledPlaying
        : ctx
          ? ctx.isPlaying
          : localPlaying;

    const effectiveDesign: MediaControlsDesignVariant =
      design ?? variant ?? ctx?.design ?? "material";
    const effectivePulse: NeumorphicPulseBehavior =
      pulseBehavior ?? ctx?.pulseBehavior ?? "playing";

    const hasLocalThemeOverride = Boolean(
      !ctx ||
        design ||
        variant ||
        darkMode !== undefined ||
        backgroundColor ||
        darkBackgroundColor ||
        textColor ||
        darkTextColor ||
        accentColor ||
        darkAccentColor ||
        trueGlass !== undefined ||
        size
    );

    const surface = useResolvedSurfaceVars(
      {
        design: effectiveDesign,
        darkMode: darkMode ?? ctx?.darkMode,
        trueGlass: trueGlass ?? ctx?.trueGlass,
        dropShadow,
        fontFamily,
        monoFontFamily,
        darkModeColors,
        accentColor,
        darkAccentColor,
        backgroundColor,
        darkBackgroundColor,
        textColor,
        darkTextColor,
        elevation,
        neuIntensity,
        lightSource,
        size: size ?? ctx?.size,
      },
      standaloneWrapRef,
      hasLocalThemeOverride
    );

    const isDisabled = Boolean(disabled ?? ctx?.disabled);
    const currentAction: MediaControlAction = activePlaying ? "pause" : "play";
    const accessibleLabel = activePlaying ? pauseLabel : playLabel;

    const handleToggle = () => {
      const next = !activePlaying;
      if (controlledPlaying === undefined && !ctx) {
        setLocalPlaying(next);
      }
      if (ctx && controlledPlaying === undefined) {
        ctx.togglePlay();
      }
      onTogglePlay?.(next);
    };

    const handlers = usePressAndHoverHandlers<HTMLButtonElement, MediaControlAction>({
      disabled: isDisabled,
      longPressDelay: longPressDelay ?? ctx?.longPressDelay ?? 500,
      payload: currentAction,
      onPrimaryAction: handleToggle,
      onClick,
      onHover,
      onLongClick,
      onMouseDown,
      onMouseUp,
      onMouseEnter,
      onMouseLeave,
      onTouchStart,
      onTouchEnd,
    });

    const showNeuWaves =
      effectiveDesign === "neumorphic" &&
      !(trueGlass ?? ctx?.trueGlass) &&
      effectivePulse !== "never";

    const wavesPaused = effectivePulse === "playing" && !activePlaying;

    const btnNode = (
      <button
        ref={ref}
        type="button"
        disabled={isDisabled}
        aria-label={props["aria-label"] || accessibleLabel}
        title={title ?? accessibleLabel}
        aria-pressed={activePlaying}
        className={`mito-mctrl-btn mito-mctrl-tier-hero no-visible-label ${className}`.trim()}
        style={!hasLocalThemeOverride ? style : undefined}
        {...handlers}
        {...props}
      >
        <span className="mito-mctrl-pulse-stage">
          <span className={`mito-mctrl-disc ${activePlaying ? "is-pressed-in" : ""}`}>
            <span className="mito-mctrl-icon-swap" aria-hidden="true">
              <span
                className={`mito-mctrl-icon-layer ${
                  activePlaying ? "is-visible" : "is-hidden"
                }`}
              >
                {pauseIcon || (
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="4" width="4.5" height="16" rx="1.2" />
                    <rect x="13.5" y="4" width="4.5" height="16" rx="1.2" />
                  </svg>
                )}
              </span>
              <span
                className={`mito-mctrl-icon-layer ${
                  !activePlaying ? "is-visible" : "is-hidden"
                }`}
              >
                {playIcon || (
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    style={{ marginLeft: "2px" }}
                  >
                    <path d="M6.5 4.2c0-.9 1-1.45 1.78-.98l11.4 6.8c.75.45.75 1.51 0 1.96l-11.4 6.8c-.78.47-1.78-.08-1.78-.98V4.2z" />
                  </svg>
                )}
              </span>
            </span>
          </span>

          {showNeuWaves && (
            <>
              <span
                aria-hidden="true"
                className={`mito-mctrl-wave-ring mito-mctrl-wave-1 ${
                  wavesPaused ? "is-paused" : ""
                }`}
              />
              <span
                aria-hidden="true"
                className={`mito-mctrl-wave-ring mito-mctrl-wave-2 ${
                  wavesPaused ? "is-paused" : ""
                }`}
              />
            </>
          )}
        </span>
      </button>
    );

    if (!hasLocalThemeOverride && ctx) {
      return btnNode;
    }

    return (
      <span
        ref={standaloneWrapRef}
        className={`mito-mctrl-scope mito-mctrl-standalone mito-mctrl-design-${
          surface.resolvedDesign
        } mito-mctrl-size-${surface.resolvedSize} ${
          surface.resolvedDark ? "mito-mctrl-dark" : ""
        } ${surface.resolvedTrueGlass ? "mito-mctrl-glass" : ""}`.trim()}
        style={{ display: "inline-flex", ...surface.cssVars, ...style }}
      >
        {!ctx && <style dangerouslySetInnerHTML={{ __html: MEDIA_CONTROLS_STYLES }} />}
        {btnNode}
      </span>
    );
  }
);
MediaPlayPauseButton.displayName = "MediaPlayPauseButton";

/**
- @component MediaBackButton
- @description Previous Track / Restart control button (`Back`), usable standalone or inside `<MediaControls>`.
 */
export const MediaBackButton = forwardRef<HTMLButtonElement, MediaControlButtonProps>(
  ({ label = "Back", tier = "subtle", icon, onTrigger, ...props }, ref): JSX.Element => {
    const ctx = useOptionalMediaControlsContext();
    return (
      <MediaControlButton
        ref={ref}
        actionName="back"
        tier={tier}
        label={label}
        onTrigger={onTrigger ?? ctx?.previousTrack}
        icon={
          icon || (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="5" y="5" width="2.6" height="14" rx="1" />
              <path d="M18.4 5.4c.65-.45 1.6.02 1.6.82v11.56c0 .8-.95 1.27-1.6.82L9.8 12.82a1 1 0 0 1 0-1.64l8.6-5.78z" />
            </svg>
          )
        }
        {...props}
      />
    );
  }
);
MediaBackButton.displayName = "MediaBackButton";

/**
- @component MediaRewindButton
- @description Seek-backward control button (`Rewind`), usable standalone or inside `<MediaControls>`.
 */
export const MediaRewindButton = forwardRef<HTMLButtonElement, MediaControlButtonProps>(
  ({ label = "Rewind", tier = "secondary", icon, onTrigger, ...props }, ref): JSX.Element => {
    const ctx = useOptionalMediaControlsContext();
    return (
      <MediaControlButton
        ref={ref}
        actionName="rewind"
        tier={tier}
        label={label}
        onTrigger={onTrigger ?? ctx?.rewind}
        icon={
          icon || (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M11.2 6.2c.62-.45 1.5.01 1.5.78v10.04c0 .77-.88 1.23-1.5.78l-7-5.02a.96.96 0 0 1 0-1.56l7-5.02z" />
              <path d="M20.2 6.2c.62-.45 1.5.01 1.5.78v10.04c0 .77-.88 1.23-1.5.78l-7-5.02a.96.96 0 0 1 0-1.56l7-5.02z" />
            </svg>
          )
        }
        {...props}
      />
    );
  }
);
MediaRewindButton.displayName = "MediaRewindButton";

/**
- @component MediaStopButton
- @description Standalone-ready Stop control button (`Stop`) that halts playback and resets `currentTime` to `0:00`.
 */
export const MediaStopButton = forwardRef<HTMLButtonElement, MediaControlButtonProps>(
  ({ label = "Stop", tier = "secondary", icon, onTrigger, ...props }, ref): JSX.Element => {
    const ctx = useOptionalMediaControlsContext();
    return (
      <MediaControlButton
        ref={ref}
        actionName="stop"
        tier={tier}
        label={label}
        onTrigger={onTrigger ?? ctx?.stop}
        icon={
          icon || (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="5.5" y="5.5" width="13" height="13" rx="2.2" />
            </svg>
          )
        }
        {...props}
      />
    );
  }
);
MediaStopButton.displayName = "MediaStopButton";

/**
- @component MediaForwardButton
- @description Fast-forward seek control button (`Forward`), usable standalone or inside `<MediaControls>`.
 */
export const MediaForwardButton = forwardRef<HTMLButtonElement, MediaControlButtonProps>(
  ({ label = "Forward", tier = "secondary", icon, onTrigger, ...props }, ref): JSX.Element => {
    const ctx = useOptionalMediaControlsContext();
    return (
      <MediaControlButton
        ref={ref}
        actionName="forward"
        tier={tier}
        label={label}
        onTrigger={onTrigger ?? ctx?.fastForward}
        icon={
          icon || (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M3.8 6.2c-.62-.45-1.5.01-1.5.78v10.04c0 .77.88 1.23 1.5.78l7-5.02a.96.96 0 0 0 0-1.56l-7-5.02z" />
              <path d="M12.8 6.2c-.62-.45-1.5.01-1.5.78v10.04c0 .77.88 1.23 1.5.78l7-5.02a.96.96 0 0 0 0-1.56l-7-5.02z" />
            </svg>
          )
        }
        {...props}
      />
    );
  }
);
MediaForwardButton.displayName = "MediaForwardButton";

/**
- @component MediaSkipButton
- @description Next Track / Chapter skip control button (`Skip`), usable standalone or inside `<MediaControls>`.
 */
export const MediaSkipButton = forwardRef<HTMLButtonElement, MediaControlButtonProps>(
  ({ label = "Skip", tier = "subtle", icon, onTrigger, ...props }, ref): JSX.Element => {
    const ctx = useOptionalMediaControlsContext();
    return (
      <MediaControlButton
        ref={ref}
        actionName="skip"
        tier={tier}
        label={label}
        onTrigger={onTrigger ?? ctx?.nextTrack}
        icon={
          icon || (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M5.6 5.4c-.65-.45-1.6.02-1.6.82v11.56c0 .8.95 1.27 1.6.82l8.6-5.78a1 1 0 0 0 0-1.64L5.6 5.4z" />
              <rect x="16.4" y="5" width="2.6" height="14" rx="1" />
            </svg>
          )
        }
        {...props}
      />
    );
  }
);
MediaSkipButton.displayName = "MediaSkipButton";

/* -------------------------------------------------------------------------- */
/* PROGRESS TRACK, CURRENT TIME, TOTAL TIME & AUXILIARY SUBCOMPONENTS         */
/* -------------------------------------------------------------------------- */

/**
- @interface MediaProgressTrackProps
- @description Props configuring the standalone-ready scrubbable `MediaProgressTrack` subcomponent.
 */
export interface MediaProgressTrackProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onClick" | "onChange">,
    MediaThemeProps {
  /** Current playback offset in seconds (overrides `MediaControls` context when passed directly). */
  currentTime?: number;
  /** Total media duration in seconds (overrides `MediaControls` context when passed directly). */
  duration?: number;
  /** Buffered media horizon in seconds rendered behind the active fill bar. */
  bufferedTime?: number;
  /** Optional array of `MediaChapter` markers rendered as ticks with chapter names in the hover tooltip. */
  chapters?: MediaChapter[];
  /** Locks scrubbing and renders a full live-stream bar when `true`. @default false */
  isLive?: boolean;
  /** Displays the floating timestamp + chapter preview tooltip on hover and drag. @default true */
  showTooltip?: boolean;
  /** Disables user scrubbing and keyboard seeking. @default false */
  disabled?: boolean;
  /** Hold duration in milliseconds required before `onLongClick` fires on the timeline. @default 500 */
  longPressDelay?: number;
  /** Callback fired continuously or on release when the user scrubs or clicks to a new timestamp. */
  onSeek?: (timeSeconds: number, percent: number) => void;
  /** Click handler receiving the pointer event and target seek timestamp in seconds. */
  onClick?: (e: React.MouseEvent<HTMLDivElement>, seekTimeSeconds: number) => void;
  /** Hover handler receiving the pointer event and hovered timestamp in seconds. */
  onHover?: (e: React.MouseEvent<HTMLDivElement>, hoverTimeSeconds: number) => void;
  /** Long-press handler receiving the press event and pressed timestamp in seconds. */
  onLongClick?: (
    e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>,
    timeSeconds: number
  ) => void;
}

/**
- @component MediaProgressTrack
- @description Accessible, pointer-captured timeline scrubber supporting buffered ranges, chapter ticks,
- floating hover/scrub tooltips, keyboard navigation, and standalone mounting.
 */
export const MediaProgressTrack = forwardRef<HTMLDivElement, MediaProgressTrackProps>(
  (
    {
      currentTime: propCurrent,
      duration: propDuration,
      bufferedTime: propBuffered,
      chapters: propChapters,
      isLive: propLive,
      showTooltip = true,
      disabled: propDisabled,
      longPressDelay = 500,
      onSeek,
      onClick,
      onHover,
      onLongClick,
      design,
      variant,
      trueGlass,
      dropShadow,
      fontFamily,
      monoFontFamily,
      darkMode,
      darkModeColors,
      accentColor,
      darkAccentColor,
      backgroundColor,
      darkBackgroundColor,
      textColor,
      darkTextColor,
      elevation,
      neuIntensity,
      lightSource,
      size,
      className = "",
      style,
      ...props
    },
    ref
  ): JSX.Element => {
    const ctx = useOptionalMediaControlsContext();
    const trackBoxRef = useRef<HTMLDivElement | null>(null);
    const standaloneRef = useRef<HTMLDivElement | null>(null);
    const longTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const [scrubSeconds, setScrubSeconds] = useState<number | null>(null);
    const [hoverSeconds, setHoverSeconds] = useState<number | null>(null);
    const [tooltipPercent, setTooltipPercent] = useState<number>(0);

    const activeDuration = Math.max(0, propDuration ?? ctx?.duration ?? 0);
    const activeCurrent = Math.min(
      activeDuration || Infinity,
      Math.max(0, scrubSeconds ?? propCurrent ?? ctx?.currentTime ?? 0)
    );
    const activeBuffered = Math.max(0, propBuffered ?? ctx?.bufferedTime ?? 0);
    const activeChapters = propChapters ?? ctx?.chapters;
    const activeLive = Boolean(propLive ?? ctx?.isLive);
    const isDisabled = Boolean(propDisabled ?? ctx?.disabled);

    const hasLocalTheme = Boolean(
      !ctx || design || variant || darkMode !== undefined || backgroundColor || darkBackgroundColor
    );

    const surface = useResolvedSurfaceVars(
      {
        design: design ?? variant ?? ctx?.design,
        darkMode: darkMode ?? ctx?.darkMode,
        trueGlass: trueGlass ?? ctx?.trueGlass,
        dropShadow,
        fontFamily,
        monoFontFamily,
        darkModeColors,
        accentColor,
        darkAccentColor,
        backgroundColor,
        darkBackgroundColor,
        textColor,
        darkTextColor,
        elevation,
        neuIntensity,
        lightSource,
        size: size ?? ctx?.size,
      },
      standaloneRef,
      hasLocalTheme
    );

    const computeTimeFromClientX = useCallback(
      (clientX: number): { seconds: number; pct: number } => {
        const el = trackBoxRef.current;
        if (!el || activeDuration <= 0) return { seconds: 0, pct: 0 };
        const rect = el.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
        return { seconds: ratio * activeDuration, pct: ratio * 100 };
      },
      [activeDuration]
    );

    const commitSeek = useCallback(
      (seconds: number, pct: number) => {
        ctx?.seek(seconds);
        onSeek?.(seconds, pct);
      },
      [ctx, onSeek]
    );

    const progressPct = activeLive
      ? 100
      : activeDuration > 0
        ? Math.min(100, Math.max(0, (activeCurrent / activeDuration) * 100))
        : 0;

    const bufferedPct =
      activeDuration > 0 ? Math.min(100, Math.max(0, (activeBuffered / activeDuration) * 100)) : 0;

    const previewTime = scrubSeconds ?? hoverSeconds;
    const previewChapter =
      previewTime !== null ? resolveActiveChapter(activeChapters, previewTime) : undefined;

    const trackNode = (
      <div
        ref={(node) => {
          trackBoxRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
        }}
        role="slider"
        tabIndex={isDisabled || activeLive ? -1 : 0}
        aria-label={props["aria-label"] || "Seek timeline"}
        aria-valuemin={0}
        aria-valuemax={Math.round(activeDuration)}
        aria-valuenow={Math.round(activeCurrent)}
        aria-valuetext={`${formatMediaTime(activeCurrent)} of ${formatMediaTime(activeDuration)}`}
        aria-disabled={isDisabled || undefined}
        className={`mito-mctrl-track-hitbox ${isDisabled ? "is-disabled" : ""} ${
          scrubSeconds !== null ? "is-scrubbing" : ""
        } ${className}`.trim()}
        style={!hasLocalTheme ? style : undefined}
        onPointerDown={(e) => {
          if (isDisabled || activeLive) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          const { seconds, pct } = computeTimeFromClientX(e.clientX);
          setScrubSeconds(seconds);
          setTooltipPercent(pct);
          commitSeek(seconds, pct);

          if (onLongClick) {
            if (longTimerRef.current) clearTimeout(longTimerRef.current);
            longTimerRef.current = setTimeout(() => {
              onLongClick(e as unknown as React.MouseEvent<HTMLDivElement>, seconds);
            }, longPressDelay);
          }
        }}
        onPointerMove={(e) => {
          if (isDisabled || activeLive) return;
          const { seconds, pct } = computeTimeFromClientX(e.clientX);
          setHoverSeconds(seconds);
          setTooltipPercent(pct);
          if (scrubSeconds !== null) {
            setScrubSeconds(seconds);
            commitSeek(seconds, pct);
          }
        }}
        onPointerUp={(e) => {
          if (longTimerRef.current) clearTimeout(longTimerRef.current);
          if (scrubSeconds !== null) {
            e.currentTarget.releasePointerCapture?.(e.pointerId);
            setScrubSeconds(null);
          }
        }}
        onMouseEnter={(e) => {
          if (isDisabled) return;
          const { seconds, pct } = computeTimeFromClientX(e.clientX);
          setHoverSeconds(seconds);
          setTooltipPercent(pct);
          onHover?.(e, seconds);
        }}
        onMouseLeave={() => {
          if (longTimerRef.current) clearTimeout(longTimerRef.current);
          setHoverSeconds(null);
        }}
        onClick={(e) => {
          if (isDisabled || activeLive) return;
          const { seconds } = computeTimeFromClientX(e.clientX);
          onClick?.(e, seconds);
        }}
        onKeyDown={(e) => {
          if (isDisabled || activeLive || activeDuration <= 0) return;
          const step = Math.max(5, Math.round(activeDuration * 0.02));
          if (e.key === "ArrowRight") {
            e.preventDefault();
            const next = Math.min(activeDuration, activeCurrent + step);
            commitSeek(next, (next / activeDuration) * 100);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            const next = Math.max(0, activeCurrent - step);
            commitSeek(next, (next / activeDuration) * 100);
          } else if (e.key === "Home") {
            e.preventDefault();
            commitSeek(0, 0);
          } else if (e.key === "End") {
            e.preventDefault();
            commitSeek(activeDuration, 100);
          }
        }}
        {...props}
      >
        {showTooltip && !activeLive && previewTime !== null && activeDuration > 0 && (
          <div
            className="mito-mctrl-tooltip"
            style={{ left: `${Math.min(94, Math.max(6, tooltipPercent))}%` }}
            aria-hidden="true"
          >
            {formatMediaTime(previewTime, activeDuration >= 3600)}
            {previewChapter ? ` • ${previewChapter.title}` : ""}
          </div>
        )}

        <div className="mito-mctrl-track-well">
          {bufferedPct > 0 && (
            <div className="mito-mctrl-track-buffered" style={{ width: `${bufferedPct}%` }} />
          )}
          <div className="mito-mctrl-track-fill" style={{ width: `${progressPct}%` }} />
          {activeChapters &&
            activeDuration > 0 &&
            activeChapters.map((ch) => {
              const leftPct = (ch.startTimeSeconds / activeDuration) * 100;
              if (leftPct <= 0.5 || leftPct >= 99.5) return null;
              return (
                <span
                  key={ch.id}
                  className="mito-mctrl-chapter-tick"
                  style={{ left: `${leftPct}%` }}
                />
              );
            })}
        </div>

        {!activeLive && <span className="mito-mctrl-thumb" style={{ left: `${progressPct}%` }} />}
      </div>
    );

    if (!hasLocalTheme && ctx) {
      return trackNode;
    }

    return (
      <div
        ref={standaloneRef}
        className={`mito-mctrl-scope mito-mctrl-standalone mito-mctrl-design-${
          surface.resolvedDesign
        } ${surface.resolvedDark ? "mito-mctrl-dark" : ""} ${
          surface.resolvedTrueGlass ? "mito-mctrl-glass" : ""
        }`.trim()}
        style={{ width: "100%", ...surface.cssVars, ...style }}
      >
        {!ctx && <style dangerouslySetInnerHTML={{ __html: MEDIA_CONTROLS_STYLES }} />}
        {trackNode}
      </div>
    );
  }
);
MediaProgressTrack.displayName = "MediaProgressTrack";

/**
- @interface MediaTimeDisplayProps
- @description Props configuring `MediaCurrentTime` (`Current MinuteSeconds`) and `MediaTotalTime` (`Total MinuteSeconds`).
 */
export interface MediaTimeDisplayProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, "onClick">,
    MediaThemeProps {
  /** Explicit numeric timestamp in seconds (overrides `MediaControls` context when passed directly). */
  seconds?: number;
  /** Total duration in seconds used when displaying remaining negative time (`-MM:SS`). */
  durationSeconds?: number;
  /** Display mode (`'elapsed'`, `'remaining'`, or `'total'`). @default 'elapsed' */
  mode?: "elapsed" | "remaining" | "total";
  /** Allows clicking `MediaCurrentTime` to toggle between elapsed (`15:23`) and remaining (`-19:17`) formats. @default true */
  toggleRemainingOnClick?: boolean;
  /** Forces `H:MM:SS` formatting even when under 1 hour. @default false */
  forceHours?: boolean;
  /** Hold duration in milliseconds required before `onLongClick` fires. @default 500 */
  longPressDelay?: number;
  /** Click handler receiving the event, formatted timecode string, and raw numeric seconds. */
  onClick?: (
    e: React.MouseEvent<HTMLSpanElement>,
    formattedTime: string,
    rawSeconds: number
  ) => void;
  /** Hover handler receiving the event, formatted timecode string, and raw numeric seconds. */
  onHover?: (
    e: React.MouseEvent<HTMLSpanElement>,
    formattedTime: string,
    rawSeconds: number
  ) => void;
  /** Long-press handler receiving the press event, formatted timecode string, and raw numeric seconds. */
  onLongClick?: (
    e: React.MouseEvent<HTMLSpanElement> | React.TouchEvent<HTMLSpanElement>,
    formattedTime: string,
    rawSeconds: number
  ) => void;
  /** Delegates rendering to the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
- @component MediaCurrentTime
- @description Renders the live `Current Minute:Seconds` timestamp (`15:23`), supporting click-to-toggle remaining time (`-19:17`) and standalone usage.
 */
export const MediaCurrentTime = forwardRef<HTMLSpanElement, MediaTimeDisplayProps>(
  (
    {
      seconds: propSeconds,
      durationSeconds: propDuration,
      mode = "elapsed",
      toggleRemainingOnClick = true,
      forceHours: propForceHours,
      longPressDelay = 500,
      onClick,
      onHover,
      onLongClick,
      asChild = false,
      design,
      variant,
      darkMode,
      fontFamily,
      monoFontFamily,
      textColor,
      darkTextColor,
      accentColor,
      darkAccentColor,
      className = "",
      style,
      onMouseDown,
      onMouseUp,
      onMouseEnter,
      onMouseLeave,
      onTouchStart,
      onTouchEnd,
      ...props
    },
    ref
  ): JSX.Element => {
    const ctx = useOptionalMediaControlsContext();
    const hostRef = useRef<HTMLSpanElement | null>(null);
    const [showRemaining, setShowRemaining] = useState<boolean>(mode === "remaining");

    useEffect(() => {
      setShowRemaining(mode === "remaining");
    }, [mode]);

    const currentSec = propSeconds ?? ctx?.currentTime ?? 0;
    const totalSec = propDuration ?? ctx?.duration ?? 0;
    const useHours = Boolean(propForceHours ?? ctx?.forceHours ?? totalSec >= 3600);

    const formatted =
      ctx?.isLive
        ? "LIVE"
        : showRemaining && totalSec > 0
          ? `-${formatMediaTime(Math.max(0, totalSec - currentSec), useHours)}`
          : formatMediaTime(currentSec, useHours);

    const surface = useResolvedSurfaceVars(
      {
        design: design ?? variant ?? ctx?.design,
        darkMode: darkMode ?? ctx?.darkMode,
        fontFamily,
        monoFontFamily,
        textColor,
        darkTextColor,
        accentColor,
        darkAccentColor,
      },
      hostRef,
      !ctx
    );

    const handlers = usePressAndHoverHandlers<HTMLSpanElement, string>({
      longPressDelay,
      payload: formatted,
      onPrimaryAction: toggleRemainingOnClick ? () => setShowRemaining((p) => !p) : undefined,
      onClick: onClick ? (e, str) => onClick(e, str, currentSec) : undefined,
      onHover: onHover ? (e, str) => onHover(e, str, currentSec) : undefined,
      onLongClick: onLongClick ? (e, str) => onLongClick(e, str, currentSec) : undefined,
      onMouseDown,
      onMouseUp,
      onMouseEnter,
      onMouseLeave,
      onTouchStart,
      onTouchEnd,
    });

    const Comp = asChild ? Slot : "span";

    return (
      <Comp
        ref={(node: HTMLSpanElement | null) => {
          hostRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) (ref as React.MutableRefObject<HTMLSpanElement | null>).current = node;
        }}
        title={toggleRemainingOnClick ? "Click to toggle elapsed / remaining time" : undefined}
        className={`${!ctx ? "mito-mctrl-scope " : ""}mito-mctrl-time ${
          toggleRemainingOnClick ? "is-clickable" : ""
        } ${className}`.trim()}
        style={{ ...(!ctx ? surface.cssVars : {}), ...style }}
        {...handlers}
        {...props}
      >
        {!ctx && <style dangerouslySetInnerHTML={{ __html: MEDIA_CONTROLS_STYLES }} />}
        {formatted}
      </Comp>
    );
  }
);
MediaCurrentTime.displayName = "MediaCurrentTime";

/**
- @component MediaTotalTime
- @description Renders the formatted `Total Minute:Seconds` duration (`34:40`), usable standalone or inside `<MediaControls>`.
 */
export const MediaTotalTime = forwardRef<HTMLSpanElement, MediaTimeDisplayProps>(
  (
    {
      seconds: propSeconds,
      durationSeconds,
      forceHours: propForceHours,
      longPressDelay = 500,
      onClick,
      onHover,
      onLongClick,
      asChild = false,
      design,
      variant,
      darkMode,
      fontFamily,
      monoFontFamily,
      textColor,
      darkTextColor,
      className = "",
      style,
      onMouseDown,
      onMouseUp,
      onMouseEnter,
      onMouseLeave,
      onTouchStart,
      onTouchEnd,
      ...props
    },
    ref
  ): JSX.Element => {
    const ctx = useOptionalMediaControlsContext();
    const hostRef = useRef<HTMLSpanElement | null>(null);
    const totalSec = propSeconds ?? durationSeconds ?? ctx?.duration ?? 0;
    const useHours = Boolean(propForceHours ?? ctx?.forceHours ?? totalSec >= 3600);
    const formatted = ctx?.isLive ? "STREAM" : formatMediaTime(totalSec, useHours);

    const surface = useResolvedSurfaceVars(
      {
        design: design ?? variant ?? ctx?.design,
        darkMode: darkMode ?? ctx?.darkMode,
        fontFamily,
        monoFontFamily,
        textColor,
        darkTextColor,
      },
      hostRef,
      !ctx
    );

    const handlers = usePressAndHoverHandlers<HTMLSpanElement, string>({
      longPressDelay,
      payload: formatted,
      onClick: onClick ? (e, str) => onClick(e, str, totalSec) : undefined,
      onHover: onHover ? (e, str) => onHover(e, str, totalSec) : undefined,
      onLongClick: onLongClick ? (e, str) => onLongClick(e, str, totalSec) : undefined,
      onMouseDown,
      onMouseUp,
      onMouseEnter,
      onMouseLeave,
      onTouchStart,
      onTouchEnd,
    });

    const Comp = asChild ? Slot : "span";

    return (
      <Comp
        ref={(node: HTMLSpanElement | null) => {
          hostRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) (ref as React.MutableRefObject<HTMLSpanElement | null>).current = node;
        }}
        className={`${!ctx ? "mito-mctrl-scope " : ""}mito-mctrl-time ${className}`.trim()}
        style={{ ...(!ctx ? surface.cssVars : {}), ...style }}
        {...handlers}
        {...props}
      >
        {!ctx && <style dangerouslySetInnerHTML={{ __html: MEDIA_CONTROLS_STYLES }} />}
        {formatted}
      </Comp>
    );
  }
);
MediaTotalTime.displayName = "MediaTotalTime";

/**
- @interface MediaSubContainerProps
- @description Shared container props for composite layout groups (`MediaButtonGroup`, `MediaProgressSection`).
 */
export interface MediaSubContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Delegates element rendering to its immediate child via Radix Slot. @default false */
  asChild?: boolean;
}

/**
- @component MediaButtonGroup
- @description Composite flex container housing transport buttons (`Back`, `Rewind`, `PlayPause`, `Stop`, `Forward`, `Skip`).
 */
export const MediaButtonGroup = forwardRef<HTMLDivElement, MediaSubContainerProps>(
  ({ asChild = false, className = "", ...props }, ref): JSX.Element => {
    const Comp = asChild ? Slot : "div";
    return <Comp ref={ref} className={`mito-mctrl-buttons-row ${className}`.trim()} {...props} />;
  }
);
MediaButtonGroup.displayName = "MediaButtonGroup";

/**
- @component MediaProgressSection
- @description Composite progress container pairing `MediaProgressTrack` with `MediaCurrentTime` and `MediaTotalTime`.
 */
export const MediaProgressSection = forwardRef<HTMLDivElement, MediaSubContainerProps>(
  ({ asChild = false, className = "", children, ...props }, ref): JSX.Element => {
    const ctx = useOptionalMediaControlsContext();
    const Comp = asChild ? Slot : "div";

    return (
      <Comp ref={ref} className={`mito-mctrl-progress-section ${className}`.trim()} {...props}>
        {children ? (
          children
        ) : (
          <>
            <MediaProgressTrack />
            <div className="mito-mctrl-times-row">
              <MediaCurrentTime />
              {ctx && <MediaTotalTime />}
            </div>
          </>
        )}
      </Comp>
    );
  }
);
MediaProgressSection.displayName = "MediaProgressSection";

/**
- @interface MediaVolumeControlProps
- @description Props configuring the mute button and continuous volume slider subcomponent.
 */
export interface MediaVolumeControlProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onVolumeChange"> {
  /** Controlled volume (`0` to `1`) when used standalone. */
  volume?: number;
  /** Controlled mute flag when used standalone. */
  muted?: boolean;
  /** Callback invoked when the volume slider or mute button changes. */
  onVolumeChange?: (volume: number, muted: boolean) => void;
  /** Hides the continuous range input so only the Mute/Unmute button renders. @default false */
  muteButtonOnly?: boolean;
}

/**
- @component MediaVolumeControl
- @description Tactile Mute/Unmute transport button paired with an accessible variant-styled volume slider.
 */
export const MediaVolumeControl = forwardRef<HTMLDivElement, MediaVolumeControlProps>(
  (
    {
      volume: propVol,
      muted: propMuted,
      onVolumeChange,
      muteButtonOnly = false,
      className = "",
      ...props
    },
    ref
  ): JSX.Element => {
    const ctx = useOptionalMediaControlsContext();
    const [localVol, setLocalVol] = useState<number>(1);
    const [localMuted, setLocalMuted] = useState<boolean>(false);

    const activeVol = propVol ?? ctx?.volume ?? localVol;
    const activeMuted = Boolean(propMuted ?? ctx?.muted ?? localMuted);
    const effectiveVol = activeMuted ? 0 : activeVol;
    const volPct = `${Math.round(effectiveVol * 100)}%`;

    return (
      <div ref={ref} className={`mito-mctrl-volume ${className}`.trim()} {...props}>
        <MediaControlButton
          actionName={activeMuted ? "unmute" : "mute"}
          tier="subtle"
          showLabel={false}
          isActive={activeMuted}
          aria-label={activeMuted ? "Unmute audio" : "Mute audio"}
          onTrigger={() => {
            if (ctx) {
              ctx.toggleMute();
            } else {
              const nextMuted = !activeMuted;
              setLocalMuted(nextMuted);
              onVolumeChange?.(activeVol, nextMuted);
            }
          }}
          icon={
            effectiveVol === 0 ? (
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                {effectiveVol > 0.5 && <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />}
              </svg>
            )
          }
        />
        {!muteButtonOnly && (
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={effectiveVol}
            aria-label="Audio volume"
            className="mito-mctrl-vol-slider"
            style={{ "--mctrl-vol-pct": volPct } as CSSProperties}
            onChange={(e) => {
              const next = Number(e.target.value);
              if (ctx) {
                ctx.setVolume(next);
              } else {
                setLocalVol(next);
                setLocalMuted(next === 0);
                onVolumeChange?.(next, next === 0);
              }
            }}
          />
        )}
      </div>
    );
  }
);
MediaVolumeControl.displayName = "MediaVolumeControl";

/**
- @component MediaSpeedButton
- @description Cycles through playback speed multipliers (`1x`, `1.25x`, `1.5x`, `2x`) for podcasts, lectures, and video streams.
 */
export const MediaSpeedButton = forwardRef<HTMLButtonElement, MediaControlButtonProps>(
  ({ label = "Speed", tier = "subtle", onTrigger, ...props }, ref): JSX.Element => {
    const ctx = useOptionalMediaControlsContext();
    const rate = ctx?.playbackRate ?? 1;
    return (
      <MediaControlButton
        ref={ref}
        actionName="speed"
        tier={tier}
        label={label}
        onTrigger={onTrigger ?? ctx?.cycleSpeed}
        aria-label={`Playback speed ${rate}x`}
        icon={<span className="mito-mctrl-speed-badge">{rate}x</span>}
        {...props}
      />
    );
  }
);
MediaSpeedButton.displayName = "MediaSpeedButton";

/**
- @interface MediaTrackInfoProps
- @description Props for the `MediaTrackInfo` composite header displaying artwork, title, artist/series, and stream codecs.
 */
export interface MediaTrackInfoProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** Primary media track, movie, or episode title. */
  title: ReactNode;
  /** Optional secondary artist, album, or episode subtitle. */
  subtitle?: ReactNode;
  /** Optional square or poster thumbnail URL. */
  artworkUrl?: string;
  /** Optional technical codec or server delivery badge (e.g., `'FLAC • Direct Play'`). */
  streamLabel?: ReactNode;
  /** Displays a live broadcast indicator pill when `true`. @default false */
  isLive?: boolean;
  /** Delegates rendering to the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
- @component MediaTrackInfo
- @description Composite header slot displaying Now Playing artwork, track/episode titles, and server stream telemetry pills.
 */
export const MediaTrackInfo = forwardRef<HTMLDivElement, MediaTrackInfoProps>(
  (
    {
      title,
      subtitle,
      artworkUrl,
      streamLabel,
      isLive = false,
      asChild = false,
      className = "",
      ...props
    },
    ref
  ): JSX.Element => {
    const Comp = asChild ? Slot : "div";
    return (
      <Comp ref={ref} className={`mito-mctrl-track-header ${className}`.trim()} {...props}>
        <div className="mito-mctrl-track-main">
          {artworkUrl && (
            <img src={artworkUrl} alt="" className="mito-mctrl-artwork" loading="lazy" />
          )}
          <div className="mito-mctrl-track-titles">
            <h4 className="mito-mctrl-track-title">{title}</h4>
            {subtitle && <p className="mito-mctrl-track-sub">{subtitle}</p>}
          </div>
        </div>

        {(streamLabel || isLive) && (
          <div className="mito-mctrl-badges-right">
            {isLive && (
              <span className="mito-mctrl-live-pill">
                <span className="mito-mctrl-live-dot" aria-hidden="true" />
                LIVE
              </span>
            )}
            {streamLabel && <span className="mito-mctrl-stream-pill">{streamLabel}</span>}
          </div>
        )}
      </Comp>
    );
  }
);
MediaTrackInfo.displayName = "MediaTrackInfo";

/* -------------------------------------------------------------------------- */
/* MASTER MEDIACONTROLS PROPS & ROOT ORCHESTRATOR                             */
/* -------------------------------------------------------------------------- */

/**
- @interface MediaControlsProps
- @description Master prop contract for `MediaControls` (and `MediaControls.Root`).
- Every prop is strictly typed and documented with rich JSDoc context for downstream MCP context-injection.
 */
export interface MediaControlsProps
  extends Omit<
      React.HTMLAttributes<HTMLDivElement>,
      | "title"
      | "onClick"
      | "onPlay"
      | "onPause"
      | "onVolumeChange"
      | "onRateChange"
      | "onEnded"
      | "onTimeUpdate"
    >,
    MediaThemeProps {
  // --- HTML MEDIA ELEMENT BINDING & PLAYBACK STATE ---
  /** Optional ref to a native `<audio>` or `<video>` DOM element for automatic two-way playback, seek, buffer, and volume synchronization. */
  mediaRef?: React.RefObject<HTMLMediaElement | null>;
  /** Controlled boolean indicating whether playback is currently active. */
  isPlaying?: boolean;
  /** Initial playing state when operating in uncontrolled mode. @default false */
  defaultPlaying?: boolean;
  /** Controlled playback position in seconds. */
  currentTime?: number;
  /** Initial playback position in seconds when operating in uncontrolled mode. @default 0 */
  defaultCurrentTime?: number;
  /** Total media duration in seconds. @default 2080 */
  duration?: number;
  /** Buffered media horizon in seconds rendered softly behind the active progress bar. @default 0 */
  bufferedTime?: number;
  /** Seek delta in seconds applied when clicking Rewind or Forward. @default 10 */
  seekStepSeconds?: number;
  /** Large seek delta in seconds applied when long-pressing Rewind or Forward (if no custom `onActionLongClick` overrides it). @default 30 */
  longSeekStepSeconds?: number;
  /** Automatically advances `currentTime` in real time while `isPlaying` is `true` when operating without a bound `mediaRef` or controlled `currentTime`. @default true */
  autoAdvance?: boolean;
  /** Restarts playback from `0:00` automatically when `currentTime` reaches `duration`. @default false */
  loop?: boolean;
  /** Controlled audio volume (`0` to `1`). */
  volume?: number;
  /** Initial audio volume (`0` to `1`) in uncontrolled mode. @default 1 */
  defaultVolume?: number;
  /** Controlled audio mute state. */
  muted?: boolean;
  /** Initial audio mute state in uncontrolled mode. @default false */
  defaultMuted?: boolean;
  /** Controlled playback speed multiplier (e.g., `1`, `1.25`, `1.5`, `2`). */
  playbackRate?: number;
  /** Available playback speed steps cycled by `MediaSpeedButton`. @default [0.75, 1, 1.25, 1.5, 2] */
  playbackRates?: number[];
  /** Optional chapter markers rendered along the timeline with chapter titles in the scrub tooltip. */
  chapters?: MediaChapter[];
  /** Enables Live-broadcast mode (disables scrubbing and displays `LIVE` status). @default false */
  isLive?: boolean;
  /** Forces `H:MM:SS` formatting on timestamps even for media shorter than 60 minutes. @default false */
  forceHours?: boolean;

  // --- LAYOUT, SUBCOMPONENT VISIBILITY & NOW PLAYING METADATA ---
  /** Structural deck arrangement (`'stacked'`, `'inline'`, or `'minimal'`). @default 'stacked' */
  layout?: MediaControlsLayout;
  /** Explicit CSS width override applied to the `MediaControls` container (e.g., `'560px'`, `'100%'`). */
  width?: string | number;
  /** Optional Now Playing track/episode metadata header rendered at the top (or left in `'inline'` mode) of the deck. */
  nowPlaying?: MediaNowPlayingMeta;
  /** Displays text micro-labels (`Back`, `Rewind`, `Stop`, `Forward`, `Skip`, `Speed`) beneath secondary buttons while keeping `Play/Pause` cleanly icon-only. @default true */
  showLabels?: boolean;
  /** Includes the `MediaBackButton` (`Back`) in the default transport bar. @default true */
  showBack?: boolean;
  /** Includes the `MediaRewindButton` (`Rewind`) in the default transport bar. @default true */
  showRewind?: boolean;
  /** Includes the `MediaStopButton` (`Stop`) in the default transport bar. @default false */
  showStop?: boolean;
  /** Includes the `MediaForwardButton` (`Forward`) in the default transport bar. @default true */
  showForward?: boolean;
  /** Includes the `MediaSkipButton` (`Skip`) in the default transport bar. @default true */
  showSkip?: boolean;
  /** Includes the `MediaProgressSection` (track + `CurrentTime` + `TotalTime`) in turnkey mode. @default true */
  showProgress?: boolean;
  /** Appends `MediaVolumeControl` to the deck in turnkey mode. @default false */
  showVolume?: boolean;
  /** Appends `MediaSpeedButton` (`1x`–`2x`) to the deck in turnkey mode. @default false */
  showSpeed?: boolean;
  /** Controls when the dual concentric neumorphic wave rings pulse behind Play/Pause (`'playing'`, `'always'`, `'never'`). @default 'playing' */
  pulseBehavior?: NeumorphicPulseBehavior;
  /** Enables keyboard shortcuts (`Space` Play/Pause, `ArrowLeft`/`ArrowRight` Seek, `M` Mute) when focused inside the deck. @default true */
  enableKeyboardShortcuts?: boolean;
  /** Disables all transport buttons and scrubbing interactions. @default false */
  disabled?: boolean;
  /** Custom trailing action nodes appended beside the transport or auxiliary controls. */
  extraControls?: ReactNode;

  // --- CUSTOMIZABLE TRANSPORT LABELS ---
  /** Custom label override for `MediaBackButton`. @default 'Back' */
  backLabel?: ReactNode;
  /** Custom label override for `MediaRewindButton`. @default 'Rewind' */
  rewindLabel?: ReactNode;
  /** Accessible `aria-label` / tooltip text override for `MediaPlayPauseButton` when paused. @default 'Play' */
  playLabel?: string;
  /** Accessible `aria-label` / tooltip text override for `MediaPlayPauseButton` when playing. @default 'Pause' */
  pauseLabel?: string;
  /** Custom label override for `MediaStopButton`. @default 'Stop' */
  stopLabel?: ReactNode;
  /** Custom label override for `MediaForwardButton`. @default 'Forward' */
  forwardLabel?: ReactNode;
  /** Custom label override for `MediaSkipButton`. @default 'Skip' */
  skipLabel?: ReactNode;

  // --- INTERACTION & MEDIA TELEMETRY CALLBACKS ---
  /** Hold duration in milliseconds required to trigger `onLongClick` or `onActionLongClick`. @default 500 */
  longPressDelay?: number;
  /** Container click handler receiving the mouse event and live `MediaTelemetrySnapshot`. */
  onClick?: (e: React.MouseEvent<HTMLDivElement>, telemetry: MediaTelemetrySnapshot) => void;
  /** Container hover handler receiving the mouse event and live `MediaTelemetrySnapshot`. */
  onHover?: (e: React.MouseEvent<HTMLDivElement>, telemetry: MediaTelemetrySnapshot) => void;
  /** Container long-press handler receiving the press event and live `MediaTelemetrySnapshot`. */
  onLongClick?: (
    e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>,
    telemetry: MediaTelemetrySnapshot
  ) => void;
  /** Unified transport button click listener receiving the `MediaControlAction` name, event, and telemetry. */
  onActionClick?: (
    action: MediaControlAction,
    e: React.MouseEvent<HTMLButtonElement>,
    telemetry: MediaTelemetrySnapshot
  ) => void;
  /** Unified transport button hover listener receiving the `MediaControlAction` name, event, and telemetry. */
  onActionHover?: (
    action: MediaControlAction,
    e: React.MouseEvent<HTMLButtonElement>,
    telemetry: MediaTelemetrySnapshot
  ) => void;
  /** Unified transport button long-click listener receiving the `MediaControlAction` name, event, and telemetry. */
  onActionLongClick?: (
    action: MediaControlAction,
    e: React.MouseEvent<HTMLButtonElement> | React.TouchEvent<HTMLButtonElement>,
    telemetry: MediaTelemetrySnapshot
  ) => void;
  /** Fired whenever playback starts. */
  onPlay?: (telemetry: MediaTelemetrySnapshot) => void;
  /** Fired whenever playback pauses. */
  onPause?: (telemetry: MediaTelemetrySnapshot) => void;
  /** Fired whenever Play/Pause toggles. */
  onPlayPause?: (isPlaying: boolean, telemetry: MediaTelemetrySnapshot) => void;
  /** Fired when Stop is triggered. */
  onStop?: (telemetry: MediaTelemetrySnapshot) => void;
  /** Fired when `Back` is clicked (restarts track if `currentTime > 3s`, or delegates to previous item). */
  onPrevious?: (telemetry: MediaTelemetrySnapshot) => void;
  /** Fired when `Skip` is clicked to advance to the next item in a playlist or queue. */
  onNext?: (telemetry: MediaTelemetrySnapshot) => void;
  /** Fired when `Rewind` is clicked. */
  onRewind?: (nextTimeSeconds: number, telemetry: MediaTelemetrySnapshot) => void;
  /** Fired when `Forward` is clicked. */
  onFastForward?: (nextTimeSeconds: number, telemetry: MediaTelemetrySnapshot) => void;
  /** Fired whenever the user scrubs or seeks to a new timestamp in seconds. */
  onSeek?: (timeSeconds: number, telemetry: MediaTelemetrySnapshot) => void;
  /** Fired as `currentTime` progresses during playback. */
  onTimeChange?: (currentTimeSeconds: number, telemetry: MediaTelemetrySnapshot) => void;
  /** Fired when volume or mute state changes. */
  onVolumeChange?: (volume: number, muted: boolean, telemetry: MediaTelemetrySnapshot) => void;
  /** Fired when the playback speed multiplier changes. */
  onRateChange?: (playbackRate: number, telemetry: MediaTelemetrySnapshot) => void;
  /** Fired when playback reaches `duration` and finishes (when `loop` is `false`). */
  onEnded?: (telemetry: MediaTelemetrySnapshot) => void;
  /** Delegates root container rendering to its immediate child via Radix Slot. @default false */
  asChild?: boolean;
}

const MediaControlsBase = forwardRef<MediaControlsHandle, MediaControlsProps>(
  (
    {
      mediaRef,
      isPlaying: controlledPlaying,
      defaultPlaying = false,
      currentTime: controlledTime,
      defaultCurrentTime = 0,
      duration: propDuration = 2080,
      bufferedTime: propBuffered = 0,
      seekStepSeconds = 10,
      longSeekStepSeconds = 30,
      autoAdvance = true,
      loop = false,
      volume: controlledVolume,
      defaultVolume = 1,
      muted: controlledMuted,
      defaultMuted = false,
      playbackRate: controlledRate,
      playbackRates = [0.75, 1, 1.25, 1.5, 2],
      chapters,
      isLive = false,
      forceHours = false,
      layout = "stacked",
      width,
      nowPlaying,
      showLabels = true,
      showBack = true,
      showRewind = true,
      showStop = false,
      showForward = true,
      showSkip = true,
      showProgress = true,
      showVolume = false,
      showSpeed = false,
      pulseBehavior = "playing",
      enableKeyboardShortcuts = true,
      disabled = false,
      extraControls,
      backLabel = "Back",
      rewindLabel = "Rewind",
      playLabel = "Play",
      pauseLabel = "Pause",
      stopLabel = "Stop",
      forwardLabel = "Forward",
      skipLabel = "Skip",
      longPressDelay = 500,
      onClick,
      onHover,
      onLongClick,
      onActionClick,
      onActionHover,
      onActionLongClick,
      onPlay,
      onPause,
      onPlayPause,
      onStop,
      onPrevious,
      onNext,
      onRewind,
      onFastForward,
      onSeek,
      onTimeChange,
      onVolumeChange,
      onRateChange,
      onEnded,
      design,
      variant,
      trueGlass = false,
      dropShadow,
      fontFamily,
      monoFontFamily,
      darkMode = false,
      darkModeColors,
      accentColor,
      darkAccentColor,
      backgroundColor,
      darkBackgroundColor,
      textColor,
      darkTextColor,
      elevation = 8,
      neuIntensity = 1,
      lightSource = "top-left",
      size = "md",
      asChild = false,
      className = "",
      style,
      onMouseDown,
      onMouseUp,
      onMouseEnter,
      onMouseLeave,
      onTouchStart,
      onTouchEnd,
      onKeyDown,
      children,
      ...props
    },
    ref
  ): JSX.Element => {
    const rootRef = useRef<HTMLDivElement | null>(null);

    const [internalPlaying, setInternalPlaying] = useState<boolean>(defaultPlaying);
    const [internalTime, setInternalTime] = useState<number>(defaultCurrentTime);
    const [mediaDuration, setMediaDuration] = useState<number | null>(null);
    const [mediaBuffered, setMediaBuffered] = useState<number | null>(null);
    const [internalVolume, setInternalVolume] = useState<number>(defaultVolume);
    const [internalMuted, setInternalMuted] = useState<boolean>(defaultMuted);
    const [internalRate, setInternalRate] = useState<number>(1);

    const activePlaying = controlledPlaying !== undefined ? controlledPlaying : internalPlaying;
    const activeDuration = Math.max(0, mediaDuration ?? propDuration);
    const activeTime = Math.min(
      activeDuration || Infinity,
      Math.max(0, controlledTime !== undefined ? controlledTime : internalTime)
    );
    const activeBuffered = mediaBuffered ?? propBuffered;
    const activeVolume = controlledVolume !== undefined ? controlledVolume : internalVolume;
    const activeMuted = controlledMuted !== undefined ? controlledMuted : internalMuted;
    const activeRate = controlledRate !== undefined ? controlledRate : internalRate;

    const buildSnapshot = useCallback(
      (overrides: Partial<MediaTelemetrySnapshot> = {}): MediaTelemetrySnapshot => {
        const cur = overrides.currentTime ?? activeTime;
        const dur = overrides.duration ?? activeDuration;
        return {
          isPlaying: overrides.isPlaying ?? activePlaying,
          currentTime: cur,
          duration: dur,
          bufferedTime: overrides.bufferedTime ?? activeBuffered,
          progressPercent: dur > 0 ? Math.min(100, Math.max(0, (cur / dur) * 100)) : 0,
          volume: overrides.volume ?? activeVolume,
          muted: overrides.muted ?? activeMuted,
          playbackRate: overrides.playbackRate ?? activeRate,
          activeChapter: resolveActiveChapter(chapters, cur),
        };
      },
      [
        activeTime,
        activeDuration,
        activePlaying,
        activeBuffered,
        activeVolume,
        activeMuted,
        activeRate,
        chapters,
      ]
    );

    // Sync two-way with native <audio> or <video> element if `mediaRef` is supplied
    useEffect(() => {
      const el = mediaRef?.current;
      if (!el) return;

      const syncMeta = () => {
        if (Number.isFinite(el.duration) && el.duration > 0) {
          setMediaDuration(el.duration);
        }
      };
      const syncTime = () => {
        setInternalTime(el.currentTime);
        if (el.buffered && el.buffered.length > 0) {
          setMediaBuffered(el.buffered.end(el.buffered.length - 1));
        }
      };
      const syncPlay = () => setInternalPlaying(true);
      const syncPause = () => setInternalPlaying(false);
      const syncVolume = () => {
        setInternalVolume(el.volume);
        setInternalMuted(el.muted);
      };
      const syncRate = () => setInternalRate(el.playbackRate);
      const syncEnded = () => {
        if (loop) {
          el.currentTime = 0;
          void el.play();
        } else {
          setInternalPlaying(false);
          onEnded?.(
            buildSnapshot({ isPlaying: false, currentTime: el.duration || activeDuration })
          );
        }
      };

      syncMeta();
      syncTime();
      syncVolume();
      syncRate();

      el.addEventListener("loadedmetadata", syncMeta);
      el.addEventListener("durationchange", syncMeta);
      el.addEventListener("timeupdate", syncTime);
      el.addEventListener("progress", syncTime);
      el.addEventListener("play", syncPlay);
      el.addEventListener("pause", syncPause);
      el.addEventListener("volumechange", syncVolume);
      el.addEventListener("ratechange", syncRate);
      el.addEventListener("ended", syncEnded);

      return () => {
        el.removeEventListener("loadedmetadata", syncMeta);
        el.removeEventListener("durationchange", syncMeta);
        el.removeEventListener("timeupdate", syncTime);
        el.removeEventListener("progress", syncTime);
        el.removeEventListener("play", syncPlay);
        el.removeEventListener("pause", syncPause);
        el.removeEventListener("volumechange", syncVolume);
        el.removeEventListener("ratechange", syncRate);
        el.removeEventListener("ended", syncEnded);
      };
    }, [mediaRef, loop, activeDuration, buildSnapshot, onEnded]);

    // Autonomous real-time ticker when no `mediaRef` or controlled `currentTime` is bound
    useEffect(() => {
      if (
        !autoAdvance ||
        mediaRef?.current ||
        controlledTime !== undefined ||
        !activePlaying ||
        disabled ||
        isLive ||
        activeDuration <= 0
      ) {
        return;
      }

      const tickMs = 250;
      const timer = setInterval(() => {
        setInternalTime((prev) => {
          const next = prev + (tickMs / 1000) * activeRate;
          if (next >= activeDuration) {
            if (loop) {
              onTimeChange?.(0, buildSnapshot({ currentTime: 0 }));
              return 0;
            }
            setInternalPlaying(false);
            const snap = buildSnapshot({ isPlaying: false, currentTime: activeDuration });
            onTimeChange?.(activeDuration, snap);
            onEnded?.(snap);
            return activeDuration;
          }
          onTimeChange?.(next, buildSnapshot({ currentTime: next }));
          return next;
        });
      }, tickMs);

      return () => clearInterval(timer);
    }, [
      autoAdvance,
      mediaRef,
      controlledTime,
      activePlaying,
      disabled,
      isLive,
      activeDuration,
      activeRate,
      loop,
      buildSnapshot,
      onTimeChange,
      onEnded,
    ]);

    const play = useCallback(() => {
      if (disabled) return;
      if (mediaRef?.current) {
        void mediaRef.current.play();
      } else if (controlledPlaying === undefined) {
        if (activeDuration > 0 && activeTime >= activeDuration) {
          setInternalTime(0);
        }
        setInternalPlaying(true);
      }
      const snap = buildSnapshot({ isPlaying: true });
      onPlay?.(snap);
      onPlayPause?.(true, snap);
    }, [
      disabled,
      mediaRef,
      controlledPlaying,
      activeDuration,
      activeTime,
      buildSnapshot,
      onPlay,
      onPlayPause,
    ]);

    const pause = useCallback(() => {
      if (disabled) return;
      if (mediaRef?.current) {
        mediaRef.current.pause();
      } else if (controlledPlaying === undefined) {
        setInternalPlaying(false);
      }
      const snap = buildSnapshot({ isPlaying: false });
      onPause?.(snap);
      onPlayPause?.(false, snap);
    }, [disabled, mediaRef, controlledPlaying, buildSnapshot, onPause, onPlayPause]);

    const togglePlay = useCallback(() => {
      if (activePlaying) pause();
      else play();
    }, [activePlaying, pause, play]);

    const seek = useCallback(
      (targetSeconds: number) => {
        if (disabled || isLive) return;
        const clamped = Math.min(activeDuration || Infinity, Math.max(0, targetSeconds));
        if (mediaRef?.current) {
          mediaRef.current.currentTime = clamped;
        }
        if (controlledTime === undefined) {
          setInternalTime(clamped);
        }
        const snap = buildSnapshot({ currentTime: clamped });
        onSeek?.(clamped, snap);
        onTimeChange?.(clamped, snap);
      },
      [
        disabled,
        isLive,
        activeDuration,
        mediaRef,
        controlledTime,
        buildSnapshot,
        onSeek,
        onTimeChange,
      ]
    );

    const stop = useCallback(() => {
      if (disabled) return;
      if (mediaRef?.current) {
        mediaRef.current.pause();
        mediaRef.current.currentTime = 0;
      }
      if (controlledPlaying === undefined) setInternalPlaying(false);
      if (controlledTime === undefined) setInternalTime(0);
      const snap = buildSnapshot({ isPlaying: false, currentTime: 0 });
      onStop?.(snap);
      onPlayPause?.(false, snap);
    }, [disabled, mediaRef, controlledPlaying, controlledTime, buildSnapshot, onStop, onPlayPause]);

    const rewind = useCallback(
      (customDelta?: number) => {
        if (disabled || isLive) return;
        const delta = customDelta ?? seekStepSeconds;
        const next = Math.max(0, activeTime - delta);
        seek(next);
        onRewind?.(next, buildSnapshot({ currentTime: next }));
      },
      [disabled, isLive, seekStepSeconds, activeTime, seek, onRewind, buildSnapshot]
    );

    const fastForward = useCallback(
      (customDelta?: number) => {
        if (disabled || isLive) return;
        const delta = customDelta ?? seekStepSeconds;
        const next =
          activeDuration > 0 ? Math.min(activeDuration, activeTime + delta) : activeTime + delta;
        seek(next);
        onFastForward?.(next, buildSnapshot({ currentTime: next }));
      },
      [
        disabled,
        isLive,
        seekStepSeconds,
        activeDuration,
        activeTime,
        seek,
        onFastForward,
        buildSnapshot,
      ]
    );

    const previousTrack = useCallback(() => {
      if (disabled) return;
      if (activeTime > 3 && !onPrevious) {
        seek(0);
        return;
      }
      onPrevious?.(buildSnapshot());
    }, [disabled, activeTime, onPrevious, seek, buildSnapshot]);

    const nextTrack = useCallback(() => {
      if (disabled) return;
      onNext?.(buildSnapshot());
    }, [disabled, onNext, buildSnapshot]);

    const setVolume = useCallback(
      (vol: number) => {
        const clamped = Math.min(1, Math.max(0, vol));
        const nextMuted = clamped === 0;
        if (mediaRef?.current) {
          mediaRef.current.volume = clamped;
          mediaRef.current.muted = nextMuted;
        }
        if (controlledVolume === undefined) setInternalVolume(clamped);
        if (controlledMuted === undefined) setInternalMuted(nextMuted);
        onVolumeChange?.(
          clamped,
          nextMuted,
          buildSnapshot({ volume: clamped, muted: nextMuted })
        );
      },
      [mediaRef, controlledVolume, controlledMuted, onVolumeChange, buildSnapshot]
    );

    const toggleMute = useCallback(() => {
      const nextMuted = !activeMuted;
      if (mediaRef?.current) {
        mediaRef.current.muted = nextMuted;
      }
      if (controlledMuted === undefined) setInternalMuted(nextMuted);
      onVolumeChange?.(activeVolume, nextMuted, buildSnapshot({ muted: nextMuted }));
    }, [activeMuted, mediaRef, controlledMuted, onVolumeChange, activeVolume, buildSnapshot]);

    const setPlaybackRate = useCallback(
      (rate: number) => {
        if (mediaRef?.current) {
          mediaRef.current.playbackRate = rate;
        }
        if (controlledRate === undefined) setInternalRate(rate);
        onRateChange?.(rate, buildSnapshot({ playbackRate: rate }));
      },
      [mediaRef, controlledRate, onRateChange, buildSnapshot]
    );

    const cycleSpeed = useCallback(() => {
      const safeRates = playbackRates.length > 0 ? playbackRates : [1];
      const idx = safeRates.findIndex((r) => Math.abs(r - activeRate) < 0.01);
      const nextRate = safeRates[(idx + 1) % safeRates.length];
      setPlaybackRate(nextRate);
    }, [playbackRates, activeRate, setPlaybackRate]);

    useImperativeHandle(
      ref,
      () => ({
        play,
        pause,
        togglePlay,
        stop,
        seek,
        rewind,
        fastForward,
        setVolume,
        toggleMute,
        setPlaybackRate,
        getTelemetry: () => buildSnapshot(),
      }),
      [
        play,
        pause,
        togglePlay,
        stop,
        seek,
        rewind,
        fastForward,
        setVolume,
        toggleMute,
        setPlaybackRate,
        buildSnapshot,
      ]
    );

    const surface = useResolvedSurfaceVars(
      {
        design,
        variant,
        trueGlass,
        dropShadow,
        fontFamily,
        monoFontFamily,
        darkMode,
        darkModeColors,
        accentColor,
        darkAccentColor,
        backgroundColor,
        darkBackgroundColor,
        textColor,
        darkTextColor,
        elevation,
        neuIntensity,
        lightSource,
        size,
      },
      rootRef,
      true
    );

    const rootInteractionHandlers = usePressAndHoverHandlers<
      HTMLDivElement,
      MediaTelemetrySnapshot
    >({
      disabled,
      longPressDelay,
      payload: buildSnapshot(),
      onClick,
      onHover,
      onLongClick,
      onMouseDown,
      onMouseUp,
      onMouseEnter,
      onMouseLeave,
      onTouchStart,
      onTouchEnd,
    });

    const wireButtonCallbacks = (fallbackLongSeek?: () => void) => ({
      onClick: (e: React.MouseEvent<HTMLButtonElement>, act: MediaControlAction) => {
        onActionClick?.(act, e, buildSnapshot());
      },
      onHover: (e: React.MouseEvent<HTMLButtonElement>, act: MediaControlAction) => {
        onActionHover?.(act, e, buildSnapshot());
      },
      onLongClick:
        onActionLongClick || fallbackLongSeek
          ? (
              e: React.MouseEvent<HTMLButtonElement> | React.TouchEvent<HTMLButtonElement>,
              act: MediaControlAction
            ) => {
              if (onActionLongClick) {
                onActionLongClick(act, e, buildSnapshot());
              } else {
                fallbackLongSeek?.();
              }
            }
          : undefined,
    });

    const effectiveShowLabels =
      layout === "inline" || layout === "minimal" ? false : showLabels;

    const contextValue: MediaControlsContextValue = {
      design: surface.resolvedDesign,
      darkMode: surface.resolvedDark,
      trueGlass: surface.resolvedTrueGlass,
      size: surface.resolvedSize,
      showLabels: effectiveShowLabels,
      pulseBehavior,
      longPressDelay,
      isPlaying: activePlaying,
      currentTime: activeTime,
      duration: activeDuration,
      bufferedTime: activeBuffered,
      volume: activeVolume,
      muted: activeMuted,
      playbackRate: activeRate,
      isLive,
      chapters,
      forceHours,
      disabled,
      play,
      pause,
      togglePlay,
      stop,
      seek,
      rewind: () => rewind(),
      fastForward: () => fastForward(),
      previousTrack,
      nextTrack,
      setVolume,
      toggleMute,
      cycleSpeed,
    };

    const resolvedW =
      width !== undefined ? (typeof width === "number" ? `${width}px` : width) : undefined;

    const Comp = asChild ? Slot : "div";

    const backHandlers = wireButtonCallbacks(() => seek(0));
    const rewindHandlers = wireButtonCallbacks(() => rewind(longSeekStepSeconds));
    const playPauseHandlers = wireButtonCallbacks();
    const stopHandlers = wireButtonCallbacks();
    const forwardHandlers = wireButtonCallbacks(() => fastForward(longSeekStepSeconds));
    const skipHandlers = wireButtonCallbacks();

    return (
      <MediaControlsContext.Provider value={contextValue}>
        <Comp
          ref={rootRef}
          role="region"
          aria-label={props["aria-label"] || "Media playback controls"}
          className={`mito-mctrl-scope mito-mctrl-root mito-mctrl-design-${
            surface.resolvedDesign
          } mito-mctrl-layout-${layout} mito-mctrl-size-${surface.resolvedSize} ${
            effectiveShowLabels ? "has-deck-labels" : ""
          } ${surface.resolvedDark ? "mito-mctrl-dark" : ""} ${
            surface.resolvedTrueGlass ? "mito-mctrl-glass" : ""
          } ${className}`.trim()}
          style={{
            ...surface.cssVars,
            ...(resolvedW ? { width: resolvedW } : {}),
            ...style,
          }}
          onKeyDown={(e: React.KeyboardEvent<HTMLDivElement>) => {
            if (enableKeyboardShortcuts && !disabled) {
              const targetTag = (e.target as HTMLElement)?.tagName;
              if (targetTag !== "INPUT" && targetTag !== "TEXTAREA") {
                if (e.key === " " && targetTag !== "BUTTON") {
                  e.preventDefault();
                  togglePlay();
                } else if (e.key === "m" || e.key === "M") {
                  e.preventDefault();
                  toggleMute();
                }
              }
            }
            onKeyDown?.(e);
          }}
          {...rootInteractionHandlers}
          {...props}
        >
          <style dangerouslySetInnerHTML={{ __html: MEDIA_CONTROLS_STYLES }} />
          {surface.resolvedTrueGlass && <div className="mito-mctrl-noise" aria-hidden="true" />}

          {children ? (
            children
          ) : (
            <>
              {nowPlaying && (
                <MediaTrackInfo
                  title={nowPlaying.title}
                  subtitle={nowPlaying.subtitle}
                  artworkUrl={nowPlaying.artworkUrl}
                  streamLabel={nowPlaying.streamLabel}
                  isLive={isLive}
                />
              )}

              <div className="mito-mctrl-deck-center">
                <MediaButtonGroup>
                  {showBack && (
                    <MediaBackButton
                      label={backLabel}
                      onClick={backHandlers.onClick}
                      onHover={backHandlers.onHover}
                      onLongClick={backHandlers.onLongClick}
                    />
                  )}
                  {showRewind && (
                    <MediaRewindButton
                      label={rewindLabel}
                      onClick={rewindHandlers.onClick}
                      onHover={rewindHandlers.onHover}
                      onLongClick={rewindHandlers.onLongClick}
                    />
                  )}

                  <MediaPlayPauseButton
                    playLabel={playLabel}
                    pauseLabel={pauseLabel}
                    pulseBehavior={pulseBehavior}
                    onClick={playPauseHandlers.onClick}
                    onHover={playPauseHandlers.onHover}
                    onLongClick={playPauseHandlers.onLongClick}
                  />

                  {showStop && (
                    <MediaStopButton
                      label={stopLabel}
                      onClick={stopHandlers.onClick}
                      onHover={stopHandlers.onHover}
                      onLongClick={stopHandlers.onLongClick}
                    />
                  )}
                  {showForward && (
                    <MediaForwardButton
                      label={forwardLabel}
                      onClick={forwardHandlers.onClick}
                      onHover={forwardHandlers.onHover}
                      onLongClick={forwardHandlers.onLongClick}
                    />
                  )}
                  {showSkip && (
                    <MediaSkipButton
                      label={skipLabel}
                      onClick={skipHandlers.onClick}
                      onHover={skipHandlers.onHover}
                      onLongClick={skipHandlers.onLongClick}
                    />
                  )}
                </MediaButtonGroup>

                {(showVolume || showSpeed || extraControls) && (
                  <div className="mito-mctrl-aux-bar">
                    {showVolume && <MediaVolumeControl />}
                    {showSpeed && <MediaSpeedButton />}
                    {extraControls}
                  </div>
                )}
              </div>

              {showProgress && <MediaProgressSection />}
            </>
          )}
        </Comp>
      </MediaControlsContext.Provider>
    );
  }
);
MediaControlsBase.displayName = "MediaControls";

/**
- @component MediaControlsRoot
- @description Explicit compound-component root alias for `MediaControls` when authoring custom composite decks.
 */
export const MediaControlsRoot = MediaControlsBase;

/**
- @component MediaControls
- @description Enterprise-grade responsive Audio, Video & Home Media Server Transport Controller featuring
- 4 architectural variants (`material`, `outline`, `neumorphic` with dual-wave pulsing Play/Pause, `skeuomorphic`),
- `trueGlass` optics, `<audio>`/`<video>` ref binding, and standalone-capable subcomponents.
 */
export const MediaControls = Object.assign(MediaControlsBase, {
  Root: MediaControlsRoot,
  ButtonGroup: MediaButtonGroup,
  ControlButton: MediaControlButton,
  Back: MediaBackButton,
  Rewind: MediaRewindButton,
  PlayPause: MediaPlayPauseButton,
  Stop: MediaStopButton,
  Forward: MediaForwardButton,
  Skip: MediaSkipButton,
  ProgressSection: MediaProgressSection,
  ProgressTrack: MediaProgressTrack,
  CurrentTime: MediaCurrentTime,
  TotalTime: MediaTotalTime,
  Volume: MediaVolumeControl,
  Speed: MediaSpeedButton,
  TrackInfo: MediaTrackInfo,
});

export default MediaControls;