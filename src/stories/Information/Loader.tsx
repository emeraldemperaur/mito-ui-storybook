"use client";

import React, {
  createContext,
  useContext,
  forwardRef,
  useImperativeHandle,
  useState,
  useEffect,
  useRef,
  useCallback,
  type JSX,
  type ReactNode,
  type CSSProperties,
} from "react";
import { Slot } from "@radix-ui/react-slot";
import { adjustColor, getNearestParentBackground } from "../../utils/Vinci";
import { useGlobalUIContext } from "../Layout/GlobalUIContext";

/* -------------------------------------------------------------------------- */
/* STRICT ENTERPRISE TYPES & MCP CONTEXT-INJECTION CONTRACTS                  */
/* -------------------------------------------------------------------------- */

/**
 * @type LoaderDesignVariant
 * @description Enterprise architectural design variants governing surface depth, bevels, and borders.
 */
export type LoaderDesignVariant = "material" | "outline" | "neumorphic" | "skeuomorphic";

/**
 * @type LoaderLayout
 * @description Kinetic visual archetype adapted from the four reference CodePen animations.
 * - `'flower'`: 8-petal 3D `mix-blend-mode: exclusion` geometric interference iris.
 * - `'twisty'`: Recursive nested squares generating a cumulative Moiré vortex tunnel.
 * - `'prism'`: 6-wedge 3D hexagonal split-prism unfolding sequentially in perspective space.
 * - `'flip'`: 4-layer 3D mechanical split-flap card counter with bounce physics.
 */
export type LoaderLayout = "flower" | "twisty" | "prism" | "flip";

/**
 * @type LoaderPresentation
 * @description Structural container framing around the loader stage and telemetry.
 * - `'card'`: Self-contained surface card styled with the active `design` variant and optional `trueGlass`.
 * - `'minimal'`: Unframed transparent wrapper rendering only the animated stage and optional telemetry.
 * - `'inline'`: Compact horizontal inline-flex arrangement suited for toolbars, buttons, and table rows.
 * - `'overlay'`: Absolute-positioned translucent backdrop covering the nearest positioned parent container.
 * - `'fullscreen'`: Fixed viewport-covering modal overlay for application boot or route transitions.
 */
export type LoaderPresentation = "card" | "minimal" | "inline" | "overlay" | "fullscreen";

/**
 * @type LoaderIndicatorPosition
 * @description Placement of the progress percentage / custom `progressOverride` readout relative to the animated graphic.
 */
export type LoaderIndicatorPosition = "bottom" | "top" | "left" | "right" | "overlay";

/**
 * @type LoaderFlipBehavior
 * @description Operational mode of the `'flip'` mechanical split-flap engine when `progress` is not driving the digits.
 * - `'ping-pong'`: Counts down from `flipStartValue` to `0` and bounces back up continuously (CodePen default).
 * - `'countdown'`: Counts down from `flipStartValue` to `0` once and fires `onComplete`.
 * - `'countup'`: Counts upward from `0` to `flipStartValue` continuously or until complete.
 */
export type LoaderFlipBehavior = "ping-pong" | "countdown" | "countup";

/**
 * @interface LoaderHandle
 * @description Imperative ref API exposed by `Loader` for programmatic progress orchestration and animation playback control.
 */
export interface LoaderHandle {
  /** Returns the current effective numeric progress (`0` to `100`). */
  getProgress: () => number;
  /** Imperatively sets internal progress (`0` to `100`) when operating in uncontrolled progress mode. */
  setProgress: (nextProgress: number) => void;
  /** Snaps progress immediately to `100%` and invokes `onComplete`. */
  complete: () => void;
  /** Resets simulated/internal progress back to `0` (or resets `'flip'` back to `flipStartValue`). */
  reset: () => void;
  /** Pauses all CSS keyframe animations and active flip/simulation intervals. */
  pause: () => void;
  /** Resumes CSS keyframe animations and intervals. */
  resume: () => void;
}

/**
 * @interface LoaderSubComponentProps
 * @description Shared base props for composite `Loader` subcomponents (`Stage`, `Indicator`, `Label`, `Actions`).
 */
export interface LoaderSubComponentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Unique DOM identifier for deterministic querying and WCAG ARIA linking. */
  id?: string;
  /** Delegates rendering to the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
 * @interface LoaderIndicatorProps
 * @description Props configuring the `Loader.Indicator` composite progress readout and optional progress bar.
 */
export interface LoaderIndicatorProps extends LoaderSubComponentProps {
  /** Explicit numeric progress override (`0` to `100`) for standalone or custom composite usage. */
  progress?: number;
  /** Custom text, ReactNode, or render callback overriding the default `${Math.round(progress)}%` readout. */
  progressOverride?: ReactNode | ((progress: number) => ReactNode);
  /** Toggles a sleek companion linear progress track beneath the percentage readout. */
  showProgressBar?: boolean;
}

/**
 * @interface LoaderLabelProps
 * @description Props configuring the `Loader.Label` heading and rotating status caption subcomponent.
 */
export interface LoaderLabelProps extends LoaderSubComponentProps {
  /** Primary status heading (overrides context `label` when provided). */
  heading?: ReactNode;
  /** Secondary helper or ETA caption (overrides context `sublabel` / `statusMessages` when provided). */
  caption?: ReactNode;
}

/**
 * @interface LoaderProps
 * @description Master prop contract for `Loader` (and `Loader.Root`).
 * Every prop is strictly typed and documented with rich JSDoc context for optimal downstream MCP context-injection.
 */
