import React, { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import {
  MediaControls,
  MediaButtonGroup,
  MediaControlButton,
  MediaBackButton,
  MediaRewindButton,
  MediaPlayPauseButton,
  MediaStopButton,
  MediaForwardButton,
  MediaSkipButton,
  MediaProgressSection,
  MediaProgressTrack,
  MediaCurrentTime,
  MediaTotalTime,
  MediaVolumeControl,
  MediaSpeedButton,
  MediaTrackInfo,
  formatMediaTime,
  type MediaControlsProps,
  type MediaControlsHandle,
  type MediaChapter,
  type MediaNowPlayingMeta,
} from './MediaControls';
import { Button } from '../Buttons/Button';
import '../../styles/fonts.scss';

// ---------------------------------------------------------------------------
// CURATED ARTWORK, CHAPTER TIMELINES & PLATFORM PRESETS
// ---------------------------------------------------------------------------
const makeAlbumSvg = (title: string, c1: string, c2: string): string => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="240" height="240" rx="28" fill="url(#g)"/>
    <circle cx="120" cy="120" r="68" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="2"/>
    <circle cx="120" cy="120" r="18" fill="rgba(255,255,255,0.85)"/>
    <text x="120" y="216" fill="rgba(255,255,255,0.88)" font-family="system-ui, sans-serif" font-size="15" font-weight="700" text-anchor="middle" letter-spacing="2">${title}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const SOLARIS_CHAPTERS: MediaChapter[] = [
  { id: 'c1', title: 'I. Prelude', startTimeSeconds: 0 },
  { id: 'c2', title: 'II. Perihelion', startTimeSeconds: 615 },
  { id: 'c3', title: 'III. Apogee', startTimeSeconds: 1420 },
];

const PLEX_CINEMA_CHAPTERS: MediaChapter[] = [
  { id: 'p1', title: 'Cold Open: Montenegro', startTimeSeconds: 0 },
  { id: 'p2', title: 'High-Stakes Hold’em', startTimeSeconds: 540 },
  { id: 'p3', title: 'Venice Finale', startTimeSeconds: 1380 },
];

type NowPlayingPresetKey = 'jellyfinFlac' | 'plexCinema4k' | 'aiPodcast' | 'liveTelemetry' | 'none';
const NOW_PLAYING_PRESETS: Record<NowPlayingPresetKey, MediaNowPlayingMeta | undefined> = {
  jellyfinFlac: {
    title: 'Solaris Acoustic Suite',
    subtitle: 'Vanguard Chamber Ensemble',
    artworkUrl: makeAlbumSvg('SOLARIS', '#4f46e5', '#9333ea'),
    streamLabel: 'FLAC 24-bit • Direct Play',
  },
  plexCinema4k: {
    title: 'Casino Royale (2006)',
    subtitle: 'Martin Campbell • Plex Media Server',
    artworkUrl: makeAlbumSvg('007 • 4K', '#0f172a', '#b45309'),
    streamLabel: '4K DoVi • TrueHD Atmos',
  },
  aiPodcast: {
    title: 'Systems Architecture Weekly #142',
    subtitle: 'Zero-Trust Inference & Vector Engines',
    artworkUrl: makeAlbumSvg('PODCAST', '#ea580c', '#9a3412'),
    streamLabel: 'OPUS 128kbps',
  },
  liveTelemetry: {
    title: 'UAV Orbital Downlink — Feed Alpha',
    subtitle: 'WebRTC Low-Latency Telemetry Relay',
    artworkUrl: makeAlbumSvg('DOWNLINK', '#0284c7', '#0f172a'),
    streamLabel: 'HEVC • 60 FPS',
  },
  none: undefined,
};

type ChaptersPresetKey = 'solarisSuite' | 'plexMovie' | 'none';
const CHAPTERS_PRESETS: Record<ChaptersPresetKey, MediaChapter[] | undefined> = {
  solarisSuite: SOLARIS_CHAPTERS,
  plexMovie: PLEX_CINEMA_CHAPTERS,
  none: undefined,
};

// ---------------------------------------------------------------------------
// SHARED TELEMETRY BAR (DECOUPLED ACTION SLOT)
// ---------------------------------------------------------------------------
const ControlsTelemetryBar: React.FC<{
  status: string;
  darkMode?: boolean;
  actions?: React.ReactNode;
}> = ({ status, darkMode = false, actions }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '12px',
      padding: '10px 18px',
      marginBottom: '20px',
      borderRadius: '12px',
      fontSize: '0.78rem',
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      backgroundColor: darkMode ? '#090d16' : '#f1f5f9',
      color: darkMode ? '#cbd5e1' : '#334155',
      border: darkMode ? '1px solid rgba(255,255,255,0.12)' : '1px solid #cbd5e1',
    }}
  >
    <div style={{ minWidth: 0, flex: '1 1 300px' }}>
      <strong style={{ color: darkMode ? '#38bdf8' : '#6d5dfc' }}>[Transport Telemetry]:</strong>{' '}
      {status}
    </div>
    {actions && <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>{actions}</div>}
  </div>
);

// ---------------------------------------------------------------------------
// STORYBOOK META (100% PROP COVERAGE — ZERO UNION DEFAULTS OR MISSING SUMMARIES)
// ---------------------------------------------------------------------------
export interface MediaControlsStoryProps extends MediaControlsProps {
  nowPlayingPreset?: NowPlayingPresetKey;
  chaptersPreset?: ChaptersPresetKey;
  brandLightColor?: string;
  brandDarkColor?: string;
}

