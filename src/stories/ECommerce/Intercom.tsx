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
import {
  DIALPAD_KEYS,
  playDtmfTone,
  filterContactsByQuery,
  dispatchProviderCall,
  dispatchProviderDoorUnlock,
  dispatchAudioPage,
  createBrowserStorageIntercomAdapter,
  generateIntercomQRMatrix,
  buildIntercomVCard,
  normalizeSocialUrl,
  formatCallTimer,
  normalizeNotificationsInput,
  getInitials,
  NOISE_SVG,
} from "./Intercom.utils";
import type {
  IntercomAudioPagePayload,
  IntercomCallLogEntry,
  IntercomCallStatus,
  IntercomContact,
  IntercomDesignVariant,
  IntercomDtmfKey,
  IntercomHandle,
  IntercomLayout,
  IntercomMode,
  IntercomNotification,
  IntercomPersistedState,
  IntercomProps,
  IntercomQRCodeConfig,
  IntercomQRTarget,
  IntercomSubComponentProps,
} from "./Intercom.types";

export * from "./Intercom.types";
export * from "./Intercom.utils";

const renderHighlightedPhone = (phone: string, query: string): ReactNode => {
  const cleanQ = query.trim();
  if (!cleanQ) return phone;
  const idx = phone.toLowerCase().indexOf(cleanQ.toLowerCase());
  if (idx === -1) return phone;
  return (
    <>
      {phone.slice(0, idx)}
      <mark className="mito-ic-match">{phone.slice(idx, idx + cleanQ.length)}</mark>
      {phone.slice(idx + cleanQ.length)}
    </>
  );
};

const getAccentForeground = (color: string): string => {
  const c = color.trim();
  if (!c.startsWith("#")) return "#ffffff";
  const hex = c.slice(1);
  const full =
    hex.length === 3
      ? hex.split("").map((ch) => ch + ch).join("")
      : hex.slice(0, 6);
  if (full.length !== 6) return "#ffffff";
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 >= 165 ? "#0f172a" : "#ffffff";
};

/* -------------------------------------------------------------------------- */
/* SCOPED COMPONENT STYLES + INPUT.TSX PARITY + TRUEGLASS SUB-SURFACES        */
/* -------------------------------------------------------------------------- */