export interface LoaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Unique DOM identifier for the `Loader` root element. */
  id?: string;

  // --- LAYOUT, PRESENTATION & DIMENSIONS ---
  /** Kinetic visual engine (`'flower'`, `'twisty'`, `'prism'`, or `'flip'`). @default 'flower' */
  layout?: LoaderLayout;
  /** Structural framing around the loader (`'card'`, `'minimal'`, `'inline'`, `'overlay'`, or `'fullscreen'`). @default 'card' */
  presentation?: LoaderPresentation;
  /** Controls active visibility of the loader; unmounts cleanly when `false` unless `keepMounted` is set. @default true */
  loading?: boolean;
  /** Keeps the DOM mounted with `opacity: 0; pointer-events: none` when `loading` is `false` for smooth CSS transitions. @default false */
  keepMounted?: boolean;
  /** Explicit CSS width of the `Loader` container (e.g., `'320px'`, `'100%'`, `280`). */
  width?: string | number;
  /** Explicit CSS height or min-height of the `Loader` container (e.g., `'340px'`, `'auto'`, `300`). */
  height?: string | number;
  /** Explicit diameter/height of the inner animated graphic stage in pixels or CSS units (e.g., `140`, `'9rem'`). @default 136 */
  graphicSize?: string | number;
  /** Explicit CSS `border-radius` override applied to the `Loader` card/overlay frame (e.g., `'24px'`, `16`). @default '24px' */
  borderRadius?: string | number;

  // --- PROGRESS TELEMETRY & INDICATOR POSITIONING ---
  /** Controlled numeric completion value (`0` to `100`, or normalized between `minProgress` and `maxProgress`). */
  progress?: number;
  /** Minimum value corresponding to `0%` completion. @default 0 */
  minProgress?: number;
  /** Maximum value corresponding to `100%` completion. @default 100 */
  maxProgress?: number;
  /** Displays the numeric progress percentage (or `progressOverride`) relative to process completion. @default false */
  showProgress?: boolean;
  /** Renders a slim linear progress track alongside the percentage text when `showProgress` is enabled. @default false */
  showProgressBar?: boolean;
  /** Placement of the progress indicator relative to the animated graphic (`'bottom'`, `'top'`, `'left'`, `'right'`, or `'overlay'`). @default 'bottom' */
  indicatorPosition?: LoaderIndicatorPosition;
  /** Custom progress text, ReactNode, or `(progressPercent: number) => ReactNode` callback overriding the default `XX%` text. */
  progressOverride?: ReactNode | ((progress: number) => ReactNode);
  /** Enables asymptotic optimistic progress simulation (gliding smoothly up to `92%`) while awaiting an indeterminate async task. @default false */
  simulateProgress?: boolean;

  // --- KINETIC TUNING & LABELS ---
  /** Primary status title rendered inside `Loader.Label` (e.g., `'Compiling Workspace'`). */
  label?: ReactNode;
  /** Secondary helper text or ETA rendered beneath `label` (e.g., `' allocating GPU shards...'`). */
  sublabel?: ReactNode;
  /** Array of status messages cycled automatically every `statusIntervalMs` during long-running operations. */
  statusMessages?: string[];
  /** Rotation interval in milliseconds for `statusMessages`. @default 2600 */
  statusIntervalMs?: number;
  /** Animation playback speed multiplier (`1` = default CodePen cadence, `1.5` = 50% faster, `0.6` = gentler). @default 1 */
  speed?: number;
  /** Freezes CSS keyframe animations and internal timers when `true`. @default false */
  paused?: boolean;
  /** Number of recursive nested squares rendered when `layout === 'twisty'` (clamped between `6` and `30`). @default 20 */
  twistyDepth?: number;
  /** Starting integer value for `layout === 'flip'` when operating as a countdown or ping-pong ticker. @default 12 */
  flipStartValue?: number;
  /** Autonomous counting behavior for `layout === 'flip'` when not driven by `progress` (`'ping-pong'`, `'countdown'`, `'countup'`). @default 'ping-pong' */
  flipBehavior?: LoaderFlipBehavior;
  /** Tick interval in milliseconds for `layout === 'flip'` autonomous counting. @default 1000 */
  flipIntervalMs?: number;
  /** Synchronizes `layout === 'flip'` flap digits directly with `progress` (`0–100`) whenever `progress` or `simulateProgress` is active. @default true */
  flipSyncWithProgress?: boolean;

  // --- MULTI-VARIANT DESIGN, THEME, COLORS & TRUEGLASS ---
  /** Enterprise architectural design variant (`'material'`, `'outline'`, `'neumorphic'`, `'skeuomorphic'`). @default 'material' */
  design?: LoaderDesignVariant;
  /** Backwards-compatible alias for `design`. When both are supplied, `design` takes precedence. */
  variant?: LoaderDesignVariant;
  /** Enables hyper-realistic opaque-translucent frosted glassmorphism with backdrop saturation and specular rim highlights. @default false */
  trueGlass?: boolean;
  /** Explicit CSS `box-shadow` override replacing the default resting drop shadow. */
  dropShadow?: string;
  /** Custom primary CSS `font-family` string applied to labels, flip digits, and telemetry. @default '"Bodoni Moda Variable", "Inter", -apple-system, sans-serif' */
  fontFamily?: string;
  /** Forces dark mode rendering independent of global UI context or OS preference. @default true */
  darkMode?: boolean;
  /** Dynamic light/dark mode brand accent color mapping overriding global UI context tokens. */
  darkModeColors?: { light: string; dark: string };
  /** Primary accent color override (prism wedges, twisty accents, progress fill, active indicators) in light mode. */
  accentColor?: string;
  /** Primary accent color override specifically for dark mode contexts. */
  darkAccentColor?: string;
  /** Explicit surface background color override for light mode contexts. */
  backgroundColor?: string;
  /** Explicit surface background color override specifically for dark mode contexts. */
  darkBackgroundColor?: string;
  /** Explicit primary text color override for light mode contexts. */
  textColor?: string;
  /** Explicit primary text color override specifically for dark mode contexts. */
  darkTextColor?: string;
  /** Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic shadow spread and offset. @default 8 */
  elevation?: number;
  /** Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity. @default 1 */
  neuIntensity?: number;
  /** Global lighting angle dictating X/Y shadow trajectories for Neumorphic and Skeuomorphic surfaces. @default 'top-left' */
  lightSource?: "top-left" | "top-right" | "bottom-left" | "bottom-right";

  // --- LIFECYCLE & ABORT ACTIONS ---
  /** Fired once when normalized progress reaches `100%` or when `flipBehavior === 'countdown'` reaches `0`. */
  onComplete?: () => void;
  /** Optional abort callback; when provided, renders an accessible Cancel trigger in `Loader.Actions`. */
  onCancel?: () => void;
  /** Custom label for the optional Cancel button when `onCancel` is supplied. @default 'Cancel' */
  cancelLabel?: ReactNode;
  /** Merges root wrapper DOM and attributes onto its immediate child via Radix Slot. @default false */
  asChild?: boolean;
}

/* -------------------------------------------------------------------------- */
/* LUMINANCE GUARD & COLOR STEPPING UTILITIES                                 */
/* -------------------------------------------------------------------------- */

const NOISE_SVG = `url("data:image/svg+xml;utf8,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E")`;

