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
import { MediaControls, formatMediaTime, type MediaControlsHandle } from "./MediaControls";
import { MediaPlayerInfoModal } from "./MediaPlayerInfoModal";
import {
  createMediaPlaylist,
  detectMediaSourceInfo,
  useDominantColor,
  useMediaSessionSync,
  type ResolvedSourceInfo,
} from "./MediaPlayer.utils";
import type {
  MediaControlsVisibilityMode,
  MediaPlayerDesignVariant,
  MediaPlayerHandle,
  MediaPlayerMode,
  MediaPlayerProps,
  MediaPlayerStateSnapshot,
  MediaPlayerSubComponentProps,
  MediaPlaylistSchema,
  MediaTrackItem,
} from "./MediaPlayer.types";

export * from "./MediaPlayer.types";
export {
  createMediaPlaylist,
  detectMediaSourceInfo,
  useDominantColor,
  MediaPlayerInfoModal,
};

const NOISE_SVG = `url("data:image/svg+xml;utf8,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E")`;

const MEDIA_PLAYER_STYLES = `
  .mito-mplayer-scope,
  .mito-mplayer-scope *,
  .mito-mplayer-scope *::before,
  .mito-mplayer-scope *::after {
    box-sizing: border-box;
  }

  .mito-mplayer-root {
    position: relative;
    width: var(--mito-mp-w, 100%);
    height: var(--mito-mp-h, auto);
    max-width: 100%;
    display: flex;
    flex-direction: column;
    border-radius: var(--mito-mp-radius, 0px);
    background-color: var(--mito-mp-surface);
    color: var(--mito-mp-text);
    font-family: var(--mito-mp-font);
    overflow: hidden;
    isolation: isolate;
    transition: background-color 0.45s ease, box-shadow 0.6s ease, border-color 0.3s ease;
  }
  .mito-mplayer-root:fullscreen,
  .mito-mplayer-root:-webkit-full-screen {
    width: 100vw !important;
    height: 100vh !important;
    border-radius: 0 !important;
  }

  /* 4 Enterprise Design Variants */
  .mito-mplayer-design-material {
    border: 1px solid var(--mito-mp-border);
    box-shadow: var(
      --mito-mp-custom-shadow,
      0 22px 54px -14px color-mix(in srgb, var(--mito-mp-ambient) 36%, rgba(0, 0, 0, 0.35)),
      0 8px 20px rgba(0, 0, 0, 0.14)
    );
  }
  .mito-mplayer-design-outline {
    border: 1.5px solid var(--mito-mp-border);
    box-shadow: var(--mito-mp-custom-shadow, none);
  }
  .mito-mplayer-design-neumorphic {
    background-color: var(--mito-mp-env-bg, var(--mito-mp-surface));
    border: 1px solid rgba(255, 255, 255, 0.82);
    box-shadow: var(
      --mito-mp-custom-shadow,
      inset 1px 1px 0 rgba(255, 255, 255, 0.9),
      var(--mito-mp-x, 10px) var(--mito-mp-y, 10px) var(--mito-mp-blur, 20px) var(--mito-mp-shadow-dark, rgba(15, 23, 42, 0.18)),
      calc(var(--mito-mp-x, 10px) * -1) calc(var(--mito-mp-y, 10px) * -1) var(--mito-mp-blur, 20px) var(--mito-mp-shadow-light, rgba(255, 255, 255, 0.88))
    );
  }
  .mito-mplayer-dark.mito-mplayer-design-neumorphic {
    border-color: rgba(255, 255, 255, 0.07);
    box-shadow: var(
      --mito-mp-custom-shadow,
      inset 1px 1px 0 rgba(255, 255, 255, 0.06),
      var(--mito-mp-x, 10px) var(--mito-mp-y, 10px) var(--mito-mp-blur, 20px) var(--mito-mp-shadow-dark, rgba(0, 0, 0, 0.55)),
      calc(var(--mito-mp-x, 10px) * -1) calc(var(--mito-mp-y, 10px) * -1) var(--mito-mp-blur, 20px) var(--mito-mp-shadow-light, rgba(255, 255, 255, 0.06))
    );
  }
  .mito-mplayer-design-skeuomorphic {
    background-color: var(--mito-mp-env-bg, var(--mito-mp-surface));
    background-image: linear-gradient(180deg, rgba(255,255,255,0.28) 0%, transparent 24%, rgba(0,0,0,0.18) 100%);
    border: 1px solid rgba(0, 0, 0, 0.35);
    border-top: 1px solid rgba(255, 255, 255, 0.45);
    box-shadow: var(
      --mito-mp-custom-shadow,
      inset 0 1px 1px rgba(255, 255, 255, 0.4),
      0 26px 56px rgba(0, 0, 0, 0.42)
    );
  }
  .mito-mplayer-glass {
    background: var(--mito-mp-glass-bg) !important;
    backdrop-filter: blur(26px) saturate(1.75);
    -webkit-backdrop-filter: blur(26px) saturate(1.75);
    border: 1px solid var(--mito-mp-glass-border) !important;
  }
  .mito-mplayer-noise {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: ${NOISE_SVG};
    mix-blend-mode: overlay;
    z-index: 1;
  }

  /* Main Split Body (Container-Query Stage + Optional Playlist Drawer) */
  .mito-mplayer-body {
    position: relative;
    z-index: 2;
    flex: 1 1 auto;
    min-height: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }
  .mito-mplayer-body.has-playlist {
    grid-template-columns: minmax(0, 1fr) clamp(250px, 30%, 300px);
  }
  .mito-mplayer-stage-col {
    container-type: inline-size;
    container-name: mplayer-stage;
    position: relative;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  /* Brand Logo Slot */
  .mito-mplayer-logo {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    max-height: 28px;
  }
  .mito-mplayer-logo img,
  .mito-mplayer-logo svg {
    max-height: 28px;
    width: auto;
    display: block;
    object-fit: contain;
  }

  /* Top Header Bar & Utility Triggers */
  .mito-mplayer-topbar {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    z-index: 8;
    padding: 0.9rem 1.2rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    background: linear-gradient(180deg, rgba(6, 8, 14, 0.72) 0%, transparent 100%);
    color: #f8fafc;
    transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s ease;
  }
  .mito-mplayer-topbar.is-embed-passthrough {
    background: transparent;
    pointer-events: none;
  }
  .mito-mplayer-topbar.is-embed-passthrough .mito-mplayer-top-actions {
    pointer-events: auto;
  }
  .mito-mplayer-mode-audio .mito-mplayer-topbar {
    position: relative;
    background: transparent;
    color: var(--mito-mp-text);
    padding: 1.1rem 1.35rem 0;
  }
  .mito-mplayer-topbar.is-hidden {
    transform: translateY(-100%);
    opacity: 0;
    pointer-events: none;
  }
  .mito-mplayer-top-brand {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    min-width: 0;
  }
  .mito-mplayer-top-meta {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .mito-mplayer-top-title {
    margin: 0;
    font-size: 0.95rem;
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .mito-mplayer-top-sub {
    font-size: 0.74rem;
    opacity: 0.76;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .mito-mplayer-top-actions {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    flex-shrink: 0;
  }
  .mito-mplayer-icon-pill {
    height: 32px;
    min-width: 32px;
    padding: 0 0.55rem;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    background: rgba(15, 23, 42, 0.48);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    color: #ffffff;
    font-family: inherit;
    font-size: 0.72rem;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.32rem;
    cursor: pointer;
    transition: transform 0.16s ease, border-color 0.2s ease, background-color 0.2s ease;
  }
  .mito-mplayer-mode-audio:not(.mito-mplayer-dark) .mito-mplayer-icon-pill {
    background: rgba(15, 23, 42, 0.08);
    border-color: rgba(15, 23, 42, 0.15);
    color: var(--mito-mp-text);
  }
  .mito-mplayer-icon-pill:hover,
  .mito-mplayer-icon-pill.is-active {
    border-color: var(--mito-mp-ambient);
    background: color-mix(in srgb, var(--mito-mp-ambient) 32%, rgba(15, 23, 42, 0.65));
    color: #ffffff;
  }

  /* Video / Stream Cinema Viewport */
  .mito-mplayer-viewport {
    position: relative;
    width: 100%;
    flex: 1 1 auto;
    aspect-ratio: 16 / 9;
    background: #05060a;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }
  .mito-mplayer-root:fullscreen .mito-mplayer-viewport {
    aspect-ratio: auto;
    height: 100%;
  }
  .mito-mplayer-video-el,
  .mito-mplayer-embed-iframe {
    width: 100%;
    height: 100%;
    border: none;
    object-fit: contain;
    display: block;
  }
  .mito-mplayer-video-el::cue {
    background: rgba(8, 10, 16, 0.78);
    color: #f8fafc;
    font-family: var(--mito-mp-font);
    border-radius: 6px;
  }

  /* Apple / YouTube Music Chroma-Checker Audio Stage */
  .mito-mplayer-audio-stage {
    position: relative;
    padding: clamp(1.25rem, 3vw, 2.25rem);
    display: flex;
    align-items: center;
    gap: clamp(1.25rem, 3vw, 2.25rem);
    overflow: hidden;
    isolation: isolate;
  }
  .mito-mplayer-audio-ambient {
    position: absolute;
    inset: 0;
    z-index: -1;
    background:
      radial-gradient(90% 120% at 15% 25%, color-mix(in srgb, var(--mito-mp-ambient) 46%, transparent) 0%, transparent 68%),
      radial-gradient(75% 90% at 85% 85%, color-mix(in srgb, var(--mito-mp-ambient) 24%, transparent) 0%, transparent 72%);
    transition: background 0.85s cubic-bezier(0.22, 1, 0.36, 1);
    pointer-events: none;
  }
  .mito-mplayer-cover-wrap {
    position: relative;
    flex-shrink: 0;
  }
  .mito-mplayer-cover-img {
    width: clamp(112px, 20vw, 184px);
    height: clamp(112px, 20vw, 184px);
    border-radius: 20px;
    object-fit: cover;
    display: block;
    border: 1px solid rgba(255, 255, 255, 0.22);
    box-shadow:
      0 20px 44px -10px color-mix(in srgb, var(--mito-mp-ambient) 55%, rgba(0, 0, 0, 0.5)),
      0 8px 18px rgba(0, 0, 0, 0.26);
    transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.85s ease;
  }
  .mito-mplayer-cover-img.is-playing {
    transform: scale(1.03);
  }
  .mito-mplayer-audio-meta {
    display: flex;
    flex-direction: column;
    gap: 0.38rem;
    min-width: 0;
    flex: 1;
  }
  .mito-mplayer-audio-album {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--mito-mp-ambient);
    transition: color 0.6s ease;
  }
  .mito-mplayer-audio-title-row {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    min-width: 0;
  }
  .mito-mplayer-audio-title {
    margin: 0;
    font-size: clamp(1.35rem, 2.6vw, 2rem);
    font-weight: 800;
    letter-spacing: -0.02em;
    line-height: 1.16;
  }
  .mito-mplayer-audio-artist {
    margin: 0;
    font-size: 0.95rem;
    opacity: 0.78;
  }

  /* Sliding vs. Static Video-Compatible MediaControls Overlay Dock */
  .mito-mplayer-controls-dock {
    position: relative;
    z-index: 7;
    width: 100%;
    min-width: 0;
    transition:
      transform 0.38s cubic-bezier(0.22, 1, 0.36, 1),
      opacity 0.3s ease;
  }
  .mito-mplayer-controls-dock .mito-mctrl-root {
    min-width: 0;
    overflow: hidden;
  }
  .mito-mplayer-controls-dock.is-overlay {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 0.75rem 0.9rem 0.85rem;
    background: linear-gradient(0deg, rgba(5, 7, 12, 0.82) 0%, rgba(5, 7, 12, 0.35) 68%, transparent 100%);
  }
  .mito-mplayer-controls-dock.is-overlay.is-neu-overlay-light {
    background: linear-gradient(0deg, rgba(15, 23, 42, 0.38) 0%, rgba(15, 23, 42, 0.1) 65%, transparent 100%);
  }
  .mito-mplayer-controls-dock.is-overlay.is-neu-overlay-light .mito-mctrl-root {
    background-color: var(--mito-mp-env-bg, var(--mito-mp-surface)) !important;
    border: 1px solid rgba(255, 255, 255, 0.9) !important;
    box-shadow:
      0 14px 32px rgba(15, 23, 42, 0.34),
      inset 1px 1px 0 rgba(255, 255, 255, 0.95),
      inset -1px -1px 0 rgba(15, 23, 42, 0.08) !important;
  }
  .mito-mplayer-controls-dock.is-overlay.is-neu-overlay-dark .mito-mctrl-root {
    background-color: #181c26 !important;
    border: 1px solid rgba(255, 255, 255, 0.08) !important;
    box-shadow:
      0 16px 36px rgba(0, 0, 0, 0.58),
      inset 1px 1px 0 rgba(255, 255, 255, 0.07) !important;
  }
  .mito-mplayer-controls-dock.is-overlay.is-slid-down {
    transform: translateY(calc(100% + 14px));
    opacity: 0;
    pointer-events: none;
  }
  .mito-mplayer-controls-dock.is-transparent .mito-mctrl-root {
    background: rgba(14, 17, 26, 0.56) !important;
    backdrop-filter: blur(20px) saturate(1.65);
    -webkit-backdrop-filter: blur(20px) saturate(1.65);
    border: 1px solid rgba(255, 255, 255, 0.14) !important;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35) !important;
  }
  .mito-mplayer-mode-audio .mito-mplayer-controls-dock {
    padding: 0 1.25rem 1.25rem;
  }

  /* Stage Container Queries: Prevent Back & Speed Displacement in Compact / Playlist Spaces */
  @container mplayer-stage (max-width: 740px) {
    .mito-mplayer-controls-dock .mito-mctrl-root.mito-mctrl-layout-inline {
      flex-direction: column;
      align-items: stretch;
      padding: 0.75rem 0.95rem;
      gap: 0.65rem;
    }
    .mito-mplayer-controls-dock .mito-mctrl-layout-inline .mito-mctrl-deck-center {
      width: 100%;
      justify-content: center;
    }
    .mito-mplayer-controls-dock .mito-mctrl-layout-inline .mito-mctrl-progress-section {
      flex: 1 1 auto;
      width: 100%;
    }
  }

  @container mplayer-stage (max-width: 660px) {
    .mito-mplayer-mode-audio .mito-mplayer-controls-dock {
      padding: 0 0.85rem 0.95rem;
    }
    .mito-mplayer-controls-dock .mito-mctrl-root {
      --mctrl-disc: 36px;
      --mctrl-hero: 50px;
      --mctrl-icon-scale: 0.86;
      padding: 0.9rem 0.85rem;
      gap: 0.9rem;
    }
    .mito-mplayer-controls-dock .mito-mctrl-deck-center {
      gap: 0.45rem;
      flex-wrap: wrap;
      justify-content: center;
    }
    .mito-mplayer-controls-dock .mito-mctrl-buttons-row {
      gap: 0.28rem;
    }
    .mito-mplayer-controls-dock .mito-mctrl-aux-bar {
      gap: 0.35rem;
    }
    .mito-mplayer-controls-dock .mito-mctrl-btn {
      padding: 0.12rem 0.16rem;
    }
    .mito-mplayer-controls-dock .mito-mctrl-btn-label {
      font-size: 0.64rem;
    }
    .mito-mplayer-controls-dock .mito-mctrl-vol-slider {
      width: 48px;
    }
  }

  @container mplayer-stage (max-width: 460px) {
    .mito-mplayer-audio-stage {
      flex-direction: column;
      text-align: center;
    }
    .mito-mplayer-audio-title-row {
      justify-content: center;
    }
    .mito-mplayer-controls-dock .mito-mctrl-buttons-row {
      flex-wrap: wrap;
    }
    .mito-mplayer-controls-dock.is-overlay {
      position: relative;
      padding: 0.65rem;
      background: var(--mito-mp-surface);
      transform: none !important;
      opacity: 1 !important;
      pointer-events: auto !important;
    }
  }

  /* Interactive Playlist Queue Sidebar / Drawer */
  .mito-mplayer-playlist {
    border-left: 1px solid var(--mito-mp-border);
    background: color-mix(in srgb, var(--mito-mp-surface) 92%, rgba(0, 0, 0, 0.12));
    display: flex;
    flex-direction: column;
    min-height: 0;
    max-height: 100%;
  }
  .mito-mplayer-playlist-head {
    padding: 1rem 1.1rem;
    border-bottom: 1px solid var(--mito-mp-border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.8rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .mito-mplayer-playlist-list {
    flex: 1 1 auto;
    overflow-y: auto;
    padding: 0.55rem;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }
  .mito-mplayer-track-btn {
    width: 100%;
    text-align: left;
    padding: 0.55rem 0.65rem;
    border-radius: 12px;
    border: 1px solid transparent;
    background: transparent;
    color: inherit;
    font-family: inherit;
    display: flex;
    align-items: center;
    gap: 0.65rem;
    cursor: pointer;
    transition: background-color 0.18s ease, border-color 0.18s ease;
  }
  .mito-mplayer-track-btn:hover {
    background: rgba(128, 128, 128, 0.1);
  }
  .mito-mplayer-track-btn.is-active {
    background: color-mix(in srgb, var(--mito-mp-ambient) 18%, transparent);
    border-color: color-mix(in srgb, var(--mito-mp-ambient) 48%, transparent);
  }
  .mito-mplayer-track-thumb {
    width: 38px;
    height: 38px;
    border-radius: 8px;
    object-fit: cover;
    flex-shrink: 0;
    background: rgba(128, 128, 128, 0.2);
  }
  .mito-mplayer-track-info {
    flex: 1;
    min-width: 0;
  }
  .mito-mplayer-track-name {
    font-size: 0.82rem;
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .mito-mplayer-track-sub {
    font-size: 0.71rem;
    opacity: 0.68;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .mito-mplayer-track-dur {
    font-size: 0.7rem;
    font-variant-numeric: tabular-nums;
    opacity: 0.65;
  }

  @media (max-width: 860px) {
    .mito-mplayer-body.has-playlist {
      grid-template-columns: 1fr;
    }
    .mito-mplayer-playlist {
      border-left: none;
      border-top: 1px solid var(--mito-mp-border);
      max-height: 240px;
    }
  }
`;