const INTERCOM_STYLES = `
  .mito-ic-root, .mito-ic-root *, .mito-ic-root *::before, .mito-ic-root *::after {
    box-sizing: border-box;
  }

  .mito-ic-root {
    position: relative;
    width: var(--mito-ic-w, 100%);
    max-width: var(--mito-ic-max-w, 680px);
    height: var(--mito-ic-h, auto);
    min-height: var(--mito-ic-min-h, 520px);
    display: flex;
    flex-direction: column;
    font-family: var(--mito-ic-font);
    color: var(--mito-ic-text);
    background-color: var(--mito-ic-surface);
    border-radius: var(--mito-ic-radius, 24px);
    overflow: hidden;
    isolation: isolate;
    outline: none;
    -webkit-font-smoothing: antialiased;
    transition: transform 0.3s cubic-bezier(0.25, 0.8, 0.25, 1), box-shadow 0.3s ease, border-color 0.25s ease, background-color 0.3s ease;
  }
  .mito-ic-root.mode-dialpad,
  .mito-ic-root.layout-handset,
  .mito-ic-root.layout-compact {
    max-width: var(--mito-ic-max-w, 385px);
  }
  .mito-ic-root.mode-dialpad {
    min-height: var(--mito-ic-min-h, 460px);
  }

  /* Variant-Aware macOS Scrollbars */
  .mito-ic-scroll {
    scrollbar-width: thin;
    scrollbar-color: rgba(128, 128, 128, 0.36) transparent;
  }
  .mito-ic-scroll::-webkit-scrollbar { width: 8px; height: 8px; }
  .mito-ic-scroll::-webkit-scrollbar-track { background: transparent; margin: 6px; }
  .mito-ic-design-neumorphic .mito-ic-scroll::-webkit-scrollbar-track {
    background: rgba(0, 0, 0, 0.04);
    border-radius: 999px;
    box-shadow: inset 1px 1px 2px var(--mito-ic-shadow-dark, rgba(0, 0, 0, 0.2));
  }
  .mito-ic-design-skeuomorphic .mito-ic-scroll::-webkit-scrollbar-track {
    background: rgba(0, 0, 0, 0.14);
    border-radius: 999px;
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.3);
  }
  .mito-ic-scroll::-webkit-scrollbar-thumb {
    background-color: rgba(130, 138, 152, 0.38);
    border-radius: 999px;
    border: 2px solid transparent;
    background-clip: padding-box;
  }
  .mito-ic-scroll::-webkit-scrollbar-thumb:hover { background-color: var(--mito-ic-accent); }
  .mito-ic-design-outline .mito-ic-scroll::-webkit-scrollbar-thumb { background-color: var(--mito-ic-input-border); }
  .mito-ic-design-skeuomorphic .mito-ic-scroll::-webkit-scrollbar-thumb {
    background-color: rgba(125, 134, 148, 0.62);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35);
  }
  .mito-ic-glass .mito-ic-scroll::-webkit-scrollbar-thumb { background-color: rgba(255, 255, 255, 0.26); }

  /* 4 Enterprise Outer Chassis Variants */
  .mito-ic-design-material {
    border: 1px solid color-mix(in srgb, var(--mito-ic-border) 55%, transparent);
    box-shadow: var(--mito-ic-custom-shadow, 0 12px 28px -4px rgba(0, 0, 0, 0.12), 0 4px 10px -2px rgba(0, 0, 0, 0.06));
  }
  .mito-ic-dark.mito-ic-design-material {
    box-shadow: var(--mito-ic-custom-shadow, 0 22px 48px -6px rgba(0, 0, 0, 0.55), 0 8px 18px -4px rgba(0, 0, 0, 0.36));
  }
  .mito-ic-design-outline {
    border: 1.5px solid var(--mito-ic-input-border);
    box-shadow: var(--mito-ic-custom-shadow, none);
  }
  .mito-ic-design-neumorphic {
    background-color: var(--mito-ic-env-bg, var(--mito-ic-surface));
    border: 1px solid rgba(255, 255, 255, 0.2);
    box-shadow: var(
      --mito-ic-custom-shadow,
      var(--mito-ic-x, 8px) var(--mito-ic-y, 8px) var(--mito-ic-blur, 16px) var(--mito-ic-shadow-dark, rgba(0, 0, 0, 0.2)),
      calc(var(--mito-ic-x, 8px) * -1) calc(var(--mito-ic-y, 8px) * -1) var(--mito-ic-blur, 16px) var(--mito-ic-shadow-light, rgba(255, 255, 255, 0.8))
    );
  }
  .mito-ic-dark.mito-ic-design-neumorphic { border-color: rgba(255, 255, 255, 0.05); }

  .mito-ic-design-skeuomorphic {
    background-color: var(--mito-ic-env-bg, var(--mito-ic-surface));
    background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0.06) 16%, rgba(0, 0, 0, 0.03) 78%, rgba(0, 0, 0, 0.16) 100%);
    border: 1px solid rgba(0, 0, 0, 0.26);
    border-top: 1px solid rgba(255, 255, 255, 0.82);
    box-shadow: var(--mito-ic-custom-shadow, inset 0 2px 2px rgba(255, 255, 255, 0.72), inset 0 -2px 4px rgba(0, 0, 0, 0.12), 0 22px 44px rgba(0, 0, 0, 0.26));
  }
  .mito-ic-dark.mito-ic-design-skeuomorphic {
    background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.02) 18%, rgba(0, 0, 0, 0.24) 78%, rgba(0, 0, 0, 0.48) 100%);
    border: 1px solid rgba(0, 0, 0, 0.72);
    border-top: 1px solid rgba(255, 255, 255, 0.18);
    box-shadow: var(--mito-ic-custom-shadow, inset 0 1px 1px rgba(255, 255, 255, 0.18), inset 0 -2px 5px rgba(0, 0, 0, 0.5), 0 26px 54px rgba(0, 0, 0, 0.68));
  }

  /* Apotheosis TrueGlass Outer Chassis */
  .mito-ic-glass {
    background-color: var(--mito-ic-glass-bg) !important;
    backdrop-filter: blur(26px) saturate(1.75);
    -webkit-backdrop-filter: blur(26px) saturate(1.75);
    border: 1px solid var(--mito-ic-glass-border) !important;
    box-shadow: var(--mito-ic-custom-shadow, 0 24px 52px rgba(0, 0, 0, 0.32), inset 0 1px 1px var(--mito-ic-glass-rim)) !important;
  }
  .mito-ic-noise {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: ${NOISE_SVG};
    mix-blend-mode: overlay;
    z-index: 0;
  }

  /* Tactile Hover Physics (Card.tsx Parity) */
  .mito-ic-tactile { will-change: transform, box-shadow; }
  .mito-ic-tactile:hover { z-index: 5; }
  .mito-ic-tactile.hover-subtle:hover { transform: translateY(-2px); }
  .mito-ic-tactile.hover-medium:hover { transform: translateY(-5px); }
  .mito-ic-tactile.hover-pronounced:hover { transform: translateY(-9px); }
  .mito-ic-tactile.mito-ic-design-outline:hover {
    border-color: var(--mito-ic-accent);
    box-shadow: var(--mito-ic-custom-shadow, 0 14px 28px rgba(0, 0, 0, 0.12));
  }

  /* Header & Variant Navigation Pills */
  .mito-ic-header {
    position: relative;
    z-index: 3;
    padding: 0.9rem 1.2rem;
    border-bottom: 1px solid var(--mito-ic-border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    flex-wrap: wrap;
  }
  .mito-ic-design-material .mito-ic-header { background: var(--mito-ic-tonal); border-bottom-color: transparent; }
  .mito-ic-design-outline .mito-ic-header { border-bottom: 1px solid var(--mito-ic-input-border); }
  .mito-ic-design-neumorphic .mito-ic-header { border-bottom: none; box-shadow: 0 1px 0 var(--mito-ic-shadow-dark, rgba(0, 0, 0, 0.1)); }
  .mito-ic-design-skeuomorphic .mito-ic-header {
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.07) 0%, rgba(0, 0, 0, 0.12) 100%);
    border-bottom: 1px solid rgba(0, 0, 0, 0.35);
    box-shadow: 0 1px 0 rgba(255, 255, 255, 0.08);
  }
  .mito-ic-glass .mito-ic-header {
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.06) 0%, transparent 100%);
    border-bottom: 1px solid var(--mito-ic-glass-border);
    box-shadow: none;
  }

  .mito-ic-brand { display: flex; align-items: center; gap: 0.65rem; min-width: 0; }
  .mito-ic-status-dot {
    width: 9px; height: 9px; border-radius: 50%;
    background: var(--mito-ic-accent);
    box-shadow: 0 0 8px var(--mito-ic-accent);
    flex-shrink: 0;
  }
  .mito-ic-title {
    margin: 0; font-size: 0.94rem; font-weight: 700; letter-spacing: -0.01em;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .mito-ic-subtitle { font-size: 0.7rem; color: var(--mito-ic-muted); }
  .mito-ic-header-actions { display: inline-flex; align-items: center; gap: 0.4rem; }

  .mito-ic-pill-btn {
    position: relative; height: 30px; padding: 0 0.68rem; border-radius: 999px;
    border: 1px solid var(--mito-ic-border); background: var(--mito-ic-tonal);
    color: var(--mito-ic-text); font-family: inherit; font-size: 0.7rem; font-weight: 600;
    display: inline-flex; align-items: center; gap: 0.34rem; cursor: pointer; transition: all 0.18s ease;
  }
  .mito-ic-design-material .mito-ic-pill-btn { border-color: transparent; background: var(--mito-ic-tonal-strong); }
  .mito-ic-design-material .mito-ic-pill-btn:hover,
  .mito-ic-design-material .mito-ic-pill-btn.is-active {
    background: color-mix(in srgb, var(--mito-ic-accent) 20%, transparent);
    color: var(--mito-ic-accent);
  }
  .mito-ic-design-outline .mito-ic-pill-btn {
    border-radius: 6px; background: transparent; border: 1px solid var(--mito-ic-input-border);
  }
  .mito-ic-design-outline .mito-ic-pill-btn:hover,
  .mito-ic-design-outline .mito-ic-pill-btn.is-active {
    border-color: var(--mito-ic-accent); color: var(--mito-ic-accent); box-shadow: 0 0 0 1px var(--mito-ic-accent);
  }
  .mito-ic-design-neumorphic .mito-ic-pill-btn {
    border-color: transparent; background: var(--mito-ic-env-bg, var(--mito-ic-surface));
    box-shadow: 2px 2px 5px var(--mito-ic-shadow-dark, rgba(0, 0, 0, 0.2)), -2px -2px 5px var(--mito-ic-shadow-light, rgba(255, 255, 255, 0.8));
  }
  .mito-ic-design-neumorphic .mito-ic-pill-btn.is-active {
    color: var(--mito-ic-accent);
    box-shadow: inset 2px 2px 4px var(--mito-ic-shadow-dark, rgba(0, 0, 0, 0.24)), inset -2px -2px 4px var(--mito-ic-shadow-light, rgba(255, 255, 255, 0.78));
  }
  .mito-ic-design-skeuomorphic .mito-ic-pill-btn {
    border-radius: 7px;
    background-color: var(--mito-ic-env-bg, var(--mito-ic-surface));
    background-image: linear-gradient(to top, rgba(0, 0, 0, 0.18) 0%, rgba(255, 255, 255, 0.16) 100%);
    border: 1px solid rgba(0, 0, 0, 0.35);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 2px 4px rgba(0, 0, 0, 0.22);
  }
  .mito-ic-dark.mito-ic-design-skeuomorphic .mito-ic-pill-btn {
    border-color: rgba(255, 255, 255, 0.14);
    background-image: linear-gradient(to top, rgba(0, 0, 0, 0.38) 0%, rgba(255, 255, 255, 0.1) 100%);
  }
  .mito-ic-design-skeuomorphic .mito-ic-pill-btn.is-active {
    background-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.32) 0%, rgba(255, 255, 255, 0.04) 100%);
    color: var(--mito-ic-accent);
    box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.48), 0 1px 0 rgba(255, 255, 255, 0.1);
  }
  /* TrueGlass Pill Override */
  .mito-ic-glass .mito-ic-pill-btn {
    background-color: var(--mito-ic-glass-el) !important;
    border-color: var(--mito-ic-glass-border);
    color: var(--mito-ic-text);
    box-shadow: inset 0 1px 0 var(--mito-ic-glass-rim), 0 2px 6px rgba(15, 23, 42, 0.08);
  }
  .mito-ic-dark.mito-ic-glass .mito-ic-pill-btn {
    box-shadow: inset 0 1px 0 var(--mito-ic-glass-rim), 0 2px 6px rgba(0, 0, 0, 0.22);
  }
  .mito-ic-glass .mito-ic-pill-btn:hover,
  .mito-ic-glass .mito-ic-pill-btn.is-active {
    background-color: var(--mito-ic-accent) !important;
    border-color: var(--mito-ic-accent) !important;
    color: var(--mito-ic-accent-fg, #ffffff) !important;
    box-shadow: 0 4px 12px color-mix(in srgb, var(--mito-ic-accent) 32%, transparent);
  }

  .mito-ic-badge-count {
    min-width: 16px; height: 16px; padding: 0 4px; border-radius: 999px;
    background: #ef4444; color: #ffffff; font-size: 0.62rem; font-weight: 700;
    display: inline-flex; align-items: center; justify-content: center;
  }

  /* Split Stage Architecture */
  .mito-ic-body {
    position: relative; z-index: 2; flex: 1 1 auto; min-height: 0;
    display: grid; grid-template-columns: minmax(230px, 44%) minmax(0, 1fr);
  }
  .mode-dialpad .mito-ic-body, .layout-handset .mito-ic-body, .layout-compact .mito-ic-body {
    display: flex; flex-direction: column;
  }
  .layout-kiosk .mito-ic-body { grid-template-columns: minmax(0, 1.25fr) minmax(240px, 0.9fr); }

  .mito-ic-left-pane {
    position: relative; border-right: 1px solid var(--mito-ic-border);
    background: color-mix(in srgb, var(--mito-ic-accent) 4%, transparent);
    display: flex; flex-direction: column; min-height: 0; overflow: hidden;
  }
  .mito-ic-design-outline .mito-ic-left-pane { background: transparent; border-right: 1px solid var(--mito-ic-input-border); }
  .mito-ic-design-neumorphic .mito-ic-left-pane { background: transparent; border-right: 1px solid var(--mito-ic-shadow-dark, rgba(0, 0, 0, 0.1)); }
  .mito-ic-design-skeuomorphic .mito-ic-left-pane {
    background: rgba(0, 0, 0, 0.06); border-right: 1px solid rgba(0, 0, 0, 0.32);
    box-shadow: inset -1px 0 0 rgba(255, 255, 255, 0.06);
  }
  .mito-ic-glass .mito-ic-left-pane {
    background: rgba(0, 0, 0, 0.08);
    border-right: 1px solid var(--mito-ic-glass-border);
  }
  .layout-handset .mito-ic-left-pane, .layout-compact .mito-ic-left-pane {
    border-right: none; border-bottom: 1px solid var(--mito-ic-border); max-height: 195px;
  }

  /* ============================================= */
  /* INPUT.TSX PARITY: DIRECTORY SEARCH INPUT      */
  /* ============================================= */
  .mito-ic-pane-search { padding: 0.75rem 0.9rem; border-bottom: 1px solid var(--mito-ic-border); }
  .mito-ic-design-material .mito-ic-pane-search { padding: 0.65rem 0.9rem 0.75rem; border-bottom-color: transparent; }
  .mito-ic-design-outline .mito-ic-pane-search { border-bottom: 1px solid var(--mito-ic-input-border); }
  .mito-ic-design-neumorphic .mito-ic-pane-search { border-bottom: none; }
  .mito-ic-glass .mito-ic-pane-search { border-bottom-color: var(--mito-ic-glass-border); }

  .mito-ic-search-box {
    position: relative; display: flex; align-items: center; width: 100%; transition: all 0.28s ease;
  }
  .mito-ic-search-icon {
    position: absolute; left: 12px; z-index: 2; display: inline-flex; align-items: center; justify-content: center;
    color: var(--mito-ic-placeholder); pointer-events: none; transition: color 0.28s ease;
  }
  .mito-ic-search-box:focus-within .mito-ic-search-icon { color: var(--mito-ic-accent); }
  .mito-ic-search-clear {
    position: absolute; right: 8px; z-index: 2; width: 20px; height: 20px; border-radius: 50%; border: none;
    background: rgba(128, 128, 128, 0.16); color: var(--mito-ic-muted); font-size: 0.65rem;
    display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
  }
  .mito-ic-search-clear:hover { background: var(--mito-ic-accent); color: #ffffff; }

  .mito-ic-search-input {
    width: 100%; font-family: inherit; font-size: 0.82rem; color: var(--mito-ic-text);
    background: transparent; border: none; outline: none; padding: 10px 30px 10px 36px; transition: all 0.28s ease;
  }
  .mito-ic-search-input::placeholder { color: var(--mito-ic-placeholder); opacity: 1; transition: opacity 0.2s ease; }
  .mito-ic-search-input:focus::placeholder { opacity: 0.5; }
  .mito-ic-search-input::-webkit-search-cancel-button { -webkit-appearance: none; appearance: none; }

  /* 1. Material Search Input */
  .mito-ic-design-material .mito-ic-search-box {
    background-color: rgba(156, 163, 175, 0.05);
    border-bottom: 2px solid var(--mito-ic-input-border);
    border-radius: 4px 4px 0 0;
  }
  .mito-ic-design-material .mito-ic-search-icon { left: 6px; }
  .mito-ic-design-material .mito-ic-search-input { padding: 8px 28px 8px 30px; }
  .mito-ic-design-material .mito-ic-search-box:focus-within {
    border-image: linear-gradient(to right, var(--mito-ic-accent), rgba(2, 2, 2, 0.04));
    border-image-slice: 1; border-bottom-width: 2px; background-color: rgba(156, 163, 175, 0.1);
  }
  /* 2. Outline Search Input */
  .mito-ic-design-outline .mito-ic-search-box {
    background-color: var(--mito-ic-input-bg);
    border: 1px solid var(--mito-ic-input-border);
    border-radius: 6px;
  }
  .mito-ic-design-outline .mito-ic-search-box:focus-within {
    border-color: var(--mito-ic-accent); box-shadow: 0 0 0 1px var(--mito-ic-accent);
  }
  /* 3. Neumorphic Search Input */
  .mito-ic-design-neumorphic .mito-ic-search-box {
    background-color: var(--mito-ic-env-bg, var(--mito-ic-surface));
    border-radius: 8px; border: 1px solid transparent;
    box-shadow: inset 3px 3px 6px var(--mito-ic-shadow-dark, rgba(0, 0, 0, 0.2)), inset -3px -3px 6px var(--mito-ic-shadow-light, rgba(255, 255, 255, 0.8));
  }
  .mito-ic-design-neumorphic .mito-ic-search-input { padding: 11px 30px 11px 36px; }
  .mito-ic-design-neumorphic .mito-ic-search-box:focus-within {
    box-shadow: inset 4px 4px 8px var(--mito-ic-shadow-dark, rgba(0, 0, 0, 0.25)), inset -4px -4px 8px var(--mito-ic-shadow-light, rgba(255, 255, 255, 0.85));
  }
  /* 4. Skeuomorphic Search Input */
  .mito-ic-design-skeuomorphic .mito-ic-search-box {
    background-color: var(--mito-ic-env-bg, var(--mito-ic-surface));
    background-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.07) 0%, rgba(255, 255, 255, 0) 100%);
    border-radius: 6px; border: 1px solid rgba(0, 0, 0, 0.22);
    box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.16), 0 1px 0 rgba(255, 255, 255, 0.78);
  }
  .mito-ic-dark.mito-ic-design-skeuomorphic .mito-ic-search-box {
    background-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.42) 0%, rgba(255, 255, 255, 0) 100%);
    border-color: rgba(255, 255, 255, 0.12);
    box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.55), 0 1px 0 rgba(255, 255, 255, 0.1);
  }
  .mito-ic-design-skeuomorphic .mito-ic-search-box:focus-within {
    border-color: var(--mito-ic-accent);
    box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.28), 0 0 0 2px color-mix(in srgb, var(--mito-ic-accent) 42%, transparent);
  }
  /* TrueGlass Search Input Adaptation (Preserves Each Variant's Geometry) */
  .mito-ic-glass.mito-ic-design-material .mito-ic-search-box {
    background-color: var(--mito-ic-glass-well);
    border: 1px solid var(--mito-ic-glass-border);
    border-bottom: 2px solid color-mix(in srgb, var(--mito-ic-accent) 45%, var(--mito-ic-glass-border));
    border-radius: 8px 8px 4px 4px;
    box-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.06);
  }
  .mito-ic-glass.mito-ic-design-outline .mito-ic-search-box {
    background-color: var(--mito-ic-glass-well); border-color: var(--mito-ic-glass-border);
  }
  .mito-ic-glass.mito-ic-design-neumorphic .mito-ic-search-box {
    background-color: var(--mito-ic-glass-well);
    box-shadow: inset 2px 2px 5px rgba(0, 0, 0, 0.24), inset -1px -1px 3px var(--mito-ic-glass-rim);
  }
  .mito-ic-glass.mito-ic-design-skeuomorphic .mito-ic-search-box {
    background-color: var(--mito-ic-glass-well);
    border-color: var(--mito-ic-glass-border);
    box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.36), 0 1px 0 var(--mito-ic-glass-rim);
  }

  /* ============================================= */
  /* CONTACTS DIRECTORY & OUTER-RIM AVATAR BADGES  */
  /* ============================================= */
  .mito-ic-list {
    flex: 1 1 auto; overflow-y: auto; padding: 0.55rem; display: flex; flex-direction: column; gap: 0.38rem;
  }
  .mito-ic-contact-card {
    width: 100%; padding: 0.6rem 0.75rem; border-radius: 12px; border: 1px solid transparent;
    background: var(--mito-ic-tonal); color: var(--mito-ic-text);
    display: flex; align-items: center; justify-content: space-between; gap: 0.65rem;
    cursor: pointer; text-align: left; font-family: inherit;
    transition: background 0.2s ease, transform 0.16s ease, border-color 0.2s ease, box-shadow 0.2s ease;
  }
  .mito-ic-design-material .mito-ic-contact-card:hover {
    background: color-mix(in srgb, var(--mito-ic-accent) 14%, var(--mito-ic-tonal));
    transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }
  .mito-ic-design-outline .mito-ic-contact-card {
    background: transparent; border-radius: 8px; border: 1px solid var(--mito-ic-border);
  }
  .mito-ic-design-outline .mito-ic-contact-card:hover {
    border-color: var(--mito-ic-accent); box-shadow: 0 0 0 1px var(--mito-ic-accent);
    background: color-mix(in srgb, var(--mito-ic-accent) 6%, transparent);
  }
  .mito-ic-design-neumorphic .mito-ic-contact-card {
    background: var(--mito-ic-env-bg, var(--mito-ic-surface));
    box-shadow: 2px 2px 5px var(--mito-ic-shadow-dark, rgba(0, 0, 0, 0.16)), -2px -2px 5px var(--mito-ic-shadow-light, rgba(255, 255, 255, 0.75));
  }
  .mito-ic-design-neumorphic .mito-ic-contact-card:hover {
    border-color: color-mix(in srgb, var(--mito-ic-accent) 40%, transparent); transform: translateX(2px);
  }
  .mito-ic-design-skeuomorphic .mito-ic-contact-card {
    border-radius: 9px;
    background-color: var(--mito-ic-env-bg, var(--mito-ic-surface));
    background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.08) 0%, rgba(0, 0, 0, 0.14) 100%);
    border: 1px solid rgba(0, 0, 0, 0.26);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 2px 4px rgba(0, 0, 0, 0.16);
  }
  .mito-ic-dark.mito-ic-design-skeuomorphic .mito-ic-contact-card {
    border-color: rgba(255, 255, 255, 0.1);
  }
  .mito-ic-design-skeuomorphic .mito-ic-contact-card:hover {
    border-color: var(--mito-ic-accent);
    background-image: linear-gradient(90deg, color-mix(in srgb, var(--mito-ic-accent) 22%, transparent), rgba(0, 0, 0, 0.1));
  }
  /* TrueGlass Contact Cards */
  .mito-ic-glass .mito-ic-contact-card {
    background-color: var(--mito-ic-glass-el) !important;
    border: 1px solid var(--mito-ic-glass-border);
    box-shadow: inset 0 1px 0 var(--mito-ic-glass-rim), 0 4px 10px rgba(0, 0, 0, 0.12);
  }
  .mito-ic-glass .mito-ic-contact-card:hover {
    background-color: color-mix(in srgb, var(--mito-ic-accent) 16%, var(--mito-ic-glass-el-hover)) !important;
    border-color: color-mix(in srgb, var(--mito-ic-accent) 55%, var(--mito-ic-glass-border));
  }

  .mito-ic-avatar-wrap {
    position: relative; width: 42px; height: 42px; flex-shrink: 0;
    display: inline-flex; align-items: center; justify-content: center; overflow: visible;
  }
  .mito-ic-avatar-inner {
    width: 100%; height: 100%; border-radius: 50%;
    border: 2px solid color-mix(in srgb, var(--mito-ic-accent) 65%, #ffffff);
    background: rgba(128, 128, 128, 0.2);
    display: inline-flex; align-items: center; justify-content: center;
    font-size: 0.78rem; font-weight: 700; overflow: hidden;
  }
  .mito-ic-design-outline .mito-ic-avatar-inner { background: transparent; border: 1.5px solid var(--mito-ic-input-border); }
  .mito-ic-avatar-inner img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .mito-ic-presence {
    position: absolute; bottom: -1px; right: -1px; z-index: 2; width: 12px; height: 12px; border-radius: 50%;
    border: 2.5px solid var(--mito-ic-surface); background: #10b981;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35); pointer-events: none;
  }
  .mito-ic-presence.is-busy { background: #ef4444; }
  .mito-ic-presence.is-away { background: #f59e0b; }
  .mito-ic-presence.is-offline { background: #94a3b8; }

  .mito-ic-contact-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .mito-ic-contact-name-row { display: flex; align-items: center; gap: 0.4rem; }
  .mito-ic-contact-name { font-size: 0.82rem; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .mito-ic-unit-tag {
    font-size: 0.62rem; font-weight: 700; padding: 0.08rem 0.38rem; border-radius: 5px;
    background: color-mix(in srgb, var(--mito-ic-accent) 18%, transparent); color: var(--mito-ic-accent); flex-shrink: 0;
  }
  .mito-ic-design-outline .mito-ic-unit-tag { background: transparent; border: 1px solid color-mix(in srgb, var(--mito-ic-accent) 55%, transparent); }
  .mito-ic-contact-phone { font-size: 0.72rem; color: var(--mito-ic-muted); font-variant-numeric: tabular-nums; }
  .mito-ic-match { background: transparent; color: var(--mito-ic-accent); font-weight: 800; }
  .mito-ic-mini-actions { display: inline-flex; gap: 0.25rem; flex-shrink: 0; }
  .mito-ic-mini-icon {
    width: 28px; height: 28px; border-radius: 50%; border: 1px solid var(--mito-ic-border);
    background: transparent; color: var(--mito-ic-muted);
    display: inline-flex; align-items: center; justify-content: center; cursor: pointer; font-size: 0.72rem; transition: all 0.16s ease;
  }
  .mito-ic-design-outline .mito-ic-mini-icon { border-radius: 6px; border-color: var(--mito-ic-input-border); }
  .mito-ic-mini-icon:hover { background: var(--mito-ic-accent); border-color: var(--mito-ic-accent); color: #ffffff; }
  .mito-ic-glass .mito-ic-mini-icon {
    background: var(--mito-ic-glass-el);
    border-color: var(--mito-ic-glass-border);
    color: var(--mito-ic-text);
    box-shadow: inset 0 1px 0 var(--mito-ic-glass-rim);
  }
  .mito-ic-glass .mito-ic-mini-icon:hover {
    background: var(--mito-ic-accent);
    border-color: var(--mito-ic-accent);
    color: var(--mito-ic-accent-fg, #ffffff);
  }

  /* Notifications & Voicemail Inbox */
  .mito-ic-notif-item {
    padding: 0.68rem 0.78rem; border-radius: 10px; border: 1px solid var(--mito-ic-border);
    background: var(--mito-ic-tonal); display: flex; flex-direction: column; gap: 0.38rem;
  }
  .mito-ic-design-outline .mito-ic-notif-item { background: transparent; border-radius: 6px; border-color: var(--mito-ic-input-border); }
  .mito-ic-design-skeuomorphic .mito-ic-notif-item {
    border-radius: 8px; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 2px 4px rgba(0, 0, 0, 0.16);
  }
  .mito-ic-glass .mito-ic-notif-item { background: var(--mito-ic-glass-el); border-color: var(--mito-ic-glass-border); }
  .mito-ic-notif-item.is-unread {
    border-left: 3px solid var(--mito-ic-accent); background: color-mix(in srgb, var(--mito-ic-accent) 10%, var(--mito-ic-glass-el));
  }
  .mito-ic-notif-top { display: flex; align-items: center; justify-content: space-between; font-size: 0.75rem; font-weight: 700; }
  .mito-ic-notif-body { margin: 0; font-size: 0.76rem; color: var(--mito-ic-muted); line-height: 1.4; }
  .mito-ic-notif-audio { width: 100%; height: 30px; margin-top: 0.2rem; }

  /* ============================================= */
  /* INPUT.TSX PARITY: DIALER READOUT & 4x3 KEYPAD */
  /* ============================================= */
  .mito-ic-dialer-pane {
    flex: 1 1 auto; padding: 1.15rem 1.35rem; display: flex; flex-direction: column;
    justify-content: space-between; gap: 0.85rem; min-width: 0;
  }
  .mito-ic-screen {
    min-height: 54px; padding: 0.5rem 0.9rem; display: flex; align-items: center;
    justify-content: space-between; gap: 0.5rem; transition: all 0.28s ease;
  }
  /* 1. Material Screen */
  .mito-ic-design-material .mito-ic-screen {
    background-color: rgba(156, 163, 175, 0.05); border: none;
    border-bottom: 2px solid var(--mito-ic-input-border); border-radius: 6px 6px 0 0;
  }
  .mito-ic-design-material .mito-ic-screen.has-value {
    border-image: linear-gradient(to right, transparent, var(--mito-ic-accent), transparent);
    border-image-slice: 1; border-bottom-width: 2px; background-color: rgba(156, 163, 175, 0.09);
  }
  /* 2. Outline Screen */
  .mito-ic-design-outline .mito-ic-screen {
    background-color: var(--mito-ic-input-bg); border: 1px solid var(--mito-ic-input-border); border-radius: 6px;
  }
  .mito-ic-design-outline .mito-ic-screen.has-value {
    border-color: var(--mito-ic-accent); box-shadow: 0 0 0 1px var(--mito-ic-accent);
  }
  /* 3. Neumorphic Screen */
  .mito-ic-design-neumorphic .mito-ic-screen {
    background-color: var(--mito-ic-env-bg, var(--mito-ic-surface)); border-radius: 8px; border: 1px solid transparent;
    box-shadow: inset 3px 3px 6px var(--mito-ic-shadow-dark, rgba(0, 0, 0, 0.2)), inset -3px -3px 6px var(--mito-ic-shadow-light, rgba(255, 255, 255, 0.8));
  }
  .mito-ic-design-neumorphic .mito-ic-screen.has-value {
    box-shadow: inset 4px 4px 8px var(--mito-ic-shadow-dark, rgba(0, 0, 0, 0.25)), inset -4px -4px 8px var(--mito-ic-shadow-light, rgba(255, 255, 255, 0.85));
  }
  /* 4. Skeuomorphic Screen */
  .mito-ic-design-skeuomorphic .mito-ic-screen {
    background-color: color-mix(in srgb, var(--mito-ic-env-bg, var(--mito-ic-surface)) 86%, #000000);
    background-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.14) 0%, rgba(255, 255, 255, 0.02) 100%);
    border-radius: 6px; border: 1px solid rgba(0, 0, 0, 0.28);
    box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.22), 0 1px 0 rgba(255, 255, 255, 0.78);
  }
  .mito-ic-dark.mito-ic-design-skeuomorphic .mito-ic-screen {
    background-color: rgba(6, 9, 14, 0.62);
    background-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.5) 0%, rgba(255, 255, 255, 0.02) 100%);
    border-color: rgba(255, 255, 255, 0.12);
    box-shadow: inset 0 3px 7px rgba(0, 0, 0, 0.68), 0 1px 0 rgba(255, 255, 255, 0.12);
  }
  .mito-ic-design-skeuomorphic .mito-ic-screen.has-value {
    border-color: color-mix(in srgb, var(--mito-ic-accent) 55%, rgba(255, 255, 255, 0.15));
    box-shadow: inset 0 3px 7px rgba(0, 0, 0, 0.45), 0 0 0 2px color-mix(in srgb, var(--mito-ic-accent) 28%, transparent);
  }
  /* TrueGlass Screen Overrides */
  .mito-ic-glass.mito-ic-design-material .mito-ic-screen {
    background-color: var(--mito-ic-glass-well);
    border: 1px solid var(--mito-ic-glass-border);
    border-bottom: 2px solid color-mix(in srgb, var(--mito-ic-accent) 48%, var(--mito-ic-glass-border));
    border-radius: 10px 10px 4px 4px;
    box-shadow: inset 0 1px 3px rgba(15, 23, 42, 0.07);
  }
  .mito-ic-glass.mito-ic-design-outline .mito-ic-screen {
    background-color: var(--mito-ic-glass-well); border-color: var(--mito-ic-glass-border);
  }
  .mito-ic-glass.mito-ic-design-neumorphic .mito-ic-screen {
    background-color: var(--mito-ic-glass-well);
    box-shadow: inset 2px 2px 6px rgba(0, 0, 0, 0.26), inset -1px -1px 3px var(--mito-ic-glass-rim);
  }
  .mito-ic-glass.mito-ic-design-skeuomorphic .mito-ic-screen {
    background-color: var(--mito-ic-glass-well);
    border-color: var(--mito-ic-glass-border);
    box-shadow: inset 0 3px 8px rgba(0, 0, 0, 0.44), 0 1px 0 var(--mito-ic-glass-rim);
  }

  .mito-ic-screen-digits {
    flex: 1; text-align: center; font-size: clamp(1.35rem, 3vw, 1.75rem); font-weight: 700;
    letter-spacing: 0.06em; color: var(--mito-ic-accent); font-variant-numeric: tabular-nums;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .mito-ic-design-skeuomorphic .mito-ic-screen-digits {
    text-shadow: 0 0 12px color-mix(in srgb, var(--mito-ic-accent) 38%, transparent);
  }
  .mito-ic-screen-placeholder { font-size: 0.84rem; font-weight: 500; letter-spacing: 0.02em; color: var(--mito-ic-placeholder); }

  /* 4x3 DTMF Keypad Matrix */
  .mito-ic-keypad {
    display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.65rem; justify-items: center; margin: auto 0;
  }
  .mito-ic-key {
    width: 100%; max-width: 86px; height: 58px; font-family: inherit; color: var(--mito-ic-text);
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent;
    transition: transform 0.12s ease, background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease, box-shadow 0.18s ease;
  }
  /* 1. Material Key */
  .mito-ic-design-material .mito-ic-key { border-radius: 999px; border: none; background: var(--mito-ic-tonal-strong); }
  .mito-ic-design-material .mito-ic-key:hover,
  .mito-ic-design-material .mito-ic-key.is-pressed {
    background: var(--mito-ic-accent); color: var(--mito-ic-accent-fg, #ffffff);
    box-shadow: 0 6px 16px color-mix(in srgb, var(--mito-ic-accent) 32%, transparent); transform: translateY(-1px);
  }
  .mito-ic-design-material .mito-ic-key:active, .mito-ic-design-material .mito-ic-key.is-pressed { transform: scale(0.95); }

  /* 2. Outline Key */
  .mito-ic-design-outline .mito-ic-key { border-radius: 8px; background: transparent; border: 1px solid var(--mito-ic-input-border); }
  .mito-ic-design-outline .mito-ic-key:hover {
    border-color: var(--mito-ic-accent); color: var(--mito-ic-accent);
    box-shadow: 0 0 0 1px var(--mito-ic-accent); background: color-mix(in srgb, var(--mito-ic-accent) 6%, transparent);
  }
  .mito-ic-design-outline .mito-ic-key:active, .mito-ic-design-outline .mito-ic-key.is-pressed {
    background: var(--mito-ic-accent); border-color: var(--mito-ic-accent); color: #ffffff; transform: scale(0.96);
  }

  /* 3. Neumorphic Key */
  .mito-ic-design-neumorphic .mito-ic-key {
    border-radius: 16px; border: 1px solid transparent; background: var(--mito-ic-env-bg, var(--mito-ic-surface));
    box-shadow: 3px 3px 7px var(--mito-ic-shadow-dark, rgba(0, 0, 0, 0.2)), -3px -3px 7px var(--mito-ic-shadow-light, rgba(255, 255, 255, 0.8));
  }
  .mito-ic-design-neumorphic .mito-ic-key:hover { color: var(--mito-ic-accent); }
  .mito-ic-design-neumorphic .mito-ic-key:active, .mito-ic-design-neumorphic .mito-ic-key.is-pressed {
    color: var(--mito-ic-accent); transform: scale(0.97);
    box-shadow: inset 2px 2px 5px var(--mito-ic-shadow-dark, rgba(0, 0, 0, 0.25)), inset -2px -2px 5px var(--mito-ic-shadow-light, rgba(255, 255, 255, 0.75));
  }

  /* 4. Skeuomorphic Key */
  .mito-ic-design-skeuomorphic .mito-ic-key {
    border-radius: 10px;
    background-color: var(--mito-ic-env-bg, var(--mito-ic-surface));
    background-image: linear-gradient(to top, rgba(0, 0, 0, 0.14) 0%, rgba(255, 255, 255, 0) 75%, rgba(255, 255, 255, 0.62) 100%);
    border: 1px solid rgba(0, 0, 0, 0.28);
    box-shadow: 0 3px 0 rgba(0, 0, 0, 0.22), 0 5px 8px rgba(0, 0, 0, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.75);
  }
  .mito-ic-dark.mito-ic-design-skeuomorphic .mito-ic-key {
    background-image: linear-gradient(to top, rgba(0, 0, 0, 0.42) 0%, rgba(255, 255, 255, 0) 75%, rgba(255, 255, 255, 0.15) 100%);
    border-color: rgba(255, 255, 255, 0.13);
    box-shadow: 0 3px 0 rgba(0, 0, 0, 0.62), 0 6px 10px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.18);
  }
  .mito-ic-design-skeuomorphic .mito-ic-key:hover {
    color: var(--mito-ic-accent); border-color: color-mix(in srgb, var(--mito-ic-accent) 55%, rgba(255, 255, 255, 0.2));
  }
  .mito-ic-design-skeuomorphic .mito-ic-key:active, .mito-ic-design-skeuomorphic .mito-ic-key.is-pressed {
    transform: translateY(2px); color: var(--mito-ic-accent);
    background-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.28) 0%, rgba(255, 255, 255, 0.05) 100%);
    box-shadow: 0 1px 0 rgba(0, 0, 0, 0.4), inset 0 2px 5px rgba(0, 0, 0, 0.42);
  }

  /* TrueGlass Keycap Overrides (Enterprise Material, Outline, Neumorphic & Skeuomorphic Glass) */
  .mito-ic-glass.mito-ic-design-material .mito-ic-key {
    background: var(--mito-ic-glass-el);
    border: 1px solid var(--mito-ic-glass-border);
    color: var(--mito-ic-text);
    box-shadow:
      0 4px 10px rgba(15, 23, 42, 0.07),
      inset 0 1px 0 var(--mito-ic-glass-rim);
  }
  .mito-ic-dark.mito-ic-glass.mito-ic-design-material .mito-ic-key {
    box-shadow:
      0 6px 14px rgba(0, 0, 0, 0.28),
      inset 0 1px 0 var(--mito-ic-glass-rim);
  }
  .mito-ic-glass.mito-ic-design-material .mito-ic-key:hover {
    background: var(--mito-ic-accent);
    border-color: var(--mito-ic-accent);
    color: var(--mito-ic-accent-fg, #ffffff);
    box-shadow:
      0 8px 20px color-mix(in srgb, var(--mito-ic-accent) 36%, rgba(0, 0, 0, 0.14)),
      inset 0 1px 0 rgba(255, 255, 255, 0.38);
    transform: translateY(-1.5px);
  }
  .mito-ic-glass.mito-ic-design-material .mito-ic-key:active,
  .mito-ic-glass.mito-ic-design-material .mito-ic-key.is-pressed {
    background: color-mix(in srgb, var(--mito-ic-accent) 86%, #000000);
    border-color: var(--mito-ic-accent);
    color: var(--mito-ic-accent-fg, #ffffff);
    transform: scale(0.95);
  }
  .mito-ic-glass.mito-ic-design-outline .mito-ic-key {
    background: transparent;
    border-color: var(--mito-ic-glass-border);
  }
  .mito-ic-glass.mito-ic-design-neumorphic .mito-ic-key {
    background: var(--mito-ic-glass-el);
    border: 1px solid var(--mito-ic-glass-border);
    box-shadow: 3px 3px 8px rgba(15, 23, 42, 0.12), -2px -2px 6px var(--mito-ic-glass-rim);
  }
  .mito-ic-dark.mito-ic-glass.mito-ic-design-neumorphic .mito-ic-key {
    box-shadow: 3px 3px 8px rgba(0, 0, 0, 0.32), -2px -2px 6px var(--mito-ic-glass-rim);
  }
  .mito-ic-glass.mito-ic-design-neumorphic .mito-ic-key:hover {
    background: var(--mito-ic-glass-el-hover);
    border-color: color-mix(in srgb, var(--mito-ic-accent) 55%, var(--mito-ic-glass-border));
    color: var(--mito-ic-accent);
  }
  .mito-ic-glass.mito-ic-design-skeuomorphic .mito-ic-key {
    background-color: var(--mito-ic-glass-el);
    background-image: linear-gradient(180deg, var(--mito-ic-glass-rim) 0%, rgba(255, 255, 255, 0.02) 48%, rgba(0, 0, 0, 0.18) 100%);
    border: 1px solid var(--mito-ic-glass-border);
    box-shadow: 0 3px 0 rgba(0, 0, 0, 0.34), 0 6px 12px rgba(0, 0, 0, 0.24), inset 0 1px 1px var(--mito-ic-glass-rim);
  }
  .mito-ic-glass.mito-ic-design-skeuomorphic .mito-ic-key:hover {
    background-color: var(--mito-ic-glass-el-hover);
    border-color: color-mix(in srgb, var(--mito-ic-accent) 60%, var(--mito-ic-glass-border));
    color: var(--mito-ic-accent);
  }
  .mito-ic-glass.mito-ic-design-skeuomorphic .mito-ic-key:active,
  .mito-ic-glass.mito-ic-design-skeuomorphic .mito-ic-key.is-pressed {
    transform: translateY(2px);
    box-shadow: 0 1px 0 rgba(0, 0, 0, 0.35), inset 0 2px 6px rgba(0, 0, 0, 0.42);
  }

  .mito-ic-key-num { font-size: 1.35rem; font-weight: 600; line-height: 1.1; }
  .mito-ic-key-sub { font-size: 0.6rem; font-weight: 700; letter-spacing: 0.12em; opacity: 0.65; min-height: 10px; }
  .mito-ic-key:hover .mito-ic-key-sub { opacity: 0.92; }

  /* Bottom Dock & Audio Pager Bar */
  .mito-ic-controls-row {
    display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; justify-items: center; padding-top: 0.25rem;
  }
  .mito-ic-aux-btn {
    width: 44px; height: 44px; border-radius: 50%; border: 1px solid var(--mito-ic-border);
    background: var(--mito-ic-tonal); color: var(--mito-ic-text);
    display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.18s ease;
  }
  .mito-ic-design-material .mito-ic-aux-btn { border: none; background: var(--mito-ic-tonal-strong); }
  .mito-ic-design-outline .mito-ic-aux-btn { border-radius: 8px; background: transparent; border: 1px solid var(--mito-ic-input-border); }
  .mito-ic-design-neumorphic .mito-ic-aux-btn {
    border: none; background: var(--mito-ic-env-bg, var(--mito-ic-surface));
    box-shadow: 3px 3px 6px var(--mito-ic-shadow-dark, rgba(0, 0, 0, 0.2)), -3px -3px 6px var(--mito-ic-shadow-light, rgba(255, 255, 255, 0.8));
  }
  .mito-ic-design-skeuomorphic .mito-ic-aux-btn {
    background-color: var(--mito-ic-env-bg, var(--mito-ic-surface));
    background-image: linear-gradient(to top, rgba(0, 0, 0, 0.24) 0%, rgba(255, 255, 255, 0.16) 100%);
    border: 1px solid rgba(0, 0, 0, 0.38);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 3px 6px rgba(0, 0, 0, 0.28);
  }
  .mito-ic-dark.mito-ic-design-skeuomorphic .mito-ic-aux-btn { border-color: rgba(255, 255, 255, 0.14); }
  .mito-ic-glass .mito-ic-aux-btn {
    background-color: var(--mito-ic-glass-el) !important;
    border: 1px solid var(--mito-ic-glass-border);
    color: var(--mito-ic-text);
    box-shadow: inset 0 1px 0 var(--mito-ic-glass-rim), 0 4px 10px rgba(15, 23, 42, 0.08);
  }
  .mito-ic-dark.mito-ic-glass .mito-ic-aux-btn {
    box-shadow: inset 0 1px 0 var(--mito-ic-glass-rim), 0 4px 10px rgba(0, 0, 0, 0.24);
  }
  .mito-ic-glass.mito-ic-design-material .mito-ic-aux-btn:hover:not(:disabled) {
    background-color: var(--mito-ic-accent) !important;
    border-color: var(--mito-ic-accent) !important;
    color: var(--mito-ic-accent-fg, #ffffff) !important;
    box-shadow: 0 6px 16px color-mix(in srgb, var(--mito-ic-accent) 34%, transparent);
    transform: translateY(-1px);
  }
  .mito-ic-aux-btn:hover:not(:disabled) { border-color: var(--mito-ic-accent); color: var(--mito-ic-accent); }
  .mito-ic-aux-btn.is-unlocked { background: #10b981 !important; border-color: #10b981 !important; color: #ffffff !important; }
  .mito-ic-aux-btn:disabled { opacity: 0.35; cursor: not-allowed; }

  .mito-ic-call-btn {
    width: 62px; height: 62px; border-radius: 50%; border: none;
    background: linear-gradient(135deg, var(--mito-ic-accent) 0%, color-mix(in srgb, var(--mito-ic-accent) 75%, #059669) 100%);
    color: #ffffff; display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
    box-shadow: 0 10px 24px color-mix(in srgb, var(--mito-ic-accent) 38%, transparent);
    transition: transform 0.18s ease, box-shadow 0.2s ease, background-color 0.2s ease;
  }
  .mito-ic-design-outline .mito-ic-call-btn {
    background: transparent; color: var(--mito-ic-accent); border: 2px solid var(--mito-ic-accent); box-shadow: none;
  }
  .mito-ic-design-outline .mito-ic-call-btn:hover { background: var(--mito-ic-accent); color: #ffffff; }
  .mito-ic-design-skeuomorphic .mito-ic-call-btn {
    border: 1px solid rgba(0, 0, 0, 0.35);
    box-shadow: inset 0 2px 2px rgba(255, 255, 255, 0.45), inset 0 -2px 4px rgba(0, 0, 0, 0.28), 0 8px 18px rgba(0, 0, 0, 0.38);
  }
  .mito-ic-call-btn:hover { transform: scale(1.06); }
  .mito-ic-call-btn:active { transform: scale(0.95); }

  .mito-ic-pager-bar {
    padding: 0.55rem 0.75rem; border-radius: 12px; border: 1px solid var(--mito-ic-border);
    background: var(--mito-ic-tonal); display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; font-size: 0.72rem;
  }
  .mito-ic-design-material .mito-ic-pager-bar { border: none; background: var(--mito-ic-tonal-strong); }
  .mito-ic-design-outline .mito-ic-pager-bar { border-radius: 6px; background: transparent; border: 1px solid var(--mito-ic-input-border); }
  .mito-ic-design-neumorphic .mito-ic-pager-bar {
    border: none; background: var(--mito-ic-env-bg, var(--mito-ic-surface));
    box-shadow: inset 2px 2px 5px var(--mito-ic-shadow-dark, rgba(0, 0, 0, 0.18)), inset -2px -2px 5px var(--mito-ic-shadow-light, rgba(255, 255, 255, 0.78));
  }
  .mito-ic-design-skeuomorphic .mito-ic-pager-bar {
    border-radius: 8px; background: rgba(0, 0, 0, 0.14); border: 1px solid rgba(0, 0, 0, 0.32);
    box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.35), 0 1px 0 rgba(255, 255, 255, 0.08);
  }
  .mito-ic-glass .mito-ic-pager-bar {
    background: var(--mito-ic-glass-well) !important;
    border: 1px solid var(--mito-ic-glass-border);
    box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.25);
  }

  .mito-ic-ptt-btn {
    flex: 1; padding: 0.42rem 0.7rem; border-radius: 6px; border: 1px solid var(--mito-ic-border);
    background: transparent; color: var(--mito-ic-text); font-family: inherit; font-size: 0.72rem; font-weight: 700;
    cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 0.38rem; transition: all 0.18s ease;
  }
  .mito-ic-design-material .mito-ic-ptt-btn { border-color: transparent; }
  .mito-ic-ptt-btn:hover { border-color: var(--mito-ic-accent); color: var(--mito-ic-accent); }
  .mito-ic-glass .mito-ic-ptt-btn {
    background: var(--mito-ic-glass-el);
    border: 1px solid var(--mito-ic-glass-border);
    box-shadow: inset 0 1px 0 var(--mito-ic-glass-rim);
  }
  .mito-ic-glass.mito-ic-design-material .mito-ic-ptt-btn:hover {
    background: var(--mito-ic-accent);
    border-color: var(--mito-ic-accent);
    color: var(--mito-ic-accent-fg, #ffffff);
  }
  .mito-ic-ptt-btn.is-recording { background: rgba(239, 68, 68, 0.16); border-color: #ef4444; color: #ef4444; }

  /* Active Call & QR Overlays */
  .mito-ic-call-overlay {
    position: absolute; inset: 0; z-index: 25;
    background: color-mix(in srgb, var(--mito-ic-surface) 94%, #090d16);
    backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
    padding: 1.5rem; display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 0.9rem; text-align: center; animation: mitoIcCallSlide 0.32s cubic-bezier(0.16, 1, 0.3, 1);
  }
  @keyframes mitoIcCallSlide { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: scale(1); } }
  .mito-ic-call-status {
    font-size: 0.78rem; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase;
    color: var(--mito-ic-accent); animation: mitoIcPulseText 1.6s ease-in-out infinite;
  }
  @keyframes mitoIcPulseText { 0%, 100% { opacity: 1; } 50% { opacity: 0.48; } }
  .mito-ic-call-video {
    width: min(320px, 92%); aspect-ratio: 16 / 10; border-radius: 16px;
    overflow: hidden; border: 1px solid var(--mito-ic-border); background: #05070c;
  }
  .mito-ic-call-video video, .mito-ic-call-video img { width: 100%; height: 100%; object-fit: cover; }
  .mito-ic-call-avatar {
    width: 88px; height: 88px; border-radius: 50%; border: 3px solid var(--mito-ic-accent); overflow: hidden;
    display: flex; align-items: center; justify-content: center; font-size: 1.75rem; font-weight: 800;
    box-shadow: 0 0 0 10px color-mix(in srgb, var(--mito-ic-accent) 14%, transparent);
  }
  .mito-ic-call-avatar img { width: 100%; height: 100%; object-fit: cover; }
  .mito-ic-call-actions { display: flex; align-items: center; justify-content: center; gap: 0.75rem; margin-top: 0.35rem; }
  .mito-ic-hangup-btn {
    margin-top: 0.45rem; width: 176px; height: 46px; border-radius: 999px; border: none;
    background: #dc2626; color: #ffffff; font-family: inherit; font-size: 0.85rem; font-weight: 700;
    letter-spacing: 0.06em; text-transform: uppercase; cursor: pointer; box-shadow: 0 10px 24px rgba(220, 38, 38, 0.36);
  }

  .mito-ic-qr-overlay {
    position: absolute; inset: 0; z-index: 28; background: rgba(10, 13, 20, 0.88);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); color: #f8fafc;
    padding: 1.5rem; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.75rem; text-align: center;
  }
  .mito-ic-qr-tabs { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.32rem; }
  .mito-ic-qr-frame { padding: 10px; border-radius: 14px; background: #ffffff; display: inline-flex; box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35); }

  @media (max-width: 640px) {
    .mito-ic-body { display: flex !important; flex-direction: column; }
    .mito-ic-left-pane { border-right: none; border-bottom: 1px solid var(--mito-ic-border); max-height: 205px; }
  }
`;