const parseColorLuminance = (color?: string | null): number | null => {
  if (!color) return null;
  const c = color.trim();
  let r = 0;
  let g = 0;
  let b = 0;

  if (c.startsWith("#")) {
    const hex = c.slice(1);
    if (hex.length === 3) {
      r = parseInt(hex[0] + hex[0], 16);
      g = parseInt(hex[1] + hex[1], 16);
      b = parseInt(hex[2] + hex[2], 16);
    } else if (hex.length >= 6) {
      r = parseInt(hex.slice(0, 2), 16);
      g = parseInt(hex.slice(2, 4), 16);
      b = parseInt(hex.slice(4, 6), 16);
    } else {
      return null;
    }
  } else if (c.startsWith("rgb")) {
    const nums = c.match(/[\d.]+/g);
    if (!nums || nums.length < 3) return null;
    if (nums.length >= 4 && Number(nums[3]) === 0) return null;
    r = Number(nums[0]);
    g = Number(nums[1]);
    b = Number(nums[2]);
  } else {
    return null;
  }

  if ([r, g, b].some((n) => Number.isNaN(n))) return null;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

const resolveThemeSafeEnvBg = (
  sampled: string | null | undefined,
  fallbackSurface: string,
  darkMode: boolean
): string => {
  if (!sampled) return fallbackSurface;
  const lum = parseColorLuminance(sampled);
  if (lum === null) return fallbackSurface;
  if (darkMode && lum > 0.42) return fallbackSurface;
  if (!darkMode && lum < 0.48) return fallbackSurface;
  return sampled;
};

const safeAdjust = (color: string, delta: number): string => {
  try {
    return color.startsWith("#") || color.startsWith("rgb")
      ? adjustColor(color, delta)
      : color;
  } catch {
    return color;
  }
};

const FLOWER_ANGLES = [0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5];
const PRISM_INDICES = [1, 2, 3, 4, 5, 6];

/* -------------------------------------------------------------------------- */
/* SCOPED COMPONENT STYLES (ZERO GLOBAL / PARENT POLLUTION)                   */
/* -------------------------------------------------------------------------- */

const LOADER_STYLES = `
  .mito-ldr-root, .mito-ldr-root *, .mito-ldr-root *::before, .mito-ldr-root *::after {
    box-sizing: border-box;
  }

  .mito-ldr-root {
    position: relative;
    width: var(--mito-ldr-w, auto);
    height: var(--mito-ldr-h, auto);
    max-width: 100%;
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1.15rem;
    font-family: var(--mito-ldr-font);
    color: var(--mito-ldr-text);
    isolation: isolate;
    -webkit-font-smoothing: antialiased;
    transition: opacity 0.28s ease, background-color 0.3s ease, box-shadow 0.3s ease, border-color 0.25s ease;
  }
  .mito-ldr-root.is-hidden {
    opacity: 0;
    pointer-events: none;
  }

  /* Presentation Modes */
  .mito-ldr-pres-card {
    padding: clamp(1.35rem, 3vw, 2rem);
    border-radius: var(--mito-ldr-radius, 24px);
    background-color: var(--mito-ldr-surface);
    min-width: min(240px, 100%);
  }
  .mito-ldr-pres-minimal {
    padding: 0.25rem;
    background: transparent !important;
    border: none !important;
    box-shadow: none !important;
  }
  .mito-ldr-pres-inline {
    flex-direction: row;
    padding: 0.55rem 0.95rem;
    gap: 0.75rem;
    border-radius: var(--mito-ldr-radius, 999px);
    background-color: var(--mito-ldr-surface);
  }
  .mito-ldr-pres-overlay {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: 40;
    border-radius: var(--mito-ldr-radius, inherit);
    background-color: color-mix(in srgb, var(--mito-ldr-surface) 84%, transparent);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
  }
  .mito-ldr-pres-fullscreen {
    position: fixed;
    inset: 0;
    width: 100vw;
    height: 100vh;
    max-width: 100vw;
    z-index: 2147483000;
    border-radius: 0 !important;
    background-color: color-mix(in srgb, var(--mito-ldr-surface) 90%, transparent);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
  }

  /* 4 Enterprise Architectural Design Variants */
  .mito-ldr-design-material:not(.mito-ldr-pres-minimal) {
    border: 1px solid color-mix(in srgb, var(--mito-ldr-border) 60%, transparent);
    box-shadow: var(--mito-ldr-custom-shadow, 0 14px 34px -6px rgba(0, 0, 0, 0.14), 0 4px 12px -2px rgba(0, 0, 0, 0.08));
  }
  .mito-ldr-dark.mito-ldr-design-material:not(.mito-ldr-pres-minimal) {
    box-shadow: var(--mito-ldr-custom-shadow, 0 22px 48px -6px rgba(0, 0, 0, 0.58), 0 6px 16px -4px rgba(0, 0, 0, 0.36));
  }
  .mito-ldr-design-outline:not(.mito-ldr-pres-minimal) {
    border: 1.5px solid var(--mito-ldr-border-strong);
    box-shadow: var(--mito-ldr-custom-shadow, none);
  }
  .mito-ldr-design-neumorphic:not(.mito-ldr-pres-minimal) {
    background-color: var(--mito-ldr-env-bg, var(--mito-ldr-surface));
    border: 1px solid rgba(255, 255, 255, 0.2);
    box-shadow: var(
      --mito-ldr-custom-shadow,
      var(--mito-ldr-x, 8px) var(--mito-ldr-y, 8px) var(--mito-ldr-blur, 16px) var(--mito-ldr-shadow-dark, rgba(0, 0, 0, 0.22)),
      calc(var(--mito-ldr-x, 8px) * -1) calc(var(--mito-ldr-y, 8px) * -1) var(--mito-ldr-blur, 16px) var(--mito-ldr-shadow-light, rgba(255, 255, 255, 0.8))
    );
  }
  .mito-ldr-dark.mito-ldr-design-neumorphic:not(.mito-ldr-pres-minimal) {
    border-color: rgba(255, 255, 255, 0.05);
  }
  .mito-ldr-design-skeuomorphic:not(.mito-ldr-pres-minimal) {
    background-color: var(--mito-ldr-env-bg, var(--mito-ldr-surface));
    background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.36) 0%, rgba(255, 255, 255, 0.05) 20%, rgba(0, 0, 0, 0.04) 76%, rgba(0, 0, 0, 0.16) 100%);
    border: 1px solid rgba(0, 0, 0, 0.28);
    border-top: 1px solid rgba(255, 255, 255, 0.78);
    box-shadow: var(--mito-ldr-custom-shadow, inset 0 2px 2px rgba(255, 255, 255, 0.68), 0 20px 42px rgba(0, 0, 0, 0.26));
  }
  .mito-ldr-dark.mito-ldr-design-skeuomorphic:not(.mito-ldr-pres-minimal) {
    background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.02) 20%, rgba(0, 0, 0, 0.24) 76%, rgba(0, 0, 0, 0.48) 100%);
    border: 1px solid rgba(0, 0, 0, 0.72);
    border-top: 1px solid rgba(255, 255, 255, 0.18);
    box-shadow: var(--mito-ldr-custom-shadow, inset 0 1px 1px rgba(255, 255, 255, 0.18), 0 24px 52px rgba(0, 0, 0, 0.66));
  }

  /* Apotheosis TrueGlass */
  .mito-ldr-glass:not(.mito-ldr-pres-minimal) {
    background-color: var(--mito-ldr-glass-bg) !important;
    backdrop-filter: blur(24px) saturate(1.75);
    -webkit-backdrop-filter: blur(24px) saturate(1.75);
    border: 1px solid var(--mito-ldr-glass-border) !important;
    box-shadow: var(--mito-ldr-custom-shadow, 0 24px 52px rgba(0, 0, 0, 0.28), inset 0 1px 1px var(--mito-ldr-glass-rim)) !important;
  }
  .mito-ldr-noise {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    background: ${NOISE_SVG};
    mix-blend-mode: overlay;
    z-index: 0;
  }

  /* Core Graphic + Indicator Directional Matrix */
  .mito-ldr-core {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1rem;
  }
  .mito-ldr-core.pos-bottom { flex-direction: column; }
  .mito-ldr-core.pos-top { flex-direction: column-reverse; }
  .mito-ldr-core.pos-right { flex-direction: row; }
  .mito-ldr-core.pos-left { flex-direction: row-reverse; }
  .mito-ldr-core.pos-overlay { flex-direction: column; }

  .mito-ldr-stage {
    position: relative;
    width: var(--mito-ldr-size, 136px);
    height: var(--mito-ldr-size, 136px);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .mito-ldr-pres-inline .mito-ldr-stage {
    width: var(--mito-ldr-inline-size, 42px);
    height: var(--mito-ldr-inline-size, 42px);
  }
  .mito-ldr-paused, .mito-ldr-paused *, .mito-ldr-paused *::before, .mito-ldr-paused *::after {
    animation-play-state: paused !important;
  }

  /* ============================================= */
  /* ENGINE 1: FLOWER - PURE CSS (EXCLUSION IRIS)  */
  /* ============================================= */
  .mito-ldr-flower-well {
    position: relative;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    background-color: var(--mito-ldr-flower-base);
    isolation: isolate;
    overflow: hidden;
    box-shadow: 0 0 0 1px var(--mito-ldr-border), 0 0 28px -6px color-mix(in srgb, var(--mito-ldr-accent) 32%, transparent);
  }
  .mito-ldr-design-neumorphic .mito-ldr-flower-well {
    box-shadow:
      inset 3px 3px 7px var(--mito-ldr-shadow-dark, rgba(0, 0, 0, 0.25)),
      inset -3px -3px 7px var(--mito-ldr-shadow-light, rgba(255, 255, 255, 0.75));
  }
  .mito-ldr-flower-petal {
    position: absolute;
    inset: 8%;
    mix-blend-mode: exclusion;
  }
  .mito-ldr-flower-petal::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 100%;
    background-color: #ffffff;
    animation: mitoLdrFlowerSpin calc(10s / var(--mito-ldr-speed, 1)) infinite ease-in-out;
    will-change: transform;
  }
  .mito-ldr-flower-tint {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    pointer-events: none;
    background: radial-gradient(circle, color-mix(in srgb, var(--mito-ldr-accent) 26%, transparent) 0%, transparent 72%);
    mix-blend-mode: screen;
  }
  @keyframes mitoLdrFlowerSpin {
    0%, 100% { transform: rotateX(0deg) rotateY(0deg); }
    50% { transform: rotateX(180deg) rotateY(270deg); }
  }

  /* ============================================= */
  /* ENGINE 2: TWISTY (RECURSIVE VORTEX SQUARES)   */
  /* ============================================= */
  .mito-ldr-twisty-frame {
    position: relative;
    width: 100%;
    height: 100%;
    border-radius: 14%;
    overflow: hidden;
    background-color: var(--mito-ldr-twist-dark);
    border: 1px solid var(--mito-ldr-border);
    box-shadow: inset 0 0 16px rgba(0, 0, 0, 0.25);
  }
  .mito-ldr-twisty-sq {
    position: absolute;
    inset: 3%;
    background-color: var(--mito-ldr-twist-light);
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
  }
  .mito-ldr-twisty-sq.is-dark {
    background-color: var(--mito-ldr-twist-dark);
    animation: mitoLdrTwistyRotate calc(10s / var(--mito-ldr-speed, 1)) infinite linear;
  }
  @keyframes mitoLdrTwistyRotate {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }

  /* ============================================= */
  /* ENGINE 3: PRISM (3D HEXAGONAL SPLIT LOADER)   */
  /* ============================================= */
  .mito-ldr-prism-stage {
    --tri-h: calc(var(--mito-ldr-active-size, 136px) * 0.45);
    --tri-w: calc(var(--mito-ldr-active-size, 136px) * 0.26);
    position: relative;
    width: 0;
    height: 0;
    transform-style: preserve-3d;
    perspective: 600px;
  }
  .mito-ldr-prism-spoke {
    display: block;
    position: absolute;
    left: calc(var(--tri-w) * -1);
    top: calc(var(--tri-h) * -1);
    width: calc(var(--tri-w) * 2);
    height: var(--tri-h);
    transform-origin: 50% 100%;
    transform-style: preserve-3d;
  }
  .mito-ldr-prism-spoke::after {
    display: block;
    content: "";
    width: 0;
    height: 0;
    border-style: solid;
    border-color: transparent;
    border-width: var(--tri-h) var(--tri-w) 0;
    border-top-color: var(--wedge-color, var(--mito-ldr-accent));
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
    transform: rotate3d(0.5, 1, 0, 180deg);
    animation: mitoLdrPrismSplit calc(2s / var(--mito-ldr-speed, 1)) var(--wedge-delay, 0s) ease infinite;
  }
  @keyframes mitoLdrPrismSplit {
    0% {
      transform-origin: 50% 100%;
      transform: rotate3d(0.5, 1, 0, 180deg);
    }
    25% {
      transform-origin: 50% 100%;
      transform: rotate3d(0, 1, 0, 360deg);
    }
    50% {
      opacity: 1;
      transform-origin: 100% 0%;
      transform: rotate3d(0, 1, 0, 360deg);
    }
    75% {
      opacity: 0;
      transform: rotate3d(0.5, 1, 0, 180deg);
    }
    100% {
      opacity: 1;
      transform: rotate3d(0.5, 1, 0, 180deg);
    }
  }

  /* ============================================= */
  /* ENGINE 4: FLIP (3D MECHANICAL SPLIT-FLAP)     */
  /* ============================================= */
  .mito-ldr-flip-deck {
    --flip-h: var(--mito-ldr-active-size, 136px);
    --flip-w: calc(var(--flip-h) * 0.78);
    --flip-dur: calc(0.35s / var(--mito-ldr-speed, 1));
    --flip-bounce: cubic-bezier(0.375, 1.495, 0.61, 0.78);
    position: relative;
    width: var(--flip-w);
    height: var(--flip-h);
    line-height: var(--flip-h);
    text-align: center;
    perspective: 520px;
    transform: translateZ(0);
    border-radius: 12px;
    box-shadow: 0 12px 24px -6px rgba(0, 0, 0, 0.34);
    font-variant-numeric: tabular-nums;
    user-select: none;
  }
  .mito-ldr-flip-leaf {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    display: block;
    background-color: var(--mito-ldr-flap-bg);
    color: var(--mito-ldr-flap-fg);
    font-weight: 800;
    font-size: calc(var(--flip-h) * 0.58);
    letter-spacing: -0.03em;
    text-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
  }
  .mito-ldr-flip-leaf.is-two-digit { font-size: calc(var(--flip-h) * 0.46); }
  .mito-ldr-flip-leaf.is-three-digit { font-size: calc(var(--flip-h) * 0.35); }

  .mito-ldr-flip-leaf::before {
    content: "";
    position: absolute;
    left: 0;
    width: 100%;
    border-bottom: 1.5px solid rgba(0, 0, 0, 0.55);
    z-index: 2;
  }
  .mito-ldr-flip-leaf::after {
    content: "";
    position: absolute;
    inset: 0;
    box-shadow: inset 0 0 28px rgba(0, 0, 0, 0.26);
    pointer-events: none;
  }

  .mito-ldr-flip-leaf.top {
    height: 50%;
    overflow: hidden;
    border-radius: 12px 12px 0 0;
    transform-origin: 50% 100%;
    border: 1px solid var(--mito-ldr-border);
    border-bottom: none;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25);
  }
  .mito-ldr-flip-leaf.top::before { bottom: 0; }
  .mito-ldr-flip-leaf.top::after {
    border-radius: 12px 12px 0 0;
    background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.16) 100%);
  }

  .mito-ldr-flip-leaf.bottom {
    height: 100%;
    border-radius: 11px;
    transform-origin: 50% 50%;
    border: 1px solid var(--mito-ldr-border);
  }
  .mito-ldr-flip-leaf.bottom::before { top: 50%; }
  .mito-ldr-flip-leaf.bottom::after {
    border-radius: 11px;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.08) 50%, transparent 100%);
  }

  /* Split-Flap Downward State Machine */
  .mito-ldr-flip-deck.dir-down .top.current { transform-style: flat; z-index: 3; }
  .mito-ldr-flip-deck.dir-down .top.next { transform: rotate3d(1, 0, 0, -90deg); z-index: 4; }
  .mito-ldr-flip-deck.dir-down .bottom.current { z-index: 2; }
  .mito-ldr-flip-deck.dir-down .bottom.next { z-index: 1; }
  .mito-ldr-flip-deck.dir-down.is-changing .bottom.current {
    transform: rotate3d(1, 0, 0, 90deg);
    box-shadow: 0 36px 12px -12px rgba(0, 0, 0, 0.35);
    transition: transform var(--flip-dur) ease-in, box-shadow var(--flip-dur) ease-in;
  }
  .mito-ldr-flip-deck.dir-down.is-changing .top.next,
  .mito-ldr-flip-deck.dir-down.is-changed .top.next {
    transform: rotate3d(1, 0, 0, 0deg);
    transition: transform var(--flip-dur) ease-out var(--flip-dur);
  }

  /* Split-Flap Upward State Machine (with Fernando Comet Bounce) */
  .mito-ldr-flip-deck.dir-up .top.current { z-index: 4; }
  .mito-ldr-flip-deck.dir-up .top.next { z-index: 3; }
  .mito-ldr-flip-deck.dir-up .bottom.current { z-index: 1; }
  .mito-ldr-flip-deck.dir-up .bottom.next {
    transform: rotate3d(1, 0, 0, 90deg);
    box-shadow: 0 36px 12px -12px rgba(0, 0, 0, 0.35);
    z-index: 2;
  }
  .mito-ldr-flip-deck.dir-up.is-changing .top.current {
    transform: rotate3d(1, 0, 0, -90deg);
    transition: transform calc(var(--flip-dur) * 0.75) ease-in;
  }
  .mito-ldr-flip-deck.dir-up.is-changing .bottom.next,
  .mito-ldr-flip-deck.dir-up.is-changed .bottom.next {
    transform: rotate3d(1, 0, 0, 0deg);
    box-shadow: 0 0 0 0 rgba(0, 0, 0, 0);
    transition:
      box-shadow calc(var(--flip-dur) * 0.5) var(--flip-bounce) var(--flip-dur),
      transform var(--flip-dur) var(--flip-bounce) var(--flip-dur);
  }
  .mito-ldr-flip-deck.is-changed .top.current,
  .mito-ldr-flip-deck.is-changed .bottom.current {
    display: none;
  }

  /* ============================================= */
  /* PROGRESS INDICATOR, LABELS & ACTIONS          */
  /* ============================================= */
  .mito-ldr-indicator {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    min-width: 56px;
    z-index: 12;
  }
  .mito-ldr-indicator.is-overlay-badge {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    padding: 0.32rem 0.68rem;
    border-radius: 999px;
    background: color-mix(in srgb, var(--mito-ldr-surface) 82%, transparent);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid var(--mito-ldr-border);
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.24);
  }
  .mito-ldr-pct-text {
    font-size: 0.92rem;
    font-weight: 800;
    letter-spacing: 0.02em;
    font-variant-numeric: tabular-nums;
    color: var(--mito-ldr-accent);
  }
  .mito-ldr-bar-track {
    width: clamp(120px, 100%, 200px);
    height: 6px;
    border-radius: 999px;
    background: rgba(128, 128, 128, 0.16);
    overflow: hidden;
  }
  .mito-ldr-design-neumorphic .mito-ldr-bar-track {
    box-shadow:
      inset 1.5px 1.5px 3px var(--mito-ldr-shadow-dark, rgba(0, 0, 0, 0.25)),
      inset -1.5px -1.5px 3px var(--mito-ldr-shadow-light, rgba(255, 255, 255, 0.75));
  }
  .mito-ldr-bar-fill {
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, var(--mito-ldr-accent), var(--mito-ldr-w3, var(--mito-ldr-accent)));
    transition: width 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .mito-ldr-label-group {
    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 0.24rem;
    max-width: 320px;
  }
  .mito-ldr-pres-inline .mito-ldr-label-group {
    align-items: flex-start;
    text-align: left;
  }
  .mito-ldr-heading {
    margin: 0;
    font-size: 0.96rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: var(--mito-ldr-text);
  }
  .mito-ldr-sublabel {
    margin: 0;
    font-size: 0.76rem;
    color: var(--mito-ldr-muted);
    line-height: 1.4;
  }

  .mito-ldr-actions {
    position: relative;
    z-index: 2;
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
  }
  .mito-ldr-cancel-btn {
    padding: 0.36rem 0.85rem;
    border-radius: 999px;
    border: 1px solid var(--mito-ldr-border-strong);
    background: transparent;
    color: var(--mito-ldr-muted);
    font-family: inherit;
    font-size: 0.72rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.18s ease;
  }
  .mito-ldr-cancel-btn:hover {
    border-color: var(--mito-ldr-accent);
    color: var(--mito-ldr-accent);
  }

  @media (max-width: 480px) {
    .mito-ldr-core.pos-left, .mito-ldr-core.pos-right {
      flex-direction: column;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .mito-ldr-flower-petal::after,
    .mito-ldr-twisty-sq.is-dark,
    .mito-ldr-prism-spoke::after {
      animation-duration: 18s !important;
    }
  }
`;

/* -------------------------------------------------------------------------- */
/* HMR-SAFE LOADER CONTEXT & COMPOSITE SUBCOMPONENTS                          */
/* -------------------------------------------------------------------------- */

interface LoaderContextValue {
  layout: LoaderLayout;
  presentation: LoaderPresentation;
  design: LoaderDesignVariant;
  darkMode: boolean;
  isPaused: boolean;
  speed: number;
  twistyDepth: number;
  effectiveProgress: number;
  hasDeterminateProgress: boolean;
  showProgress: boolean;
  showProgressBar: boolean;
  indicatorPosition: LoaderIndicatorPosition;
  progressOverride?: ReactNode | ((progress: number) => ReactNode);
  label?: ReactNode;
  activeSublabel?: ReactNode;
  flipCurrent: number;
  flipNext: number;
  flipDir: "up" | "down";
  flipPhase: "idle" | "changing" | "changed";
  onCancel?: () => void;
  cancelLabel: ReactNode;
}

const LOADER_CTX_GLOBAL_KEY = "__MITO_LOADER_CONTEXT__";

const LoaderContext: React.Context<LoaderContextValue | undefined> =
  ((globalThis as Record<string, unknown>)[LOADER_CTX_GLOBAL_KEY] as
    | React.Context<LoaderContextValue | undefined>
    | undefined) ??
  (() => {
    const created = createContext<LoaderContextValue | undefined>(undefined);
    (globalThis as Record<string, unknown>)[LOADER_CTX_GLOBAL_KEY] = created;
    return created;
  })();

/**
 * @function useOptionalLoaderContext
 * @description Non-throwing context reader returning `undefined` when mounted outside `<Loader>` or `<Loader.Root>`.
 */
export const useOptionalLoaderContext = (): LoaderContextValue | undefined =>
  useContext(LoaderContext);

/**
 * @function useLoaderContext
 * @description Hook giving composite subcomponents (`Stage`, `Indicator`, `Label`, `Actions`) access to `Loader` state.
 */
export const useLoaderContext = (): LoaderContextValue => {
  const ctx = useContext(LoaderContext);
  if (!ctx) {
    throw new Error(
      "[Mito UI - Loader] Subcomponents must be rendered inside <Loader> or <Loader.Root>."
    );
  }
  return ctx;
};

const renderRecursiveTwistySquares = (total: number, index = 0): JSX.Element | null => {
  if (index >= total) return null;
  const isDarkLayer = index % 2 === 0;
  return (
    <div className={`mito-ldr-twisty-sq ${isDarkLayer ? "is-dark" : "is-light"}`}>
      {renderRecursiveTwistySquares(total, index + 1)}
    </div>
  );
};

const getFlipDigitScaleClass = (val: number): string => {
  const len = String(Math.abs(Math.round(val))).length;
  if (len >= 3) return "is-three-digit";
  if (len === 2) return "is-two-digit";
  return "";
};

/**
 * @component LoaderStage
 * @description Composite kinetic stage rendering the active `'flower'`, `'twisty'`, `'prism'`, or `'flip'` animation (or custom graphic children).
 */
export const LoaderStage = forwardRef<HTMLDivElement, LoaderSubComponentProps>(
  ({ id, asChild = false, className = "", children, ...props }, ref): JSX.Element => {
    const {
      layout,
      isPaused,
      speed,
      twistyDepth,
      showProgress,
      indicatorPosition,
      flipCurrent,
      flipNext,
      flipDir,
      flipPhase,
    } = useLoaderContext();

    const RootEl = asChild ? Slot : "div";
    const clampedDepth = Math.min(30, Math.max(6, twistyDepth));

    return (
      <RootEl
        id={id}
        ref={ref}
        aria-hidden="true"
        className={`mito-ldr-stage ${isPaused ? "mito-ldr-paused" : ""} ${className}`.trim()}
        {...props}
      >
        {children ? (
          children
        ) : layout === "flower" ? (
          <div className="mito-ldr-flower-well">
            {FLOWER_ANGLES.map((deg) => (
              <div
                key={deg}
                className="mito-ldr-flower-petal"
                style={{ transform: deg > 0 ? `rotateZ(${deg}deg)` : undefined }}
              />
            ))}
            <span className="mito-ldr-flower-tint" />
          </div>
        ) : layout === "twisty" ? (
          <div className="mito-ldr-twisty-frame">
            {renderRecursiveTwistySquares(clampedDepth)}
          </div>
        ) : layout === "prism" ? (
          <div className="mito-ldr-prism-stage">
            {PRISM_INDICES.map((i) => (
              <span
                key={i}
                className="mito-ldr-prism-spoke"
                style={
                  {
                    transform: `rotate3d(0, 0, 1, ${i * 60 + 30}deg)`,
                    "--wedge-color": `var(--mito-ldr-w${i})`,
                    "--wedge-delay": `${((i * (2 / 18)) / Math.max(0.1, speed)).toFixed(3)}s`,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        ) : (
          <div
            className={`mito-ldr-flip-deck dir-${flipDir} ${
              flipPhase === "changing"
                ? "is-changing"
                : flipPhase === "changed"
                  ? "is-changed"
                  : ""
            }`.trim()}
          >
            <span className={`mito-ldr-flip-leaf current top ${getFlipDigitScaleClass(flipCurrent)}`}>
              {flipCurrent}
            </span>
            <span className={`mito-ldr-flip-leaf next top ${getFlipDigitScaleClass(flipNext)}`}>
              {flipNext}
            </span>
            <span className={`mito-ldr-flip-leaf current bottom ${getFlipDigitScaleClass(flipCurrent)}`}>
              {flipCurrent}
            </span>
            <span className={`mito-ldr-flip-leaf next bottom ${getFlipDigitScaleClass(flipNext)}`}>
              {flipNext}
            </span>
          </div>
        )}

        {showProgress && indicatorPosition === "overlay" && <LoaderIndicator />}
      </RootEl>
    );
  }
);
LoaderStage.displayName = "LoaderStage";

/**
 * @component LoaderIndicator
 * @description Composite progress telemetry readout displaying `${progress}%`, a custom `progressOverride` node, and an optional linear progress bar.
 */
export const LoaderIndicator = forwardRef<HTMLDivElement, LoaderIndicatorProps>(
  (
    {
      id,
      progress: explicitPct,
      progressOverride: localOverride,
      showProgressBar: localBar,
      asChild = false,
      className = "",
      children,
      ...props
    },
    ref
  ): JSX.Element => {
    const ctx = useOptionalLoaderContext();
    const pct = Math.min(100, Math.max(0, explicitPct ?? ctx?.effectiveProgress ?? 0));
    const override = localOverride !== undefined ? localOverride : ctx?.progressOverride;
    const renderBar =
      (localBar ?? ctx?.showProgressBar ?? false) && ctx?.indicatorPosition !== "overlay";
    const isOverlay = ctx?.indicatorPosition === "overlay";

    const resolvedReadout: ReactNode =
      children !== undefined
        ? children
        : typeof override === "function"
          ? override(pct)
          : override !== undefined
            ? override
            : `${Math.round(pct)}%`;

    const RootEl = asChild ? Slot : "div";

    return (
      <RootEl
        id={id}
        ref={ref}
        className={`mito-ldr-indicator ${isOverlay ? "is-overlay-badge" : ""} ${className}`.trim()}
        {...props}
      >
        <span className="mito-ldr-pct-text">{resolvedReadout}</span>
        {renderBar && (
          <div className="mito-ldr-bar-track" aria-hidden="true">
            <div className="mito-ldr-bar-fill" style={{ width: `${pct}%` }} />
          </div>
        )}
      </RootEl>
    );
  }
);
LoaderIndicator.displayName = "LoaderIndicator";

/**
 * @component LoaderLabel
 * @description Composite status title and rotating sublabel block.
 */
export const LoaderLabel = forwardRef<HTMLDivElement, LoaderLabelProps>(
  ({ id, heading, caption, asChild = false, className = "", children, ...props }, ref): JSX.Element | null => {
    const ctx = useOptionalLoaderContext();
    const resolvedHeading = heading !== undefined ? heading : ctx?.label;
    const resolvedCaption = caption !== undefined ? caption : ctx?.activeSublabel;

    if (!children && !resolvedHeading && !resolvedCaption) return null;
    const RootEl = asChild ? Slot : "div";

    return (
      <RootEl id={id} ref={ref} className={`mito-ldr-label-group ${className}`.trim()} {...props}>
        {children ? (
          children
        ) : (
          <>
            {resolvedHeading && <h4 className="mito-ldr-heading">{resolvedHeading}</h4>}
            {resolvedCaption && <p className="mito-ldr-sublabel">{resolvedCaption}</p>}
          </>
        )}
      </RootEl>
    );
  }
);
LoaderLabel.displayName = "LoaderLabel";

/**
 * @component LoaderActions
 * @description Composite action slot rendering an accessible Cancel button (when `onCancel` is supplied) or custom controls.
 */
export const LoaderActions = forwardRef<HTMLDivElement, LoaderSubComponentProps>(
  ({ id, asChild = false, className = "", children, ...props }, ref): JSX.Element | null => {
    const ctx = useOptionalLoaderContext();
    if (!children && !ctx?.onCancel) return null;
    const RootEl = asChild ? Slot : "div";

    return (
      <RootEl id={id} ref={ref} className={`mito-ldr-actions ${className}`.trim()} {...props}>
        {children ? (
          children
        ) : (
          <button type="button" className="mito-ldr-cancel-btn" onClick={ctx?.onCancel}>
            {ctx?.cancelLabel}
          </button>
        )}
      </RootEl>
    );
  }
);
LoaderActions.displayName = "LoaderActions";

/* -------------------------------------------------------------------------- */
/* MASTER LOADER ROOT ORCHESTRATOR                                            */
/* -------------------------------------------------------------------------- */

const LoaderBase = forwardRef<LoaderHandle, LoaderProps>(
  (
    {
      id,
      layout = "flower",
      presentation = "card",
      loading = true,
      keepMounted = false,
      width,
      height,
      graphicSize = 136,
      borderRadius = "24px",
      progress: controlledProgress,
      minProgress = 0,
      maxProgress = 100,
      showProgress = false,
      showProgressBar = false,
      indicatorPosition = "bottom",
      progressOverride,
      simulateProgress = false,
      label,
      sublabel,
      statusMessages,
      statusIntervalMs = 2600,
      speed = 1,
      paused = false,
      twistyDepth = 20,
      flipStartValue = 12,
      flipBehavior = "ping-pong",
      flipIntervalMs = 1000,
      flipSyncWithProgress = true,
      design,
      variant,
      trueGlass = false,
      dropShadow,
      fontFamily = '"Bodoni Moda Variable", "Inter", -apple-system, BlinkMacSystemFont, sans-serif',
      darkMode = true,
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
      onComplete,
      onCancel,
      cancelLabel = "Cancel",
      asChild = false,
      className = "",
      style,
      children,
      ...props
    },
    ref
  ): JSX.Element | null => {
    const resolvedDesign: LoaderDesignVariant = design || variant || "material";
    const rootRef = useRef<HTMLDivElement | null>(null);
    const completedFiredRef = useRef<boolean>(false);

    const [internalProgress, setInternalProgress] = useState<number>(0);
    const [manualPaused, setManualPaused] = useState<boolean>(false);
    const [statusIndex, setStatusIndex] = useState<number>(0);
    const [neuVars, setNeuVars] = useState<CSSProperties>({});

    const isPaused = paused || manualPaused || !loading;

    // Normalize progress into [0, 100]
    const hasDeterminateProgress = controlledProgress !== undefined || simulateProgress;
    const rawProgress = controlledProgress !== undefined ? controlledProgress : internalProgress;
    const span = Math.max(0.0001, maxProgress - minProgress);
    const effectiveProgress = Math.min(100, Math.max(0, ((rawProgress - minProgress) / span) * 100));

    // Asymptotic optimistic progress simulator (glides up to 92% until completed)
    useEffect(() => {
      if (!simulateProgress || controlledProgress !== undefined || isPaused) return;
      const timer = setInterval(() => {
        setInternalProgress((prev) => {
          if (prev >= 92) return prev;
          const remaining = 92 - prev;
          return Number((prev + Math.max(0.4, remaining * 0.08)).toFixed(1));
        });
      }, 280);
      return () => clearInterval(timer);
    }, [simulateProgress, controlledProgress, isPaused]);

    // Fire `onComplete` once when determinate progress reaches 100%
    useEffect(() => {
      if (hasDeterminateProgress && effectiveProgress >= 100 && !completedFiredRef.current) {
        completedFiredRef.current = true;
        onComplete?.();
      } else if (effectiveProgress < 100) {
        completedFiredRef.current = false;
      }
    }, [hasDeterminateProgress, effectiveProgress, onComplete]);

    // Rotating status messages ticker
    useEffect(() => {
      if (!statusMessages || statusMessages.length <= 1 || isPaused) return;
      const timer = setInterval(() => {
        setStatusIndex((i) => (i + 1) % statusMessages.length);
      }, Math.max(600, statusIntervalMs));
      return () => clearInterval(timer);
    }, [statusMessages, statusIntervalMs, isPaused]);

    // Split-Flap ('flip') 4-Card State Machine
    const initialFlipNum =
      hasDeterminateProgress && flipSyncWithProgress
        ? Math.round(effectiveProgress)
        : flipBehavior === "countup"
          ? 0
          : Math.max(1, flipStartValue);

    const [flipCurrent, setFlipCurrent] = useState<number>(initialFlipNum);
    const [flipNext, setFlipNext] = useState<number>(initialFlipNum);
    const [flipDir, setFlipDir] = useState<"up" | "down">(
      flipBehavior === "countup" ? "up" : "down"
    );
    const [flipPhase, setFlipPhase] = useState<"idle" | "changing" | "changed">("idle");
    const flipDeltaRef = useRef<number>(flipBehavior === "countup" ? 1 : -1);
    const flipLiveValRef = useRef<number>(initialFlipNum);

    const triggerSplitFlapStep = useCallback(
      (fromVal: number, toVal: number, dir: "up" | "down", stepDurationMs: number) => {
        setFlipCurrent(fromVal);
        setFlipNext(toVal);
        setFlipDir(dir);
        setFlipPhase("idle");

        const t1 = setTimeout(() => setFlipPhase("changing"), 24);
        const t2 = setTimeout(() => {
          setFlipPhase("changed");
          setFlipCurrent(toVal);
          flipLiveValRef.current = toVal;
        }, Math.max(120, stepDurationMs * 0.85));

        return () => {
          clearTimeout(t1);
          clearTimeout(t2);
        };
      },
      []
    );

    // Sync 'flip' digits with determinate progress when active
    useEffect(() => {
      if (layout !== "flip" || !hasDeterminateProgress || !flipSyncWithProgress) return;
      const targetInt = Math.round(effectiveProgress);
      const prevInt = flipLiveValRef.current;
      if (targetInt === prevInt) return;
      const dir: "up" | "down" = targetInt > prevInt ? "up" : "down";
      return triggerSplitFlapStep(prevInt, targetInt, dir, 700 / Math.max(0.2, speed));
    }, [
      layout,
      hasDeterminateProgress,
      flipSyncWithProgress,
      effectiveProgress,
      speed,
      triggerSplitFlapStep,
    ]);

    // Autonomous 'flip' interval (ping-pong / countdown / countup) when not driven by progress
    useEffect(() => {
      if (layout !== "flip" || (hasDeterminateProgress && flipSyncWithProgress) || isPaused) {
        return;
      }
      const ceiling = Math.max(1, flipStartValue);
      const intervalDur = Math.max(320, flipIntervalMs / Math.max(0.2, speed));
      let cleanupStep: (() => void) | undefined;

      const timer = setInterval(() => {
        const cur = flipLiveValRef.current;
        let delta = flipDeltaRef.current;

        if (flipBehavior === "ping-pong") {
          if (cur <= 0) delta = 1;
          else if (cur >= ceiling) delta = -1;
          flipDeltaRef.current = delta;
        } else if (flipBehavior === "countdown") {
          if (cur <= 0) {
            clearInterval(timer);
            if (!completedFiredRef.current) {
              completedFiredRef.current = true;
              onComplete?.();
            }
            return;
          }
          delta = -1;
        } else {
          if (cur >= ceiling) {
            flipLiveValRef.current = 0;
            setFlipCurrent(0);
            setFlipNext(1);
            return;
          }
          delta = 1;
        }

        const nextVal = Math.max(0, Math.min(ceiling, cur + delta));
        cleanupStep = triggerSplitFlapStep(
          cur,
          nextVal,
          delta > 0 ? "up" : "down",
          intervalDur
        );
      }, intervalDur);

      return () => {
        clearInterval(timer);
        cleanupStep?.();
      };
    }, [
      layout,
      hasDeterminateProgress,
      flipSyncWithProgress,
      isPaused,
      flipStartValue,
      flipIntervalMs,
      flipBehavior,
      speed,
      triggerSplitFlapStep,
      onComplete,
    ]);

    useImperativeHandle(
      ref,
      () => ({
        getProgress: () => effectiveProgress,
        setProgress: (next) => setInternalProgress(Math.min(100, Math.max(0, next))),
        complete: () => {
          setInternalProgress(maxProgress);
          if (!completedFiredRef.current) {
            completedFiredRef.current = true;
            onComplete?.();
          }
        },
        reset: () => {
          completedFiredRef.current = false;
          setInternalProgress(minProgress);
          const startNum = flipBehavior === "countup" ? 0 : Math.max(1, flipStartValue);
          flipLiveValRef.current = startNum;
          setFlipCurrent(startNum);
          setFlipNext(startNum);
          setFlipPhase("idle");
        },
        pause: () => setManualPaused(true),
        resume: () => setManualPaused(false),
      }),
      [effectiveProgress, maxProgress, minProgress, flipBehavior, flipStartValue, onComplete]
    );

    // Theme & Luminance-Guarded Vinci 3D Surface Calibration
    const globalContext = useGlobalUIContext();
    const resolvedAccent = darkMode
      ? darkAccentColor ||
        accentColor ||
        darkModeColors?.dark ||
        globalContext.themeColors?.dark ||
        "#f59e0b"
      : accentColor ||
        darkModeColors?.light ||
        globalContext.themeColors?.light ||
        "#2563eb";

    const is3D = resolvedDesign === "neumorphic" || resolvedDesign === "skeuomorphic";
    const resolvedSurface = darkMode
      ? darkBackgroundColor ||
        backgroundColor ||
        (resolvedDesign === "skeuomorphic"
          ? "#1b202b"
          : resolvedDesign === "neumorphic"
            ? "#161a23"
            : "#0d111a")
      : backgroundColor ||
        (resolvedDesign === "skeuomorphic"
          ? "#edf1f7"
          : resolvedDesign === "neumorphic"
            ? "#e6ecf5"
            : "#ffffff");

    const resolvedText = darkMode
      ? darkTextColor || textColor || "#f8fafc"
      : textColor || "#0f172a";

    useEffect(() => {
      if (!is3D || !rootRef.current) {
        setNeuVars({});
        return;
      }
      const explicit = darkMode ? darkBackgroundColor || backgroundColor : backgroundColor;
      const sampled =
        !explicit && typeof document !== "undefined"
          ? getNearestParentBackground(rootRef.current.parentElement || document.body)
          : null;

      const envBg = explicit || resolveThemeSafeEnvBg(sampled, resolvedSurface, darkMode);
      const x = lightSource.includes("left") ? elevation : -elevation;
      const y = lightSource.includes("top") ? elevation : -elevation;

      setNeuVars({
        "--mito-ldr-env-bg": envBg,
        "--mito-ldr-shadow-dark": adjustColor(envBg, -20 * neuIntensity),
        "--mito-ldr-shadow-light": adjustColor(envBg, 20 * neuIntensity),
        "--mito-ldr-x": `${x}px`,
        "--mito-ldr-y": `${y}px`,
        "--mito-ldr-blur": `${elevation * 2}px`,
      } as CSSProperties);
    }, [
      is3D,
      darkMode,
      backgroundColor,
      darkBackgroundColor,
      resolvedSurface,
      lightSource,
      elevation,
      neuIntensity,
    ]);

    if (!loading && !keepMounted) return null;

    const resolvedSize =
      typeof graphicSize === "number" ? `${graphicSize}px` : graphicSize;
    const activeGraphicVar =
      presentation === "inline" ? "42px" : resolvedSize;
    const resolvedW =
      width !== undefined ? (typeof width === "number" ? `${width}px` : width) : undefined;
    const resolvedH =
      height !== undefined ? (typeof height === "number" ? `${height}px` : height) : undefined;
    const resolvedRadius =
      typeof borderRadius === "number" ? `${borderRadius}px` : borderRadius;

    const activeSublabel =
      statusMessages && statusMessages.length > 0
        ? statusMessages[statusIndex % statusMessages.length]
        : sublabel;

    const cssVars = {
      "--mito-ldr-font": fontFamily,
      "--mito-ldr-accent": resolvedAccent,
      "--mito-ldr-surface": resolvedSurface,
      "--mito-ldr-text": resolvedText,
      "--mito-ldr-muted": darkMode ? "rgba(226, 232, 240, 0.64)" : "#64748b",
      "--mito-ldr-border": darkMode ? "rgba(255, 255, 255, 0.12)" : "rgba(15, 23, 42, 0.1)",
      "--mito-ldr-border-strong": darkMode ? "#4b5563" : "#cbd5e1",
      "--mito-ldr-radius": resolvedRadius,
      "--mito-ldr-size": resolvedSize,
      "--mito-ldr-active-size": activeGraphicVar,
      "--mito-ldr-speed": String(Math.max(0.1, speed)),
      "--mito-ldr-flower-base": darkMode ? "#07090f" : "#ffffff",
      "--mito-ldr-twist-dark": darkMode ? "#090c12" : resolvedAccent,
      "--mito-ldr-twist-light": darkMode ? resolvedText : "#ffffff",
      "--mito-ldr-flap-bg": trueGlass
        ? darkMode
          ? "rgba(20, 25, 36, 0.72)"
          : "rgba(255, 255, 255, 0.72)"
        : darkMode
          ? "#1c2029"
          : "#f1f5f9",
      "--mito-ldr-flap-fg": darkMode ? "#f8fafc" : "#0f172a",
      "--mito-ldr-w1": safeAdjust(resolvedAccent, 32),
      "--mito-ldr-w2": safeAdjust(resolvedAccent, 18),
      "--mito-ldr-w3": resolvedAccent,
      "--mito-ldr-w4": safeAdjust(resolvedAccent, -14),
      "--mito-ldr-w5": safeAdjust(resolvedAccent, -26),
      "--mito-ldr-w6": safeAdjust(resolvedAccent, -38),
      "--mito-ldr-glass-bg": darkMode ? "rgba(13, 17, 26, 0.64)" : "rgba(255, 255, 255, 0.64)",
      "--mito-ldr-glass-border": darkMode
        ? "rgba(255, 255, 255, 0.15)"
        : "rgba(255, 255, 255, 0.65)",
      "--mito-ldr-glass-rim": darkMode
        ? "rgba(255, 255, 255, 0.16)"
        : "rgba(255, 255, 255, 0.78)",
      ...(resolvedW ? { "--mito-ldr-w": resolvedW } : {}),
      ...(resolvedH ? { "--mito-ldr-h": resolvedH } : {}),
      ...(dropShadow ? { "--mito-ldr-custom-shadow": dropShadow } : {}),
      ...neuVars,
    } as CSSProperties;

    const contextValue: LoaderContextValue = {
      layout,
      presentation,
      design: resolvedDesign,
      darkMode,
      isPaused,
      speed,
      twistyDepth,
      effectiveProgress,
      hasDeterminateProgress,
      showProgress,
      showProgressBar,
      indicatorPosition,
      progressOverride,
      label,
      activeSublabel,
      flipCurrent,
      flipNext,
      flipDir,
      flipPhase,
      onCancel,
      cancelLabel,
    };

    const RootEl = asChild ? Slot : "div";

    return (
      <LoaderContext.Provider value={contextValue}>
        <RootEl
          id={id}
          ref={rootRef}
          role={hasDeterminateProgress ? "progressbar" : "status"}
          aria-live="polite"
          aria-busy={loading}
          aria-valuemin={hasDeterminateProgress ? 0 : undefined}
          aria-valuemax={hasDeterminateProgress ? 100 : undefined}
          aria-valuenow={hasDeterminateProgress ? Math.round(effectiveProgress) : undefined}
          aria-label={
            props["aria-label"] ||
            (typeof label === "string" ? label : "Loading content")
          }
          className={`mito-ldr-root mito-ldr-layout-${layout} mito-ldr-pres-${presentation} mito-ldr-design-${resolvedDesign} ${
            darkMode ? "mito-ldr-dark" : ""
          } ${trueGlass ? "mito-ldr-glass" : ""} ${!loading ? "is-hidden" : ""} ${className}`.trim()}
          style={{ ...cssVars, ...style }}
          {...props}
        >
          <style dangerouslySetInnerHTML={{ __html: LOADER_STYLES }} />
          {trueGlass && presentation !== "minimal" && (
            <span className="mito-ldr-noise" aria-hidden="true" />
          )}

          {children ? (
            children
          ) : (
            <>
              <div className={`mito-ldr-core pos-${indicatorPosition}`}>
                <LoaderStage />
                {showProgress && indicatorPosition !== "overlay" && <LoaderIndicator />}
              </div>

              <LoaderLabel />
              <LoaderActions />
            </>
          )}
        </RootEl>
      </LoaderContext.Provider>
    );
  }
);
LoaderBase.displayName = "Loader";

/**
 * @component LoaderRoot
 * @description Explicit compound-component root alias for `Loader` when authoring custom composite loading layouts.
 */
export const LoaderRoot = LoaderBase;

/**
 * @component Loader
 * @description Enterprise-grade kinetic progress & activity Loader uniting 4 pure-CSS/3D visual engines
 * (`flower`, `twisty`, `prism`, `flip`), 5 indicator positions, 4 Vinci-calibrated design variants,
 * `trueGlass` frosted optics, and compound subcomponents.
 */
export const Loader = Object.assign(LoaderBase, {
  Root: LoaderRoot,
  Stage: LoaderStage,
  Indicator: LoaderIndicator,
  Label: LoaderLabel,
  Actions: LoaderActions,
});

export default Loader;