const meta: Meta<MediaControlsStoryProps> = {
  title: 'Multimedia/MediaControls',
  component: MediaControls as React.ComponentType<any>,
  subcomponents: {
    MediaButtonGroup: MediaButtonGroup as React.ComponentType<any>,
    MediaControlButton: MediaControlButton as React.ComponentType<any>,
    MediaBackButton: MediaBackButton as React.ComponentType<any>,
    MediaRewindButton: MediaRewindButton as React.ComponentType<any>,
    MediaPlayPauseButton: MediaPlayPauseButton as React.ComponentType<any>,
    MediaStopButton: MediaStopButton as React.ComponentType<any>,
    MediaForwardButton: MediaForwardButton as React.ComponentType<any>,
    MediaSkipButton: MediaSkipButton as React.ComponentType<any>,
    MediaProgressSection: MediaProgressSection as React.ComponentType<any>,
    MediaProgressTrack: MediaProgressTrack as React.ComponentType<any>,
    MediaCurrentTime: MediaCurrentTime as React.ComponentType<any>,
    MediaTotalTime: MediaTotalTime as React.ComponentType<any>,
    MediaVolumeControl: MediaVolumeControl as React.ComponentType<any>,
    MediaSpeedButton: MediaSpeedButton as React.ComponentType<any>,
    MediaTrackInfo: MediaTrackInfo as React.ComponentType<any>,
  },
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      story: { inline: true },
      description: {
        component:
          'Enterprise-grade Audio, Video & Home Media Server Transport Controller featuring **4 architectural variants** (`material`, `outline`, `neumorphic` with dual concentric pulsing Play/Pause waves, and `skeuomorphic`), **Apotheosis `trueGlass`**, **3 structural layouts** (`stacked`, `inline`, `minimal`), counterweight single-axis medallion alignment, variant-styled volume sliders, native `<audio>`/`<video>` two-way `mediaRef` synchronization, scrubbable chapter timelines, and standalone-ready transport primitives.',
      },
    },
  },
  argTypes: {
    // 1. DESIGN ARCHITECTURE, LAYOUT & SCALE
    design: {
      control: 'select',
      options: ['material', 'outline', 'neumorphic', 'skeuomorphic'],
      description: 'Enterprise architectural design variant governing surface depth, borders, and tactile lighting.',
      table: {
        category: 'Design, Layout & Scale',
        defaultValue: { summary: "'material'" },
        type: { summary: "'material' | 'outline' | 'neumorphic' | 'skeuomorphic'" },
      },
    },
    variant: {
      control: 'select',
      options: ['material', 'outline', 'neumorphic', 'skeuomorphic'],
      description: 'Backwards-compatible alias for `design`. When `design` is provided, `design` takes precedence.',
      table: {
        category: 'Design, Layout & Scale',
        defaultValue: { summary: "'material'" },
        type: { summary: "'material' | 'outline' | 'neumorphic' | 'skeuomorphic'" },
      },
    },
    layout: {
      control: 'inline-radio',
      options: ['stacked', 'inline', 'minimal'],
      description:
        "Structural arrangement (`'stacked'` two-tier deck, `'inline'` single-row video overlay bar, or `'minimal'` compact strip).",
      table: {
        category: 'Design, Layout & Scale',
        defaultValue: { summary: "'stacked'" },
        type: { summary: "'stacked' | 'inline' | 'minimal'" },
      },
    },
    size: {
      control: 'inline-radio',
      options: ['sm', 'md', 'lg'],
      description: 'Proportional scale preset controlling transport button diameters, icon dimensions, and typography.',
      table: {
        category: 'Design, Layout & Scale',
        defaultValue: { summary: "'md'" },
        type: { summary: "'sm' | 'md' | 'lg'" },
      },
    },
    trueGlass: {
      control: 'boolean',
      description: 'Toggles Apotheosis frosted glassmorphism (`backdrop-filter: blur(24px) saturate(1.75)` + noise grain).',
      table: {
        category: 'Design, Layout & Scale',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    pulseBehavior: {
      control: 'inline-radio',
      options: ['playing', 'always', 'never'],
      description:
        "Controls when the dual concentric neumorphic wave rings radiate behind Play/Pause on `design='neumorphic'`.",
      table: {
        category: 'Design, Layout & Scale',
        defaultValue: { summary: "'playing'" },
        type: { summary: "'playing' | 'always' | 'never'" },
      },
    },
    width: {
      control: 'text',
      description: "Explicit CSS width override applied to the `MediaControls` container (e.g., `'640px'`, `'100%'`).",
      table: {
        category: 'Design, Layout & Scale',
        defaultValue: { summary: "'100%'" },
        type: { summary: 'string | number' },
      },
    },
    dropShadow: {
      control: 'text',
      description: 'Explicit CSS `box-shadow` override applied to the host container.',
      table: {
        category: 'Design, Layout & Scale',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },

    // 2. PLAYBACK STATE, TIMELINE & MEDIA BINDING
    mediaRef: {
      control: false,
      description:
        'Ref to a native `<audio>` or `<video>` DOM element for automatic two-way playback, seek, buffer, rate, and volume sync.',
      table: {
        category: 'Playback & Timeline State',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'React.RefObject<HTMLMediaElement | null>' },
      },
    },
    isPlaying: {
      control: false,
      description: 'Controlled boolean indicating whether playback is active. Omit to use uncontrolled `defaultPlaying`.',
      table: {
        category: 'Playback & Timeline State',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'boolean' },
      },
    },
    defaultPlaying: {
      control: 'boolean',
      description: 'Initial playing state when operating in uncontrolled mode.',
      table: {
        category: 'Playback & Timeline State',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    currentTime: {
      control: false,
      description: 'Controlled playback position in seconds. Omit to allow interactive scrubbing via `defaultCurrentTime`.',
      table: {
        category: 'Playback & Timeline State',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'number' },
      },
    },
    defaultCurrentTime: {
      control: { type: 'range', min: 0, max: 2080, step: 15 },
      description: 'Initial playback position in seconds when operating in uncontrolled mode.',
      table: {
        category: 'Playback & Timeline State',
        defaultValue: { summary: '0' },
        type: { summary: 'number' },
      },
    },
    duration: {
      control: { type: 'number', min: 30, max: 14400, step: 30 },
      description: 'Total media duration in seconds.',
      table: {
        category: 'Playback & Timeline State',
        defaultValue: { summary: '2080' },
        type: { summary: 'number' },
      },
    },
    bufferedTime: {
      control: { type: 'range', min: 0, max: 2080, step: 30 },
      description: 'Buffered media horizon in seconds rendered softly behind the active progress bar.',
      table: {
        category: 'Playback & Timeline State',
        defaultValue: { summary: '0' },
        type: { summary: 'number' },
      },
    },
    seekStepSeconds: {
      control: { type: 'number', min: 1, max: 60, step: 1 },
      description: 'Seek delta in seconds applied when clicking Rewind or Forward.',
      table: {
        category: 'Playback & Timeline State',
        defaultValue: { summary: '10' },
        type: { summary: 'number' },
      },
    },
    longSeekStepSeconds: {
      control: { type: 'number', min: 5, max: 300, step: 5 },
      description: 'Large seek delta in seconds applied when long-pressing Rewind or Forward.',
      table: {
        category: 'Playback & Timeline State',
        defaultValue: { summary: '30' },
        type: { summary: 'number' },
      },
    },
    autoAdvance: {
      control: 'boolean',
      description: 'Automatically advances `currentTime` in real time while `isPlaying` is `true`.',
      table: {
        category: 'Playback & Timeline State',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    loop: {
      control: 'boolean',
      description: 'Restarts playback from `0:00` automatically when `currentTime` reaches `duration`.',
      table: {
        category: 'Playback & Timeline State',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    isLive: {
      control: 'boolean',
      description: 'Enables Live-broadcast mode (locks scrubbing and displays `LIVE` / `STREAM` badges).',
      table: {
        category: 'Playback & Timeline State',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    forceHours: {
      control: 'boolean',
      description: 'Forces `H:MM:SS` timestamp formatting even for media shorter than 60 minutes.',
      table: {
        category: 'Playback & Timeline State',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },

    // 3. AUDIO, PLAYBACK RATE & METADATA PRESETS
    volume: {
      control: false,
      description: 'Controlled audio volume (`0` to `1`). Omit to use `defaultVolume`.',
      table: {
        category: 'Audio, Speed & Metadata',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'number' },
      },
    },
    defaultVolume: {
      control: { type: 'range', min: 0, max: 1, step: 0.05 },
      description: 'Initial audio volume (`0` to `1`) in uncontrolled mode.',
      table: {
        category: 'Audio, Speed & Metadata',
        defaultValue: { summary: '1' },
        type: { summary: 'number' },
      },
    },
    muted: {
      control: false,
      description: 'Controlled audio mute state. Omit to use `defaultMuted`.',
      table: {
        category: 'Audio, Speed & Metadata',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'boolean' },
      },
    },
    defaultMuted: {
      control: 'boolean',
      description: 'Initial audio mute state in uncontrolled mode.',
      table: {
        category: 'Audio, Speed & Metadata',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    playbackRate: {
      control: false,
      description: 'Controlled playback speed multiplier (e.g., `1`, `1.25`, `1.5`, `2`).',
      table: {
        category: 'Audio, Speed & Metadata',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'number' },
      },
    },
    playbackRates: {
      control: false,
      description: 'Available playback speed steps cycled by `MediaSpeedButton`.',
      table: {
        category: 'Audio, Speed & Metadata',
        defaultValue: { summary: '[0.75, 1, 1.25, 1.5, 2]' },
        type: { summary: 'number[]' },
      },
    },
    nowPlaying: {
      control: false,
      description: 'Track/episode metadata header (`title`, `subtitle`, `artworkUrl`, `streamLabel`). Use **`nowPlaying (preset)`** below.',
      table: {
        category: 'Audio, Speed & Metadata',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'MediaNowPlayingMeta' },
      },
    },
    nowPlayingPreset: {
      name: 'nowPlaying (preset)',
      control: 'select',
      options: ['jellyfinFlac', 'plexCinema4k', 'aiPodcast', 'liveTelemetry', 'none'],
      description: 'Virtual preset switcher populating `nowPlaying` track/stream metadata.',
      table: {
        category: 'Audio, Speed & Metadata',
        defaultValue: { summary: "'jellyfinFlac'" },
        type: { summary: "'jellyfinFlac' | 'plexCinema4k' | 'aiPodcast' | 'liveTelemetry' | 'none'" },
      },
    },
    chapters: {
      control: false,
      description: 'Chapter markers rendered as timeline ticks with titles in the scrub tooltip. Use **`chapters (preset)`** below.',
      table: {
        category: 'Audio, Speed & Metadata',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'MediaChapter[]' },
      },
    },
    chaptersPreset: {
      name: 'chapters (preset)',
      control: 'select',
      options: ['solarisSuite', 'plexMovie', 'none'],
      description: 'Virtual preset switcher populating `chapters` markers along `MediaProgressTrack`.',
      table: {
        category: 'Audio, Speed & Metadata',
        defaultValue: { summary: "'solarisSuite'" },
        type: { summary: "'solarisSuite' | 'plexMovie' | 'none'" },
      },
    },

    // 4. SUBCOMPONENT VISIBILITY & TRANSPORT LABELS
    showLabels: {
      control: 'boolean',
      description:
        "Displays text micro-labels (`Back`, `Rewind`, `Stop`, `Forward`, `Skip`, `Speed`) beneath secondary buttons in `'stacked'` layout while keeping `Play/Pause` cleanly icon-only and centered on the same axis.",
      table: { category: 'Controls & Labels', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    showBack: {
      control: 'boolean',
      description: 'Includes `MediaBackButton` in the default transport bar.',
      table: { category: 'Controls & Labels', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    showRewind: {
      control: 'boolean',
      description: 'Includes `MediaRewindButton` in the default transport bar.',
      table: { category: 'Controls & Labels', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    showStop: {
      control: 'boolean',
      description: 'Includes `MediaStopButton` in the default transport bar.',
      table: { category: 'Controls & Labels', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    showForward: {
      control: 'boolean',
      description: 'Includes `MediaForwardButton` in the default transport bar.',
      table: { category: 'Controls & Labels', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    showSkip: {
      control: 'boolean',
      description: 'Includes `MediaSkipButton` in the default transport bar.',
      table: { category: 'Controls & Labels', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    showProgress: {
      control: 'boolean',
      description: 'Includes `MediaProgressSection` (track + `CurrentTime` + `TotalTime`) in turnkey mode.',
      table: { category: 'Controls & Labels', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    showVolume: {
      control: 'boolean',
      description: 'Appends `MediaVolumeControl` (mute button + variant-styled range slider) to the deck in turnkey mode.',
      table: { category: 'Controls & Labels', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    showSpeed: {
      control: 'boolean',
      description: 'Appends `MediaSpeedButton` (`0.75x`–`2x`) to the deck in turnkey mode.',
      table: { category: 'Controls & Labels', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    enableKeyboardShortcuts: {
      control: 'boolean',
      description: 'Enables `Space` (Play/Pause), `ArrowLeft`/`ArrowRight` (Seek), and `M` (Mute) shortcuts when focused.',
      table: { category: 'Controls & Labels', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    disabled: {
      control: 'boolean',
      description: 'Disables all transport buttons and scrubbing interactions.',
      table: { category: 'Controls & Labels', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    extraControls: {
      control: false,
      description: 'Custom trailing action nodes appended beside the auxiliary controls.',
      table: { category: 'Controls & Labels', defaultValue: { summary: 'undefined' }, type: { summary: 'ReactNode' } },
    },
    backLabel: {
      control: 'text',
      description: 'Custom label override for `MediaBackButton`.',
      table: { category: 'Controls & Labels', defaultValue: { summary: "'Back'" }, type: { summary: 'ReactNode' } },
    },
    rewindLabel: {
      control: 'text',
      description: 'Custom label override for `MediaRewindButton`.',
      table: { category: 'Controls & Labels', defaultValue: { summary: "'Rewind'" }, type: { summary: 'ReactNode' } },
    },
    playLabel: {
      control: 'text',
      description:
        'Accessible `aria-label` and tooltip text override for `MediaPlayPauseButton` when paused (visual label stays hidden to preserve circular medallion & wave groove).',
      table: { category: 'Controls & Labels', defaultValue: { summary: "'Play'" }, type: { summary: 'string' } },
    },
    pauseLabel: {
      control: 'text',
      description:
        'Accessible `aria-label` and tooltip text override for `MediaPlayPauseButton` when playing (visual label stays hidden to preserve circular medallion & wave groove).',
      table: { category: 'Controls & Labels', defaultValue: { summary: "'Pause'" }, type: { summary: 'string' } },
    },
    stopLabel: {
      control: 'text',
      description: 'Custom label override for `MediaStopButton`.',
      table: { category: 'Controls & Labels', defaultValue: { summary: "'Stop'" }, type: { summary: 'ReactNode' } },
    },
    forwardLabel: {
      control: 'text',
      description: 'Custom label override for `MediaForwardButton`.',
      table: { category: 'Controls & Labels', defaultValue: { summary: "'Forward'" }, type: { summary: 'ReactNode' } },
    },
    skipLabel: {
      control: 'text',
      description: 'Custom label override for `MediaSkipButton`.',
      table: { category: 'Controls & Labels', defaultValue: { summary: "'Skip'" }, type: { summary: 'ReactNode' } },
    },

    // 5. THEMING, TYPOGRAPHY & 3D EXTRUSION
    darkMode: {
      control: 'boolean',
      description: 'Forces dark mode rendering independent of global UI context.',
      table: { category: 'Theming & 3D Extrusion', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    darkModeColors: {
      control: false,
      description: 'Dynamic light/dark brand accent color mapping overriding global UI context tokens.',
      table: {
        category: 'Theming & 3D Extrusion',
        defaultValue: { summary: "{ light: '#ea580c', dark: '#f97316' }" },
        type: { summary: '{ light: string; dark: string }' },
      },
    },
    brandLightColor: {
      name: 'darkModeColors.light',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.light`.',
      table: { category: 'Theming & 3D Extrusion', defaultValue: { summary: "'#6d5dfc'" }, type: { summary: 'string' } },
    },
    brandDarkColor: {
      name: 'darkModeColors.dark',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.dark`.',
      table: { category: 'Theming & 3D Extrusion', defaultValue: { summary: "'#38bdf8'" }, type: { summary: 'string' } },
    },
    accentColor: {
      control: 'color',
      description: 'Explicit primary brand accent color override in light mode.',
      table: { category: 'Theming & 3D Extrusion', defaultValue: { summary: "'#ea580c'" }, type: { summary: 'string' } },
    },
    darkAccentColor: {
      control: 'color',
      description: 'Explicit primary brand accent color override in dark mode.',
      table: { category: 'Theming & 3D Extrusion', defaultValue: { summary: "'#f97316'" }, type: { summary: 'string' } },
    },
    backgroundColor: {
      control: 'color',
      description: 'Explicit container/button surface background color override in light mode.',
      table: { category: 'Theming & 3D Extrusion', defaultValue: { summary: "'#e4ebf5'" }, type: { summary: 'string' } },
    },
    darkBackgroundColor: {
      control: 'color',
      description: 'Explicit container/button surface background color override in dark mode.',
      table: { category: 'Theming & 3D Extrusion', defaultValue: { summary: "'#1b1f27'" }, type: { summary: 'string' } },
    },
    textColor: {
      control: 'color',
      description: 'Explicit primary text and icon color override in light mode.',
      table: { category: 'Theming & 3D Extrusion', defaultValue: { summary: "'#1e293b'" }, type: { summary: 'string' } },
    },
    darkTextColor: {
      control: 'color',
      description: 'Explicit primary text and icon color override in dark mode.',
      table: { category: 'Theming & 3D Extrusion', defaultValue: { summary: "'#f8fafc'" }, type: { summary: 'string' } },
    },
    fontFamily: {
      control: 'text',
      description: 'Custom primary CSS `font-family` string applied to labels and metadata.',
      table: {
        category: 'Theming & 3D Extrusion',
        defaultValue: { summary: '"Bodoni Moda Variable", "Inter", -apple-system, sans-serif' },
        type: { summary: 'string' },
      },
    },
    monoFontFamily: {
      control: 'text',
      description: 'Custom monospace CSS `font-family` string applied to `MM:SS` timestamps and telemetry pills.',
      table: {
        category: 'Theming & 3D Extrusion',
        defaultValue: { summary: '"Google Sans Code", ui-monospace, SFMono-Regular, Menlo, monospace' },
        type: { summary: 'string' },
      },
    },
    elevation: {
      control: { type: 'range', min: 2, max: 20, step: 1 },
      description: 'Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic shadow spread and offset.',
      table: { category: 'Theming & 3D Extrusion', defaultValue: { summary: '8' }, type: { summary: 'number' } },
    },
    neuIntensity: {
      control: { type: 'range', min: 0.1, max: 2, step: 0.1 },
      description: 'Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity.',
      table: { category: 'Theming & 3D Extrusion', defaultValue: { summary: '1' }, type: { summary: 'number' } },
    },
    lightSource: {
      control: 'select',
      options: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
      description: 'Global lighting angle dictating X/Y shadow trajectories for Neumorphic and Skeuomorphic surfaces.',
      table: {
        category: 'Theming & 3D Extrusion',
        defaultValue: { summary: "'top-left'" },
        type: { summary: "'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'" },
      },
    },

    // 6. INTERACTION & TELEMETRY CALLBACKS
    longPressDelay: {
      control: { type: 'range', min: 200, max: 1500, step: 50 },
      description: 'Hold duration in milliseconds required to trigger `onLongClick` or `onActionLongClick`.',
      table: { category: 'Telemetry & Callbacks', defaultValue: { summary: '500' }, type: { summary: 'number' } },
    },
    onClick: {
      control: false,
      description: 'Container click handler receiving the mouse event and live `MediaTelemetrySnapshot`.',
      table: {
        category: 'Telemetry & Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(e: React.MouseEvent<HTMLDivElement>, telemetry: MediaTelemetrySnapshot) => void' },
      },
    },
    onHover: {
      control: false,
      description: 'Container hover handler receiving the mouse event and live `MediaTelemetrySnapshot`.',
      table: {
        category: 'Telemetry & Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(e: React.MouseEvent<HTMLDivElement>, telemetry: MediaTelemetrySnapshot) => void' },
      },
    },
    onLongClick: {
      control: false,
      description: 'Container long-press handler receiving the press event and live `MediaTelemetrySnapshot`.',
      table: {
        category: 'Telemetry & Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(e: React.MouseEvent | React.TouchEvent, telemetry: MediaTelemetrySnapshot) => void' },
      },
    },
    onActionClick: {
      control: false,
      description: 'Unified transport button click listener receiving `MediaControlAction`, event, and telemetry.',
      table: {
        category: 'Telemetry & Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(action: MediaControlAction, e: React.MouseEvent, telemetry: MediaTelemetrySnapshot) => void' },
      },
    },
    onActionHover: {
      control: false,
      description: 'Unified transport button hover listener receiving `MediaControlAction`, event, and telemetry.',
      table: {
        category: 'Telemetry & Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(action: MediaControlAction, e: React.MouseEvent, telemetry: MediaTelemetrySnapshot) => void' },
      },
    },
    onActionLongClick: {
      control: false,
      description: 'Unified transport button long-click listener receiving `MediaControlAction`, event, and telemetry.',
      table: {
        category: 'Telemetry & Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(action: MediaControlAction, e: React.MouseEvent | React.TouchEvent, telemetry: MediaTelemetrySnapshot) => void' },
      },
    },
    onPlay: {
      control: false,
      description: 'Fired whenever playback starts.',
      table: { category: 'Telemetry & Callbacks', defaultValue: { summary: 'undefined' }, type: { summary: '(telemetry: MediaTelemetrySnapshot) => void' } },
    },
    onPause: {
      control: false,
      description: 'Fired whenever playback pauses.',
      table: { category: 'Telemetry & Callbacks', defaultValue: { summary: 'undefined' }, type: { summary: '(telemetry: MediaTelemetrySnapshot) => void' } },
    },
    onPlayPause: {
      control: false,
      description: 'Fired whenever Play/Pause toggles.',
      table: { category: 'Telemetry & Callbacks', defaultValue: { summary: 'undefined' }, type: { summary: '(isPlaying: boolean, telemetry: MediaTelemetrySnapshot) => void' } },
    },
    onStop: {
      control: false,
      description: 'Fired when Stop is triggered.',
      table: { category: 'Telemetry & Callbacks', defaultValue: { summary: 'undefined' }, type: { summary: '(telemetry: MediaTelemetrySnapshot) => void' } },
    },
    onPrevious: {
      control: false,
      description: 'Fired when `Back` is clicked.',
      table: { category: 'Telemetry & Callbacks', defaultValue: { summary: 'undefined' }, type: { summary: '(telemetry: MediaTelemetrySnapshot) => void' } },
    },
    onNext: {
      control: false,
      description: 'Fired when `Skip` is clicked.',
      table: { category: 'Telemetry & Callbacks', defaultValue: { summary: 'undefined' }, type: { summary: '(telemetry: MediaTelemetrySnapshot) => void' } },
    },
    onRewind: {
      control: false,
      description: 'Fired when `Rewind` is clicked.',
      table: { category: 'Telemetry & Callbacks', defaultValue: { summary: 'undefined' }, type: { summary: '(nextTimeSeconds: number, telemetry: MediaTelemetrySnapshot) => void' } },
    },
    onFastForward: {
      control: false,
      description: 'Fired when `Forward` is clicked.',
      table: { category: 'Telemetry & Callbacks', defaultValue: { summary: 'undefined' }, type: { summary: '(nextTimeSeconds: number, telemetry: MediaTelemetrySnapshot) => void' } },
    },
    onSeek: {
      control: false,
      description: 'Fired whenever the user scrubs or seeks to a new timestamp in seconds.',
      table: { category: 'Telemetry & Callbacks', defaultValue: { summary: 'undefined' }, type: { summary: '(timeSeconds: number, telemetry: MediaTelemetrySnapshot) => void' } },
    },
    onTimeChange: {
      control: false,
      description: 'Fired as `currentTime` progresses during playback.',
      table: { category: 'Telemetry & Callbacks', defaultValue: { summary: 'undefined' }, type: { summary: '(currentTimeSeconds: number, telemetry: MediaTelemetrySnapshot) => void' } },
    },
    onVolumeChange: {
      control: false,
      description: 'Fired when volume or mute state changes.',
      table: { category: 'Telemetry & Callbacks', defaultValue: { summary: 'undefined' }, type: { summary: '(volume: number, muted: boolean, telemetry: MediaTelemetrySnapshot) => void' } },
    },
    onRateChange: {
      control: false,
      description: 'Fired when the playback speed multiplier changes.',
      table: { category: 'Telemetry & Callbacks', defaultValue: { summary: 'undefined' }, type: { summary: '(playbackRate: number, telemetry: MediaTelemetrySnapshot) => void' } },
    },
    onEnded: {
      control: false,
      description: 'Fired when playback reaches `duration` and finishes.',
      table: { category: 'Telemetry & Callbacks', defaultValue: { summary: 'undefined' }, type: { summary: '(telemetry: MediaTelemetrySnapshot) => void' } },
    },

    // 7. UNIVERSAL ATTRIBUTES
    asChild: {
      control: 'boolean',
      description: 'Delegates root container rendering to its immediate child via Radix Slot.',
      table: { category: 'Universal Attributes', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    children: {
      control: false,
      description: 'Composite child primitives when authoring custom layouts via `<MediaControls.Root>`.',
      table: { category: 'Universal Attributes', defaultValue: { summary: 'undefined' }, type: { summary: 'ReactNode' } },
    },
    id: {
      control: 'text',
      description: 'Standard HTML `id` attribute applied to the root element.',
      table: { category: 'Universal Attributes', defaultValue: { summary: "''" }, type: { summary: 'string' } },
    },
    className: {
      control: 'text',
      description: 'Standard CSS class name appended directly to the root element.',
      table: { category: 'Universal Attributes', defaultValue: { summary: "''" }, type: { summary: 'string' } },
    },
    style: {
      control: false,
      description: 'Inline React `CSSProperties` applied to the root element.',
      table: { category: 'Universal Attributes', defaultValue: { summary: 'undefined' }, type: { summary: 'React.CSSProperties' } },
    },
  },
  args: {
    design: 'neumorphic',
    variant: 'neumorphic',
    layout: 'stacked',
    size: 'md',
    trueGlass: false,
    pulseBehavior: 'playing',
    width: '',
    dropShadow: '',
    defaultPlaying: false,
    defaultCurrentTime: 923,
    duration: 2080,
    bufferedTime: 1340,
    seekStepSeconds: 10,
    longSeekStepSeconds: 30,
    autoAdvance: true,
    loop: false,
    isLive: false,
    forceHours: false,
    defaultVolume: 0.85,
    defaultMuted: false,
    showLabels: true,
    showBack: true,
    showRewind: true,
    showStop: true,
    showForward: true,
    showSkip: true,
    showProgress: true,
    showVolume: true,
    showSpeed: true,
    enableKeyboardShortcuts: true,
    disabled: false,
    backLabel: 'Back',
    rewindLabel: 'Rewind',
    playLabel: 'Play',
    pauseLabel: 'Pause',
    stopLabel: 'Stop',
    forwardLabel: 'Forward',
    skipLabel: 'Skip',
    darkMode: false,
    brandLightColor: '#6d5dfc',
    brandDarkColor: '#38bdf8',
    accentColor: '#6d5dfc',
    darkAccentColor: '#38bdf8',
    backgroundColor: '#e4ebf5',
    darkBackgroundColor: '#1b1f27',
    textColor: '#1e293b',
    darkTextColor: '#f8fafc',
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    monoFontFamily: '"Google Sans Code", ui-monospace, SFMono-Regular, Menlo, monospace',
    elevation: 8,
    neuIntensity: 1,
    lightSource: 'top-left',
    longPressDelay: 500,
    asChild: false,
    id: '',
    className: '',
    nowPlayingPreset: 'jellyfinFlac',
    chaptersPreset: 'solarisSuite',
  },
};

export default meta;
type Story = StoryObj<MediaControlsStoryProps>;

// ---------------------------------------------------------------------------
// 1. INTERACTIVE PLAYGROUND (IMPERATIVE MediaControlsHandle + ALL CONTROLS)
// ---------------------------------------------------------------------------
export const Playground: Story = {
  render: ({
    nowPlayingPreset = 'jellyfinFlac',
    chaptersPreset = 'solarisSuite',
    brandLightColor,
    brandDarkColor,
    width,
    dropShadow,
    id,
    className,
    ...args
  }) => {
    const controlsRef = useRef<MediaControlsHandle>(null);
    const [telemetry, setTelemetry] = useState(
      'Click Play to see the dual neumorphic wave rings pulse, drag the variant-styled volume slider, or hold Rewind/Forward for long-press telemetry.'
    );

    const isDark = Boolean(args.darkMode);

    return (
      <div
        style={{
          padding: '32px',
          borderRadius: '22px',
          background: args.trueGlass
            ? 'radial-gradient(circle at 20% 25%, rgba(109, 93, 252, 0.45) 0%, transparent 48%), radial-gradient(circle at 80% 75%, rgba(56, 189, 248, 0.35) 0%, transparent 48%), #090d16'
            : isDark
              ? args.darkBackgroundColor || '#141821'
              : args.backgroundColor || '#e4ebf5',
        }}
      >
        <ControlsTelemetryBar
          darkMode={isDark || Boolean(args.trueGlass)}
          status={telemetry}
          actions={
            <>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#6d5dfc"
                textColor="#ffffff"
                darkBackgroundColor="#38bdf8"
                darkTextColor="#090d16"
                onClick={() => controlsRef.current?.togglePlay()}
              >
                Ref: Toggle Play
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#334155"
                textColor="#ffffff"
                darkBackgroundColor="#475569"
                darkTextColor="#f8fafc"
                onClick={() => {
                  controlsRef.current?.seek(615);
                  setTelemetry('Imperative seek(615) → Jumped to Chapter II. Perihelion (10:15)');
                }}
              >
                Jump to Ch. II
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#0f172a"
                textColor="#ffffff"
                darkBackgroundColor="#1e293b"
                darkTextColor="#f8fafc"
                onClick={() => {
                  const snap = controlsRef.current?.getTelemetry();
                  if (snap) {
                    setTelemetry(
                      `getTelemetry() → ${formatMediaTime(snap.currentTime)} / ${formatMediaTime(
                        snap.duration
                      )} (${Math.round(snap.progressPercent)}%) • rate=${snap.playbackRate}x • ch="${
                        snap.activeChapter?.title || 'None'
                      }"`
                    );
                  }
                }}
              >
                Read Telemetry
              </Button>
            </>
          }
        />

        <div style={{ maxWidth: '760px', margin: '0 auto' }}>
          <MediaControls
            ref={controlsRef}
            key={`${args.defaultCurrentTime}-${args.defaultPlaying}`}
            {...args}
            width={width || undefined}
            dropShadow={dropShadow || undefined}
            id={id || undefined}
            className={className || undefined}
            nowPlaying={NOW_PLAYING_PRESETS[nowPlayingPreset]}
            chapters={CHAPTERS_PRESETS[chaptersPreset]}
            darkModeColors={
              brandLightColor || brandDarkColor
                ? { light: brandLightColor || '#6d5dfc', dark: brandDarkColor || '#38bdf8' }
                : undefined
            }
            onActionClick={(action, _e, snap) =>
              setTelemetry(
                `onActionClick("${action}") at ${formatMediaTime(snap.currentTime)} (${
                  snap.activeChapter?.title || 'No chapter'
                })`
              )
            }
            onActionLongClick={(action, _e, snap) => {
              if (action === 'rewind') controlsRef.current?.rewind(args.longSeekStepSeconds);
              if (action === 'forward') controlsRef.current?.fastForward(args.longSeekStepSeconds);
              setTelemetry(
                `onActionLongClick("${action}") triggered after ${args.longPressDelay}ms hold @ ${formatMediaTime(
                  snap.currentTime
                )}`
              );
            }}
            onSeek={(sec, snap) =>
              setTelemetry(
                `onSeek(${formatMediaTime(sec)}) • Chapter: ${snap.activeChapter?.title || 'N/A'}`
              )
            }
            onRateChange={(rate) => setTelemetry(`onRateChange(${rate}x)`)}
            onVolumeChange={(vol, isMuted) =>
              setTelemetry(`onVolumeChange(vol=${Math.round(vol * 100)}%, muted=${isMuted})`)
            }
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Full interactive workbench exposing every `MediaControls` prop via native Storybook controls, imperative `MediaControlsHandle` triggers (`togglePlay`, `seek`, `getTelemetry`), single-axis counterweight alignment, scrubbable chapter tooltips, and long-press action hooks.',
      },
      source: {
        code: `import React, { useRef } from 'react';
import { MediaControls, type MediaControlsHandle } from '@emeraldemperaur/mito-ui';

export const NeumorphicHiResDeck = () => {
  const controlsRef = useRef<MediaControlsHandle>(null);

  return (
    <MediaControls
      ref={controlsRef}
      design="neumorphic"
      darkMode={false}
      accentColor="#6d5dfc"
      defaultCurrentTime={923}
      duration={2080}
      bufferedTime={1340}
      showStop
      showVolume
      showSpeed
      pulseBehavior="playing"
      nowPlaying={{
        title: 'Solaris Acoustic Suite',
        subtitle: 'Vanguard Chamber Ensemble',
        streamLabel: 'FLAC 24-bit • Direct Play',
      }}
      chapters={[
        { id: 'c1', title: 'I. Prelude', startTimeSeconds: 0 },
        { id: 'c2', title: 'II. Perihelion', startTimeSeconds: 615 },
        { id: 'c3', title: 'III. Apogee', startTimeSeconds: 1420 },
      ]}
      onActionLongClick={(action, _e, telemetry) => {
        console.log(\`Long-pressed \${action} at \${telemetry.currentTime}s\`);
      }}
    />
  );
};`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 2. DESIGN VARIANT: MATERIAL WARM STUDIO DECK (PODCAST & AUDIOBOOK PLAYER)
// ---------------------------------------------------------------------------
export const MaterialStudioPodcastDeck: Story = {
  render: () => {
    const [status, setStatus] = useState(
      'Material variant (`#fffdf7` warm studio surface + `#ea580c` accent) with tiered button hierarchy & multi-speed cycling.'
    );

    return (
      <div style={{ padding: '32px', backgroundColor: '#faf6ee', borderRadius: '22px' }}>
        <ControlsTelemetryBar status={status} />
        <div style={{ maxWidth: '680px', margin: '0 auto' }}>
          <MediaControls
            design="material"
            darkMode={false}
            backgroundColor="#fffdf7"
            accentColor="#ea580c"
            defaultCurrentTime={485}
            duration={2740}
            bufferedTime={1200}
            seekStepSeconds={15}
            longSeekStepSeconds={60}
            showVolume
            showSpeed
            rewindLabel="-15s"
            forwardLabel="+15s"
            nowPlaying={NOW_PLAYING_PRESETS.aiPodcast}
            fontFamily="Inter, system-ui, sans-serif"
            onRateChange={(rate) => setStatus(`Podcast playback speed cycled to ${rate}x`)}
            onRewind={(t) => setStatus(`Skipped back 15s -> ${formatMediaTime(t)}`)}
            onFastForward={(t) => setStatus(`Skipped ahead 15s -> ${formatMediaTime(t)}`)}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Showcases `design="material"` with tiered medallion elevation (`Back`/`Skip` subtle, `-15s`/`+15s` secondary, and icon-only `Play/Pause` hero aligned via counterweight) tailored for podcast and audiobook platforms.',
      },
      source: {
        code: `import React from 'react';
import { MediaControls } from '@emeraldemperaur/mito-ui';

export const PodcastTransportDeck = () => (
  <MediaControls
    design="material"
    backgroundColor="#fffdf7"
    accentColor="#ea580c"
    defaultCurrentTime={485}
    duration={2740}
    bufferedTime={1200}
    seekStepSeconds={15}
    showVolume
    showSpeed
    rewindLabel="-15s"
    forwardLabel="+15s"
    nowPlaying={{
      title: 'Systems Architecture Weekly #142',
      subtitle: 'Zero-Trust Inference & Vector Engines',
      streamLabel: 'OPUS 128kbps',
    }}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 3. DESIGN VARIANT: NEUMORPHIC JELLYFIN LOSSLESS PLAYER (PULSING WAVES)
// ---------------------------------------------------------------------------
export const NeumorphicJellyfinLosslessDeck: Story = {
  render: () => {
    const [status, setStatus] = useState(
      'Neumorphic variant (`#e4ebf5` porcelain) — unobstructed icon-only Play/Pause radiates dual staggered concentric wave rings (`4s` / `2s`).'
    );

    return (
      <div style={{ padding: '36px', backgroundColor: '#e4ebf5', borderRadius: '24px' }}>
        <ControlsTelemetryBar status={status} />
        <div style={{ maxWidth: '720px', margin: '0 auto' }}>
          <MediaControls
            design="neumorphic"
            darkMode={false}
            backgroundColor="#e4ebf5"
            accentColor="#6d5dfc"
            defaultPlaying
            defaultCurrentTime={923}
            duration={2080}
            bufferedTime={1560}
            showStop
            showVolume
            showSpeed
            pulseBehavior="playing"
            nowPlaying={NOW_PLAYING_PRESETS.jellyfinFlac}
            chapters={SOLARIS_CHAPTERS}
            fontFamily="Inter, system-ui, sans-serif"
            onPlayPause={(playing) =>
              setStatus(
                playing
                  ? 'Playback resumed — Neumorphic wave rings pulsing.'
                  : 'Playback paused — Neumorphic wave rings smoothly frozen.'
              )
            }
            onStop={() => setStatus('Stream stopped and reset to 00:00.')}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Showcases `design="neumorphic"` with `defaultPlaying={true}` so the dual concentric wave rings pulse immediately behind the unobstructed `MediaPlayPauseButton`, paired with Jellyfin 24-bit FLAC metadata, chapter markers, and the inset neumorphic volume slider.',
      },
      source: {
        code: `import React from 'react';
import { MediaControls } from '@emeraldemperaur/mito-ui';

export const JellyfinNeumorphicPlayer = () => (
  <MediaControls
    design="neumorphic"
    backgroundColor="#e4ebf5"
    accentColor="#6d5dfc"
    defaultPlaying
    defaultCurrentTime={923}
    duration={2080}
    bufferedTime={1560}
    showStop
    showVolume
    showSpeed
    pulseBehavior="playing"
    nowPlaying={{
      title: 'Solaris Acoustic Suite',
      subtitle: 'Vanguard Chamber Ensemble',
      streamLabel: 'FLAC 24-bit • Direct Play',
    }}
    chapters={[
      { id: 'c1', title: 'I. Prelude', startTimeSeconds: 0 },
      { id: 'c2', title: 'II. Perihelion', startTimeSeconds: 615 },
      { id: 'c3', title: 'III. Apogee', startTimeSeconds: 1420 },
    ]}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 4. DESIGN VARIANT: SKEUOMORPHIC + TRUEGLASS NATIVE <video> BINDING
// ---------------------------------------------------------------------------
export const SkeuomorphicTrueGlassVideoPlayer: Story = {
  name: 'Skeuomorphic TrueGlass + HTML5 <video> Binding',
  render: () => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const controlsRef = useRef<MediaControlsHandle>(null);
    const [status, setStatus] = useState(
      'Bound two-way via `mediaRef={videoRef}` to a real HTML5 `<video>` element — click Play, Scrub, Volume, or Speed!'
    );

    return (
      <div style={{ padding: '28px', backgroundColor: '#070a12', borderRadius: '22px' }}>
        <ControlsTelemetryBar darkMode status={status} />

        <div
          style={{
            position: 'relative',
            maxWidth: '820px',
            margin: '0 auto',
            borderRadius: '22px',
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.14)',
            background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
          }}
        >
          <video
            ref={videoRef}
            src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
            poster={makeAlbumSvg('CINEMA STREAM', '#0f172a', '#312e81')}
            playsInline
            loop
            style={{
              display: 'block',
              width: '100%',
              aspectRatio: '16 / 9',
              objectFit: 'cover',
            }}
            onClick={() => controlsRef.current?.togglePlay()}
          />

          <div style={{ padding: '14px' }}>
            <MediaControls
              ref={controlsRef}
              mediaRef={videoRef}
              layout="inline"
              size="sm"
              design="skeuomorphic"
              trueGlass
              darkMode
              darkAccentColor="#38bdf8"
              showVolume
              showSpeed
              showBack={false}
              showSkip={false}
              fontFamily="Inter, system-ui, sans-serif"
              onPlay={() => setStatus('HTML5 <video> playing via mediaRef sync.')}
              onPause={() => setStatus('HTML5 <video> paused.')}
              onRateChange={(r) => setStatus(`HTML5 <video> playbackRate synced to ${r}x`)}
            />
          </div>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates automatic two-way DOM synchronization (`mediaRef={videoRef}`) with a live HTML5 `<video>` element using `layout="inline"`, `design="skeuomorphic"`, `trueGlass`, and `darkMode`.',
      },
      source: {
        code: `import React, { useRef } from 'react';
import { MediaControls, type MediaControlsHandle } from '@emeraldemperaur/mito-ui';

export const HomeCinemaPlayer = ({ hlsUrl }: { hlsUrl: string }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<MediaControlsHandle>(null);

  return (
    <div style={{ position: 'relative' }}>
      <video ref={videoRef} src={hlsUrl} playsInline style={{ width: '100%', borderRadius: 20 }} />
      <MediaControls
        ref={controlsRef}
        mediaRef={videoRef}
        layout="inline"
        size="sm"
        design="skeuomorphic"
        trueGlass
        darkMode
        darkAccentColor="#38bdf8"
        showVolume
        showSpeed
      />
    </div>
  );
};`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 5. DESIGN VARIANT: OUTLINE COMPOSITE CUSTOM DECK (<MediaControls.Root>)
// ---------------------------------------------------------------------------
export const OutlineCompositeCustomDeck: Story = {
  render: () => {
    const [status, setStatus] = useState(
      'Composed via `<MediaControls.Root design="outline">` — click the left timestamp (`07:00`) to toggle remaining time (`-23:00`)!'
    );

    return (
      <div style={{ padding: '28px', backgroundColor: '#090d16', borderRadius: '20px' }}>
        <ControlsTelemetryBar darkMode status={status} />
        <div style={{ maxWidth: '680px', margin: '0 auto' }}>
          <MediaControls.Root
            design="outline"
            darkMode
            darkBackgroundColor="#0d111a"
            darkAccentColor="#10b981"
            duration={1800}
            defaultCurrentTime={420}
            bufferedTime={960}
            fontFamily="Inter, system-ui, sans-serif"
            onSeek={(s) => setStatus(`Composite deck scrubbed to ${formatMediaTime(s)}`)}
          >
            <MediaControls.ButtonGroup>
              <MediaControls.Back />
              <MediaControls.Rewind />
              <MediaControls.PlayPause />
              <MediaControls.Stop />
              <MediaControls.Forward />
              <MediaControls.Skip />
            </MediaControls.ButtonGroup>

            <MediaControls.ProgressSection>
              <MediaControls.ProgressTrack />
              <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                <MediaControls.CurrentTime
                  toggleRemainingOnClick
                  onClick={(_e, formatted) =>
                    setStatus(`Toggled MediaCurrentTime format -> "${formatted}"`)
                  }
                />
                <MediaControls.TotalTime />
              </div>
            </MediaControls.ProgressSection>
          </MediaControls.Root>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates full compound-component composition (`<MediaControls.Root>`, `<MediaControls.ButtonGroup>`, `<MediaControls.ProgressSection>`, `<MediaControls.CurrentTime toggleRemainingOnClick />`, `<MediaControls.TotalTime />`) with `design="outline"`.',
      },
      source: {
        code: `import React from 'react';
import { MediaControls } from '@emeraldemperaur/mito-ui';

export const CustomCompositeDeck = () => (
  <MediaControls.Root design="outline" darkMode darkAccentColor="#10b981" duration={1800} defaultCurrentTime={420}>
    <MediaControls.ButtonGroup>
      <MediaControls.Back />
      <MediaControls.Rewind />
      <MediaControls.PlayPause />
      <MediaControls.Stop />
      <MediaControls.Forward />
      <MediaControls.Skip />
    </MediaControls.ButtonGroup>

    <MediaControls.ProgressSection>
      <MediaControls.ProgressTrack />
      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
        <MediaControls.CurrentTime toggleRemainingOnClick />
        <MediaControls.TotalTime />
      </div>
    </MediaControls.ProgressSection>
  </MediaControls.Root>
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 6. PLATFORMS: PLEX 4K INLINE OVERLAY & WEBRTC / HLS LIVE STREAM DECK
// ---------------------------------------------------------------------------
export const PlatformPlexAndLiveStreamShowcases: Story = {
  render: () => {
    const [status, setStatus] = useState(
      'Comparing Plex Media Server widescreen `layout="inline"` bar vs. Live WebRTC/HLS `isLive={true}` `layout="minimal"` deck.'
    );

    return (
      <div
        style={{
          padding: '28px',
          backgroundColor: '#0b0e14',
          borderRadius: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        <ControlsTelemetryBar darkMode status={status} />

        {/* Plex Media Server Widescreen Inline Transport Bar */}
        <MediaControls
          layout="inline"
          size="sm"
          design="skeuomorphic"
          darkMode
          darkBackgroundColor="#161922"
          darkAccentColor="#e5a00d"
          defaultCurrentTime={640}
          duration={1920}
          bufferedTime={1180}
          showVolume
          showSpeed
          nowPlaying={NOW_PLAYING_PRESETS.plexCinema4k}
          chapters={PLEX_CINEMA_CHAPTERS}
          fontFamily="Inter, system-ui, sans-serif"
          onSeek={(sec, snap) =>
            setStatus(
              `Plex Direct Play seek -> ${formatMediaTime(sec)} (${snap.activeChapter?.title || 'Scene'})`
            )
          }
        />

        {/* Live Broadcast / WebRTC Telemetry Stream (`isLive`) */}
        <MediaControls
          layout="minimal"
          size="sm"
          design="outline"
          darkMode
          darkBackgroundColor="#0f131d"
          darkAccentColor="#ef4444"
          isLive
          defaultPlaying
          showBack={false}
          showRewind={false}
          showForward={false}
          showSkip={false}
          showStop
          showVolume
          nowPlaying={NOW_PLAYING_PRESETS.liveTelemetry}
          fontFamily="Inter, system-ui, sans-serif"
          onStop={() => setStatus('Live WebRTC downlink disconnected.')}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Pairs a **Plex Media Server** widescreen `layout="inline"` bar (`#e5a00d` amber accent + chapter markers) with a **Live HLS / WebRTC Downlink** controller (`isLive={true}`, `layout="minimal"`).',
      },
      source: {
        code: `import React from 'react';
import { MediaControls } from '@emeraldemperaur/mito-ui';

export const PlexAndLiveControllers = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
    <MediaControls
      layout="inline"
      size="sm"
      design="skeuomorphic"
      darkMode
      darkAccentColor="#e5a00d"
      defaultCurrentTime={640}
      duration={1920}
      showVolume
      showSpeed
      nowPlaying={{
        title: 'Casino Royale (2006)',
        subtitle: 'Plex Media Server',
        streamLabel: '4K DoVi • TrueHD Atmos',
      }}
    />

    <MediaControls
      layout="minimal"
      size="sm"
      design="outline"
      darkMode
      darkAccentColor="#ef4444"
      isLive
      defaultPlaying
      showBack={false}
      showRewind={false}
      showForward={false}
      showSkip={false}
      showStop
      showVolume
      nowPlaying={{
        title: 'UAV Orbital Downlink — Feed Alpha',
        streamLabel: 'HEVC • 60 FPS',
      }}
    />
  </div>
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 7. STANDALONE REUSABLE PRIMITIVES (<MediaPlayPauseButton />, <MediaStopButton />, <MediaProgressTrack />)
// ---------------------------------------------------------------------------
export const StandalonePrimitivesShowcase: Story = {
  render: () => {
    const [standaloneTime, setStandaloneTime] = useState(310);
    const [status, setStatus] = useState(
      'Every subcomponent mounts standalone outside `<MediaControls>` with its own scoped theme, unobstructed wave rings, and hover/long-click hooks.'
    );

    return (
      <div style={{ padding: '32px', backgroundColor: '#e4ebf5', borderRadius: '22px' }}>
        <ControlsTelemetryBar status={status} />

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '44px',
            padding: '24px 0 36px',
          }}
        >
          <MediaPlayPauseButton
            design="neumorphic"
            size="lg"
            backgroundColor="#e4ebf5"
            accentColor="#6d5dfc"
            defaultPlaying
            pulseBehavior="playing"
            playLabel="Play Solaris Suite"
            pauseLabel="Pause Solaris Suite"
            onTogglePlay={(playing) =>
              setStatus(`Standalone Neumorphic PlayPause -> isPlaying=${playing}`)
            }
            onLongClick={(_e, act) =>
              setStatus(`Standalone PlayPause long-pressed (${act})`)
            }
          />

          <MediaPlayPauseButton
            design="material"
            size="md"
            backgroundColor="#fffdf7"
            accentColor="#ea580c"
            playLabel="Start Playback"
            pauseLabel="Pause Playback"
            onTogglePlay={(playing) =>
              setStatus(`Standalone Material PlayPause -> isPlaying=${playing}`)
            }
          />

          <MediaStopButton
            design="skeuomorphic"
            size="md"
            darkMode
            darkBackgroundColor="#1e222b"
            darkAccentColor="#ef4444"
            showLabel
            onClick={() => {
              setStandaloneTime(0);
              setStatus('Standalone Skeuomorphic Stop clicked -> reset standalone track to 00:00.');
            }}
          />
        </div>

        <div style={{ maxWidth: '540px', margin: '0 auto' }}>
          <MediaProgressTrack
            design="neumorphic"
            backgroundColor="#e4ebf5"
            accentColor="#6d5dfc"
            currentTime={standaloneTime}
            duration={900}
            bufferedTime={620}
            chapters={[
              { id: 's1', title: 'Intro', startTimeSeconds: 0 },
              { id: 's2', title: 'Main Theme', startTimeSeconds: 300 },
              { id: 's3', title: 'Coda', startTimeSeconds: 680 },
            ]}
            onSeek={(sec) => {
              setStandaloneTime(sec);
              setStatus(`Standalone MediaProgressTrack scrubbed to ${formatMediaTime(sec)}`);
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
            <MediaCurrentTime seconds={standaloneTime} durationSeconds={900} accentColor="#6d5dfc" />
            <MediaTotalTime seconds={900} />
          </div>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates mounting `<MediaPlayPauseButton />` (icon-only medallion with `playLabel`/`pauseLabel` accessibility tooltips), `<MediaStopButton />`, `<MediaProgressTrack />`, `<MediaCurrentTime />`, and `<MediaTotalTime />` completely standalone without a parent `<MediaControls>` wrapper.',
      },
      source: {
        code: `import React from 'react';
import { MediaPlayPauseButton, MediaStopButton } from '@emeraldemperaur/mito-ui';

export const StandaloneTransportButtons = () => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '2.5rem' }}>
    <MediaPlayPauseButton
      design="neumorphic"
      size="lg"
      backgroundColor="#e4ebf5"
      accentColor="#6d5dfc"
      pulseBehavior="playing"
      playLabel="Play Solaris Suite"
      pauseLabel="Pause Solaris Suite"
      onTogglePlay={(playing) => console.log('Playing:', playing)}
      onHover={(_e, action) => console.log('Hovered:', action)}
      onLongClick={(_e, action) => console.log('Long-pressed:', action)}
    />

    <MediaStopButton
      design="skeuomorphic"
      darkMode
      showLabel
      onClick={() => console.log('Stream halted')}
    />
  </div>
);`,
      },
    },
  },
};