/* -------------------------------------------------------------------------- */
/* HMR-SAFE INTERCOM CONTEXT & COMPOSITE SUBCOMPONENTS                        */
/* -------------------------------------------------------------------------- */

interface IntercomContextValue {
  mode: IntercomMode;
  layout: IntercomLayout;
  design: IntercomDesignVariant;
  darkMode: boolean;
  stationTitle: ReactNode;
  stationSubtitle?: ReactNode;
  logo?: ReactNode;
  activeTab: "contacts" | "notifications" | "history";
  setActiveTab: (t: "contacts" | "notifications" | "history") => void;
  dialInput: string;
  setDialInput: (val: string) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  pressedKey: string | null;
  contacts: IntercomContact[];
  filteredContacts: IntercomContact[];
  notifications: IntercomNotification[];
  unreadCount: number;
  callHistory: IntercomCallLogEntry[];
  callStatus: IntercomCallStatus;
  callSeconds: number;
  activeCallee: {
    name: string;
    phone: string;
    avatarUrl?: string;
    unit?: string;
    videoUrl?: string;
    contact?: IntercomContact;
  } | null;
  micMuted: boolean;
  setMicMuted: React.Dispatch<React.SetStateAction<boolean>>;
  speakerOn: boolean;
  setSpeakerOn: React.Dispatch<React.SetStateAction<boolean>>;
  videoEnabled: boolean;
  setVideoEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  doorUnlocked: boolean;
  enableDoorUnlock: boolean;
  enableAudioPager: boolean;
  videoSlot?: ReactNode;
  qrEnabled: boolean;
  qrOpen: boolean;
  setQrOpen: React.Dispatch<React.SetStateAction<boolean>>;
  qrSubjectContact: IntercomContact | null;
  openQrFor: (contact?: IntercomContact | null) => void;
  activeQrTarget: IntercomQRTarget;
  setActiveQrTarget: (t: IntercomQRTarget) => void;
  availableQrTargets: Array<{ key: IntercomQRTarget; label: string; payload: string }>;
  qrConfig: IntercomQRCodeConfig;
  pressKey: (key: IntercomDtmfKey) => void;
  backspaceDial: () => void;
  clearDial: () => void;
  startCall: (target?: string | IntercomContact) => Promise<void>;
  endCall: () => Promise<void>;
  triggerDoorUnlock: () => Promise<boolean>;
  markNotificationRead: (id: string) => void;
  sendAudioPageClip: (blob: Blob | File, filename: string) => Promise<void>;
  statusBanner: string | null;
}