/* -------------------------------------------------------------------------- */
/* COMPOSITE CONTEXT & SUBCOMPONENTS                                          */
/* -------------------------------------------------------------------------- */

interface MediaPlayerContextValue {
  mode: MediaPlayerMode;
  design: MediaPlayerDesignVariant;
  darkMode: boolean;
  trueGlass: boolean;
  logo?: ReactNode;
  playlist: MediaPlaylistSchema;
  activeTrack: MediaTrackItem;
  activeTrackIndex: number;
  sourceInfo: ResolvedSourceInfo;
  resolvedEmbedUrl?: string;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  bufferedTime: number;
  volume: number;
  muted: boolean;
  playbackRate: number;
  isFullscreen: boolean;
  controlsVisible: boolean;
  controlsBehavior: MediaControlsVisibilityMode;
  transparentControls: boolean;
  ambientColor: string;
  activeSubtitleId: string | null;
  playlistOpen: boolean;
  setPlaylistOpen: React.Dispatch<React.SetStateAction<boolean>>;
  showInfoButton: boolean;
  showFullscreenButton: boolean;
  showPiPButton: boolean;
  showPlaylistDrawer: boolean;
  seekStepSeconds: number;
  mediaElementRef: React.MutableRefObject<HTMLMediaElement | null>;
  iframeRef: React.MutableRefObject<HTMLIFrameElement | null>;
  controlsRef: React.RefObject<MediaControlsHandle | null>;
  registerEmbedListeners: () => void;
  selectTrack: (idx: number, playNow?: boolean) => void;
  nextTrack: () => void;
  previousTrack: () => void;
  toggleFullscreen: () => Promise<void>;
  togglePictureInPicture: () => Promise<void>;
  cycleSubtitles: () => void;
  openInfoModal: () => void;
  setPlayerPlaying: (playing: boolean) => void;
  setPlayerTime: (sec: number) => void;
  setPlayerVolume: (vol: number, isMuted: boolean) => void;
  setPlayerRate: (rate: number) => void;
}

