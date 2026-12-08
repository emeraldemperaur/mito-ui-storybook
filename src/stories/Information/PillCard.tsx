"use client";

import React, {
  createContext,
  useContext,
  forwardRef,
  useState,
  useEffect,
  useRef,
  useMemo,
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
 * @type PillCardDesignVariant
 * @description Standardized enterprise design language variants governing surface elevation, borders, and 3D lighting.
 */
export type PillCardDesignVariant = "material" | "outline" | "neumorphic" | "skeuomorphic";

/**
 * @type PillCardLayout
 * @description Directional two-half capsule orientations inspired by Dr. Mario pill geometry plus enterprise presets.
 * - `'left'`: Horizontal 2x1 capsule with the media/accent half on the left and content half on the right.
 * - `'right'`: Horizontal 2x1 capsule with the media/accent half on the right and content half on the left.
 * - `'top'`: Vertical 1x2 capsule with the media/accent dome on top and content half on the bottom.
 * - `'bottom'`: Vertical 1x2 capsule with the media/accent dome on the bottom and content half on top.
 * - `'banner'`: Full-span widescreen horizontal capsule suited for hero callouts and featured banners.
 * - `'compact'`: Low-profile horizontal capsule suited for KPI telemetry pills, user badges, and status rows.
 */
export type PillCardLayout = "left" | "right" | "top" | "bottom" | "banner" | "compact";

/**
 * @type PillCardHoverEffect
 * @description Intensity preset for kinetic hover translation and shadow expansion when `tactile` is enabled.
 */
export type PillCardHoverEffect = "subtle" | "medium" | "pronounced";

/**
 * @interface PillCardSubComponentProps
 * @description Base prop contract for extensible `PillCard` typography and structural primitives.
 */
export interface PillCardSubComponentProps extends React.HTMLAttributes<HTMLElement> {
  /** Unique DOM identifier for deterministic querying and WCAG `aria-labelledby` / `aria-describedby` linking. */
  id?: string;
  /** Merges component props and styles onto the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
 * @interface PillCardLayoutSectionProps
 * @description Alignment and border props for `PillCardHeader` and `PillCardFooter` composite slots.
 */
export interface PillCardLayoutSectionProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Unique DOM identifier for deterministic querying and accessibility linking. */
  id?: string;
  /** Horizontal flex alignment of child nodes inside the section. */
  justify?: "flex-start" | "center" | "flex-end" | "space-between" | "space-around";
  /** Vertical flex alignment of child nodes inside the section. @default 'center' */
  align?: "flex-start" | "center" | "flex-end" | "stretch";
  /** Flex gap between items inside the section (e.g., `'0.5rem'` or `8`). @default '0.5rem' */
  gap?: string | number;
  /** Toggles the subtle structural divider line separating the header or footer from body copy. @default false */
  withBorder?: boolean;
  /** Merges component props and styles onto the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
 * @interface PillCardMediaProps
 * @description Props configuring the `PillCardMedia` half-capsule subcomponent (image, custom icon/stat, or two-tone color cap).
 */
export interface PillCardMediaProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Unique DOM identifier for the media half-capsule wrapper. */
  id?: string;
  /** Optional image URL rendered edge-to-edge (`object-fit: cover`) inside the capsule half. */
  src?: string;
  /** Accessible alt text for `src`. Pass `""` when the image is purely decorative. @default '' */
  alt?: string;
  /** Native browser image loading strategy (`'lazy'` or `'eager'`). @default 'lazy' */
  loading?: "lazy" | "eager";
  /** Optional explicit background fill color for two-tone Dr. Mario style icon/metric capsules in light mode. */
  mediaBackgroundColor?: string;
  /** Optional explicit background fill color for two-tone capsules specifically in dark mode. */
  darkMediaBackgroundColor?: string;
  /** Optional foreground icon/text color inside the media half when rendering custom `children`. */
  mediaTextColor?: string;
  /** Optional foreground icon/text color inside the media half specifically in dark mode. */
  darkMediaTextColor?: string;
  /** Renders a subtle dark gradient scrim over `src` so overlaid badges or icons remain legible. @default false */
  overlayScrim?: boolean;
  /** Merges component props and styles onto the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
 * @interface PillCardContentProps
 * @description Props configuring the `PillCardContent` text/body half-capsule subcomponent.
 */
export interface PillCardContentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Unique DOM identifier for the content half-capsule container. */
  id?: string;
  /** Vertical alignment of the content stack inside its capsule half. @default 'center' */
  align?: "flex-start" | "center" | "flex-end" | "space-between";
  /** Merges component props and styles onto the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
 * @interface PillCardGridProps
 * @description Props for `PillCardGrid` (`PillCard.Grid`), reproducing the interlocking `row dense` Dr. Mario capsule mosaic.
 */
export interface PillCardGridProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Unique DOM identifier for the grid container. */
  id?: string;
  /** Base square unit size in CSS units or pixels (`1x2` vertical pills span `2 * cellSize + gap`; `2x1` horizontal pills span `2 * cellSize + gap`). @default 200 */
  cellSize?: number | string;
  /** Grid gap spacing between interlocking pill cards in CSS units or pixels. @default 23 */
  gap?: number | string;
  /** Horizontal justification of the auto-fit dense mosaic tracks. @default 'center' */
  justify?: "start" | "center" | "end" | "stretch";
  /** Merges component props and styles onto the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
 * @interface PillCardProps
 * @description Master prop contract for `PillCard` (and `PillCard.Root`).
 * Every prop is strictly typed and documented with rich JSDoc context for downstream MCP context-injection.
 */
export interface PillCardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title" | "onSelect"> {
  /** Unique identifier for the `PillCard`, essential for deterministic DOM querying and WCAG ARIA linking. */
  id?: string;

  // --- LAYOUT, GEOMETRY & DIMENSIONS ---
  /** Directional capsule configuration (`'left'`, `'right'`, `'top'`, `'bottom'`, `'banner'`, or `'compact'`). @default 'left' */
  layout?: PillCardLayout;
  /** Percentage or CSS length allocated to the media/accent half of the capsule (e.g., `50` for `50%`, `'42%'`, `'140px'`). @default 50 */
  splitRatio?: number | string;
  /** Explicit CSS width override for standalone rendering (defaults to fluid grid span inside `PillCard.Grid` or sensible layout width standalone). */
  width?: string | number;
  /** Explicit CSS height or min-height override for the capsule container. */
  height?: string | number;
  /** Explicit CSS `border-radius` override (defaults to `'9999px'` for authentic circular stadium end-caps across both horizontal and vertical pills). @default '9999px' */
  borderRadius?: string | number;
  /** Renders a crisp architectural capsule join seam between the media half and content half. @default true */
  capsuleSeam?: boolean;
  /** Automatically rotates vertical `'top'` and `'bottom'` pills into horizontal `'left'` and `'right'` pills below `520px` viewports for mobile ergonomics. @default true */
  collapseVerticalOnMobile?: boolean;

  // --- TURNKEY CONTENT & MEDIA CONVENIENCE PROPS ---
  /** Turnkey image URL rendered inside `PillCardMedia` when custom `children` are not supplied. */
  imageSrc?: string;
  /** Accessible alt description for `imageSrc`. @default '' */
  imageAlt?: string;
  /** Custom icon, stat metric, or ReactNode rendered inside `PillCardMedia` (ideal for two-tone icon/telemetry Dr. Mario pills without photos). */
  mediaContent?: ReactNode;
  /** Optional eyebrow pill or status badge rendered above `title` in turnkey mode. */
  badge?: ReactNode;
  /** Primary heading rendered inside the content half in turnkey mode. */
  title?: ReactNode;
  /** Secondary subtitle or metadata line rendered beneath `title` in turnkey mode. */
  subtitle?: ReactNode;
  /** Primary body copy rendered inside the content half in turnkey mode. */
  description?: ReactNode;
  /** Optional trailing action or metadata node rendered at the bottom of the content half in turnkey mode. */
  footer?: ReactNode;

  // --- TACTILE HOVER & INTERACTION ---
  /** Enables physical hover lift and variant-aware kinetic drop-shadow expansion matching `Card.tsx`. @default false */
  tactile?: boolean;
  /** Controls the vertical lift and shadow expansion magnitude when `tactile` is `true` (`'subtle'`, `'medium'`, `'pronounced'`). @default 'medium' */
  hoverEffect?: PillCardHoverEffect;
  /** Smoothly zooms the media image slightly inside its clipped half-capsule on card hover. @default true */
  imageZoomOnHover?: boolean;
  /** Makes the entire `PillCard` keyboard-focusable (`role="button"`, `tabIndex={0}`) and triggers `onSelect` on click, `Enter`, or `Space`. @default false */
  interactive?: boolean;
  /** Callback fired when an `interactive` `PillCard` is activated via pointer click or keyboard (`Enter` / `Space`). */
  onSelect?: (event: React.MouseEvent<HTMLDivElement> | React.KeyboardEvent<HTMLDivElement>) => void;

  // --- MULTI-VARIANT DESIGN, COLORS, DARK MODE & TRUEGLASS ---
  /** Enterprise architectural design variant (`'material'`, `'outline'`, `'neumorphic'`, `'skeuomorphic'`). @default 'material' */
  design?: PillCardDesignVariant;
  /** Backwards-compatible alias for `design`. When both are supplied, `design` takes precedence. */
  variant?: PillCardDesignVariant;
  /** Toggles hyper-realistic opaque-translucent frosted glassmorphism with backdrop saturation and specular rim highlights. @default false */
  trueGlass?: boolean;
  /** Explicit CSS `box-shadow` override replacing the default variant resting drop shadow. */
  dropShadow?: string;
  /** Toggles the outer structural border specifically on the `'material'` design variant. @default true */
  materialBorder?: boolean;
  /** Explicit CSS border width for `'material'`, `'outline'`, and `'skeuomorphic'` variants (e.g., `'1px'`, `2`). @default '1px' */
  borderWidth?: string | number;
  /** Explicit container border color override in light mode. */
  borderColor?: string;
  /** Explicit container border color override specifically in dark mode. */
  darkBorderColor?: string;
  /** Custom CSS `font-family` string applied across all `PillCard` typography. @default '"Bodoni Moda Variable", -apple-system, BlinkMacSystemFont, sans-serif' */
  fontFamily?: string;
  /** Forces dark mode rendering independent of global UI context or OS preference. @default false */
  darkMode?: boolean;
  /** Dynamic light/dark mode brand accent color mapping overriding global UI context tokens. */
  darkModeColors?: { light: string; dark: string };
  /** Explicit card surface background color override for light mode contexts. */
  backgroundColor?: string;
  /** Explicit card surface background color override specifically for dark mode contexts. */
  darkBackgroundColor?: string;
  /** Explicit primary text color override for light mode contexts. */
  textColor?: string;
  /** Explicit primary text color override specifically for dark mode contexts. */
  darkTextColor?: string;
  /** Optional accent fill color for the media half-capsule in light mode (creates signature two-tone Dr. Mario capsules). */
  mediaBackgroundColor?: string;
  /** Optional accent fill color for the media half-capsule specifically in dark mode. */
  darkMediaBackgroundColor?: string;
  /** Optional foreground icon/text color for the media half-capsule in light mode. */
  mediaTextColor?: string;
  /** Optional foreground icon/text color for the media half-capsule specifically in dark mode. */
  darkMediaTextColor?: string;
  /** Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity. @default 1 */
  neuIntensity?: number;
  /** Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic shadow spread and offset. @default 7 */
  elevation?: number;
  /** Global lighting angle dictating X/Y shadow trajectories for Neumorphic and Skeuomorphic variants. @default 'top-left' */
  lightSource?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  /** Merges root wrapper DOM and attributes onto the immediate child via Radix Slot. @default false */
  asChild?: boolean;
}

/* -------------------------------------------------------------------------- */
/* INTERNAL CONTEXT & SCOPED STYLES                                           */
/* -------------------------------------------------------------------------- */

interface PillCardContextValue {
  layout: PillCardLayout;
  design: PillCardDesignVariant;
  darkMode: boolean;
  trueGlass: boolean;
  capsuleSeam: boolean;
  imageZoomOnHover: boolean;
  mediaBg?: string;
  mediaFg?: string;
}

const PillCardContext = createContext<PillCardContextValue | undefined>(undefined);

/**
 * @function usePillCardContext
 * @description Hook providing composite subcomponents access to the parent `PillCard` orientation and theme tokens.
 */
export const usePillCardContext = (): PillCardContextValue | undefined =>
  useContext(PillCardContext);

const NOISE_SVG = `url("data:image/svg+xml;utf8,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.038'/%3E%3C/svg%3E")`;

const PILL_CARD_STYLES = `
  .mito-pcard,
  .mito-pcard *,
  .mito-pcard *::before,
  .mito-pcard *::after,
  .mito-pcard-grid,
  .mito-pcard-grid * {
    box-sizing: border-box;
  }

  /* --------------------------------------------- */
  /* DR. MARIO DENSE INTERLOCKING MOSAIC GRID      */
  /* --------------------------------------------- */
  .mito-pcard-grid {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--mito-pgrid-cell, 200px)), var(--mito-pgrid-cell, 200px)));
    grid-auto-rows: var(--mito-pgrid-cell, 200px);
    grid-auto-flow: row dense;
    gap: var(--mito-pgrid-gap, 23px);
    justify-content: var(--mito-pgrid-justify, center);
  }

  .mito-pcard-grid > .mito-pcard {
    width: 100%;
    height: 100%;
    min-height: 0;
  }
  .mito-pcard-grid > .mito-pcard-layout-left,
  .mito-pcard-grid > .mito-pcard-layout-right,
  .mito-pcard-grid > .mito-pcard-layout-compact {
    grid-column: auto / span 2;
    grid-row: auto / span 1;
  }
  .mito-pcard-grid > .mito-pcard-layout-top,
  .mito-pcard-grid > .mito-pcard-layout-bottom {
    grid-column: auto / span 1;
    grid-row: auto / span 2;
  }
  .mito-pcard-grid > .mito-pcard-layout-banner {
    grid-column: 1 / -1;
    grid-row: auto / span 1;
  }

  /* --------------------------------------------- */
  /* CORE PILL CARD CONTAINER                      */
  /* --------------------------------------------- */
  .mito-pcard {
    position: relative;
    display: flex;
    flex-wrap: nowrap;
    width: var(--mito-pcard-w, 100%);
    height: var(--mito-pcard-h, auto);
    min-width: 0;
    font-family: var(--mito-pcard-font);
    color: var(--mito-pcard-text);
    background-color: var(--mito-pcard-bg);
    border-radius: var(--mito-pcard-radius, 9999px);
    overflow: hidden;
    isolation: isolate;
    z-index: 1;
    transition:
      transform 0.3s cubic-bezier(0.25, 0.8, 0.25, 1),
      box-shadow 0.3s cubic-bezier(0.25, 0.8, 0.25, 1),
      border-color 0.25s ease,
      background-color 0.3s ease;
  }

  /* Standalone Default Proportions (Overridden automatically inside .mito-pcard-grid or via width/height props) */
  .mito-pcard-layout-left,
  .mito-pcard-layout-right {
    min-height: var(--mito-pcard-h, 208px);
    max-width: var(--mito-pcard-w, 468px);
  }
  .mito-pcard-layout-top,
  .mito-pcard-layout-bottom {
    min-height: var(--mito-pcard-h, 420px);
    max-width: var(--mito-pcard-w, 215px);
  }
  .mito-pcard-layout-banner {
    min-height: var(--mito-pcard-h, 210px);
    max-width: var(--mito-pcard-w, 100%);
  }
  .mito-pcard-layout-compact {
    min-height: var(--mito-pcard-h, 92px);
    max-width: var(--mito-pcard-w, 380px);
  }
  .mito-pcard-grid > .mito-pcard {
    max-width: none;
  }

  /* Directional Capsule Orientations */
  .mito-pcard-layout-left,
  .mito-pcard-layout-banner,
  .mito-pcard-layout-compact {
    flex-direction: row;
  }
  .mito-pcard-layout-right {
    flex-direction: row-reverse;
  }
  .mito-pcard-layout-top {
    flex-direction: column;
  }
  .mito-pcard-layout-bottom {
    flex-direction: column-reverse;
  }

  .mito-pcard.is-interactive {
    cursor: pointer;
    user-select: none;
  }
  .mito-pcard.is-interactive:focus-visible {
    outline: 2px solid var(--mito-pcard-brand);
    outline-offset: 4px;
  }
  .mito-pcard.is-interactive:active {
    transform: scale(0.988);
  }

  /* --------------------------------------------- */
  /* MULTI-VARIANT ARCHITECTURAL SURFACES          */
  /* --------------------------------------------- */
  .mito-pcard-material {
    border: var(--mito-pcard-mat-border, var(--mito-pcard-border-w) solid var(--mito-pcard-border));
    box-shadow: var(
      --mito-pcard-custom-shadow,
      0 6px 18px -2px rgba(0, 10, 20, 0.12),
      0 2px 6px -1px rgba(0, 10, 20, 0.07)
    );
  }
  .mito-pcard-dark.mito-pcard-material {
    box-shadow: var(
      --mito-pcard-custom-shadow,
      0 10px 26px -3px rgba(0, 0, 0, 0.48),
      0 4px 10px -2px rgba(0, 0, 0, 0.32)
    );
  }

  .mito-pcard-outline {
    border: var(--mito-pcard-border-w) solid var(--mito-pcard-border);
    box-shadow: var(--mito-pcard-custom-shadow, none);
  }

  .mito-pcard-neumorphic {
    background-color: var(--mito-pcard-env-bg, var(--mito-pcard-bg));
    border: 1px solid rgba(255, 255, 255, 0.22);
    box-shadow: var(
      --mito-pcard-custom-shadow,
      var(--mito-pcard-x, 7px) var(--mito-pcard-y, 7px) var(--mito-pcard-blur, 14px) var(--mito-pcard-shadow-dark, rgba(0, 0, 0, 0.18)),
      calc(var(--mito-pcard-x, 7px) * -1) calc(var(--mito-pcard-y, 7px) * -1) var(--mito-pcard-blur, 14px) var(--mito-pcard-shadow-light, rgba(255, 255, 255, 0.8))
    );
  }
  .mito-pcard-dark.mito-pcard-neumorphic {
    border: 1px solid rgba(255, 255, 255, 0.05);
  }

  .mito-pcard-skeuomorphic {
    background-color: var(--mito-pcard-env-bg, var(--mito-pcard-bg));
    background-image: linear-gradient(
      165deg,
      rgba(255, 255, 255, 0.38) 0%,
      rgba(255, 255, 255, 0.06) 35%,
      rgba(0, 0, 0, 0.04) 75%,
      rgba(0, 0, 0, 0.14) 100%
    );
    border: var(--mito-pcard-border-w) solid rgba(0, 0, 0, 0.18);
    box-shadow: var(
      --mito-pcard-custom-shadow,
      inset 0 2px 4px rgba(255, 255, 255, 0.72),
      inset 0 -2px 4px rgba(0, 0, 0, 0.08),
      0 10px 22px rgba(0, 10, 20, 0.18)
    );
  }
  .mito-pcard-dark.mito-pcard-skeuomorphic {
    background-image: linear-gradient(
      165deg,
      rgba(255, 255, 255, 0.12) 0%,
      rgba(255, 255, 255, 0.02) 35%,
      rgba(0, 0, 0, 0.24) 75%,
      rgba(0, 0, 0, 0.45) 100%
    );
    border: var(--mito-pcard-border-w) solid rgba(255, 255, 255, 0.12);
    box-shadow: var(
      --mito-pcard-custom-shadow,
      inset 0 2px 4px rgba(255, 255, 255, 0.16),
      inset 0 -2px 5px rgba(0, 0, 0, 0.42),
      0 14px 30px rgba(0, 0, 0, 0.55)
    );
  }

  /* Glossy Capsule Specular Rim for Skeuomorphic & TrueGlass */
  .mito-pcard-sheen {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    z-index: 4;
    background: linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.22) 0%,
      rgba(255, 255, 255, 0.03) 26%,
      transparent 55%
    );
  }
  .mito-pcard-dark .mito-pcard-sheen {
    background: linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.1) 0%,
      rgba(255, 255, 255, 0.01) 26%,
      transparent 55%
    );
  }

  /* --------------------------------------------- */
  /* HYPER-REALISTIC TRUEGLASS AESTHETIC           */
  /* --------------------------------------------- */
  .mito-pcard.mito-pcard-glass {
    backdrop-filter: blur(20px) saturate(1.7);
    -webkit-backdrop-filter: blur(20px) saturate(1.7);
    background-color: rgba(255, 255, 255, 0.58) !important;
    border: var(--mito-pcard-border-w) solid rgba(255, 255, 255, 0.55) !important;
    box-shadow: var(
      --mito-pcard-custom-shadow,
      0 16px 36px rgba(0, 10, 20, 0.14),
      inset 0 1px 1px rgba(255, 255, 255, 0.65)
    );
  }
  .mito-pcard-dark.mito-pcard-glass {
    background-color: rgba(17, 24, 39, 0.6) !important;
    border: var(--mito-pcard-border-w) solid rgba(255, 255, 255, 0.15) !important;
    box-shadow: var(
      --mito-pcard-custom-shadow,
      0 20px 44px rgba(0, 0, 0, 0.48),
      inset 0 1px 1px rgba(255, 255, 255, 0.18)
    );
  }
  .mito-pcard-noise {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: ${NOISE_SVG};
    mix-blend-mode: overlay;
    z-index: 3;
  }

  /* --------------------------------------------- */
  /* TACTILE HOVER EFFECTS (CARD.TSX PARITY)       */
  /* --------------------------------------------- */
  .mito-pcard-tactile {
    will-change: transform, box-shadow;
  }
  .mito-pcard-tactile:hover {
    z-index: 5;
  }
  .mito-pcard-tactile.hover-subtle:hover { transform: translateY(-2px); }
  .mito-pcard-tactile.hover-medium:hover { transform: translateY(-5px); }
  .mito-pcard-tactile.hover-pronounced:hover { transform: translateY(-9px) scale(1.012); }

  .mito-pcard-outline.mito-pcard-tactile:hover {
    border-color: var(--mito-pcard-brand);
    box-shadow: var(
      --mito-pcard-custom-shadow,
      0 12px 22px -4px rgba(0, 0, 0, 0.12),
      0 4px 8px -2px rgba(0, 0, 0, 0.06)
    );
  }
  .mito-pcard-material.mito-pcard-tactile:hover {
    box-shadow: var(
      --mito-pcard-custom-shadow,
      0 22px 32px -6px rgba(0, 10, 20, 0.18),
      0 10px 14px -5px rgba(0, 10, 20, 0.08)
    );
  }
  .mito-pcard-dark.mito-pcard-material.mito-pcard-tactile:hover {
    box-shadow: var(
      --mito-pcard-custom-shadow,
      0 24px 38px -6px rgba(0, 0, 0, 0.62),
      0 10px 16px -5px rgba(0, 0, 0, 0.4)
    );
  }
  .mito-pcard-neumorphic.mito-pcard-tactile:hover {
    box-shadow: var(
      --mito-pcard-custom-shadow,
      calc(var(--mito-pcard-x, 7px) * 1.45) calc(var(--mito-pcard-y, 7px) * 1.45) calc(var(--mito-pcard-blur, 14px) * 1.25) var(--mito-pcard-shadow-dark),
      calc(var(--mito-pcard-x, 7px) * -1.45) calc(var(--mito-pcard-y, 7px) * -1.45) calc(var(--mito-pcard-blur, 14px) * 1.25) var(--mito-pcard-shadow-light)
    );
  }
  .mito-pcard-skeuomorphic.mito-pcard-tactile:hover {
    box-shadow: var(
      --mito-pcard-custom-shadow,
      inset 0 2px 4px rgba(255, 255, 255, 0.72),
      0 16px 32px rgba(0, 10, 20, 0.24)
    );
  }
  .mito-pcard-dark.mito-pcard-skeuomorphic.mito-pcard-tactile:hover {
    box-shadow: var(
      --mito-pcard-custom-shadow,
      inset 0 2px 4px rgba(255, 255, 255, 0.16),
      0 18px 36px rgba(0, 0, 0, 0.68)
    );
  }

  /* --------------------------------------------- */
  /* TWO-HALF CAPSULE ANATOMY: MEDIA & CONTENT     */
  /* --------------------------------------------- */
  .mito-pcard-media {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    overflow: hidden;
    background-color: var(--mito-pcard-media-bg, rgba(128, 128, 128, 0.12));
    color: var(--mito-pcard-media-fg, inherit);
  }

  .mito-pcard-layout-left .mito-pcard-media,
  .mito-pcard-layout-right .mito-pcard-media,
  .mito-pcard-layout-banner .mito-pcard-media {
    width: var(--mito-pcard-split, 50%);
    align-self: stretch;
    min-height: 100%;
  }
  .mito-pcard-layout-compact .mito-pcard-media {
    width: var(--mito-pcard-split, 36%);
    align-self: stretch;
    min-height: 100%;
  }
  .mito-pcard-layout-top .mito-pcard-media,
  .mito-pcard-layout-bottom .mito-pcard-media {
    width: 100%;
    height: var(--mito-pcard-split, 50%);
    min-height: 190px;
    flex: 0 0 var(--mito-pcard-split, 50%);
  }
  .mito-pcard-grid > .mito-pcard .mito-pcard-media {
    min-height: 0;
  }

  /* Signature Dr. Mario Capsule Join Seam */
  .mito-pcard-layout-left .mito-pcard-media.has-seam,
  .mito-pcard-layout-banner .mito-pcard-media.has-seam,
  .mito-pcard-layout-compact .mito-pcard-media.has-seam {
    border-right: 1px solid var(--mito-pcard-seam);
  }
  .mito-pcard-layout-right .mito-pcard-media.has-seam {
    border-left: 1px solid var(--mito-pcard-seam);
  }
  .mito-pcard-layout-top .mito-pcard-media.has-seam {
    border-bottom: 1px solid var(--mito-pcard-seam);
  }
  .mito-pcard-layout-bottom .mito-pcard-media.has-seam {
    border-top: 1px solid var(--mito-pcard-seam);
  }

  /* Absolute fill prevents portrait photos from inflating horizontal 2x1 capsule height */
  .mito-pcard-media-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .mito-pcard:hover .mito-pcard-media.zoom-on-hover .mito-pcard-media-img {
    transform: scale(1.06);
  }
  .mito-pcard-media-scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(0, 0, 0, 0.08) 0%, rgba(0, 0, 0, 0.42) 100%);
    pointer-events: none;
    z-index: 1;
  }
  .mito-pcard-media-slot {
    position: relative;
    z-index: 2;
    padding: 1rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
  }

  /* Content Half-Capsule & Semicircular Chord Safe-Zone Padding */
  .mito-pcard-content {
    flex: 1 1 auto;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 0.42rem;
    padding: 1.55rem 1.45rem;
    z-index: 2;
  }
  .mito-pcard-layout-left .mito-pcard-content,
  .mito-pcard-layout-banner .mito-pcard-content {
    padding: 1.55rem clamp(2.65rem, 11%, 3.25rem) 1.55rem 1.45rem;
  }
  .mito-pcard-layout-right .mito-pcard-content {
    /* Left-aligned text meets the curved outer dome directly and requires full chord clearance */
    padding: 1.65rem 1.4rem 1.65rem clamp(3.25rem, 13.5%, 3.85rem);
  }
  .mito-pcard-layout-top .mito-pcard-content {
    padding: 1.4rem 1.65rem 2.65rem 1.65rem;
  }
  .mito-pcard-layout-bottom .mito-pcard-content {
    padding: 2.65rem 1.65rem 1.4rem 1.65rem;
  }
  .mito-pcard-layout-compact .mito-pcard-content {
    padding: 0.85rem 1.75rem 0.85rem 1.15rem;
    gap: 0.2rem;
  }

  /* Composite Typography & Section Primitives */
  .mito-pcard-header {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .mito-pcard-header.with-border {
    padding-bottom: 0.45rem;
    margin-bottom: 0.2rem;
    border-bottom: 1px solid var(--mito-pcard-divider);
  }
  .mito-pcard-footer {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-top: 0.35rem;
  }
  .mito-pcard-footer.with-border {
    padding-top: 0.5rem;
    border-top: 1px solid var(--mito-pcard-divider);
  }
  .mito-pcard-badge {
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.16rem 0.58rem;
    border-radius: 999px;
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    background: color-mix(in srgb, var(--mito-pcard-brand) 16%, transparent);
    color: var(--mito-pcard-brand);
    border: 1px solid color-mix(in srgb, var(--mito-pcard-brand) 36%, transparent);
  }
  .mito-pcard-title {
    margin: 0;
    font-size: 1.06rem;
    font-weight: 700;
    line-height: 1.24;
    letter-spacing: -0.01em;
    color: inherit;
  }
  .mito-pcard-layout-compact .mito-pcard-title {
    font-size: 0.96rem;
  }
  .mito-pcard-subtitle {
    margin: 0;
    font-size: 0.78rem;
    font-weight: 500;
    opacity: 0.68;
    line-height: 1.3;
  }
  .mito-pcard-text {
    margin: 0;
    font-size: 0.88rem;
    line-height: 1.42;
    opacity: 0.88;
    color: inherit;
  }

  /* --------------------------------------------- */
  /* RESPONSIVE BREAKPOINTS (CODEPEN ADAPTATION)   */
  /* --------------------------------------------- */
  @media (max-width: 520px) {
    .mito-pcard-grid {
      grid-template-columns: 1fr;
      grid-auto-rows: minmax(156px, auto);
    }
    .mito-pcard-grid > .mito-pcard {
      grid-column: 1 / -1 !important;
      grid-row: auto / span 1 !important;
    }

    /* Rotate vertical top/bottom capsules into horizontal left/right capsules on narrow viewports */
    .mito-pcard.collapse-mobile.mito-pcard-layout-top {
      flex-direction: row;
      min-height: 156px;
      max-width: 100%;
    }
    .mito-pcard.collapse-mobile.mito-pcard-layout-bottom {
      flex-direction: row-reverse;
      min-height: 156px;
      max-width: 100%;
    }
    .mito-pcard.collapse-mobile.mito-pcard-layout-top .mito-pcard-media,
    .mito-pcard.collapse-mobile.mito-pcard-layout-bottom .mito-pcard-media {
      width: var(--mito-pcard-split, 50%);
      height: auto;
      min-height: 100%;
      flex: 0 0 var(--mito-pcard-split, 50%);
      align-self: stretch;
    }
    .mito-pcard.collapse-mobile.mito-pcard-layout-top .mito-pcard-media.has-seam {
      border-bottom: none;
      border-right: 1px solid var(--mito-pcard-seam);
    }
    .mito-pcard.collapse-mobile.mito-pcard-layout-bottom .mito-pcard-media.has-seam {
      border-top: none;
      border-left: 1px solid var(--mito-pcard-seam);
    }
    .mito-pcard.collapse-mobile.mito-pcard-layout-top .mito-pcard-content {
      padding: 1.35rem 2.25rem 1.35rem 1.25rem;
    }
    .mito-pcard.collapse-mobile.mito-pcard-layout-bottom .mito-pcard-content {
      padding: 1.35rem 1.25rem 1.35rem 2.85rem;
    }
  }

  /* 38% / 62% CodePen split adaptation for compact mobile handsets */
  @media (max-width: 400px) {
    .mito-pcard-layout-left .mito-pcard-media,
    .mito-pcard-layout-right .mito-pcard-media,
    .mito-pcard.collapse-mobile.mito-pcard-layout-top .mito-pcard-media,
    .mito-pcard.collapse-mobile.mito-pcard-layout-bottom .mito-pcard-media {
      width: 38%;
      flex-basis: 38%;
    }
    .mito-pcard-content {
      padding: 1.15rem 1.75rem 1.15rem 1rem !important;
    }
    .mito-pcard-layout-right .mito-pcard-content,
    .mito-pcard.collapse-mobile.mito-pcard-layout-bottom .mito-pcard-content {
      padding: 1.25rem 1rem 1.25rem 2.5rem !important;
    }
  }
`;

/* -------------------------------------------------------------------------- */
/* COMPOSITE SUBCOMPONENTS                                                    */
/* -------------------------------------------------------------------------- */

/**
 * @component PillCardGrid
 * @description Interlocking `grid-auto-flow: row dense` mosaic layout container allowing horizontal (`2x1`)
 * and vertical (`1x2`) `PillCard` instances to tessellate like Dr. Mario capsules.
 */
export const PillCardGrid = forwardRef<HTMLDivElement, PillCardGridProps>(
  (
    {
      id,
      cellSize = 200,
      gap = 23,
      justify = "center",
      asChild = false,
      className = "",
      style,
      children,
      ...props
    },
    ref
  ): JSX.Element => {
    const Comp = asChild ? Slot : "div";
    const resolvedCell = typeof cellSize === "number" ? `${cellSize}px` : cellSize;
    const resolvedGap = typeof gap === "number" ? `${gap}px` : gap;

    const gridVars = {
      "--mito-pgrid-cell": resolvedCell,
      "--mito-pgrid-gap": resolvedGap,
      "--mito-pgrid-justify": justify,
      ...style,
    } as CSSProperties;

    return (
      <Comp
        id={id}
        ref={ref}
        className={`mito-pcard-grid ${className}`.trim()}
        style={gridVars}
        {...props}
      >
        <style dangerouslySetInnerHTML={{ __html: PILL_CARD_STYLES }} />
        {children}
      </Comp>
    );
  }
);
PillCardGrid.displayName = "PillCardGrid";

/**
 * @component PillCardMedia
 * @description Renders the image, icon, metric, or colored accent half of a `PillCard` capsule.
 */
export const PillCardMedia = forwardRef<HTMLDivElement, PillCardMediaProps>(
  (
    {
      id,
      src,
      alt = "",
      loading = "lazy",
      mediaBackgroundColor,
      darkMediaBackgroundColor,
      mediaTextColor,
      darkMediaTextColor,
      overlayScrim = false,
      asChild = false,
      className = "",
      style,
      children,
      ...props
    },
    ref
  ): JSX.Element => {
    const ctx = usePillCardContext();
    const Comp = asChild ? Slot : "div";

    const isDark = Boolean(ctx?.darkMode);
    const localBg = isDark
      ? darkMediaBackgroundColor || mediaBackgroundColor || ctx?.mediaBg
      : mediaBackgroundColor || ctx?.mediaBg;
    const localFg = isDark
      ? darkMediaTextColor || mediaTextColor || ctx?.mediaFg
      : mediaTextColor || ctx?.mediaFg;

    const mediaStyles = {
      ...(localBg ? { "--mito-pcard-media-bg": localBg } : {}),
      ...(localFg ? { "--mito-pcard-media-fg": localFg } : {}),
      ...style,
    } as CSSProperties;

    const seamClass = ctx?.capsuleSeam ? "has-seam" : "";
    const zoomClass = ctx?.imageZoomOnHover !== false ? "zoom-on-hover" : "";

    return (
      <Comp
        id={id}
        ref={ref}
        className={`mito-pcard-media ${seamClass} ${zoomClass} ${className}`.trim()}
        style={mediaStyles}
        {...props}
      >
        {src && (
          <img
            src={src}
            alt={alt}
            loading={loading}
            className="mito-pcard-media-img"
          />
        )}
        {src && (overlayScrim || children) && (
          <span className="mito-pcard-media-scrim" aria-hidden="true" />
        )}
        {children && (
          <div
            className="mito-pcard-media-slot"
            style={src ? { position: "absolute", inset: 0 } : undefined}
          >
            {children}
          </div>
        )}
      </Comp>
    );
  }
);
PillCardMedia.displayName = "PillCardMedia";

/**
 * @component PillCardContent
 * @description Renders the text/body half of a `PillCard` capsule with optical curve safe-zone padding.
 */
export const PillCardContent = forwardRef<HTMLDivElement, PillCardContentProps>(
  ({ id, align = "center", asChild = false, className = "", style, ...props }, ref): JSX.Element => {
    const Comp = asChild ? Slot : "div";
    return (
      <Comp
        id={id}
        ref={ref}
        className={`mito-pcard-content ${className}`.trim()}
        style={{ justifyContent: align, ...style }}
        {...props}
      />
    );
  }
);
PillCardContent.displayName = "PillCardContent";

/**
 * @component PillCardHeader
 * @description Optional header slot inside `PillCardContent` for badges, category eyebrows, or icons.
 */
export const PillCardHeader = forwardRef<HTMLDivElement, PillCardLayoutSectionProps>(
  (
    {
      id,
      justify,
      align = "center",
      gap = "0.5rem",
      withBorder = false,
      asChild = false,
      className = "",
      style,
      ...props
    },
    ref
  ): JSX.Element => {
    const Comp = asChild ? Slot : "div";
    const resolvedGap = typeof gap === "number" ? `${gap}px` : gap;
    return (
      <Comp
        id={id}
        ref={ref}
        className={`mito-pcard-header ${withBorder ? "with-border" : ""} ${className}`.trim()}
        style={{
          ...(justify ? { justifyContent: justify } : {}),
          alignItems: align,
          gap: resolvedGap,
          ...style,
        }}
        {...props}
      />
    );
  }
);
PillCardHeader.displayName = "PillCardHeader";

/**
 * @component PillCardFooter
 * @description Optional footer slot inside `PillCardContent` for CTAs, timestamps, or metadata tags.
 */
export const PillCardFooter = forwardRef<HTMLDivElement, PillCardLayoutSectionProps>(
  (
    {
      id,
      justify,
      align = "center",
      gap = "0.5rem",
      withBorder = false,
      asChild = false,
      className = "",
      style,
      ...props
    },
    ref
  ): JSX.Element => {
    const Comp = asChild ? Slot : "div";
    const resolvedGap = typeof gap === "number" ? `${gap}px` : gap;
    return (
      <Comp
        id={id}
        ref={ref}
        className={`mito-pcard-footer ${withBorder ? "with-border" : ""} ${className}`.trim()}
        style={{
          ...(justify ? { justifyContent: justify } : {}),
          alignItems: align,
          gap: resolvedGap,
          ...style,
        }}
        {...props}
      />
    );
  }
);
PillCardFooter.displayName = "PillCardFooter";

/**
 * @component PillCardTitle
 * @description Semantic heading primitive styled for `PillCardContent`.
 */
export const PillCardTitle = forwardRef<HTMLHeadingElement, PillCardSubComponentProps>(
  ({ id, asChild = false, className = "", ...props }, ref): JSX.Element => {
    const Comp = asChild ? Slot : "h4";
    return <Comp id={id} ref={ref} className={`mito-pcard-title ${className}`.trim()} {...props} />;
  }
);
PillCardTitle.displayName = "PillCardTitle";

/**
 * @component PillCardSubtitle
 * @description Secondary metadata heading primitive styled for `PillCardContent`.
 */
export const PillCardSubtitle = forwardRef<HTMLHeadingElement, PillCardSubComponentProps>(
  ({ id, asChild = false, className = "", ...props }, ref): JSX.Element => {
    const Comp = asChild ? Slot : "h6";
    return (
      <Comp id={id} ref={ref} className={`mito-pcard-subtitle ${className}`.trim()} {...props} />
    );
  }
);
PillCardSubtitle.displayName = "PillCardSubtitle";

/**
 * @component PillCardText
 * @description Body paragraph primitive styled for `PillCardContent`.
 */
export const PillCardText = forwardRef<HTMLParagraphElement, PillCardSubComponentProps>(
  ({ id, asChild = false, className = "", ...props }, ref): JSX.Element => {
    const Comp = asChild ? Slot : "p";
    return <Comp id={id} ref={ref} className={`mito-pcard-text ${className}`.trim()} {...props} />;
  }
);
PillCardText.displayName = "PillCardText";

/**
 * @component PillCardBadge
 * @description Compact capsule eyebrow pill rendered inside `PillCardContent` or `PillCardHeader`.
 */
export const PillCardBadge = forwardRef<HTMLSpanElement, PillCardSubComponentProps>(
  ({ id, asChild = false, className = "", ...props }, ref): JSX.Element => {
    const Comp = asChild ? Slot : "span";
    return <Comp id={id} ref={ref} className={`mito-pcard-badge ${className}`.trim()} {...props} />;
  }
);
PillCardBadge.displayName = "PillCardBadge";

/* -------------------------------------------------------------------------- */
/* MASTER PILLCARD ROOT ORCHESTRATOR                                          */
/* -------------------------------------------------------------------------- */

const PillCardBase = forwardRef<HTMLDivElement, PillCardProps>(
  (
    {
      id,
      layout = "left",
      splitRatio = 50,
      width,
      height,
      borderRadius = "9999px",
      capsuleSeam = true,
      collapseVerticalOnMobile = true,
      imageSrc,
      imageAlt = "",
      mediaContent,
      badge,
      title,
      subtitle,
      description,
      footer,
      tactile = false,
      hoverEffect = "medium",
      imageZoomOnHover = true,
      interactive = false,
      onSelect,
      design,
      variant,
      trueGlass = false,
      dropShadow,
      materialBorder = true,
      borderWidth = "1px",
      borderColor,
      darkBorderColor,
      fontFamily = '"Bodoni Moda Variable", -apple-system, BlinkMacSystemFont, sans-serif',
      darkMode = false,
      darkModeColors,
      backgroundColor,
      darkBackgroundColor,
      textColor,
      darkTextColor,
      mediaBackgroundColor,
      darkMediaBackgroundColor,
      mediaTextColor,
      darkMediaTextColor,
      neuIntensity = 1,
      elevation = 7,
      lightSource = "top-left",
      asChild = false,
      className = "",
      style,
      onClick,
      onKeyDown,
      children,
      ...props
    },
    ref
  ): JSX.Element => {
    const resolvedDesign: PillCardDesignVariant = design || variant || "material";
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [neuVars, setNeuVars] = useState<CSSProperties>({});

    const globalContext = useGlobalUIContext();
    const resolvedBrand = darkMode
      ? darkModeColors?.dark ||
        darkModeColors?.light ||
        globalContext.themeColors?.dark ||
        "#3b82f6"
      : darkModeColors?.light || globalContext.themeColors?.light || "#2563eb";

    const isAmbient3D = resolvedDesign === "neumorphic" || resolvedDesign === "skeuomorphic";
    const fallbackBg = darkMode
      ? isAmbient3D
        ? "#1e2430"
        : "#1f2937"
      : isAmbient3D
        ? "#e6ecf5"
        : "#ffffff";

    const resolvedBg = darkMode
      ? darkBackgroundColor || backgroundColor || fallbackBg
      : backgroundColor || fallbackBg;

    const resolvedFg = darkMode
      ? darkTextColor || textColor || "#f8fafc"
      : textColor || "#334455";

    const resolvedBorder = darkMode
      ? darkBorderColor || borderColor || "rgba(255, 255, 255, 0.12)"
      : borderColor || "rgba(15, 23, 42, 0.1)";

    useEffect(() => {
      if (isAmbient3D && containerRef.current) {
        const explicitBg = darkMode
          ? darkBackgroundColor || backgroundColor
          : backgroundColor;

        const parentBg =
          explicitBg ||
          (typeof document !== "undefined"
            ? getNearestParentBackground(containerRef.current.parentElement || document.body)
            : resolvedBg) ||
          resolvedBg;

        const x = lightSource.includes("left") ? elevation : -elevation;
        const y = lightSource.includes("top") ? elevation : -elevation;
        const blur = elevation * 2;

        setNeuVars({
          "--mito-pcard-env-bg": parentBg,
          "--mito-pcard-shadow-dark": adjustColor(parentBg, -18 * neuIntensity),
          "--mito-pcard-shadow-light": adjustColor(parentBg, 18 * neuIntensity),
          "--mito-pcard-x": `${x}px`,
          "--mito-pcard-y": `${y}px`,
          "--mito-pcard-blur": `${blur}px`,
        } as CSSProperties);
      } else {
        setNeuVars({});
      }
    }, [
      isAmbient3D,
      elevation,
      lightSource,
      neuIntensity,
      backgroundColor,
      darkBackgroundColor,
      darkMode,
      resolvedBg,
    ]);

    const resolvedSplit =
      typeof splitRatio === "number" ? `${splitRatio}%` : splitRatio;
    const resolvedRadius =
      typeof borderRadius === "number" ? `${borderRadius}px` : borderRadius;
    const resolvedBorderW =
      typeof borderWidth === "number" ? `${borderWidth}px` : borderWidth;
    const resolvedW =
      width !== undefined ? (typeof width === "number" ? `${width}px` : width) : undefined;
    const resolvedH =
      height !== undefined ? (typeof height === "number" ? `${height}px` : height) : undefined;

    const resolvedMediaBg = darkMode
      ? darkMediaBackgroundColor || mediaBackgroundColor
      : mediaBackgroundColor;
    const resolvedMediaFg = darkMode
      ? darkMediaTextColor || mediaTextColor
      : mediaTextColor;

    const cssVariables = useMemo(
      (): CSSProperties =>
        ({
          "--mito-pcard-brand": resolvedBrand,
          "--mito-pcard-font": fontFamily,
          "--mito-pcard-bg": resolvedBg,
          "--mito-pcard-text": resolvedFg,
          "--mito-pcard-border": resolvedBorder,
          "--mito-pcard-border-w": resolvedBorderW,
          "--mito-pcard-radius": resolvedRadius,
          "--mito-pcard-split": resolvedSplit,
          "--mito-pcard-divider": darkMode ? "rgba(255, 255, 255, 0.1)" : "rgba(15, 23, 42, 0.09)",
          "--mito-pcard-seam": darkMode ? "rgba(255, 255, 255, 0.14)" : "rgba(15, 23, 42, 0.1)",
          ...(resolvedW ? { "--mito-pcard-w": resolvedW } : {}),
          ...(resolvedH ? { "--mito-pcard-h": resolvedH } : {}),
          ...(!materialBorder ? { "--mito-pcard-mat-border": "none" } : {}),
          ...(dropShadow ? { "--mito-pcard-custom-shadow": dropShadow } : {}),
          ...(resolvedMediaBg ? { "--mito-pcard-media-bg": resolvedMediaBg } : {}),
          ...(resolvedMediaFg ? { "--mito-pcard-media-fg": resolvedMediaFg } : {}),
          ...neuVars,
        }) as CSSProperties,
      [
        resolvedBrand,
        fontFamily,
        resolvedBg,
        resolvedFg,
        resolvedBorder,
        resolvedBorderW,
        resolvedRadius,
        resolvedSplit,
        darkMode,
        resolvedW,
        resolvedH,
        materialBorder,
        dropShadow,
        resolvedMediaBg,
        resolvedMediaFg,
        neuVars,
      ]
    );

    const contextValue: PillCardContextValue = useMemo(
      () => ({
        layout,
        design: resolvedDesign,
        darkMode,
        trueGlass,
        capsuleSeam,
        imageZoomOnHover,
        mediaBg: resolvedMediaBg,
        mediaFg: resolvedMediaFg,
      }),
      [
        layout,
        resolvedDesign,
        darkMode,
        trueGlass,
        capsuleSeam,
        imageZoomOnHover,
        resolvedMediaBg,
        resolvedMediaFg,
      ]
    );

    const hasTurnkeyMedia = Boolean(
      imageSrc || mediaContent !== undefined || resolvedMediaBg
    );

    const Comp = asChild ? Slot : "div";

    return (
      <PillCardContext.Provider value={contextValue}>
        <Comp
          id={id}
          ref={(node: HTMLDivElement | null) => {
            containerRef.current = node;
            if (typeof ref === "function") ref(node);
            else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
          }}
          role={interactive ? "button" : props.role}
          tabIndex={interactive ? (props.tabIndex ?? 0) : props.tabIndex}
          className={`mito-pcard mito-pcard-${resolvedDesign} mito-pcard-layout-${layout} ${
            darkMode ? "mito-pcard-dark" : ""
          } ${trueGlass ? "mito-pcard-glass" : ""} ${
            tactile ? `mito-pcard-tactile hover-${hoverEffect}` : ""
          } ${collapseVerticalOnMobile ? "collapse-mobile" : ""} ${
            interactive ? "is-interactive" : ""
          } ${className}`.trim()}
          style={{ ...cssVariables, ...style }}
          onClick={(e: React.MouseEvent<HTMLDivElement>) => {
            if (interactive) onSelect?.(e);
            onClick?.(e);
          }}
          onKeyDown={(e: React.KeyboardEvent<HTMLDivElement>) => {
            if (interactive && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              onSelect?.(e);
            }
            onKeyDown?.(e);
          }}
          {...props}
        >
          <style dangerouslySetInnerHTML={{ __html: PILL_CARD_STYLES }} />

          {(resolvedDesign === "skeuomorphic" || trueGlass) && (
            <span className="mito-pcard-sheen" aria-hidden="true" />
          )}
          {trueGlass && <span className="mito-pcard-noise" aria-hidden="true" />}

          {children ? (
            children
          ) : (
            <>
              {hasTurnkeyMedia && (
                <PillCardMedia src={imageSrc} alt={imageAlt}>
                  {mediaContent}
                </PillCardMedia>
              )}

              <PillCardContent>
                {badge !== undefined && <PillCardBadge>{badge}</PillCardBadge>}
                {title !== undefined && <PillCardTitle>{title}</PillCardTitle>}
                {subtitle !== undefined && <PillCardSubtitle>{subtitle}</PillCardSubtitle>}
                {description !== undefined && <PillCardText>{description}</PillCardText>}
                {footer !== undefined && <PillCardFooter>{footer}</PillCardFooter>}
              </PillCardContent>
            </>
          )}
        </Comp>
      </PillCardContext.Provider>
    );
  }
);
PillCardBase.displayName = "PillCard";

/**
 * @component PillCardRoot
 * @description Explicit compound-component root alias for `PillCard` when composing custom capsule structures.
 */
export const PillCardRoot = PillCardBase;

/**
 * @component PillCard
 * @description Enterprise-grade directional two-half capsule card inspired by Dr. Mario pill geometry,
 * supporting interlocking dense mosaic grids, 4 architectural variants (`material`, `outline`, `neumorphic`, `skeuomorphic`),
 * `trueGlass` frosted optics, tactile hover physics, and full composite subcomponent extensibility.
 */
export const PillCard = Object.assign(PillCardBase, {
  Root: PillCardRoot,
  Grid: PillCardGrid,
  Media: PillCardMedia,
  Content: PillCardContent,
  Header: PillCardHeader,
  Footer: PillCardFooter,
  Title: PillCardTitle,
  Subtitle: PillCardSubtitle,
  Text: PillCardText,
  Badge: PillCardBadge,
});

export default PillCard;