const INTERCOM_CTX_GLOBAL_KEY = "__MITO_INTERCOM_CONTEXT__";

const IntercomContext: React.Context<IntercomContextValue | undefined> =
  ((globalThis as Record<string, unknown>)[INTERCOM_CTX_GLOBAL_KEY] as
    | React.Context<IntercomContextValue | undefined>
    | undefined) ??
  (() => {
    const created = createContext<IntercomContextValue | undefined>(undefined);
    (globalThis as Record<string, unknown>)[INTERCOM_CTX_GLOBAL_KEY] = created;
    return created;
  })();

/**
- @function useOptionalIntercomContext
- @description Non-throwing context reader returning `undefined` when mounted outside `<Intercom>` or `<Intercom.Root>`.
 */
export const useOptionalIntercomContext = (): IntercomContextValue | undefined =>
  useContext(IntercomContext);

/**
- @function useIntercomContext
- @description Hook giving composite subcomponents access to `Intercom` telephony, directory, notification, and access-control state.
 */
export const useIntercomContext = (): IntercomContextValue => {
  const ctx = useContext(IntercomContext);
  if (!ctx) {
    throw new Error(
      "[Mito UI - Intercom] Subcomponents must be rendered inside <Intercom> or <Intercom.Root>."
    );
  }
  return ctx;
};