const MediaPlayerContext = createContext<MediaPlayerContextValue | undefined>(undefined);

/**
- @function useMediaPlayerContext
- @description Hook giving composite subcomponents (`Header`, `Viewport`, `AudioStage`, `ControlsOverlay`, `Playlist`) access to `MediaPlayer` state.
 */
export const useMediaPlayerContext = (): MediaPlayerContextValue => {
  const ctx = useContext(MediaPlayerContext);
  if (!ctx) {
    throw new Error(
      "[Mito UI - MediaPlayer] Subcomponents must be rendered inside <MediaPlayer> or <MediaPlayer.Root>."
    );
  }
  return ctx;
};

/**
- @component MediaPlayerHeader
- @description Composite top bar rendering optional brand logo, track/movie titles, subtitle `[CC]` switcher, playlist toggle, PiP, Fullscreen, and the `(i)` Vanguard Info Modal button.
 */
export const MediaPlayerHeader = forwardRef<HTMLDivElement, MediaPlayerSubComponentProps>(
  ({ asChild = false, className = "", children, ...props }, ref): JSX.Element => {
    const {
      mode,
      logo,
      activeTrack,
      playlist,
      sourceInfo,
      controlsVisible,
      controlsBehavior,
      isPlaying,
      activeSubtitleId,
      playlistOpen,
      setPlaylistOpen,
      showInfoButton,
      showFullscreenButton,
      showPiPButton,
      showPlaylistDrawer,
      isFullscreen,
      cycleSubtitles,
      togglePictureInPicture,
      toggleFullscreen,
      openInfoModal,
    } = useMediaPlayerContext();

    const Comp = asChild ? Slot : "div";
    const isAudio = mode === "audio";
    const hideTitleForExternalEmbed =
      !isAudio &&
      sourceInfo.isEmbed &&
      (sourceInfo.platform === "youtube" || sourceInfo.platform === "vimeo");
    const showHeaderTitle = (!isAudio && !hideTitleForExternalEmbed) || (isAudio && sourceInfo.isEmbed);
    const hideTopBar =
      !isAudio && controlsBehavior !== "static" && isPlaying && !controlsVisible;

    const subText = [
      activeTrack.artist || activeTrack.showName || activeTrack.movieName,
      activeTrack.seasonEpisode || activeTrack.album,
      activeTrack.streamSpecs?.resolution || activeTrack.streamSpecs?.codec,
    ]
      .filter(Boolean)
      .join(" • ");

    return (
      <Comp
        ref={ref}
        className={`mito-mplayer-topbar ${hideTopBar ? "is-hidden" : ""} ${
          hideTitleForExternalEmbed ? "is-embed-passthrough" : ""
        } ${className}`.trim()}
        {...props}
      >
        {children ? (
          children
        ) : (
          <>
            <div className="mito-mplayer-top-brand">
              {showHeaderTitle && logo && <span className="mito-mplayer-logo">{logo}</span>}
              {showHeaderTitle && (
                <div className="mito-mplayer-top-meta">
                  <h4 className="mito-mplayer-top-title">
                    {activeTrack.songTitle || activeTrack.title}
                  </h4>
                  {subText && <span className="mito-mplayer-top-sub">{subText}</span>}
                </div>
              )}
            </div>

            <div className="mito-mplayer-top-actions">
              {activeTrack.subtitles && activeTrack.subtitles.length > 0 && !sourceInfo.isEmbed && (
                <button
                  type="button"
                  className={`mito-mplayer-icon-pill ${activeSubtitleId ? "is-active" : ""}`}
                  onClick={cycleSubtitles}
                  title="Toggle Subtitles / Captions (CC)"
                  aria-label="Toggle Subtitles"
                >
                  CC
                </button>
              )}

              {showPlaylistDrawer && playlist.items.length > 1 && (
                <button
                  type="button"
                  className={`mito-mplayer-icon-pill ${playlistOpen ? "is-active" : ""}`}
                  onClick={() => setPlaylistOpen((p) => !p)}
                  title="Toggle Playlist Queue"
                  aria-label="Toggle Playlist Queue"
                >
                  ☰ {playlist.items.length}
                </button>
              )}

              {showPiPButton && !isAudio && !sourceInfo.isEmbed && (
                <button
                  type="button"
                  className="mito-mplayer-icon-pill"
                  onClick={() => void togglePictureInPicture()}
                  title="Picture-in-Picture"
                  aria-label="Toggle Picture-in-Picture"
                >
                  ⧉
                </button>
              )}

              {showInfoButton && (
                <button
                  type="button"
                  className="mito-mplayer-icon-pill"
                  onClick={openInfoModal}
                  title="Open Multimedia Info & Credits"
                  aria-label="Open Multimedia Info Modal"
                >
                  ⓘ Info
                </button>
              )}

              {showFullscreenButton && (
                <button
                  type="button"
                  className="mito-mplayer-icon-pill"
                  onClick={() => void toggleFullscreen()}
                  title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
                  aria-label={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
                >
                  {isFullscreen ? "⤡" : "⤢"}
                </button>
              )}
            </div>
          </>
        )}
      </Comp>
    );
  }
);
MediaPlayerHeader.displayName = "MediaPlayerHeader";

/**
- @component MediaPlayerViewport
- @description Composite video, HLS/DASH stream, and web-embed (YouTube, Vimeo, Spotify, SoundCloud) stage with `<track>` subtitle rendering.
 */
export const MediaPlayerViewport = forwardRef<HTMLDivElement, MediaPlayerSubComponentProps>(
  ({ asChild = false, className = "", onDoubleClick, ...props }, ref): JSX.Element => {
    const {
      activeTrack,
      sourceInfo,
      resolvedEmbedUrl,
      mediaElementRef,
      iframeRef,
      controlsRef,
      registerEmbedListeners,
      toggleFullscreen,
    } = useMediaPlayerContext();
    const Comp = asChild ? Slot : "div";

    // Only request CORS on <video> when subtitles load from an external cross-origin URL (not inline data:text/vtt)
    const needsCrossOriginForSubtitles = useMemo(() => {
      if (!activeTrack.subtitles?.length) return false;
      return activeTrack.subtitles.some((sub) => {
        if (!sub.src || sub.src.startsWith("data:") || sub.src.startsWith("/")) return false;
        try {
          if (typeof window === "undefined") return false;
          return new URL(sub.src, window.location.href).origin !== window.location.origin;
        } catch {
          return false;
        }
      });
    }, [activeTrack.subtitles]);

    return (
      <Comp
        ref={ref}
        className={`mito-mplayer-viewport ${className}`.trim()}
        onDoubleClick={(e: React.MouseEvent<HTMLDivElement>) => {
          void toggleFullscreen();
          onDoubleClick?.(e);
        }}
        {...props}
      >
        {sourceInfo.isEmbed && resolvedEmbedUrl ? (
          <iframe
            key={resolvedEmbedUrl}
            ref={(el) => {
              iframeRef.current = el;
            }}
            src={resolvedEmbedUrl}
            title={activeTrack.songTitle || activeTrack.title}
            className="mito-mplayer-embed-iframe"
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
            onLoad={registerEmbedListeners}
          />
        ) : (
          <video
            key={activeTrack.src}
            ref={(el) => {
              mediaElementRef.current = el;
            }}
            poster={activeTrack.backdropUrl || activeTrack.coverArt}
            preload="metadata"
            playsInline
            crossOrigin={needsCrossOriginForSubtitles ? "anonymous" : undefined}
            className="mito-mplayer-video-el"
            onClick={() => controlsRef.current?.togglePlay()}
          >
            <source src={activeTrack.src} type={sourceInfo.inferredMimeType} />
            {activeTrack.subtitles?.map((sub) => (
              <track
                key={sub.id}
                id={sub.id}
                kind="subtitles"
                src={sub.src}
                srcLang={sub.srclang}
                label={sub.label}
                default={sub.default}
              />
            ))}
          </video>
        )}
      </Comp>
    );
  }
);
MediaPlayerViewport.displayName = "MediaPlayerViewport";

/**
- @component MediaPlayerAudioStage
- @description Composite Apple/YouTube Music inspired Audio Stage with dynamic Chroma Checker ambient aura, cover artwork, optional logo, and hidden `<audio>` engine.
 */
export const MediaPlayerAudioStage = forwardRef<HTMLDivElement, MediaPlayerSubComponentProps>(
  ({ asChild = false, className = "", ...props }, ref): JSX.Element => {
    const { logo, activeTrack, sourceInfo, resolvedEmbedUrl, isPlaying, mediaElementRef, iframeRef } =
      useMediaPlayerContext();
    const Comp = asChild ? Slot : "div";

    if (sourceInfo.isEmbed && resolvedEmbedUrl) {
      return (
        <Comp ref={ref} className={`mito-mplayer-audio-stage ${className}`.trim()} {...props}>
          <div className="mito-mplayer-audio-ambient" aria-hidden="true" />
          <iframe
            key={resolvedEmbedUrl}
            ref={(el) => {
              iframeRef.current = el;
            }}
            src={resolvedEmbedUrl}
            title={activeTrack.songTitle || activeTrack.title}
            style={{ width: "100%", minHeight: "166px", border: "none", borderRadius: "16px" }}
            allow="autoplay; encrypted-media"
          />
        </Comp>
      );
    }

    const cover = activeTrack.coverArt || activeTrack.backdropUrl;

    return (
      <Comp ref={ref} className={`mito-mplayer-audio-stage ${className}`.trim()} {...props}>
        <div className="mito-mplayer-audio-ambient" aria-hidden="true" />
        <audio
          key={activeTrack.src}
          ref={(el) => {
            mediaElementRef.current = el;
          }}
          preload="metadata"
        >
          <source src={activeTrack.src} type={sourceInfo.inferredMimeType} />
        </audio>

        {cover && (
          <div className="mito-mplayer-cover-wrap">
            <img
              src={cover}
              alt={activeTrack.songTitle || activeTrack.title}
              className={`mito-mplayer-cover-img ${isPlaying ? "is-playing" : ""}`}
            />
          </div>
        )}

        <div className="mito-mplayer-audio-meta">
          {(activeTrack.album || activeTrack.streamSpecs?.codec) && (
            <span className="mito-mplayer-audio-album">
              {[activeTrack.album, activeTrack.streamSpecs?.codec].filter(Boolean).join(" • ")}
            </span>
          )}
          <div className="mito-mplayer-audio-title-row">
            {logo && <span className="mito-mplayer-logo">{logo}</span>}
            <h3 className="mito-mplayer-audio-title">
              {activeTrack.songTitle || activeTrack.title}
            </h3>
          </div>
          {activeTrack.artist && (
            <p className="mito-mplayer-audio-artist">{activeTrack.artist}</p>
          )}
        </div>
      </Comp>
    );
  }
);
MediaPlayerAudioStage.displayName = "MediaPlayerAudioStage";

/**
- @component MediaPlayerControlsOverlay
- @description Composite dock wrapping `<MediaControls />` with video-compatible translucent glass styling and `'static'` vs. `'hover-slide'` motion.
 */
export const MediaPlayerControlsOverlay = forwardRef<HTMLDivElement, MediaPlayerSubComponentProps>(
  ({ asChild = false, className = "", children, ...props }, ref): JSX.Element | null => {
    const {
      mode,
      design,
      darkMode,
      trueGlass,
      activeTrack,
      sourceInfo,
      isPlaying,
      duration,
      controlsVisible,
      controlsBehavior,
      transparentControls,
      ambientColor,
      seekStepSeconds,
      mediaElementRef,
      controlsRef,
      nextTrack,
      previousTrack,
      setPlayerPlaying,
      setPlayerTime,
      setPlayerVolume,
      setPlayerRate,
    } = useMediaPlayerContext();

    const isAudio = mode === "audio";
    const isOverlay = !isAudio && controlsBehavior !== "static";
    const slidDown = isOverlay && isPlaying && !controlsVisible;

    const isPureNeumorphicOverlay = isOverlay && design === "neumorphic" && !trueGlass;
    const useTranslucentOverlay = isOverlay && transparentControls && !isPureNeumorphicOverlay;
    const effectiveControlsDark = isPureNeumorphicOverlay
      ? darkMode
      : isOverlay
        ? true
        : darkMode;
    const effectiveControlsGlass = trueGlass || useTranslucentOverlay;

    const neuSurfaceLight = "#e4ebf5";
    const neuSurfaceDark = "#181c26";

    const Comp = asChild ? Slot : "div";

    return (
      <Comp
        ref={ref}
        className={`mito-mplayer-controls-dock ${isOverlay ? "is-overlay" : "is-static"} ${
          slidDown ? "is-slid-down" : ""
        } ${useTranslucentOverlay ? "is-transparent" : ""} ${
          isPureNeumorphicOverlay
            ? darkMode
              ? "is-neu-overlay-dark"
              : "is-neu-overlay-light"
            : ""
        } ${className}`.trim()}
        {...props}
      >
        {children ? (
          children
        ) : (
          <MediaControls
            key={`${activeTrack.id}-${activeTrack.src}-${sourceInfo.isEmbed ? "embed" : "native"}`}
            ref={controlsRef}
            mediaRef={sourceInfo.isEmbed ? undefined : mediaElementRef}
            layout={isAudio ? "stacked" : "inline"}
            design={design}
            trueGlass={effectiveControlsGlass}
            darkMode={effectiveControlsDark}
            backgroundColor={design === "neumorphic" ? neuSurfaceLight : undefined}
            darkBackgroundColor={
              design === "neumorphic"
                ? neuSurfaceDark
                : effectiveControlsDark
                  ? "#141824"
                  : undefined
            }
            accentColor={ambientColor}
            darkAccentColor={ambientColor}
            duration={duration}
            chapters={activeTrack.chapters}
            isLive={Boolean(activeTrack.isLive || mode === "stream")}
            seekStepSeconds={seekStepSeconds}
            showVolume
            showSpeed={!activeTrack.isLive && mode !== "stream"}
            onPlayPause={(playing) => setPlayerPlaying(playing)}
            onTimeChange={(t) => setPlayerTime(t)}
            onVolumeChange={(v, m) => setPlayerVolume(v, m)}
            onRateChange={(r) => setPlayerRate(r)}
            onPrevious={previousTrack}
            onNext={nextTrack}
          />
        )}
      </Comp>
    );
  }
);
MediaPlayerControlsOverlay.displayName = "MediaPlayerControlsOverlay";

/**
- @component MediaPlayerPlaylist
- @description Composite interactive playlist queue drawer rendering artwork thumbnails, artist/movie metadata, and durations for `mediaPlaylist`.
 */
export const MediaPlayerPlaylist = forwardRef<HTMLDivElement, MediaPlayerSubComponentProps>(
  ({ asChild = false, className = "", ...props }, ref): JSX.Element | null => {
    const { playlist, activeTrackIndex, selectTrack, playlistOpen } = useMediaPlayerContext();
    if (!playlistOpen || playlist.items.length === 0) return null;

    const Comp = asChild ? Slot : "div";

    return (
      <Comp
        ref={ref}
        role="complementary"
        aria-label={playlist.title || "Media Playlist"}
        className={`mito-mplayer-playlist ${className}`.trim()}
        {...props}
      >
        <div className="mito-mplayer-playlist-head">
          <span>{playlist.title || "Up Next"}</span>
          <span style={{ opacity: 0.65 }}>{playlist.items.length} items</span>
        </div>

        <div className="mito-mplayer-playlist-list" role="listbox">
          {playlist.items.map((item, idx) => {
            const active = idx === activeTrackIndex;
            const thumb = item.coverArt || item.backdropUrl;
            const durText =
              item.totalTime ||
              (item.durationSeconds ? formatMediaTime(item.durationSeconds) : "");

            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={active}
                className={`mito-mplayer-track-btn ${active ? "is-active" : ""}`}
                onClick={() => selectTrack(idx, true)}
              >
                {thumb && <img src={thumb} alt="" className="mito-mplayer-track-thumb" />}
                <div className="mito-mplayer-track-info">
                  <div className="mito-mplayer-track-name">{item.songTitle || item.title}</div>
                  {(item.artist || item.movieName || item.showName) && (
                    <div className="mito-mplayer-track-sub">
                      {item.artist || item.showName || item.movieName}
                    </div>
                  )}
                </div>
                {durText && <span className="mito-mplayer-track-dur">{durText}</span>}
              </button>
            );
          })}
        </div>
      </Comp>
    );
  }
);
MediaPlayerPlaylist.displayName = "MediaPlayerPlaylist";