/**
- @component IntercomHeader
- @description Station header displaying brand logo, online status indicator, directory/inbox switchers, and QR button.
 */
export const IntercomHeader = forwardRef<HTMLDivElement, IntercomSubComponentProps>(
  ({ id, asChild = false, className = "", children, ...props }, ref): JSX.Element => {
    const {
      mode,
      stationTitle,
      stationSubtitle,
      logo,
      activeTab,
      setActiveTab,
      unreadCount,
      qrEnabled,
      openQrFor,
    } = useIntercomContext();
    const RootEl = asChild ? Slot : "div";

    return (
      <RootEl id={id} ref={ref} className={`mito-ic-header ${className}`.trim()} {...props}>
        {children ? (
          children
        ) : (
          <>
            <div className="mito-ic-brand">
              {logo || <span className="mito-ic-status-dot" aria-hidden="true" />}
              <div>
                <h3 className="mito-ic-title">{stationTitle}</h3>
                {stationSubtitle && <div className="mito-ic-subtitle">{stationSubtitle}</div>}
              </div>
            </div>

            <div className="mito-ic-header-actions">
              {mode === "intercom" && (
                <>
                  <button
                    type="button"
                    className={`mito-ic-pill-btn ${activeTab === "contacts" ? "is-active" : ""}`}
                    onClick={() => setActiveTab("contacts")}
                  >
                    Directory
                  </button>
                  <button
                    type="button"
                    className={`mito-ic-pill-btn ${activeTab === "notifications" ? "is-active" : ""}`}
                    onClick={() => setActiveTab("notifications")}
                  >
                    Alerts
                    {unreadCount > 0 && <span className="mito-ic-badge-count">{unreadCount}</span>}
                  </button>
                </>
              )}

              {qrEnabled && (
                <button
                  type="button"
                  className="mito-ic-pill-btn"
                  aria-label="Show station QR code"
                  title="Scan QR Code"
                  onClick={() => openQrFor(null)}
                >
                  QR
                </button>
              )}
            </div>
          </>
        )}
      </RootEl>
    );
  }
);
IntercomHeader.displayName = "IntercomHeader";

/**
- @component IntercomContacts
- @description Searchable resident, room, and staff directory with `Input.tsx`-consistent search bar, circular avatars, outer-rim presence dots, live T9/digit highlighting, and 1-tap dial/QR triggers.
 */
export const IntercomContacts = forwardRef<HTMLDivElement, IntercomSubComponentProps>(
  ({ id, asChild = false, className = "", style, ...props }, ref): JSX.Element => {
    const {
      dialInput,
      searchQuery,
      setSearchQuery,
      filteredContacts,
      qrEnabled,
      startCall,
      openQrFor,
    } = useIntercomContext();
    const RootEl = asChild ? Slot : "div";
    const highlightTerm = searchQuery || dialInput;

    return (
      <RootEl
        id={id}
        ref={ref}
        style={{ display: "flex", flexDirection: "column", minHeight: 0, flex: 1, ...style }}
        className={className}
        {...props}
      >
        <div className="mito-ic-pane-search">
          <div className="mito-ic-search-box">
            <span className="mito-ic-search-icon" aria-hidden="true">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </span>

            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search resident, unit, or phone..."
              aria-label="Search directory"
              className="mito-ic-search-input"
            />

            {searchQuery && (
              <button
                type="button"
                className="mito-ic-search-clear"
                aria-label="Clear search query"
                onClick={() => setSearchQuery("")}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        <div className="mito-ic-list mito-ic-scroll" role="list">
          {filteredContacts.length === 0 ? (
            <div style={{ padding: "1.25rem", textAlign: "center", fontSize: "0.78rem", opacity: 0.65 }}>
              No matching directory entries.
            </div>
          ) : (
            filteredContacts.map((person) => (
              <div
                key={person.id}
                role="listitem"
                className="mito-ic-contact-card"
                onClick={() => void startCall(person)}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", minWidth: 0 }}>
                  <span className="mito-ic-avatar-wrap">
                    <span className="mito-ic-avatar-inner">
                      {person.avatarUrl ? (
                        <img src={person.avatarUrl} alt={person.name} loading="lazy" />
                      ) : (
                        <span>{getInitials(person.name)}</span>
                      )}
                    </span>
                    {person.presence && (
                      <span
                        className={`mito-ic-presence is-${person.presence}`}
                        title={`Status: ${person.presence}`}
                        aria-label={`Status: ${person.presence}`}
                      />
                    )}
                  </span>

                  <div className="mito-ic-contact-meta">
                    <div className="mito-ic-contact-name-row">
                      <span className="mito-ic-contact-name">{person.name}</span>
                      {person.unit && <span className="mito-ic-unit-tag">{person.unit}</span>}
                    </div>
                    <span className="mito-ic-contact-phone">
                      {person.role ? `${person.role} • ` : ""}
                      {renderHighlightedPhone(person.phone, highlightTerm)}
                    </span>
                  </div>
                </div>

                <div className="mito-ic-mini-actions">
                  {qrEnabled && (
                    <button
                      type="button"
                      className="mito-ic-mini-icon"
                      title={`QR Code for ${person.name}`}
                      aria-label={`Show QR Code for ${person.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        openQrFor(person);
                      }}
                    >
                      ⊞
                    </button>
                  )}
                  <button
                    type="button"
                    className="mito-ic-mini-icon"
                    title={`Call ${person.name}`}
                    aria-label={`Call ${person.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      void startCall(person);
                    }}
                  >
                    ✆
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </RootEl>
    );
  }
);
IntercomContacts.displayName = "IntercomContacts";

/**
- @component IntercomNotifications
- @description Renders building/hospitality messages, package alerts, missed calls, and playable audio voicemails/pages.
 */
export const IntercomNotifications = forwardRef<HTMLDivElement, IntercomSubComponentProps>(
  ({ id, asChild = false, className = "", ...props }, ref): JSX.Element => {
    const { notifications, markNotificationRead, startCall } = useIntercomContext();
    const RootEl = asChild ? Slot : "div";

    return (
      <RootEl id={id} ref={ref} className={`mito-ic-list mito-ic-scroll ${className}`.trim()} {...props}>
        {notifications.length === 0 ? (
          <div style={{ padding: "1.5rem", textAlign: "center", fontSize: "0.78rem", opacity: 0.65 }}>
            No new notifications or voicemails.
          </div>
        ) : (
          notifications.map((item) => (
            <div
              key={item.id}
              className={`mito-ic-notif-item ${!item.read ? "is-unread" : ""}`}
              onClick={() => markNotificationRead(item.id)}
            >
              <div className="mito-ic-notif-top">
                <span>{item.senderName}</span>
                <div style={{ display: "inline-flex", gap: "0.4rem", alignItems: "center" }}>
                  {item.senderPhone && (
                    <button
                      type="button"
                      className="mito-ic-mini-icon"
                      title={`Call back ${item.senderPhone}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        void startCall(item.senderPhone);
                      }}
                    >
                      ✆
                    </button>
                  )}
                </div>
              </div>
              <p className="mito-ic-notif-body">{item.message}</p>
              {item.audioUrl && (
                <audio controls src={item.audioUrl} className="mito-ic-notif-audio" preload="none" />
              )}
            </div>
          ))
        )}
      </RootEl>
    );
  }
);
IntercomNotifications.displayName = "IntercomNotifications";

/**
- @component IntercomPager
- @description Push-to-Talk (`MediaRecorder`) and pre-recorded audio file HTTP/Email Pager bar.
 */
export const IntercomPager = forwardRef<HTMLDivElement, IntercomSubComponentProps>(
  ({ id, asChild = false, className = "", ...props }, ref): JSX.Element | null => {
    const { enableAudioPager, sendAudioPageClip } = useIntercomContext();
    const [recording, setRecording] = useState(false);
    const recorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<BlobPart[]>([]);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    if (!enableAudioPager) return null;
    const RootEl = asChild ? Slot : "div";

    const togglePushToTalk = async () => {
      if (recording && recorderRef.current) {
        recorderRef.current.stop();
        setRecording(false);
        return;
      }
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const rec = new MediaRecorder(stream);
        chunksRef.current = [];
        rec.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        rec.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
          void sendAudioPageClip(blob, `intercom-page-${Date.now()}.webm`);
        };
        recorderRef.current = rec;
        rec.start();
        setRecording(true);
      } catch {
        setRecording(false);
      }
    };

    return (
      <RootEl id={id} ref={ref} className={`mito-ic-pager-bar ${className}`.trim()} {...props}>
        <button
          type="button"
          className={`mito-ic-ptt-btn ${recording ? "is-recording" : ""}`}
          onClick={() => void togglePushToTalk()}
        >
          <span>{recording ? "■ Send Voice Page" : "🎙 Voice Page (PTT)"}</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          style={{ display: "none" }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void sendAudioPageClip(file, file.name);
            e.currentTarget.value = "";
          }}
        />
        <button
          type="button"
          className="mito-ic-pill-btn"
          title="Broadcast pre-recorded audio file via HTTP / Email Pager"
          onClick={() => fileInputRef.current?.click()}
        >
          ↑ Audio File
        </button>
      </RootEl>
    );
  }
);
IntercomPager.displayName = "IntercomPager";

/**
- @component IntercomDialPad
- @description Standalone-ready digital readout (`Input.tsx` variant parity), 4x3 DTMF keypad (`0` hold -> `+`, Backspace hold -> Clear All), and Call / Door-Unlock dock.
 */
export const IntercomDialPad = forwardRef<HTMLDivElement, IntercomSubComponentProps>(
  ({ id, asChild = false, className = "", ...props }, ref): JSX.Element => {
    const {
      mode,
      dialInput,
      setDialInput,
      pressedKey,
      doorUnlocked,
      enableDoorUnlock,
      pressKey,
      backspaceDial,
      clearDial,
      startCall,
      triggerDoorUnlock,
      statusBanner,
    } = useIntercomContext();

    const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const zeroPlusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const zeroLongFiredRef = useRef<boolean>(false);

    const RootEl = asChild ? Slot : "div";
    const hasDialContent = Boolean(dialInput || statusBanner);

    return (
      <RootEl id={id} ref={ref} className={`mito-ic-dialer-pane ${className}`.trim()} {...props}>
        <div
          className={`mito-ic-screen ${hasDialContent ? "has-value" : ""}`.trim()}
          aria-live="polite"
        >
          <div className="mito-ic-screen-digits">
            {dialInput ? (
              dialInput
            ) : (
              <span className="mito-ic-screen-placeholder">
                {statusBanner || "Enter unit or number"}
              </span>
            )}
          </div>
        </div>

        <div className="mito-ic-keypad" role="group" aria-label="DTMF Dialpad">
          {DIALPAD_KEYS.map(({ key, sub }) => (
            <button
              key={key}
              type="button"
              className={`mito-ic-key ${pressedKey === key ? "is-pressed" : ""}`}
              aria-label={sub ? `${key}, ${sub}` : key}
              onMouseDown={() => {
                if (key === "0") {
                  zeroLongFiredRef.current = false;
                  zeroPlusTimerRef.current = setTimeout(() => {
                    zeroLongFiredRef.current = true;
                    if (!dialInput) {
                      setDialInput("+");
                    } else {
                      pressKey("0");
                    }
                  }, 550);
                }
              }}
              onMouseUp={() => {
                if (zeroPlusTimerRef.current) clearTimeout(zeroPlusTimerRef.current);
              }}
              onMouseLeave={() => {
                if (zeroPlusTimerRef.current) clearTimeout(zeroPlusTimerRef.current);
              }}
              onClick={() => {
                if (key === "0" && zeroLongFiredRef.current) {
                  zeroLongFiredRef.current = false;
                  return;
                }
                pressKey(key);
              }}
            >
              <span className="mito-ic-key-num">{key}</span>
              <span className="mito-ic-key-sub">{sub}</span>
            </button>
          ))}
        </div>

        <div className="mito-ic-controls-row">
          {enableDoorUnlock ? (
            <button
              type="button"
              className={`mito-ic-aux-btn ${doorUnlocked ? "is-unlocked" : ""}`}
              title={doorUnlocked ? "Door Unlocked" : "Unlock Door / Gate"}
              aria-label="Unlock Door"
              onClick={() => void triggerDoorUnlock()}
            >
              {doorUnlocked ? "🔓" : "🔑"}
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            className="mito-ic-call-btn"
            aria-label="Start Call"
            title="Place Call"
            onClick={() => void startCall()}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
          </button>

          <button
            type="button"
            disabled={!dialInput}
            className="mito-ic-aux-btn"
            aria-label="Backspace (Hold to clear)"
            title="Backspace (Hold to clear all)"
            onMouseDown={() => {
              clearTimerRef.current = setTimeout(() => clearDial(), 650);
            }}
            onMouseUp={() => {
              if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
            }}
            onMouseLeave={() => {
              if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
            }}
            onClick={backspaceDial}
          >
            ⌫
          </button>
        </div>

        {mode === "intercom" && <IntercomPager />}
      </RootEl>
    );
  }
);
IntercomDialPad.displayName = "IntercomDialPad";

/**
- @component IntercomActiveCall
- @description Animated active call & video intercom stage with Mic Mute, Speaker, Video Feed, Door Release, and Hangup controls.
 */
export const IntercomActiveCall = forwardRef<HTMLDivElement, IntercomSubComponentProps>(
  ({ id, asChild = false, className = "", ...props }, ref): JSX.Element | null => {
    const {
      callStatus,
      callSeconds,
      activeCallee,
      micMuted,
      setMicMuted,
      speakerOn,
      setSpeakerOn,
      videoEnabled,
      setVideoEnabled,
      doorUnlocked,
      enableDoorUnlock,
      videoSlot,
      triggerDoorUnlock,
      endCall,
    } = useIntercomContext();

    if (callStatus === "idle") return null;

    const RootEl = asChild ? Slot : "div";
    const feedUrl = activeCallee?.videoUrl || "";
    const isVideoFile = /\.(mp4|webm|m3u8)(\?|$)/i.test(feedUrl);

    return (
      <RootEl id={id} ref={ref} className={`mito-ic-call-overlay ${className}`.trim()} {...props}>
        <div className="mito-ic-call-status">
          {callStatus === "connected"
            ? `Connected • ${formatCallTimer(callSeconds)}`
            : "Calling..."}
        </div>

        {videoEnabled && (videoSlot || feedUrl) ? (
          <div className="mito-ic-call-video">
            {videoSlot ? (
              videoSlot
            ) : isVideoFile ? (
              <video src={feedUrl} autoPlay muted playsInline loop />
            ) : (
              <img src={feedUrl} alt="Intercom camera feed" />
            )}
          </div>
        ) : (
          <div className="mito-ic-call-avatar">
            {activeCallee?.avatarUrl ? (
              <img src={activeCallee.avatarUrl} alt={activeCallee.name} />
            ) : (
              <span>{getInitials(activeCallee?.name || "#")}</span>
            )}
          </div>
        )}

        <div>
          <h4 style={{ margin: 0, fontSize: "1.2rem", fontWeight: 700 }}>
            {activeCallee?.name || "External Line"}
          </h4>
          <span style={{ fontSize: "0.82rem", opacity: 0.72 }}>
            {activeCallee?.unit ? `${activeCallee.unit} • ` : ""}
            {activeCallee?.phone}
          </span>
        </div>

        <div className="mito-ic-call-actions">
          <button
            type="button"
            className={`mito-ic-aux-btn ${micMuted ? "is-unlocked" : ""}`}
            aria-pressed={micMuted}
            title={micMuted ? "Unmute Microphone" : "Mute Microphone"}
            onClick={() => setMicMuted((m) => !m)}
          >
            {micMuted ? "🔇" : "🎙"}
          </button>

          <button
            type="button"
            className={`mito-ic-aux-btn ${speakerOn ? "is-unlocked" : ""}`}
            aria-pressed={speakerOn}
            title="Toggle Speakerphone"
            onClick={() => setSpeakerOn((s) => !s)}
          >
            🔊
          </button>

          {(Boolean(feedUrl) || Boolean(videoSlot)) && (
            <button
              type="button"
              className={`mito-ic-aux-btn ${videoEnabled ? "is-unlocked" : ""}`}
              aria-pressed={videoEnabled}
              title="Toggle Camera Feed"
              onClick={() => setVideoEnabled((v) => !v)}
            >
              📹
            </button>
          )}

          {enableDoorUnlock && (
            <button
              type="button"
              className={`mito-ic-aux-btn ${doorUnlocked ? "is-unlocked" : ""}`}
              title="Unlock Door / Gate"
              onClick={() => void triggerDoorUnlock()}
            >
              {doorUnlocked ? "🔓" : "🔑"}
            </button>
          )}
        </div>

        <button type="button" className="mito-ic-hangup-btn" onClick={() => void endCall()}>
          End Call
        </button>
      </RootEl>
    );
  }
);
IntercomActiveCall.displayName = "IntercomActiveCall";

/**
- @component IntercomQRCode
- @description Scannable SVG QR Code overlay encoding station or resident contact details (`vCard`, `Phone`, `Email`, `Instagram`, `Facebook`, `LinkedIn`).
 */
export const IntercomQRCode = forwardRef<HTMLDivElement, IntercomSubComponentProps>(
  ({ id, asChild = false, className = "", ...props }, ref): JSX.Element | null => {
    const {
      qrEnabled,
      qrOpen,
      setQrOpen,
      qrSubjectContact,
      activeQrTarget,
      setActiveQrTarget,
      availableQrTargets,
      qrConfig,
    } = useIntercomContext();

    if (!qrEnabled || !qrOpen) return null;

    const RootEl = asChild ? Slot : "div";
    const current =
      availableQrTargets.find((t) => t.key === activeQrTarget) || availableQrTargets[0];
    const payload = qrConfig.value || current?.payload || "TEL:+18005550100";
    const matrix = generateIntercomQRMatrix(payload);
    const n = matrix.length;
    const quiet = 2;
    const view = n + quiet * 2;
    const size = qrConfig.size ?? 152;

    return (
      <RootEl id={id} ref={ref} className={`mito-ic-qr-overlay ${className}`.trim()} {...props}>
        <button
          type="button"
          className="mito-ic-pill-btn"
          style={{ position: "absolute", top: 14, right: 14, color: "#fff" }}
          onClick={() => setQrOpen(false)}
        >
          ✕ Close
        </button>

        <strong style={{ fontSize: "0.95rem" }}>
          {qrSubjectContact?.name || qrConfig.stationProfile?.name || "Intercom Quick Connect"}
        </strong>

        {qrConfig.allowTargetSwitch !== false &&
          availableQrTargets.length > 1 &&
          !qrConfig.value && (
            <div className="mito-ic-qr-tabs">
              {availableQrTargets.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  className={`mito-ic-pill-btn ${activeQrTarget === opt.key ? "is-active" : ""}`}
                  style={{ color: "#fff" }}
                  onClick={() => setActiveQrTarget(opt.key)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

        <div className="mito-ic-qr-frame">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${view} ${view}`}
            shapeRendering="crispEdges"
            role="img"
            aria-label={`QR code for ${current?.label || "Intercom"}`}
          >
            <rect width={view} height={view} fill="#ffffff" />
            {matrix.map((row, r) =>
              row.map((dark, c) =>
                dark ? (
                  <rect
                    key={`${r}-${c}`}
                    x={c + quiet}
                    y={r + quiet}
                    width={1}
                    height={1}
                    fill="#0f172a"
                  />
                ) : null
              )
            )}
          </svg>
        </div>

        <span style={{ fontSize: "0.75rem", opacity: 0.8 }}>
          {qrConfig.caption || `Scan for ${current?.label || "Contact"}`}
        </span>
      </RootEl>
    );
  }
);
IntercomQRCode.displayName = "IntercomQRCode";

/* -------------------------------------------------------------------------- */
/* MASTER INTERCOM ROOT ORCHESTRATOR                                          */
/* -------------------------------------------------------------------------- */

interface QRSubjectProfile {
  name: string;
  phone?: string;
  email?: string;
  company?: string;
  instagram?: string;
  facebook?: string;
  linkedin?: string;
}

const IntercomBase = forwardRef<IntercomHandle, IntercomProps>(
  (
    {
      id,
      mode = "intercom",
      layout = "console",
      stationTitle = "Smart Intercom",
      stationSubtitle,
      logo,
      dialValue: controlledDial,
      defaultDialValue = "",
      maxDialLength = 18,
      enableDtmfTones = true,
      dtmfVolume = 0.18,
      enableKeyboardInput = true,
      callStatus: controlledCallStatus,
      liveVideoUrl,
      videoSlot,
      contactsBook,
      notifications: notificationsProp,
      providerConfig,
      enableAudioPager = true,
      enableDoorUnlock = true,
      persistKey,
      persistenceAdapter,
      defaultCallHistory = [],
      qrCode = false,
      tactile = false,
      hoverEffect = "medium",
      width,
      height,
      borderRadius = "24px",
      design,
      variant,
      trueGlass = false,
      dropShadow,
      fontFamily = '"Rubik", "Inter", -apple-system, BlinkMacSystemFont, sans-serif',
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
      onDialChange,
      onDtmfTone,
      onCallStart,
      onCallEnd,
      onDoorUnlock,
      onSendAudioPage,
      onNotificationRead,
      onSyncState,
      onError,
      asChild = false,
      className = "",
      style,
      onKeyDown,
      children,
      ...props
    },
    ref
  ): JSX.Element => {
    const resolvedDesign: IntercomDesignVariant = design || variant || "material";
    const rootRef = useRef<HTMLDivElement | null>(null);

    const initialContacts = useMemo(
      () => (Array.isArray(contactsBook) ? contactsBook : contactsBook?.contacts || []),
      [contactsBook]
    );
    const initialNotifs = useMemo(
      () => normalizeNotificationsInput(notificationsProp),
      [notificationsProp]
    );

    const [activeTab, setActiveTab] = useState<"contacts" | "notifications" | "history">(
      "contacts"
    );
    const [internalDial, setInternalDial] = useState<string>(defaultDialValue);
    const [searchQuery, setSearchQuery] = useState<string>("");
    const [pressedKey, setPressedKey] = useState<string | null>(null);
    const [contacts, setContacts] = useState<IntercomContact[]>(initialContacts);
    const [notifications, setNotifications] = useState<IntercomNotification[]>(initialNotifs);
    const [callHistory, setCallHistory] = useState<IntercomCallLogEntry[]>(defaultCallHistory);
    const [internalCallStatus, setInternalCallStatus] = useState<IntercomCallStatus>("idle");
    const [callSeconds, setCallSeconds] = useState<number>(0);
    const [activeCallee, setActiveCallee] = useState<IntercomContextValue["activeCallee"]>(null);
    const [micMuted, setMicMuted] = useState<boolean>(false);
    const [speakerOn, setSpeakerOn] = useState<boolean>(true);
    const [videoEnabled, setVideoEnabled] = useState<boolean>(true);
    const [doorUnlocked, setDoorUnlocked] = useState<boolean>(false);
    const [statusBanner, setStatusBanner] = useState<string | null>(null);
    const [neuVars, setNeuVars] = useState<CSSProperties>({});

    useEffect(() => {
      setContacts(initialContacts);
    }, [initialContacts]);

    useEffect(() => {
      setNotifications(initialNotifs);
    }, [initialNotifs]);

    const dialInput = controlledDial !== undefined ? controlledDial : internalDial;
    const callStatus =
      controlledCallStatus !== undefined ? controlledCallStatus : internalCallStatus;

    const activeAdapter = useMemo(
      () =>
        persistenceAdapter ??
        (persistKey ? createBrowserStorageIntercomAdapter(persistKey) : undefined),
      [persistenceAdapter, persistKey]
    );

    useEffect(() => {
      if (!activeAdapter) return;
      let cancelled = false;
      Promise.resolve(activeAdapter.load())
        .then((saved) => {
          if (cancelled || !saved) return;
          if (saved.notifications && initialNotifs.length === 0) {
            setNotifications(saved.notifications);
          }
          if (saved.callHistory) setCallHistory(saved.callHistory);
        })
        .catch(() => {
          // Ignore storage read errors
        });
      return () => {
        cancelled = true;
      };
    }, [activeAdapter, initialNotifs.length]);

    const persistSnapshot = useCallback(
      (nextPatch: Partial<IntercomPersistedState>) => {
        const snapshot: IntercomPersistedState = {
          contacts,
          notifications,
          callHistory,
          lastDialed: dialInput,
          ...nextPatch,
        };
        if (activeAdapter) {
          void Promise.resolve(activeAdapter.save(snapshot));
        }
        onSyncState?.(snapshot);
      },
      [contacts, notifications, callHistory, dialInput, activeAdapter, onSyncState]
    );

    const setDialInput = useCallback(
      (nextVal: string) => {
        const bounded = nextVal.slice(0, maxDialLength);
        if (controlledDial === undefined) setInternalDial(bounded);
        onDialChange?.(bounded);
      },
      [maxDialLength, controlledDial, onDialChange]
    );

    useEffect(() => {
      if (callStatus !== "connected") return;
      const timerId = setInterval(() => setCallSeconds((s) => s + 1), 1000);
      return () => clearInterval(timerId);
    }, [callStatus]);

    const pressKey = useCallback(
      (key: IntercomDtmfKey) => {
        setPressedKey(key);
        setTimeout(() => setPressedKey(null), 160);

        if (enableDtmfTones) {
          const freqs = playDtmfTone(key, dtmfVolume);
          if (freqs) onDtmfTone?.(key, freqs);
        }
        providerConfig?.sdkClient?.sendDigits?.(key);
        setDialInput(dialInput + key);
      },
      [enableDtmfTones, dtmfVolume, onDtmfTone, providerConfig, setDialInput, dialInput]
    );

    const backspaceDial = useCallback(() => {
      if (!dialInput) return;
      setDialInput(dialInput.slice(0, -1));
    }, [dialInput, setDialInput]);

    const clearDial = useCallback(() => {
      setDialInput("");
    }, [setDialInput]);

    const startCall = useCallback(
      async (targetArg?: string | IntercomContact) => {
        const explicitContact = typeof targetArg === "object" ? targetArg : undefined;
        const targetStr =
          typeof targetArg === "string"
            ? targetArg
            : explicitContact?.phone || dialInput.trim();

        if (!targetStr) return;

        const targetDigits = targetStr.replace(/\D/g, "");
        const matched =
          explicitContact ||
          contacts.find(
            (c) =>
              (targetDigits.length > 0 && c.phone.replace(/\D/g, "") === targetDigits) ||
              (c.unit && c.unit.toLowerCase() === targetStr.toLowerCase())
          );

        setActiveCallee({
          name: matched?.name || "External Station",
          phone: targetStr,
          avatarUrl: matched?.avatarUrl,
          unit: matched?.unit,
          videoUrl: matched?.videoFeedUrl || liveVideoUrl,
          contact: matched,
        });
        setCallSeconds(0);
        if (controlledCallStatus === undefined) setInternalCallStatus("dialing");

        try {
          await dispatchProviderCall(providerConfig, targetStr, matched);
          await onCallStart?.(targetStr, matched);
          if (controlledCallStatus === undefined) setInternalCallStatus("connected");
        } catch (err: unknown) {
          if (controlledCallStatus === undefined) setInternalCallStatus("idle");
          onError?.(err instanceof Error ? err.message : "Call connection failed");
        }
      },
      [
        dialInput,
        contacts,
        liveVideoUrl,
        controlledCallStatus,
        providerConfig,
        onCallStart,
        onError,
      ]
    );

    const endCall = useCallback(async () => {
      const targetNum = activeCallee?.phone || dialInput;
      const elapsed = callSeconds;
      await providerConfig?.sdkClient?.disconnectAll?.();
      if (controlledCallStatus === undefined) setInternalCallStatus("idle");

      const entry: IntercomCallLogEntry = {
        id: `call-${Date.now()}`,
        targetNumber: targetNum,
        contactName: activeCallee?.name,
        direction: "outbound",
        durationSeconds: elapsed,
        timestamp: new Date().toISOString(),
      };
      const nextHistory = [entry, ...callHistory].slice(0, 50);
      setCallHistory(nextHistory);
      void activeAdapter?.appendCallLog?.(entry);
      persistSnapshot({ callHistory: nextHistory });
      onCallEnd?.(elapsed, targetNum);
      setActiveCallee(null);
      setCallSeconds(0);
    }, [
      activeCallee,
      dialInput,
      callSeconds,
      providerConfig,
      controlledCallStatus,
      callHistory,
      activeAdapter,
      persistSnapshot,
      onCallEnd,
    ]);

    const triggerDoorUnlock = useCallback(async (): Promise<boolean> => {
      try {
        const customRes = await onDoorUnlock?.(activeCallee?.contact, dialInput);
        if (customRes === false) return false;
        const ok = await dispatchProviderDoorUnlock(
          providerConfig,
          activeCallee?.contact,
          dialInput
        );
        if (ok) {
          setDoorUnlocked(true);
          setStatusBanner("Door Unlocked");
          setTimeout(() => {
            setDoorUnlocked(false);
            setStatusBanner(null);
          }, 2800);
        }
        return ok;
      } catch (err: unknown) {
        onError?.(err instanceof Error ? err.message : "Door release failed");
        return false;
      }
    }, [onDoorUnlock, activeCallee, dialInput, providerConfig, onError]);

    const markNotificationRead = useCallback(
      (notifId: string) => {
        setNotifications((prev) => {
          const next = prev.map((n) => (n.id === notifId ? { ...n, read: true } : n));
          onNotificationRead?.(notifId, next);
          persistSnapshot({ notifications: next });
          return next;
        });
      },
      [onNotificationRead, persistSnapshot]
    );

    const sendAudioPageClip = useCallback(
      async (blob: Blob | File, filename: string) => {
        const target = dialInput.trim() || "ALL_ZONES";
        const matched = contacts.find((c) => c.unit === target || c.phone === target);
        const payload: IntercomAudioPagePayload = { target, audioBlob: blob, filename };
        try {
          await dispatchAudioPage(providerConfig, payload, matched?.email);
          await onSendAudioPage?.(payload);
          setStatusBanner(`Paged ${target}`);
          setTimeout(() => setStatusBanner(null), 2400);
        } catch (err: unknown) {
          onError?.(err instanceof Error ? err.message : "Audio page failed");
        }
      },
      [dialInput, contacts, providerConfig, onSendAudioPage, onError]
    );

    const qrConfig: IntercomQRCodeConfig = useMemo(() => {
      if (typeof qrCode === "boolean") {
        return { enabled: qrCode, target: "vcard", allowTargetSwitch: true };
      }
      if (typeof qrCode === "string") {
        return { enabled: true, target: qrCode, allowTargetSwitch: true };
      }
      return { enabled: qrCode.enabled ?? true, target: qrCode.target ?? "vcard", ...qrCode };
    }, [qrCode]);

    const [qrOpen, setQrOpen] = useState<boolean>(false);
    const [qrSubjectContact, setQrSubjectContact] = useState<IntercomContact | null>(null);
    const [activeQrTarget, setActiveQrTarget] = useState<IntercomQRTarget>(
      qrConfig.target || "vcard"
    );

    const availableQrTargets = useMemo(() => {
      const subj: QRSubjectProfile = qrSubjectContact
        ? {
            name: qrSubjectContact.name,
            phone: qrSubjectContact.phone,
            email: qrSubjectContact.email,
            company: qrSubjectContact.unit || qrSubjectContact.role,
            instagram: qrSubjectContact.instagram,
            facebook: qrSubjectContact.facebook,
            linkedin: qrSubjectContact.linkedin,
          }
        : qrConfig.stationProfile
          ? qrConfig.stationProfile
          : {
              name: typeof stationTitle === "string" ? stationTitle : "Smart Intercom",
              phone: dialInput || contacts[0]?.phone,
              email: contacts[0]?.email,
            };

      const list: Array<{ key: IntercomQRTarget; label: string; payload: string }> = [
        {
          key: "vcard",
          label: "Contact",
          payload: buildIntercomVCard({
            name: subj.name,
            phone: subj.phone,
            email: subj.email,
            org: subj.company,
          }),
        },
      ];
      if (subj.phone) {
        list.push({
          key: "phone",
          label: "Phone",
          payload: `tel:${subj.phone.replace(/[^+\d]/g, "")}`,
        });
      }
      if (subj.email) {
        list.push({ key: "email", label: "Email", payload: `mailto:${subj.email}` });
      }
      if (subj.instagram) {
        list.push({
          key: "instagram",
          label: "Instagram",
          payload: normalizeSocialUrl(subj.instagram, "https://instagram.com/"),
        });
      }
      if (subj.facebook) {
        list.push({
          key: "facebook",
          label: "Facebook",
          payload: normalizeSocialUrl(subj.facebook, "https://facebook.com/"),
        });
      }
      if (subj.linkedin) {
        list.push({
          key: "linkedin",
          label: "LinkedIn",
          payload: normalizeSocialUrl(subj.linkedin, "https://linkedin.com/in/"),
        });
      }
      return list;
    }, [qrSubjectContact, qrConfig.stationProfile, stationTitle, dialInput, contacts]);

    useImperativeHandle(
      ref,
      () => ({
        startCall,
        endCall,
        pressDigit: pressKey,
        clearDialInput: clearDial,
        unlockDoor: () => triggerDoorUnlock(),
        toggleQRCode: (open, contact) => {
          if (contact !== undefined) setQrSubjectContact(contact);
          setQrOpen((prev) => (open !== undefined ? open : !prev));
        },
        getPersistedState: () => ({
          contacts,
          notifications,
          callHistory,
          lastDialed: dialInput,
        }),
      }),
      [
        startCall,
        endCall,
        pressKey,
        clearDial,
        triggerDoorUnlock,
        contacts,
        notifications,
        callHistory,
        dialInput,
      ]
    );

    const globalContext = useGlobalUIContext();
    const resolvedAccent = darkMode
      ? darkAccentColor ||
        accentColor ||
        darkModeColors?.dark ||
        globalContext.themeColors?.dark ||
        "#10b981"
      : accentColor ||
        darkModeColors?.light ||
        globalContext.themeColors?.light ||
        "#0d9488";

    const is3D = resolvedDesign === "neumorphic" || resolvedDesign === "skeuomorphic";
    const resolvedSurface = darkMode
      ? darkBackgroundColor ||
        backgroundColor ||
        (resolvedDesign === "skeuomorphic"
          ? "#1c212c"
          : resolvedDesign === "neumorphic"
            ? "#171b24"
            : "#0d111a")
      : backgroundColor ||
        (resolvedDesign === "skeuomorphic"
          ? "#edf1f7"
          : resolvedDesign === "neumorphic"
            ? "#e6ecf5"
            : "#ffffff");

    const resolvedText = darkMode
      ? darkTextColor || textColor || "#f8fafc"
      : textColor || "#111827";

    useEffect(() => {
      if (!is3D || !rootRef.current) {
        setNeuVars({});
        return;
      }
      const explicit = darkMode ? darkBackgroundColor || backgroundColor : backgroundColor;
      const sampledParent =
        !explicit && typeof document !== "undefined"
          ? getNearestParentBackground(rootRef.current.parentElement || document.body)
          : null;

      const envBg =
        explicit || resolveThemeSafeEnvBg(sampledParent, resolvedSurface, darkMode);

      const x = lightSource.includes("left") ? elevation : -elevation;
      const y = lightSource.includes("top") ? elevation : -elevation;

      setNeuVars({
        "--mito-ic-env-bg": envBg,
        "--mito-ic-shadow-dark": adjustColor(envBg, -20 * neuIntensity),
        "--mito-ic-shadow-light": adjustColor(envBg, 20 * neuIntensity),
        "--mito-ic-x": `${x}px`,
        "--mito-ic-y": `${y}px`,
        "--mito-ic-blur": `${elevation * 2}px`,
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

    const filteredContacts = useMemo(
      () => filterContactsByQuery(contacts, searchQuery || dialInput),
      [contacts, searchQuery, dialInput]
    );
    const unreadCount = useMemo(
      () => notifications.filter((n) => !n.read).length,
      [notifications]
    );

    const resolvedW =
      width !== undefined ? (typeof width === "number" ? `${width}px` : width) : undefined;
    const resolvedH =
      height !== undefined ? (typeof height === "number" ? `${height}px` : height) : undefined;
    const resolvedRadius =
      typeof borderRadius === "number" ? `${borderRadius}px` : borderRadius;
    const resolvedAccentFg = getAccentForeground(resolvedAccent);

    const cssVars = {
      "--mito-ic-font": fontFamily,
      "--mito-ic-accent": resolvedAccent,
      "--mito-ic-accent-fg": resolvedAccentFg,
      "--mito-ic-surface": resolvedSurface,
      "--mito-ic-text": resolvedText,
      "--mito-ic-muted": darkMode ? "rgba(226, 232, 240, 0.65)" : "#475569",
      "--mito-ic-placeholder": darkMode ? "#6b7280" : "#64748b",
      "--mito-ic-input-bg": darkMode
        ? darkBackgroundColor || "#1f2937"
        : backgroundColor || "#ffffff",
      "--mito-ic-input-border": darkMode ? "#4b5563" : "#cbd5e1",
      "--mito-ic-tonal": darkMode ? "rgba(255, 255, 255, 0.045)" : "rgba(15, 23, 42, 0.04)",
      "--mito-ic-tonal-strong": darkMode ? "rgba(255, 255, 255, 0.075)" : "rgba(15, 23, 42, 0.07)",
      "--mito-ic-border": darkMode ? "rgba(255, 255, 255, 0.11)" : "rgba(15, 23, 42, 0.11)",
      "--mito-ic-radius": resolvedRadius,
      "--mito-ic-glass-bg": darkMode ? "rgba(13, 17, 26, 0.64)" : "rgba(255, 255, 255, 0.72)",
      "--mito-ic-glass-border": darkMode
        ? "rgba(255, 255, 255, 0.14)"
        : "rgba(15, 23, 42, 0.13)",
      "--mito-ic-glass-el": darkMode
        ? "rgba(255, 255, 255, 0.065)"
        : "rgba(255, 255, 255, 0.76)",
      "--mito-ic-glass-el-hover": darkMode
        ? "rgba(255, 255, 255, 0.12)"
        : "rgba(255, 255, 255, 0.94)",
      "--mito-ic-glass-well": darkMode
        ? "rgba(4, 7, 13, 0.48)"
        : "rgba(15, 23, 42, 0.05)",
      "--mito-ic-glass-rim": darkMode
        ? "rgba(255, 255, 255, 0.16)"
        : "rgba(255, 255, 255, 0.94)",
      ...(resolvedW ? { "--mito-ic-w": resolvedW, "--mito-ic-max-w": resolvedW } : {}),
      ...(resolvedH ? { "--mito-ic-h": resolvedH, "--mito-ic-min-h": resolvedH } : {}),
      ...(dropShadow ? { "--mito-ic-custom-shadow": dropShadow } : {}),
      ...neuVars,
    } as CSSProperties;

    const contextValue: IntercomContextValue = {
      mode,
      layout,
      design: resolvedDesign,
      darkMode,
      stationTitle,
      stationSubtitle,
      logo,
      activeTab,
      setActiveTab,
      dialInput,
      setDialInput,
      searchQuery,
      setSearchQuery,
      pressedKey,
      contacts,
      filteredContacts,
      notifications,
      unreadCount,
      callHistory,
      callStatus,
      callSeconds,
      activeCallee,
      micMuted,
      setMicMuted,
      speakerOn,
      setSpeakerOn,
      videoEnabled,
      setVideoEnabled,
      doorUnlocked,
      enableDoorUnlock,
      enableAudioPager,
      videoSlot,
      qrEnabled: Boolean(qrConfig.enabled),
      qrOpen,
      setQrOpen,
      qrSubjectContact,
      openQrFor: (c) => {
        setQrSubjectContact(c ?? null);
        setQrOpen(true);
      },
      activeQrTarget,
      setActiveQrTarget,
      availableQrTargets,
      qrConfig,
      pressKey,
      backspaceDial,
      clearDial,
      startCall,
      endCall,
      triggerDoorUnlock,
      markNotificationRead,
      sendAudioPageClip,
      statusBanner,
    };

    const RootEl = asChild ? Slot : "div";

    return (
      <IntercomContext.Provider value={contextValue}>
        <RootEl
          id={id}
          ref={rootRef}
          role="region"
          tabIndex={enableKeyboardInput ? 0 : undefined}
          aria-label={props["aria-label"] || "Enterprise Intercom Console"}
          className={`mito-ic-root mode-${mode} layout-${layout} mito-ic-design-${resolvedDesign} ${
            darkMode ? "mito-ic-dark" : ""
          } ${trueGlass ? "mito-ic-glass" : ""} ${
            tactile ? `mito-ic-tactile hover-${hoverEffect}` : ""
          } ${className}`.trim()}
          style={{ ...cssVars, ...style }}
          onKeyDown={(e: React.KeyboardEvent<HTMLDivElement>) => {
            if (enableKeyboardInput) {
              const tag = (e.target as HTMLElement)?.tagName;
              if (tag !== "INPUT" && tag !== "TEXTAREA") {
                if (/^[0-9*#]$/.test(e.key)) {
                  e.preventDefault();
                  pressKey(e.key as IntercomDtmfKey);
                } else if (e.key === "Backspace") {
                  e.preventDefault();
                  backspaceDial();
                } else if (e.key === "Enter" && callStatus === "idle") {
                  e.preventDefault();
                  void startCall();
                } else if (e.key === "Escape") {
                  if (qrOpen) setQrOpen(false);
                  else if (callStatus !== "idle") void endCall();
                }
              }
            }
            onKeyDown?.(e);
          }}
          {...props}
        >
          <style dangerouslySetInnerHTML={{ __html: INTERCOM_STYLES }} />
          {trueGlass && <span className="mito-ic-noise" aria-hidden="true" />}

          {children ? (
            children
          ) : (
            <>
              <IntercomHeader />

              <div className="mito-ic-body">
                {mode === "intercom" && (
                  <div className="mito-ic-left-pane">
                    {activeTab === "notifications" ? (
                      <IntercomNotifications />
                    ) : (
                      <IntercomContacts />
                    )}
                  </div>
                )}

                <IntercomDialPad />
              </div>

              <IntercomActiveCall />
              <IntercomQRCode />
            </>
          )}
        </RootEl>
      </IntercomContext.Provider>
    );
  }
);
IntercomBase.displayName = "Intercom";

/**
- @component IntercomRoot
- @description Explicit compound-component root alias for `Intercom` when building custom smart-home or hospitality layouts.
 */
export const IntercomRoot = IntercomBase;

/**
- @component Intercom
- @description Enterprise-grade VoIP, Smart-Building & Hospitality Intercom Console featuring ITU-T Q.23 Web Audio DTMF synthesis,
- Twilio / ButterflyMX / SIP / HTTP-Email Audio Pager adapters, browser/SQLite persistence, scannable QR contact sharing,
- `Input.tsx`-aligned multi-variant design language, variant-aware macOS scrollbars, and `trueGlass` / 3D surfaces.
 */
export const Intercom = Object.assign(IntercomBase, {
  Root: IntercomRoot,
  Header: IntercomHeader,
  Contacts: IntercomContacts,
  Notifications: IntercomNotifications,
  DialPad: IntercomDialPad,
  ActiveCall: IntercomActiveCall,
  Pager: IntercomPager,
  QRCode: IntercomQRCode,
});

export default Intercom;