/* -------------------------------------------------------------------------- */
/* MASTER MEDIAPLAYER ROOT ORCHESTRATOR                                       */
/* -------------------------------------------------------------------------- */

const MediaPlayerBase = forwardRef<MediaPlayerHandle, MediaPlayerProps>(
  (
    {
      mode = "video",
      mediaPlaylist,
      activeTrackIndex: controlledTrackIdx,
      defaultTrackIndex = 0,
      src = "",
      mimeType,
      logo,
      title,
      songTitle,
      artist,
      album,
      movieName,
      showName,
      seasonEpisode,
      coverArt,
      backdropUrl,
      year,
      contentRating,
      rating,
      synopsis,
      genres,
      cast,
      totalTime,
      durationSeconds,
      subtitles,
      chapters,
      streamSpecs,
      controlsBehavior,
      controlsHideDelayMs = 2800,
      transparentControls = true,
      showInfoButton = true,
      showFullscreenButton = true,
      showPiPButton = true,
      showPlaylistDrawer = true,
      enableChromaChecker = true,
      enableMediaSession = true,
      autoPlay = false,
      autoAdvancePlaylist = true,
      loop = false,
      shuffle = false,
      defaultVolume = 1,
      defaultMuted = false,
      seekStepSeconds = 10,
      width = "100%",
      height,
      borderRadius = "0px",
      headerNode,
      controlsNode,
      playlistNode,
      design,
      variant,
      trueGlass = false,
      dropShadow,
      fontFamily = '"Bodoni Moda Variable", "Inter", -apple-system, sans-serif',
      darkMode = true,
      darkModeColors,
      accentColor,
      darkAccentColor,
      backgroundColor,
      darkBackgroundColor,
      textColor,
      darkTextColor,
      elevation = 10,
      neuIntensity = 1,
      lightSource = "top-left",
      onPlay,
      onPause,
      onEnded,
      onTrackChange,
      onTimeUpdate,
      onVolumeChange,
      onRateChange,
      onFullscreenChange,
      onAmbientColorChange,
      onAttachStreamEngine,
      onError,
      asChild = false,
      className = "",
      style,
      onMouseEnter,
      onMouseMove,
      onMouseLeave,
      onFocusCapture,
      children,
      ...props
    },
    ref
  ): JSX.Element => {
    const resolvedDesign: MediaPlayerDesignVariant = design || variant || "material";
    const resolvedControlsBehavior: MediaControlsVisibilityMode =
      controlsBehavior ?? (mode === "audio" ? "static" : "hover-slide");

    const rootRef = useRef<HTMLDivElement | null>(null);
    const mediaElementRef = useRef<HTMLMediaElement | null>(null);
    const iframeRef = useRef<HTMLIFrameElement | null>(null);
    const controlsRef = useRef<MediaControlsHandle | null>(null);
    const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const embedHandshakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const syncingFromEmbedRef = useRef<boolean>(false);
    const isPlayingRef = useRef<boolean>(autoPlay);

    const singleFallbackTrack: MediaTrackItem = useMemo(
      () => ({
        id: "mito-single-track",
        src,
        mimeType,
        mediaType: mode === "audio" ? "audio" : mode === "stream" ? "stream" : "video",
        title: songTitle || title || movieName || showName || "Untitled Media",
        songTitle,
        artist,
        album,
        movieName,
        showName,
        seasonEpisode,
        coverArt,
        backdropUrl,
        year,
        contentRating,
        rating,
        synopsis,
        genres,
        cast,
        totalTime,
        durationSeconds,
        subtitles,
        chapters,
        streamSpecs,
        isLive: mode === "stream",
      }),
      [
        src,
        mimeType,
        mode,
        songTitle,
        title,
        movieName,
        showName,
        artist,
        album,
        seasonEpisode,
        coverArt,
        backdropUrl,
        year,
        contentRating,
        rating,
        synopsis,
        genres,
        cast,
        totalTime,
        durationSeconds,
        subtitles,
        chapters,
        streamSpecs,
      ]
    );

    const normalizedPlaylist = useMemo(
      () => createMediaPlaylist(mediaPlaylist, singleFallbackTrack),
      [mediaPlaylist, singleFallbackTrack]
    );

    const [internalIdx, setInternalIdx] = useState<number>(
      normalizedPlaylist.initialTrackIndex ?? defaultTrackIndex
    );
    const activeIdx = Math.min(
      Math.max(0, controlledTrackIdx !== undefined ? controlledTrackIdx : internalIdx),
      Math.max(0, normalizedPlaylist.items.length - 1)
    );

    const activeTrack: MediaTrackItem = normalizedPlaylist.items[activeIdx] || singleFallbackTrack;

    const effectiveTrack: MediaTrackItem = useMemo(
      () => ({
        ...activeTrack,
        title: songTitle ?? title ?? activeTrack.title,
        songTitle: songTitle ?? activeTrack.songTitle,
        artist: artist ?? activeTrack.artist,
        album: album ?? activeTrack.album,
        movieName: movieName ?? activeTrack.movieName,
        showName: showName ?? activeTrack.showName,
        coverArt: coverArt ?? activeTrack.coverArt,
        backdropUrl: backdropUrl ?? activeTrack.backdropUrl,
      }),
      [activeTrack, songTitle, title, artist, album, movieName, showName, coverArt, backdropUrl]
    );

    const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
    const [currentTime, setCurrentTime] = useState<number>(0);
    const [duration, setDuration] = useState<number>(effectiveTrack.durationSeconds || 0);
    const [bufferedTime, setBufferedTime] = useState<number>(0);
    const [volume, setVolume] = useState<number>(defaultVolume);
    const [muted, setMuted] = useState<boolean>(defaultMuted);
    const [playbackRate, setPlaybackRate] = useState<number>(1);
    const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
    const [infoModalOpen, setInfoModalOpen] = useState<boolean>(false);
    const [playlistOpen, setPlaylistOpen] = useState<boolean>(
      mode === "playlist" && normalizedPlaylist.items.length > 0
    );
    const [controlsVisible, setControlsVisible] = useState<boolean>(true);
    const [activeSubtitleId, setActiveSubtitleId] = useState<string | null>(
      effectiveTrack.subtitles?.find((s) => s.default)?.id || null
    );
    const [neuVars, setNeuVars] = useState<CSSProperties>({});

    useEffect(() => {
      isPlayingRef.current = isPlaying;
    }, [isPlaying]);

    const sourceInfo = useMemo(
      () =>
        detectMediaSourceInfo(effectiveTrack.src, {
          autoPlay,
          darkMode,
          explicitMime: effectiveTrack.mimeType,
        }),
      [effectiveTrack.src, effectiveTrack.mimeType, autoPlay, darkMode]
    );

    // Enable YouTube postMessage bridge (enablejsapi=1) so MediaControls can control playback, seek, volume, and speed
    const resolvedEmbedUrl = useMemo(() => {
      if (!sourceInfo.isEmbed || !sourceInfo.embedUrl) return sourceInfo.embedUrl;
      if (sourceInfo.platform === "youtube") {
        try {
          const u = new URL(sourceInfo.embedUrl);
          u.searchParams.set("enablejsapi", "1");
          u.searchParams.set("playsinline", "1");
          if (typeof window !== "undefined" && window.location.origin.startsWith("http")) {
            u.searchParams.set("origin", window.location.origin);
          }
          return u.toString();
        } catch {
          return sourceInfo.embedUrl;
        }
      }
      return sourceInfo.embedUrl;
    }, [sourceInfo.isEmbed, sourceInfo.embedUrl, sourceInfo.platform]);

    const postEmbedCommand = useCallback(
      (func: string, args: unknown[] | string = []) => {
        const win = iframeRef.current?.contentWindow;
        if (!win) return;
        if (sourceInfo.platform === "youtube") {
          win.postMessage(JSON.stringify({ event: "command", func, args }), "*");
        } else if (sourceInfo.platform === "vimeo") {
          win.postMessage(
            JSON.stringify(
              Array.isArray(args) && args.length > 0
                ? { method: func, value: args[0] }
                : { method: func }
            ),
            "*"
          );
        }
      },
      [sourceInfo.platform]
    );

    const registerEmbedListeners = useCallback(() => {
      if (embedHandshakeTimerRef.current) clearTimeout(embedHandshakeTimerRef.current);
      if (sourceInfo.platform !== "youtube") return;
      const sendHandshake = () => {
        const win = iframeRef.current?.contentWindow;
        if (!win) return;
        win.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*");
        win.postMessage(
          JSON.stringify({ event: "command", func: "addEventListener", args: ["onStateChange"] }),
          "*"
        );
      };
      sendHandshake();
      embedHandshakeTimerRef.current = setTimeout(sendHandshake, 500);
    }, [sourceInfo.platform]);

    const effectiveStageIsAudio =
      mode === "audio" ||
      (mode === "playlist" &&
        (effectiveTrack.mediaType === "audio" || sourceInfo.platform === "native-audio"));

    const globalContext = useGlobalUIContext();
    const explicitAccent = darkMode ? darkAccentColor || accentColor : accentColor;
    const baseFallbackAccent = darkMode
      ? explicitAccent || darkModeColors?.dark || globalContext.themeColors?.dark || "#6366f1"
      : explicitAccent || darkModeColors?.light || globalContext.themeColors?.light || "#4f46e5";

    const sampledCoverColor = useDominantColor(
      effectiveTrack.coverArt || effectiveTrack.backdropUrl,
      enableChromaChecker && !explicitAccent,
      baseFallbackAccent
    );

    const resolvedAmbient = explicitAccent || sampledCoverColor;

    useEffect(() => {
      onAmbientColorChange?.(resolvedAmbient, effectiveTrack);
    }, [resolvedAmbient, effectiveTrack, onAmbientColorChange]);

    const getSnapshot = useCallback(
      (overrides: Partial<MediaPlayerStateSnapshot> = {}): MediaPlayerStateSnapshot => ({
        activeTrack: effectiveTrack,
        activeTrackIndex: activeIdx,
        isPlaying: overrides.isPlaying ?? isPlaying,
        currentTime: overrides.currentTime ?? currentTime,
        duration: overrides.duration ?? duration,
        volume: overrides.volume ?? volume,
        muted: overrides.muted ?? muted,
        playbackRate: overrides.playbackRate ?? playbackRate,
        isFullscreen,
        activeSubtitleId,
        ambientColor: resolvedAmbient,
      }),
      [
        effectiveTrack,
        activeIdx,
        isPlaying,
        currentTime,
        duration,
        volume,
        muted,
        playbackRate,
        isFullscreen,
        activeSubtitleId,
        resolvedAmbient,
      ]
    );

    // Receive live time, duration, and play-state telemetry from YouTube IFrame API
    useEffect(() => {
      if (!sourceInfo.isEmbed || sourceInfo.platform !== "youtube" || typeof window === "undefined") {
        return;
      }
      const handleMessage = (event: MessageEvent) => {
        if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;
        if (typeof event.data !== "string") return;
        try {
          const parsed = JSON.parse(event.data);
          if (parsed?.event === "infoDelivery" && parsed.info) {
            if (typeof parsed.info.duration === "number" && parsed.info.duration > 0) {
              setDuration(parsed.info.duration);
            }
            if (typeof parsed.info.currentTime === "number") {
              const nextSec = parsed.info.currentTime;
              syncingFromEmbedRef.current = true;
              setCurrentTime(nextSec);
              controlsRef.current?.seek(nextSec);
              onTimeUpdate?.(nextSec, getSnapshot({ currentTime: nextSec }));
              queueMicrotask(() => {
                syncingFromEmbedRef.current = false;
              });
            }
            if (typeof parsed.info.playerState === "number") {
              const ytPlaying = parsed.info.playerState === 1;
              const ytStopped = parsed.info.playerState === 2 || parsed.info.playerState === 0;
              if (ytPlaying && !isPlayingRef.current) {
                syncingFromEmbedRef.current = true;
                setIsPlaying(true);
                controlsRef.current?.play();
                onPlay?.(getSnapshot({ isPlaying: true }));
                queueMicrotask(() => {
                  syncingFromEmbedRef.current = false;
                });
              } else if (ytStopped && isPlayingRef.current) {
                syncingFromEmbedRef.current = true;
                setIsPlaying(false);
                controlsRef.current?.pause();
                onPause?.(getSnapshot({ isPlaying: false }));
                queueMicrotask(() => {
                  syncingFromEmbedRef.current = false;
                });
              }
            }
          }
        } catch {
          // Ignore non-JSON postMessage payloads
        }
      };
      window.addEventListener("message", handleMessage);
      return () => window.removeEventListener("message", handleMessage);
    }, [sourceInfo.isEmbed, sourceInfo.platform, getSnapshot, onTimeUpdate, onPlay, onPause]);

    const selectTrack = useCallback(
      (idx: number, playNow = true) => {
        const total = normalizedPlaylist.items.length;
        if (total === 0) return;
        const bounded = Math.min(Math.max(0, idx), total - 1);
        if (controlledTrackIdx === undefined) setInternalIdx(bounded);
        setIsPlaying(playNow);
        onTrackChange?.(normalizedPlaylist.items[bounded], bounded);
      },
      [normalizedPlaylist.items, controlledTrackIdx, onTrackChange]
    );

    useEffect(() => {
      setCurrentTime(0);
      setDuration(effectiveTrack.durationSeconds || 0);
      setActiveSubtitleId(effectiveTrack.subtitles?.find((s) => s.default)?.id || null);

      const el = mediaElementRef.current;
      if (!el) return;
      el.volume = volume;
      el.muted = muted;

      let cleanupEngine: void | (() => void);
      if (
        onAttachStreamEngine &&
        (sourceInfo.platform === "hls" || sourceInfo.platform === "dash")
      ) {
        cleanupEngine = onAttachStreamEngine(el, effectiveTrack.src, sourceInfo.platform);
      }

      if (isPlaying || autoPlay) {
        el.play().catch(() => setIsPlaying(false));
      }

      const handleMeta = () => {
        if (Number.isFinite(el.duration) && el.duration > 0) setDuration(el.duration);
      };
      const handleEnded = () => {
        if (normalizedPlaylist.items.length > 1 && autoAdvancePlaylist) {
          const next = shuffle
            ? Math.floor(Math.random() * normalizedPlaylist.items.length)
            : activeIdx + 1;
          if (next < normalizedPlaylist.items.length) {
            selectTrack(next, true);
            return;
          } else if (loop) {
            selectTrack(0, true);
            return;
          }
        } else if (loop) {
          el.currentTime = 0;
          void el.play();
          return;
        }
        setIsPlaying(false);
        onEnded?.(getSnapshot({ isPlaying: false }));
      };
      const handleErr = () => {
        onError?.("Failed to load or decode media resource.", effectiveTrack);
      };

      el.addEventListener("loadedmetadata", handleMeta);
      el.addEventListener("ended", handleEnded);
      el.addEventListener("error", handleErr);
      return () => {
        el.removeEventListener("loadedmetadata", handleMeta);
        el.removeEventListener("ended", handleEnded);
        el.removeEventListener("error", handleErr);
        if (typeof cleanupEngine === "function") cleanupEngine();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [effectiveTrack.id, effectiveTrack.src]);

    useEffect(() => {
      const el = mediaElementRef.current as HTMLVideoElement | null;
      if (!el || !el.textTracks) return;
      const tracks = el.textTracks;
      for (let i = 0; i < tracks.length; i++) {
        const subMeta = effectiveTrack.subtitles?.[i];
        tracks[i].mode = subMeta && subMeta.id === activeSubtitleId ? "showing" : "disabled";
      }
    }, [activeSubtitleId, effectiveTrack.subtitles]);

    useEffect(() => {
      if (typeof document === "undefined") return;
      const onFs = () => {
        const active = Boolean(document.fullscreenElement);
        setIsFullscreen(active);
        onFullscreenChange?.(active);
      };
      document.addEventListener("fullscreenchange", onFs);
      return () => document.removeEventListener("fullscreenchange", onFs);
    }, [onFullscreenChange]);

    const bumpControlsVisibility = useCallback(() => {
      setControlsVisible(true);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      if (resolvedControlsBehavior === "auto-hide" && isPlaying) {
        hideTimerRef.current = setTimeout(() => setControlsVisible(false), controlsHideDelayMs);
      }
    }, [resolvedControlsBehavior, isPlaying, controlsHideDelayMs]);

    useEffect(() => () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      if (embedHandshakeTimerRef.current) clearTimeout(embedHandshakeTimerRef.current);
    }, []);

    const nextTrack = useCallback(() => {
      const total = normalizedPlaylist.items.length;
      if (total <= 1) return;
      const next = shuffle
        ? Math.floor(Math.random() * total)
        : loop
          ? (activeIdx + 1) % total
          : Math.min(total - 1, activeIdx + 1);
      selectTrack(next, true);
    }, [normalizedPlaylist.items.length, shuffle, loop, activeIdx, selectTrack]);

    const previousTrack = useCallback(() => {
      if (currentTime > 3 || normalizedPlaylist.items.length <= 1) {
        controlsRef.current?.seek(0);
        return;
      }
      const prev = loop
        ? (activeIdx - 1 + normalizedPlaylist.items.length) % normalizedPlaylist.items.length
        : Math.max(0, activeIdx - 1);
      selectTrack(prev, true);
    }, [currentTime, normalizedPlaylist.items.length, loop, activeIdx, selectTrack]);

    const toggleFullscreen = useCallback(async () => {
      if (!rootRef.current || typeof document === "undefined") return;
      try {
        if (!document.fullscreenElement) {
          await rootRef.current.requestFullscreen();
        } else {
          await document.exitFullscreen();
        }
      } catch {
        // Ignore restricted sandbox iframe fullscreen rejections
      }
    }, []);

    const togglePictureInPicture = useCallback(async () => {
      const vid = mediaElementRef.current as HTMLVideoElement | null;
      if (!vid || typeof document === "undefined") return;
      try {
        if (document.pictureInPictureElement) {
          await document.exitPictureInPicture();
        } else if (typeof vid.requestPictureInPicture === "function") {
          await vid.requestPictureInPicture();
        }
      } catch {
        // Ignore unsupported PiP environments
      }
    }, []);

    const cycleSubtitles = useCallback(() => {
      const subs = effectiveTrack.subtitles;
      if (!subs || subs.length === 0) return;
      if (!activeSubtitleId) {
        setActiveSubtitleId(subs[0].id);
      } else {
        const idx = subs.findIndex((s) => s.id === activeSubtitleId);
        setActiveSubtitleId(idx + 1 < subs.length ? subs[idx + 1].id : null);
      }
    }, [effectiveTrack.subtitles, activeSubtitleId]);

    useMediaSessionSync({
      enabled: enableMediaSession,
      track: effectiveTrack,
      isPlaying,
      currentTime,
      duration,
      playbackRate,
      onPlay: () => controlsRef.current?.play(),
      onPause: () => controlsRef.current?.pause(),
      onStop: () => controlsRef.current?.stop(),
      onPrevious: previousTrack,
      onNext: nextTrack,
      onSeekBackward: () => controlsRef.current?.rewind(),
      onSeekForward: () => controlsRef.current?.fastForward(),
      onSeekTo: (t) => controlsRef.current?.seek(t),
    });

    useImperativeHandle(
      ref,
      () => ({
        play: () => controlsRef.current?.play(),
        pause: () => controlsRef.current?.pause(),
        togglePlay: () => controlsRef.current?.togglePlay(),
        stop: () => controlsRef.current?.stop(),
        seek: (sec) => controlsRef.current?.seek(sec),
        nextTrack,
        previousTrack,
        selectTrack,
        toggleFullscreen,
        togglePictureInPicture,
        openInfoModal: () => setInfoModalOpen(true),
        closeInfoModal: () => setInfoModalOpen(false),
        setSubtitleTrack: (id) => setActiveSubtitleId(id),
        getActiveTrack: () => effectiveTrack,
        getPlayerState: () => getSnapshot(),
        getMediaElement: () => mediaElementRef.current,
      }),
      [
        nextTrack,
        previousTrack,
        selectTrack,
        toggleFullscreen,
        togglePictureInPicture,
        effectiveTrack,
        getSnapshot,
      ]
    );

    const is3D = resolvedDesign === "neumorphic" || resolvedDesign === "skeuomorphic";
    const resolvedSurface = darkMode
      ? darkBackgroundColor || backgroundColor || (is3D ? "#171a22" : "#0b0d13")
      : backgroundColor || (is3D ? "#e4ebf5" : "#ffffff");
    const resolvedText = darkMode
      ? darkTextColor || textColor || "#f8fafc"
      : textColor || "#0f172a";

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
        "--mito-mp-env-bg": envBg,
        "--mito-mp-shadow-dark": adjustColor(envBg, -22 * neuIntensity),
        "--mito-mp-shadow-light": adjustColor(envBg, 22 * neuIntensity),
        "--mito-mp-x": `${x}px`,
        "--mito-mp-y": `${y}px`,
        "--mito-mp-blur": `${elevation * 2}px`,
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

    const cssVars = {
      "--mito-mp-w": typeof width === "number" ? `${width}px` : width,
      ...(height !== undefined
        ? { "--mito-mp-h": typeof height === "number" ? `${height}px` : height }
        : {}),
      "--mito-mp-radius": typeof borderRadius === "number" ? `${borderRadius}px` : borderRadius,
      "--mito-mp-font": fontFamily,
      "--mito-mp-surface": resolvedSurface,
      "--mito-mp-text": resolvedText,
      "--mito-mp-ambient": resolvedAmbient,
      "--mito-mp-border": darkMode ? "rgba(255, 255, 255, 0.12)" : "rgba(15, 23, 42, 0.12)",
      "--mito-mp-glass-bg": darkMode ? "rgba(12, 15, 22, 0.65)" : "rgba(255, 255, 255, 0.68)",
      "--mito-mp-glass-border": darkMode
        ? "rgba(255, 255, 255, 0.16)"
        : "rgba(255, 255, 255, 0.6)",
      ...(dropShadow ? { "--mito-mp-custom-shadow": dropShadow } : {}),
      ...neuVars,
    } as CSSProperties;

    const contextValue: MediaPlayerContextValue = {
      mode: effectiveStageIsAudio ? "audio" : mode,
      design: resolvedDesign,
      darkMode,
      trueGlass,
      logo,
      playlist: normalizedPlaylist,
      activeTrack: effectiveTrack,
      activeTrackIndex: activeIdx,
      sourceInfo,
      resolvedEmbedUrl,
      isPlaying,
      currentTime,
      duration,
      bufferedTime,
      volume,
      muted,
      playbackRate,
      isFullscreen,
      controlsVisible,
      controlsBehavior: resolvedControlsBehavior,
      transparentControls,
      ambientColor: resolvedAmbient,
      activeSubtitleId,
      playlistOpen,
      setPlaylistOpen,
      showInfoButton,
      showFullscreenButton,
      showPiPButton,
      showPlaylistDrawer,
      seekStepSeconds,
      mediaElementRef,
      iframeRef,
      controlsRef,
      registerEmbedListeners,
      selectTrack,
      nextTrack,
      previousTrack,
      toggleFullscreen,
      togglePictureInPicture,
      cycleSubtitles,
      openInfoModal: () => setInfoModalOpen(true),
      setPlayerPlaying: (playing) => {
        setIsPlaying(playing);
        if (sourceInfo.isEmbed && !syncingFromEmbedRef.current) {
          if (sourceInfo.platform === "youtube") {
            postEmbedCommand(playing ? "playVideo" : "pauseVideo", []);
          } else if (sourceInfo.platform === "vimeo") {
            postEmbedCommand(playing ? "play" : "pause", []);
          }
        }
        if (playing) onPlay?.(getSnapshot({ isPlaying: true }));
        else onPause?.(getSnapshot({ isPlaying: false }));
      },
      setPlayerTime: (sec) => {
        setCurrentTime(sec);
        if (sourceInfo.isEmbed && !syncingFromEmbedRef.current) {
          if (sourceInfo.platform === "youtube") {
            postEmbedCommand("seekTo", [sec, true]);
          } else if (sourceInfo.platform === "vimeo") {
            postEmbedCommand("setCurrentTime", [sec]);
          }
        }
        const el = mediaElementRef.current;
        if (el?.buffered && el.buffered.length > 0) {
          setBufferedTime(el.buffered.end(el.buffered.length - 1));
        }
        onTimeUpdate?.(sec, getSnapshot({ currentTime: sec }));
      },
      setPlayerVolume: (vol, isMuted) => {
        setVolume(vol);
        setMuted(isMuted);
        if (sourceInfo.isEmbed && !syncingFromEmbedRef.current) {
          if (sourceInfo.platform === "youtube") {
            postEmbedCommand(isMuted ? "mute" : "unMute", []);
            postEmbedCommand("setVolume", [Math.round(vol * 100)]);
          } else if (sourceInfo.platform === "vimeo") {
            postEmbedCommand("setVolume", [isMuted ? 0 : vol]);
          }
        }
        onVolumeChange?.(vol, isMuted);
      },
      setPlayerRate: (rate) => {
        setPlaybackRate(rate);
        if (sourceInfo.isEmbed && !syncingFromEmbedRef.current) {
          if (sourceInfo.platform === "youtube") {
            postEmbedCommand("setPlaybackRate", [rate]);
          } else if (sourceInfo.platform === "vimeo") {
            postEmbedCommand("setPlaybackRate", [rate]);
          }
        }
        onRateChange?.(rate);
      },
    };

    const Comp = asChild ? Slot : "div";

    return (
      <MediaPlayerContext.Provider value={contextValue}>
        <Comp
          ref={rootRef}
          role="region"
          aria-label={props["aria-label"] || `${effectiveTrack.title} Media Player`}
          className={`mito-mplayer-scope mito-mplayer-root mito-mplayer-mode-${
            effectiveStageIsAudio ? "audio" : mode
          } mito-mplayer-design-${resolvedDesign} ${darkMode ? "mito-mplayer-dark" : ""} ${
            trueGlass ? "mito-mplayer-glass" : ""
          } ${className}`.trim()}
          style={{ ...cssVars, ...style }}
          onMouseEnter={(e: React.MouseEvent<HTMLDivElement>) => {
            bumpControlsVisibility();
            onMouseEnter?.(e);
          }}
          onMouseMove={(e: React.MouseEvent<HTMLDivElement>) => {
            bumpControlsVisibility();
            onMouseMove?.(e);
          }}
          onMouseLeave={(e: React.MouseEvent<HTMLDivElement>) => {
            if (resolvedControlsBehavior !== "static" && isPlaying) {
              setControlsVisible(false);
            }
            onMouseLeave?.(e);
          }}
          onFocusCapture={(e: React.FocusEvent<HTMLDivElement>) => {
            setControlsVisible(true);
            onFocusCapture?.(e);
          }}
          {...props}
        >
          <style dangerouslySetInnerHTML={{ __html: MEDIA_PLAYER_STYLES }} />
          {trueGlass && <div className="mito-mplayer-noise" aria-hidden="true" />}

          {children ? (
            children
          ) : (
            <div
              className={`mito-mplayer-body ${
                playlistOpen && showPlaylistDrawer && normalizedPlaylist.items.length > 0
                  ? "has-playlist"
                  : ""
              }`}
            >
              <div className="mito-mplayer-stage-col">
                {headerNode !== undefined ? headerNode : <MediaPlayerHeader />}
                {effectiveStageIsAudio ? <MediaPlayerAudioStage /> : <MediaPlayerViewport />}
                {controlsNode !== undefined ? controlsNode : <MediaPlayerControlsOverlay />}
              </div>

              {playlistNode !== undefined ? playlistNode : <MediaPlayerPlaylist />}
            </div>
          )}

          <MediaPlayerInfoModal
            isOpen={infoModalOpen}
            onClose={() => setInfoModalOpen(false)}
            track={effectiveTrack}
            ambientColor={resolvedAmbient}
            darkMode={darkMode}
            fontFamily={fontFamily}
            isPlaying={isPlaying}
            portalContainer={isFullscreen ? rootRef.current : undefined}
            onPlayAction={() => controlsRef.current?.togglePlay()}
            onSelectChapter={(sec) => controlsRef.current?.seek(sec)}
          />
        </Comp>
      </MediaPlayerContext.Provider>
    );
  }
);
MediaPlayerBase.displayName = "MediaPlayer";

/**
- @component MediaPlayerRoot
- @description Explicit compound-component root alias for `MediaPlayer` when composing custom player layouts.
 */
export const MediaPlayerRoot = MediaPlayerBase;

/**
- @component MediaPlayer
- @description Enterprise-grade Audio, Video, Live Stream, and Playlist Multimedia Player with dynamic Chroma Checker
- ambient lighting, Web Media Session API integration, Vanguard Fullscreen Metadata Modal, and multi-variant 3D / `trueGlass` surfaces.
 */
export const MediaPlayer = Object.assign(MediaPlayerBase, {
  Root: MediaPlayerRoot,
  Header: MediaPlayerHeader,
  Viewport: MediaPlayerViewport,
  AudioStage: MediaPlayerAudioStage,
  ControlsOverlay: MediaPlayerControlsOverlay,
  Playlist: MediaPlayerPlaylist,
  InfoModal: MediaPlayerInfoModal,
});

export default MediaPlayer;