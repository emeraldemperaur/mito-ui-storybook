import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import {
  MediaPlayer,
  MediaPlayerHeader,
  MediaPlayerViewport,
  MediaPlayerAudioStage,
  MediaPlayerControlsOverlay,
  MediaPlayerPlaylist,
  MediaPlayerInfoModal,
  useMediaPlayerContext,
  detectMediaSourceInfo,
  type MediaPlayerProps,
  type MediaPlayerHandle,
  type MediaPlaylistSchema,
  type MediaTrackItem,
} from './MediaPlayer';
import { Button } from '../Buttons/Button';
import '../../styles/fonts.scss';

// ---------------------------------------------------------------------------
// CURATED SCI-FI / CINEMA MEDIA STREAMS & ZERO-CORS KEY ARTWORK
// - Video 1: Blender Foundation "Tears of Steel" (Sci-Fi VFX live-action film, 12m 14s)
// - Video 2: Blender Foundation "Sintel" (4K Remaster fantasy-action short, 14m 48s)
// - Video 3: Official Stargate (1994) Theatrical Trailer via YouTube Auto-Embed
// - Audio:   Procedural 16-second Stereo Sci-Fi Arpeggio & Warm Pad Studio WAV
// ---------------------------------------------------------------------------
const TEARS_OF_STEEL_SCI_FI_MP4 =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4';
const SINTEL_CINEMA_MP4 =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4';
const FOR_BIGGER_BLAZES_STREAM_MP4 =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';
const STARGATE_OFFICIAL_TRAILER_YT =
  'https://www.youtube.com/watch?v=kiJtZUPvJxY';

const STARGATE_TMDB_POSTER =
  'https://image.tmdb.org/t/p/w500/435v2c4e2X9bf2tF65A2oB4dG5z.jpg';
const STARGATE_TMDB_BACKDROP =
  'https://image.tmdb.org/t/p/w1280/s3TBrRGB1iav7gFOCNx3H31MoES.jpg';

const makeKeyArtDataUri = (
  title: string,
  subtitle: string,
  c1: string,
  c2: string,
  accent: string,
  wide = false
): string => {
  const w = wide ? 1280 : 600;
  const h = wide ? 720 : 600;
  const cx = w * 0.5;
  const cy = h * 0.43;
  const rOuter = Math.min(w, h) * 0.25;
  const rInner = Math.min(w, h) * 0.19;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
      <radialGradient id="horizon" cx="50%" cy="43%" r="34%">
        <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.9"/>
        <stop offset="38%" stop-color="${accent}" stop-opacity="0.65"/>
        <stop offset="100%" stop-color="${c2}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#bg)"/>
    <rect width="100%" height="100%" fill="url(#horizon)"/>
    <circle cx="${cx}" cy="${cy}" r="${rOuter}" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="6" stroke-dasharray="18 10"/>
    <circle cx="${cx}" cy="${cy}" r="${rInner}" fill="none" stroke="${accent}" stroke-width="3"/>
    <text x="50%" y="${wide ? '79%' : '81%'}" fill="#ffffff" font-family="system-ui, sans-serif" font-weight="800" font-size="${wide ? 48 : 36}" text-anchor="middle" letter-spacing="4">${title}</text>
    <text x="50%" y="${wide ? '87%' : '89%'}" fill="rgba(255,255,255,0.76)" font-family="ui-monospace, monospace" font-weight="600" font-size="${wide ? 19 : 15}" text-anchor="middle" letter-spacing="3">${subtitle}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

/**
 * Generates a rich 16-second stereo sci-fi chord progression + pulsing arpeggio WAV
 * (Am9 -> Fmaj7 -> Cmaj7 -> G6) so Audio Mode sounds musical with zero network latency.
 */
const createSciFiSynthSuiteWavDataUri = (): string => {
  const sampleRate = 11025;
  const durationSec = 16;
  const numSamples = sampleRate * durationSec;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  const chords = [
    [110.0, 220.0, 261.63, 329.63, 493.88], // Am9
    [87.31, 174.61, 220.0, 261.63, 329.63], // Fmaj7
    [130.81, 196.0, 246.94, 329.63, 392.0], // Cmaj7
    [98.0, 196.0, 246.94, 293.66, 329.63],  // G6
  ];

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const chordIdx = Math.min(3, Math.floor(t / 4));
    const localT = t % 4;
    const chord = chords[chordIdx];

    // Smooth crossfade envelope per 4-second bar
    const barEnv = Math.min(1, localT / 0.35) * Math.min(1, (4 - localT) / 0.45);

    // Warm lush pad layer
    let pad = 0;
    for (let c = 0; c < chord.length; c++) {
      pad += Math.sin(2 * Math.PI * chord[c] * (1 + c * 0.0008) * t) * 0.11;
    }

    // Gentle 8th-note crystalline arpeggio shimmer
    const stepIdx = Math.floor((t * 4) % chord.length);
    const stepTime = (t * 4) % 1;
    const pluckEnv = Math.exp(-stepTime * 5.5) * 0.18;
    const arpFreq = chord[stepIdx] * 2;
    const arp = Math.sin(2 * Math.PI * arpFreq * t) * pluckEnv;

    const pcm = Math.max(-1, Math.min(1, pad * barEnv + arp));
    view.setInt16(44 + i * 2, pcm * 32767, true);
  }

  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return typeof btoa === 'function' ? `data:audio/wav;base64,${btoa(binary)}` : '';
};

const STARGATE_KEY_POSTER = makeKeyArtDataUri(
  'STARGATE',
  'CHEVRON SEVEN LOCKED • 1994',
  '#0c192c',
  '#451a03',
  '#38bdf8'
);
const STARGATE_KEY_BACKDROP = makeKeyArtDataUri(
  'STARGATE',
  '1994 • ROLAND EMMERICH • ABYDOS EXPEDITION',
  '#082f49',
  '#451a03',
  '#38bdf8',
  true
);
const SOLARIS_COVER = makeKeyArtDataUri(
  'SOLARIS SUITE',
  '24-BIT / 96KHZ FLAC',
  '#312e81',
  '#581c87',
  '#a855f7'
);
const SEVERANCE_BACKDROP = makeKeyArtDataUri(
  "WOE'S HOLLOW",
  'SEVERANCE • S02 • E04',
  '#0c4a6e',
  '#090d16',
  '#38bdf8',
  true
);
const ORBITAL_LIVE_BACKDROP = makeKeyArtDataUri(
  'ORBITAL DOWNLINK',
  'LIVE HLS • 1080P60',
  '#064e3b',
  '#090d16',
  '#10b981',
  true
);

// Clean human-readable preset catalogs so Storybook Controls never show raw `data:image/...` strings!
const COVER_ART_CATALOG = {
  'Stargate (1994) Poster': STARGATE_KEY_POSTER,
  'Stargate (TMDB CDN Poster)': STARGATE_TMDB_POSTER,
  'Solaris Suite (Album Art)': SOLARIS_COVER,
  'Severance S02 (Poster)': SEVERANCE_BACKDROP,
  'Orbital Downlink (Live Badge)': ORBITAL_LIVE_BACKDROP,
  None: '',
} as const;

const BACKDROP_ART_CATALOG = {
  'Stargate Event Horizon (16:9)': STARGATE_KEY_BACKDROP,
  'Stargate (TMDB CDN Fanart)': STARGATE_TMDB_BACKDROP,
  "Severance — Woe's Hollow (16:9)": SEVERANCE_BACKDROP,
  'Orbital Downlink Horizon (16:9)': ORBITAL_LIVE_BACKDROP,
  None: '',
} as const;

const SOURCE_STREAM_CATALOG = {
  'Sci-Fi Cinema MP4 (Tears of Steel • 12m 14s)': TEARS_OF_STEEL_SCI_FI_MP4,
  'Stargate (1994) Official Trailer (YouTube Embed)': STARGATE_OFFICIAL_TRAILER_YT,
  'Sintel 4K Remaster MP4 (14m 48s)': SINTEL_CINEMA_MP4,
  'Live Action Stream MP4 (0m 15s)': FOR_BIGGER_BLAZES_STREAM_MP4,
} as const;

const EN_SUBTITLES_VTT = `data:text/vtt;charset=utf-8,${encodeURIComponent(`WEBVTT

00:00.000 --> 00:04.500
[Giza Plateau, 1928 — Coverstones unearthed above the ring]

00:04.500 --> 00:10.000
DR. JACKSON: The seventh symbol isn't a constellation—it's the point of origin.

00:10.000 --> 00:16.000
TECHNICIAN: Chevron Seven is locked! Event horizon established.`)}`;

const FR_SUBTITLES_VTT = `data:text/vtt;charset=utf-8,${encodeURIComponent(`WEBVTT

00:00.000 --> 00:04.500
[Plateau de Gizeh, 1928 — Découverte de l'anneau]

00:04.500 --> 00:10.000
DR JACKSON : Le septième symbole est le point d'origine.

00:10.000 --> 00:16.000
TECHNICIEN : Septième chevron verrouillé ! Horizon des événements actif.`)}`;

// ---------------------------------------------------------------------------
// FULL-FEATURED MIXED-MODALITY PLAYLIST FIXTURE
// ---------------------------------------------------------------------------
const buildShowcasePlaylist = (audioSrc: string): MediaPlaylistSchema => ({
  id: 'vanguard-showcase-queue',
  title: 'Mito Multimedia Showcase',
  description:
    'Mixed-modality queue covering synthesized lossless audio, 4K subtitled sci-fi cinema, and live stream telemetry.',
  coverArt: SOLARIS_COVER,
  initialTrackIndex: 0,
  items: [
    {
      id: 'audio-flac-01',
      src: audioSrc,
      mimeType: 'audio/wav',
      mediaType: 'audio',
      title: 'Solaris Acoustic Suite',
      songTitle: 'Solaris Acoustic Suite',
      artist: 'Vanguard Chamber Ensemble',
      album: 'Aphelion Sessions (Deluxe)',
      totalTime: '00:16',
      durationSeconds: 16,
      year: 2026,
      contentRating: 'CLEAN',
      rating: 4.9,
      coverArt: SOLARIS_COVER,
      synopsis:
        'Four-bar ambient arpeggio & harmonic pad progression synthesized directly in stereo PCM.',
      genres: ['Modern Classical', 'Ambient', 'Synthwave'],
      cast: [
        { name: 'Elena Rostova', role: 'Conductor & Solo Cello' },
        { name: 'Marcus Vance', role: 'Grand Piano & Modular Synth' },
      ],
      chapters: [
        { id: 'ch-1', title: 'I. Am9 Dawn Orbit', startTimeSeconds: 0 },
        { id: 'ch-2', title: 'II. Fmaj7 Perihelion', startTimeSeconds: 4 },
        { id: 'ch-3', title: 'III. Cmaj7 Apogee', startTimeSeconds: 8 },
        { id: 'ch-4', title: 'IV. G6 Horizon', startTimeSeconds: 12 },
      ],
      streamSpecs: {
        codec: 'FLAC / PCM',
        resolution: '24-bit / 96 kHz',
        spatialOrHdr: 'Dolby Atmos',
        bitrateOrMode: 'Direct Play • 2,840 kbps',
      },
      isLive: false,
    },
    {
      id: 'video-stargate-02',
      src: TEARS_OF_STEEL_SCI_FI_MP4,
      mimeType: 'video/mp4',
      mediaType: 'video',
      title: 'Stargate',
      movieName: 'Stargate',
      artist: 'Roland Emmerich',
      totalTime: '12:14',
      durationSeconds: 734,
      year: 1994,
      contentRating: 'PG-13',
      rating: 8.4,
      coverArt: STARGATE_KEY_POSTER,
      backdropUrl: STARGATE_KEY_BACKDROP,
      synopsis:
        'An interstellar teleportation device, found in Egypt, leads a military expedition led by Colonel Jack O’Neil and Egyptologist Dr. Daniel Jackson to a desert planet ruled by the sun god Ra.',
      genres: ['Sci-Fi', 'Action', 'Adventure'],
      cast: [
        { name: 'Kurt Russell', role: "Col. Jonathan 'Jack' O'Neil" },
        { name: 'James Spader', role: 'Dr. Daniel Jackson' },
        { name: 'Jaye Davidson', role: 'Ra' },
        { name: 'Viveca Lindfors', role: 'Catherine Langford' },
      ],
      subtitles: [
        { id: 'sub-en', src: EN_SUBTITLES_VTT, srclang: 'en', label: 'English (CC)', default: true },
        { id: 'sub-fr', src: FR_SUBTITLES_VTT, srclang: 'fr', label: 'Français' },
      ],
      chapters: [
        { id: 'sg-c1', title: 'I. Giza Excavation (1928)', startTimeSeconds: 0 },
        { id: 'sg-c2', title: 'II. Creek Mountain Seventh Symbol', startTimeSeconds: 180 },
        { id: 'sg-c3', title: 'III. Crossing to Abydos', startTimeSeconds: 420 },
      ],
      streamSpecs: {
        codec: 'HEVC',
        resolution: '2160p 4K UHD',
        spatialOrHdr: 'Dolby Vision • Atmos',
        bitrateOrMode: 'Direct Play • 58 Mbps',
      },
      isLive: false,
    },
    {
      id: 'stream-live-03',
      src: FOR_BIGGER_BLAZES_STREAM_MP4,
      mimeType: 'video/mp4',
      mediaType: 'stream',
      title: 'Abydos MALP Telemetry Downlink',
      artist: 'Cheyenne Mountain SGC Relay',
      totalTime: 'LIVE',
      coverArt: ORBITAL_LIVE_BACKDROP,
      backdropUrl: ORBITAL_LIVE_BACKDROP,
      synopsis: 'Continuous wormhole telemetry and remote probe camera feed through Stargate Alpha.',
      genres: ['Live Broadcast', 'SGC Telemetry'],
      streamSpecs: {
        codec: 'HLS / H.264',
        resolution: '1080p60',
        bitrateOrMode: 'Adaptive Bitrate',
      },
      isLive: true,
    },
  ],
});

type StreamSpecsPresetKey = 'uhdCinema' | 'losslessFlac' | 'liveHls' | 'none';
const STREAM_SPECS_PRESETS: Record<
  StreamSpecsPresetKey,
  MediaPlayerProps['streamSpecs'] | undefined
> = {
  uhdCinema: {
    codec: 'HEVC',
    resolution: '4K UHD',
    spatialOrHdr: 'Dolby Vision • Atmos',
    bitrateOrMode: 'Direct Play',
  },
  losslessFlac: {
    codec: 'FLAC',
    resolution: '24-bit / 96 kHz',
    spatialOrHdr: 'Spatial Audio',
    bitrateOrMode: 'Direct Play',
  },
  liveHls: {
    codec: 'HLS / H.264',
    resolution: '1080p60',
    bitrateOrMode: 'Adaptive Bitrate',
  },
  none: undefined,
};

// ---------------------------------------------------------------------------
// TELEMETRY BAR & CUSTOM CONTEXT HOOK BADGE
// ---------------------------------------------------------------------------
const PlayerTelemetryBar: React.FC<{
  status: string;
  darkMode?: boolean;
  actions?: React.ReactNode;
}> = ({ status, darkMode = true, actions }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '12px',
      padding: '10px 18px',
      marginBottom: '18px',
      borderRadius: '12px',
      fontSize: '0.78rem',
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      backgroundColor: darkMode ? '#090d16' : '#f1f5f9',
      color: darkMode ? '#cbd5e1' : '#334155',
      border: darkMode ? '1px solid rgba(255,255,255,0.12)' : '1px solid #cbd5e1',
    }}
  >
    <div style={{ minWidth: 0, flex: '1 1 320px' }}>
      <strong style={{ color: darkMode ? '#38bdf8' : '#4f46e5' }}>[Player Telemetry]:</strong>{' '}
      {status}
    </div>
    {actions && <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>{actions}</div>}
  </div>
);

/** Custom child component demonstrating `useMediaPlayerContext()` inside `<MediaPlayer.Root>` */
const LiveSourceInspectorBadge: React.FC = () => {
  const { sourceInfo, ambientColor, playbackRate, activeSubtitleId } = useMediaPlayerContext();
  return (
    <span
      style={{
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: '0.7rem',
        padding: '0.25rem 0.6rem',
        borderRadius: '999px',
        border: `1px solid ${ambientColor}`,
        background: 'rgba(15, 23, 42, 0.65)',
        color: '#f8fafc',
      }}
    >
      {sourceInfo.platform.toUpperCase()} • {playbackRate}x • CC:{activeSubtitleId || 'OFF'}
    </span>
  );
};

// ---------------------------------------------------------------------------
// STORYBOOK META (100% PROP COVERAGE — CLEAN SELECT MAPPINGS, ZERO DATA-URI JANK)
// ---------------------------------------------------------------------------
export interface MediaPlayerStoryProps extends MediaPlayerProps {
  customCoverArtUrl?: string;
  customBackdropUrl?: string;
  customSrcUrl?: string;
  usePlaylistPreset?: boolean;
  streamSpecsPreset?: StreamSpecsPresetKey;
  enableSampleSubtitles?: boolean;
  brandLightColor?: string;
  brandDarkColor?: string;
}

const meta: Meta<MediaPlayerStoryProps> = {
  title: 'Multimedia/MediaPlayer',
  component: MediaPlayer as React.ComponentType<any>,
  subcomponents: {
    MediaPlayerHeader: MediaPlayerHeader as React.ComponentType<any>,
    MediaPlayerViewport: MediaPlayerViewport as React.ComponentType<any>,
    MediaPlayerAudioStage: MediaPlayerAudioStage as React.ComponentType<any>,
    MediaPlayerControlsOverlay: MediaPlayerControlsOverlay as React.ComponentType<any>,
    MediaPlayerPlaylist: MediaPlayerPlaylist as React.ComponentType<any>,
    MediaPlayerInfoModal: MediaPlayerInfoModal as React.ComponentType<any>,
  },
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      story: { inline: true },
      description: {
        component:
          'Enterprise-grade Audio, Video, Live Stream, and Playlist Multimedia Player supporting **4 operational modes** (`video`, `audio`, `stream`, `playlist`), **4 architectural surfaces** (`material`, `outline`, `neumorphic`, `skeuomorphic`) + `trueGlass`, automatic **Color Checker** dominant-artwork ambient lighting (`useDominantColor`), **Web Media Session API** hardware-key sync, WebVTT `[CC]` subtitles, **YouTube / Vimeo / Spotify / SoundCloud** auto-embed detection, HLS/DASH engine hooks (`onAttachStreamEngine`), and the **Vanguard Multimedia Info Modal**.',
      },
    },
  },
  argTypes: {
    // 1. PLAYER MODE, SOURCE & PLAYLIST ENGINE
    mode: {
      control: 'inline-radio',
      options: ['video', 'audio', 'stream', 'playlist'],
      description:
        "Primary presentation & stage mode (`'video'` cinema viewport, `'audio'` Color-Checker album stage, `'stream'` live broadcast, or `'playlist'` split queue).",
      table: {
        category: 'Mode, Source & Playlist',
        defaultValue: { summary: "'video'" },
        type: { summary: "'video' | 'audio' | 'stream' | 'playlist'" },
      },
    },
    src: {
      control: 'select',
      options: Object.keys(SOURCE_STREAM_CATALOG),
      mapping: SOURCE_STREAM_CATALOG,
      description:
        'Curated stream & platform presets (Sci-Fi MP4, Stargate Official YouTube Trailer, Sintel 4K). Paste any custom URL in **`src (custom URL)`** below.',
      table: {
        category: 'Mode, Source & Playlist',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    customSrcUrl: {
      name: 'src (custom URL)',
      control: 'text',
      description:
        'Optional custom `.mp4`, `.m3u8`, `.mp3`, YouTube, Vimeo, Spotify, or SoundCloud URL overriding the `src` preset above.',
      table: {
        category: 'Mode, Source & Playlist',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    mimeType: {
      control: 'text',
      description: "Optional explicit MIME type override (e.g., `'video/mp4'`, `'audio/flac'`, `'application/vnd.apple.mpegurl'`).",
      table: {
        category: 'Mode, Source & Playlist',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    mediaPlaylist: {
      control: false,
      description:
        'Accepts either a `MediaPlaylistSchema` object (`{ id, title, initialTrackIndex, items }`) or a flat `MediaTrackItem[]` array. Toggle **`mediaPlaylist (preset)`** below to test.',
      table: {
        category: 'Mode, Source & Playlist',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'MediaPlaylistSchema | MediaTrackItem[]' },
      },
    },
    usePlaylistPreset: {
      name: 'mediaPlaylist (preset)',
      control: 'boolean',
      description: 'Virtual toggle injecting the 3-track mixed-modality `MediaPlaylistSchema` (Solaris Audio + Stargate Video + SGC Live Stream).',
      table: {
        category: 'Mode, Source & Playlist',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    activeTrackIndex: {
      control: false,
      description: 'Controlled zero-based index of the active track in `mediaPlaylist`. Omit to use `defaultTrackIndex`.',
      table: {
        category: 'Mode, Source & Playlist',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'number' },
      },
    },
    defaultTrackIndex: {
      control: { type: 'number', min: 0, max: 10, step: 1 },
      description: 'Initial zero-based track index when `mediaPlaylist` operates in uncontrolled mode.',
      table: {
        category: 'Mode, Source & Playlist',
        defaultValue: { summary: '0' },
        type: { summary: 'number' },
      },
    },

    // 2. TRACK, CINEMA & STREAM METADATA
    title: {
      control: 'text',
      description: 'Primary media title displayed in the header bar, playlist, and Vanguard Info Modal.',
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: "'Untitled Media'" }, type: { summary: 'string' } },
    },
    songTitle: {
      control: 'text',
      description: 'Audio track title override (takes display priority in `audio` mode).',
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: "''" }, type: { summary: 'string' } },
    },
    artist: {
      control: 'text',
      description: 'Recording artist, composer, director, or broadcast network name.',
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: "''" }, type: { summary: 'string' } },
    },
    album: {
      control: 'text',
      description: 'Album, EP, or studio session title rendered above `songTitle` in `audio` mode.',
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: "''" }, type: { summary: 'string' } },
    },
    movieName: {
      control: 'text',
      description: 'Feature film title displayed in video headers and the Vanguard Info Modal.',
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: "''" }, type: { summary: 'string' } },
    },
    showName: {
      control: 'text',
      description: 'Series / TV show title displayed alongside `seasonEpisode`.',
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: "''" }, type: { summary: 'string' } },
    },
    seasonEpisode: {
      control: 'text',
      description: "Season and episode identifier (e.g., `'S02 • E04'`).",
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: "''" }, type: { summary: 'string' } },
    },
    coverArt: {
      control: 'select',
      options: Object.keys(COVER_ART_CATALOG),
      mapping: COVER_ART_CATALOG,
      description:
        'Clean artwork preset selector for square album cover or theatrical poster (sampled by `enableColorChecker`). Use **`coverArt (custom URL)`** below for external links.',
      table: {
        category: 'Track & Cinema Metadata',
        defaultValue: { summary: "'/posters/stargate-poster.jpg'" },
        type: { summary: 'string' },
      },
    },
    customCoverArtUrl: {
      name: 'coverArt (custom URL)',
      control: 'text',
      description: 'Optional external `https://...` image URL overriding the `coverArt` preset.',
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: "''" }, type: { summary: 'string' } },
    },
    backdropUrl: {
      control: 'select',
      options: Object.keys(BACKDROP_ART_CATALOG),
      mapping: BACKDROP_ART_CATALOG,
      description:
        'Clean widescreen 16:9 poster/fanart preset selector. Use **`backdropUrl (custom URL)`** below for external links.',
      table: {
        category: 'Track & Cinema Metadata',
        defaultValue: { summary: "'/backdrops/stargate-fanart.jpg'" },
        type: { summary: 'string' },
      },
    },
    customBackdropUrl: {
      name: 'backdropUrl (custom URL)',
      control: 'text',
      description: 'Optional external `https://...` image URL overriding the `backdropUrl` preset.',
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: "''" }, type: { summary: 'string' } },
    },
    year: {
      control: 'text',
      description: 'Release or production year (accepts `string` or `number` in code).',
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: "''" }, type: { summary: 'string | number' } },
    },
    contentRating: {
      control: 'text',
      description: "Maturity or advisory badge (e.g., `'PG-13'`, `'TV-MA'`, `'CLEAN'`).",
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: "''" }, type: { summary: 'string' } },
    },
    rating: {
      control: { type: 'range', min: 0, max: 10, step: 0.1 },
      description: 'Critic or audience score displayed inside the Vanguard Info Modal.',
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: '0' }, type: { summary: 'number' } },
    },
    synopsis: {
      control: 'text',
      description: 'Plot summary, liner notes, or episode description rendered inside the Vanguard Info Modal.',
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: "''" }, type: { summary: 'string' } },
    },
    totalTime: {
      control: 'text',
      description: "Formatted duration badge for playlist items (e.g., `'12:14'` or `'LIVE'`).",
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: "''" }, type: { summary: 'string' } },
    },
    durationSeconds: {
      control: { type: 'number', min: 0, max: 14400, step: 5 },
      description: 'Fallback duration in seconds prior to `<audio>`/`<video>` metadata load.',
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: '0' }, type: { summary: 'number' } },
    },
    genres: {
      control: false,
      description: 'Array of genre strings displayed inside the Vanguard Info Modal.',
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: '[]' }, type: { summary: 'string[]' } },
    },
    cast: {
      control: false,
      description: 'Cast/performer credits (`Array<{ name, role?, avatarUrl? }>`) rendered in the Vanguard Info Modal.',
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: '[]' }, type: { summary: 'MediaCastCredit[]' } },
    },
    subtitles: {
      control: false,
      description: 'WebVTT subtitle tracks (`Array<{ id, src, srclang, label, default? }>`). Toggle **`subtitles (sample VTT)`** below.',
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: '[]' }, type: { summary: 'MediaSubtitleTrack[]' } },
    },
    enableSampleSubtitles: {
      name: 'subtitles (sample VTT)',
      control: 'boolean',
      description: 'Virtual toggle attaching Stargate English & French WebVTT tracks to test the `[CC]` header pill.',
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    chapters: {
      control: false,
      description: 'Chapter markers (`Array<{ id, title, startTimeSeconds }>`) rendered on the scrub bar and Info Modal.',
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: '[]' }, type: { summary: 'MediaChapter[]' } },
    },
    streamSpecs: {
      control: false,
      description: 'Technical codec/resolution telemetry (`{ codec, resolution, spatialOrHdr, bitrateOrMode }`).',
      table: { category: 'Track & Cinema Metadata', defaultValue: { summary: 'undefined' }, type: { summary: 'MediaStreamSpecs' } },
    },
    streamSpecsPreset: {
      name: 'streamSpecs (preset)',
      control: 'select',
      options: ['uhdCinema', 'losslessFlac', 'liveHls', 'none'],
      description: 'Virtual selector populating `streamSpecs` badges.',
      table: {
        category: 'Track & Cinema Metadata',
        defaultValue: { summary: "'uhdCinema'" },
        type: { summary: "'uhdCinema' | 'losslessFlac' | 'liveHls' | 'none'" },
      },
    },

    // 3. CONTROLS VISIBILITY, CHROME & PLAYBACK BEHAVIOR
    controlsBehavior: {
      control: 'inline-radio',
      options: ['hover-slide', 'auto-hide', 'static'],
      description:
        "Controls dock motion while video is **actively playing** on viewports `> 600px`: `'hover-slide'` slides away when the cursor leaves the player, `'auto-hide'` hides after `controlsHideDelayMs` of pointer inactivity even while hovering, and `'static'` pins the bar below the video.",
      table: {
        category: 'Controls & Playback Behavior',
        defaultValue: { summary: "'hover-slide'" },
        type: { summary: "'static' | 'hover-slide' | 'auto-hide'" },
      },
    },
    controlsHideDelayMs: {
      control: { type: 'range', min: 1000, max: 6000, step: 200 },
      description: "Idle timeout in milliseconds before hiding controls when `controlsBehavior='auto-hide'`.",
      table: { category: 'Controls & Playback Behavior', defaultValue: { summary: '2800' }, type: { summary: 'number' } },
    },
    transparentControls: {
      control: 'boolean',
      description: 'Renders the video overlay `MediaControls` dock with translucent frosted-glass optics.',
      table: { category: 'Controls & Playback Behavior', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    showInfoButton: {
      control: 'boolean',
      description: 'Shows the `ⓘ Info` pill in `MediaPlayerHeader` that opens `MediaPlayerInfoModal`.',
      table: { category: 'Controls & Playback Behavior', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    showFullscreenButton: {
      control: 'boolean',
      description: 'Shows the native Fullscreen (`⤢`) toggle button in `MediaPlayerHeader`.',
      table: { category: 'Controls & Playback Behavior', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    showPiPButton: {
      control: 'boolean',
      description: 'Shows the Picture-in-Picture (`⧉`) button on native HTML5 video streams.',
      table: { category: 'Controls & Playback Behavior', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    showPlaylistDrawer: {
      control: 'boolean',
      description: 'Allows toggling and rendering the `MediaPlayerPlaylist` queue sidebar when multiple tracks exist.',
      table: { category: 'Controls & Playback Behavior', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    enableColorChecker: {
      control: 'boolean',
      description: 'Automatically extracts the dominant RGB color from `coverArt`/`backdropUrl` to tint ambient lighting and controls.',
      table: { category: 'Controls & Playback Behavior', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    enableMediaSession: {
      control: 'boolean',
      description: 'Synchronizes metadata, artwork, and hardware media keys with `navigator.mediaSession`.',
      table: { category: 'Controls & Playback Behavior', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    autoPlay: {
      control: 'boolean',
      description: 'Attempts automatic playback on mount or track switch.',
      table: { category: 'Controls & Playback Behavior', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    autoAdvancePlaylist: {
      control: 'boolean',
      description: 'Automatically advances to the next item in `mediaPlaylist` when a track ends.',
      table: { category: 'Controls & Playback Behavior', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    loop: {
      control: 'boolean',
      description: 'Loops the current track (or wraps around the end of `mediaPlaylist`).',
      table: { category: 'Controls & Playback Behavior', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    shuffle: {
      control: 'boolean',
      description: 'Randomizes track selection when advancing through `mediaPlaylist`.',
      table: { category: 'Controls & Playback Behavior', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    defaultVolume: {
      control: { type: 'range', min: 0, max: 1, step: 0.05 },
      description: 'Initial audio volume (`0` to `1`).',
      table: { category: 'Controls & Playback Behavior', defaultValue: { summary: '1' }, type: { summary: 'number' } },
    },
    defaultMuted: {
      control: 'boolean',
      description: 'Initial mute state on mount.',
      table: { category: 'Controls & Playback Behavior', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    seekStepSeconds: {
      control: { type: 'number', min: 1, max: 60, step: 1 },
      description: 'Seek step in seconds forwarded to Rewind and Forward buttons.',
      table: { category: 'Controls & Playback Behavior', defaultValue: { summary: '10' }, type: { summary: 'number' } },
    },

    // 4. DIMENSIONS & TURNKEY SLOT OVERRIDES
    width: {
      control: 'text',
      description: "Explicit CSS width applied to `MediaPlayer` (e.g., `'100%'`, `'960px'`, `840`).",
      table: { category: 'Dimensions & Slots', defaultValue: { summary: "'100%'" }, type: { summary: 'string | number' } },
    },
    height: {
      control: 'text',
      description: "Optional explicit CSS height applied to `MediaPlayer` (e.g., `'540px'`).",
      table: { category: 'Dimensions & Slots', defaultValue: { summary: "'auto'" }, type: { summary: 'string | number' } },
    },
    headerNode: {
      control: false,
      description: 'Custom `ReactNode` overriding `MediaPlayerHeader` in turnkey mode.',
      table: { category: 'Dimensions & Slots', defaultValue: { summary: 'undefined' }, type: { summary: 'ReactNode' } },
    },
    controlsNode: {
      control: false,
      description: 'Custom `ReactNode` overriding `MediaPlayerControlsOverlay` in turnkey mode.',
      table: { category: 'Dimensions & Slots', defaultValue: { summary: 'undefined' }, type: { summary: 'ReactNode' } },
    },
    playlistNode: {
      control: false,
      description: 'Custom `ReactNode` overriding `MediaPlayerPlaylist` in turnkey mode.',
      table: { category: 'Dimensions & Slots', defaultValue: { summary: 'undefined' }, type: { summary: 'ReactNode' } },
    },

    // 5. DESIGN ARCHITECTURE, TRUEGLASS, THEME & 3D EXTRUSION
    design: {
      control: 'select',
      options: ['material', 'outline', 'neumorphic', 'skeuomorphic'],
      description: 'Enterprise architectural design variant governing player chassis and nested `MediaControls`.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'material'" },
        type: { summary: "'material' | 'outline' | 'neumorphic' | 'skeuomorphic'" },
      },
    },
    variant: {
      control: 'select',
      options: ['material', 'outline', 'neumorphic', 'skeuomorphic'],
      description: 'Backwards-compatible alias for `design`. When `design` is provided, `design` takes precedence.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'material'" },
        type: { summary: "'material' | 'outline' | 'neumorphic' | 'skeuomorphic'" },
      },
    },
    trueGlass: {
      control: 'boolean',
      description: 'Enables Apotheosis frosted glassmorphism (`backdrop-filter: blur(26px) saturate(1.75)` + noise grain).',
      table: { category: 'Design & Theming', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    dropShadow: {
      control: 'text',
      description: 'Explicit CSS `box-shadow` override applied to the root player chassis.',
      table: { category: 'Design & Theming', defaultValue: { summary: "''" }, type: { summary: 'string' } },
    },
    fontFamily: {
      control: 'text',
      description: 'Custom CSS `font-family` string applied across player chrome and modals.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: '"Bodoni Moda Variable", "Inter", -apple-system, sans-serif' },
        type: { summary: 'string' },
      },
    },
    darkMode: {
      control: 'boolean',
      description: 'Renders the player in dark mode (`true` by default for cinema contrast).',
      table: { category: 'Design & Theming', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    darkModeColors: {
      control: false,
      description: 'Dynamic light/dark fallback brand accent colors when `enableColorChecker` or explicit accents are omitted.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "{ light: '#4f46e5', dark: '#6366f1' }" },
        type: { summary: '{ light: string; dark: string }' },
      },
    },
    brandLightColor: {
      name: 'darkModeColors.light',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.light`.',
      table: { category: 'Design & Theming', defaultValue: { summary: "'#4f46e5'" }, type: { summary: 'string' } },
    },
    brandDarkColor: {
      name: 'darkModeColors.dark',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.dark`.',
      table: { category: 'Design & Theming', defaultValue: { summary: "'#38bdf8'" }, type: { summary: 'string' } },
    },
    accentColor: {
      control: 'color',
      description: 'Explicit accent color override in light mode (bypasses `enableColorChecker` when set).',
      table: { category: 'Design & Theming', defaultValue: { summary: "''" }, type: { summary: 'string' } },
    },
    darkAccentColor: {
      control: 'color',
      description: 'Explicit accent color override in dark mode (bypasses `enableColorChecker` when set).',
      table: { category: 'Design & Theming', defaultValue: { summary: "''" }, type: { summary: 'string' } },
    },
    backgroundColor: {
      control: 'color',
      description: 'Explicit player surface background override in light mode.',
      table: { category: 'Design & Theming', defaultValue: { summary: "'#e4ebf5'" }, type: { summary: 'string' } },
    },
    darkBackgroundColor: {
      control: 'color',
      description: 'Explicit player surface background override in dark mode.',
      table: { category: 'Design & Theming', defaultValue: { summary: "'#0b0d13'" }, type: { summary: 'string' } },
    },
    textColor: {
      control: 'color',
      description: 'Explicit foreground text color override in light mode.',
      table: { category: 'Design & Theming', defaultValue: { summary: "'#0f172a'" }, type: { summary: 'string' } },
    },
    darkTextColor: {
      control: 'color',
      description: 'Explicit foreground text color override in dark mode.',
      table: { category: 'Design & Theming', defaultValue: { summary: "'#f8fafc'" }, type: { summary: 'string' } },
    },
    elevation: {
      control: { type: 'range', min: 2, max: 24, step: 1 },
      description: 'Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic surfaces.',
      table: { category: '3D Extrusion (Neu/Skeuo)', defaultValue: { summary: '10' }, type: { summary: 'number' } },
    },
    neuIntensity: {
      control: { type: 'range', min: 0.1, max: 2, step: 0.1 },
      description: 'Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity.',
      table: { category: '3D Extrusion (Neu/Skeuo)', defaultValue: { summary: '1' }, type: { summary: 'number' } },
    },
    lightSource: {
      control: 'select',
      options: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
      description: 'Global lighting direction for Neumorphic and Skeuomorphic shadows.',
      table: {
        category: '3D Extrusion (Neu/Skeuo)',
        defaultValue: { summary: "'top-left'" },
        type: { summary: "'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'" },
      },
    },

    // 6. LIFECYCLE & STREAM ENGINE CALLBACKS
    onPlay: {
      control: false,
      description: 'Fired when playback starts, receiving `MediaPlayerStateSnapshot`.',
      table: { category: 'Callbacks & Stream Engine', defaultValue: { summary: 'undefined' }, type: { summary: '(snapshot: MediaPlayerStateSnapshot) => void' } },
    },
    onPause: {
      control: false,
      description: 'Fired when playback pauses, receiving `MediaPlayerStateSnapshot`.',
      table: { category: 'Callbacks & Stream Engine', defaultValue: { summary: 'undefined' }, type: { summary: '(snapshot: MediaPlayerStateSnapshot) => void' } },
    },
    onEnded: {
      control: false,
      description: 'Fired when playback completes (after any playlist auto-advance).',
      table: { category: 'Callbacks & Stream Engine', defaultValue: { summary: 'undefined' }, type: { summary: '(snapshot: MediaPlayerStateSnapshot) => void' } },
    },
    onTrackChange: {
      control: false,
      description: 'Fired whenever the active playlist track changes.',
      table: { category: 'Callbacks & Stream Engine', defaultValue: { summary: 'undefined' }, type: { summary: '(track: MediaTrackItem, index: number) => void' } },
    },
    onTimeUpdate: {
      control: false,
      description: 'Fired as `currentTime` updates during playback.',
      table: { category: 'Callbacks & Stream Engine', defaultValue: { summary: 'undefined' }, type: { summary: '(seconds: number, snapshot: MediaPlayerStateSnapshot) => void' } },
    },
    onVolumeChange: {
      control: false,
      description: 'Fired when volume or mute state changes.',
      table: { category: 'Callbacks & Stream Engine', defaultValue: { summary: 'undefined' }, type: { summary: '(volume: number, muted: boolean) => void' } },
    },
    onRateChange: {
      control: false,
      description: 'Fired when the playback speed multiplier changes.',
      table: { category: 'Callbacks & Stream Engine', defaultValue: { summary: 'undefined' }, type: { summary: '(rate: number) => void' } },
    },
    onFullscreenChange: {
      control: false,
      description: 'Fired when native browser Fullscreen enters or exits.',
      table: { category: 'Callbacks & Stream Engine', defaultValue: { summary: 'undefined' }, type: { summary: '(isFullscreen: boolean) => void' } },
    },
    onAmbientColorChange: {
      control: false,
      description: 'Fired whenever `enableColorChecker` resolves a new dominant ambient color for the active track.',
      table: { category: 'Callbacks & Stream Engine', defaultValue: { summary: 'undefined' }, type: { summary: '(color: string, track: MediaTrackItem) => void' } },
    },
    onAttachStreamEngine: {
      control: false,
      description:
        'Hook for attaching external MSE libraries (`hls.js` or `dashjs`) when `detectMediaSourceInfo` detects `.m3u8` (`hls`) or `.mpd` (`dash`) streams. Return an optional cleanup function.',
      table: {
        category: 'Callbacks & Stream Engine',
        defaultValue: { summary: 'undefined' },
        type: { summary: "(el: HTMLMediaElement, src: string, platform: 'hls' | 'dash') => void | (() => void)" },
      },
    },
    onError: {
      control: false,
      description: 'Fired if the underlying `<audio>` or `<video>` element encounters a decode/network error.',
      table: { category: 'Callbacks & Stream Engine', defaultValue: { summary: 'undefined' }, type: { summary: '(message: string, track: MediaTrackItem) => void' } },
    },

    // 7. UNIVERSAL ATTRIBUTES
    asChild: {
      control: 'boolean',
      description: 'Delegates root wrapper element rendering to its immediate child via Radix Slot.',
      table: { category: 'Universal Attributes', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    children: {
      control: false,
      description: 'Composite child elements when building custom layouts inside `<MediaPlayer.Root>`.',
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
    mode: 'video',
    design: 'skeuomorphic',
    variant: 'skeuomorphic',
    trueGlass: false,
    darkMode: true,
    src: 'Sci-Fi Cinema MP4 (Tears of Steel • 12m 14s)' as unknown as string,
    customSrcUrl: '',
    title: 'Stargate',
    songTitle: '',
    movieName: 'Stargate',
    showName: '',
    seasonEpisode: '',
    artist: 'Roland Emmerich',
    album: '',
    year: '1994',
    contentRating: 'PG-13',
    rating: 8.4,
    synopsis:
      'An interstellar teleportation device, unearthed at Giza in 1928, leads Colonel Jack O’Neil and Egyptologist Dr. Daniel Jackson through a wormhole to the desert world of Abydos—where they must liberate an ancient civilization from the alien sun-god Ra.',
    coverArt: 'Stargate (1994) Poster' as unknown as string,
    customCoverArtUrl: '',
    backdropUrl: 'Stargate Event Horizon (16:9)' as unknown as string,
    customBackdropUrl: '',
    totalTime: '12:14',
    durationSeconds: 734,
    defaultTrackIndex: 0,
    controlsBehavior: 'hover-slide',
    controlsHideDelayMs: 2400,
    transparentControls: true,
    showInfoButton: true,
    showFullscreenButton: true,
    showPiPButton: true,
    showPlaylistDrawer: true,
    enableColorChecker: true,
    enableMediaSession: true,
    autoPlay: false,
    autoAdvancePlaylist: true,
    loop: true,
    shuffle: false,
    defaultVolume: 0.85,
    defaultMuted: false,
    seekStepSeconds: 15,
    width: '100%',
    height: '',
    dropShadow: '',
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    brandLightColor: '#4f46e5',
    brandDarkColor: '#38bdf8',
    accentColor: '',
    darkAccentColor: '',
    backgroundColor: '#e4ebf5',
    darkBackgroundColor: '#0b0d13',
    textColor: '#0f172a',
    darkTextColor: '#f8fafc',
    elevation: 10,
    neuIntensity: 1,
    lightSource: 'top-left',
    asChild: false,
    id: '',
    className: '',
    usePlaylistPreset: false,
    streamSpecsPreset: 'uhdCinema',
    enableSampleSubtitles: true,
  },
};

export default meta;
type Story = StoryObj<MediaPlayerStoryProps>;

// ---------------------------------------------------------------------------
// 1. INTERACTIVE PLAYGROUND (STARGATE SHOWCASE + VERIFIED controlsBehavior)
// ---------------------------------------------------------------------------
export const Playground: Story = {
  render: ({
    usePlaylistPreset = false,
    streamSpecsPreset = 'uhdCinema',
    enableSampleSubtitles = true,
    customSrcUrl,
    customCoverArtUrl,
    customBackdropUrl,
    brandLightColor,
    brandDarkColor,
    songTitle,
    movieName,
    showName,
    seasonEpisode,
    album,
    height,
    dropShadow,
    accentColor,
    darkAccentColor,
    id,
    className,
    ...args
  }) => {
    const playerRef = useRef<MediaPlayerHandle>(null);
    const playerStageWrapRef = useRef<HTMLDivElement>(null);
    const synthAudioUri = useMemo(() => createSciFiSynthSuiteWavDataUri(), []);
    const showcasePlaylist = useMemo(() => buildShowcasePlaylist(synthAudioUri), [synthAudioUri]);

    const behaviorHint =
      args.mode === 'audio'
        ? 'Audio mode always anchors a static 2-tier deck below the album stage.'
        : args.controlsBehavior === 'static'
          ? 'controlsBehavior="static" -> Dock stays permanently anchored below the video.'
          : args.controlsBehavior === 'auto-hide'
            ? `controlsBehavior="auto-hide" -> Press Play and hold mouse still for ${args.controlsHideDelayMs}ms to watch the dock auto-hide!`
            : 'controlsBehavior="hover-slide" -> Press Play, then move your cursor outside the video frame to slide the dock away!';

    const [telemetry, setTelemetry] = useState(behaviorHint);

    // Sync status banner & re-arm visibility timer whenever controlsBehavior changes in Storybook Controls
    useEffect(() => {
      setTelemetry(behaviorHint);
      const rootEl = playerStageWrapRef.current?.querySelector('.mito-mplayer-root');
      if (rootEl) {
        rootEl.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
      }
    }, [behaviorHint, args.controlsBehavior, args.controlsHideDelayMs]);

    const isDark = Boolean(args.darkMode);
    const resolvedSrc =
      customSrcUrl && customSrcUrl.trim().length > 0
        ? customSrcUrl.trim()
        : args.mode === 'audio' &&
            (!args.src || args.src === TEARS_OF_STEEL_SCI_FI_MP4)
          ? synthAudioUri
          : args.src;

    const resolvedCover =
      customCoverArtUrl && customCoverArtUrl.trim().length > 0
        ? customCoverArtUrl.trim()
        : args.coverArt || undefined;

    const resolvedBackdrop =
      customBackdropUrl && customBackdropUrl.trim().length > 0
        ? customBackdropUrl.trim()
        : args.backdropUrl || undefined;

    return (
      <div
        style={{
          padding: '28px',
          borderRadius: '22px',
          backgroundColor: isDark ? '#070a12' : '#e4ebf5',
        }}
      >
        <PlayerTelemetryBar
          darkMode={isDark}
          status={telemetry}
          actions={
            <>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#4f46e5"
                textColor="#ffffff"
                darkBackgroundColor="#38bdf8"
                darkTextColor="#090d16"
                onClick={() => playerRef.current?.togglePlay()}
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
                onClick={() => playerRef.current?.openInfoModal()}
              >
                Ref: Open Stargate Info
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#0f172a"
                textColor="#ffffff"
                darkBackgroundColor="#1e293b"
                darkTextColor="#f8fafc"
                onClick={() => {
                  const snap = playerRef.current?.getPlayerState();
                  if (snap) {
                    setTelemetry(
                      `getPlayerState() → "${snap.activeTrack.title}" • playing=${snap.isPlaying} • dock=${args.controlsBehavior} • ambient=${snap.ambientColor}`
                    );
                  }
                }}
              >
                Read Snapshot
              </Button>
            </>
          }
        />

        <div ref={playerStageWrapRef} style={{ maxWidth: '940px', margin: '0 auto' }}>
          <MediaPlayer
            ref={playerRef}
            {...args}
            src={resolvedSrc}
            coverArt={resolvedCover}
            backdropUrl={resolvedBackdrop}
            songTitle={songTitle || undefined}
            movieName={movieName || undefined}
            showName={showName || undefined}
            seasonEpisode={seasonEpisode || undefined}
            album={album || undefined}
            height={height || undefined}
            dropShadow={dropShadow || undefined}
            accentColor={accentColor || undefined}
            darkAccentColor={darkAccentColor || undefined}
            id={id || undefined}
            className={className || undefined}
            mediaPlaylist={
              usePlaylistPreset || args.mode === 'playlist' ? showcasePlaylist : undefined
            }
            streamSpecs={STREAM_SPECS_PRESETS[streamSpecsPreset]}
            subtitles={
              enableSampleSubtitles
                ? [
                    {
                      id: 'en',
                      src: EN_SUBTITLES_VTT,
                      srclang: 'en',
                      label: 'English (CC)',
                      default: true,
                    },
                    { id: 'fr', src: FR_SUBTITLES_VTT, srclang: 'fr', label: 'Français' },
                  ]
                : undefined
            }
            genres={['Sci-Fi', 'Action', 'Adventure']}
            cast={[
              { name: 'Kurt Russell', role: "Col. Jonathan 'Jack' O'Neil" },
              { name: 'James Spader', role: 'Dr. Daniel Jackson' },
              { name: 'Jaye Davidson', role: 'Ra' },
              { name: 'Alexis Cruz', role: 'Skaara' },
            ]}
            chapters={[
              { id: 'sg-1', title: 'I. Giza Excavation (1928)', startTimeSeconds: 0 },
              { id: 'sg-2', title: 'II. Seventh Symbol Unlocked', startTimeSeconds: 180 },
              { id: 'sg-3', title: 'III. Abydos Pyramid', startTimeSeconds: 420 },
            ]}
            darkModeColors={
              brandLightColor || brandDarkColor
                ? { light: brandLightColor || '#4f46e5', dark: brandDarkColor || '#38bdf8' }
                : undefined
            }
            onPlay={(s) =>
              setTelemetry(
                `Playing "${s.activeTrack.title}" — ${
                  args.controlsBehavior === 'hover-slide'
                    ? 'move cursor outside player to slide dock away!'
                    : args.controlsBehavior === 'auto-hide'
                      ? `keep cursor still for ${args.controlsHideDelayMs}ms to auto-hide dock!`
                      : 'static dock remains pinned.'
                }`
              )
            }
            onPause={(s) =>
              setTelemetry(`Paused "${s.activeTrack.title}" — controls dock pinned visible while paused.`)
            }
            onTrackChange={(trk, idx) =>
              setTelemetry(`onTrackChange(index=${idx}, title="${trk.title}")`)
            }
            onAmbientColorChange={(col, trk) =>
              setTelemetry(`Color Checker sampled "${col}" from "${trk.title}" artwork`)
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
          'Interactive **Stargate (1994)** workbench exposing all 79 `MediaPlayer` props with clean preset selectors for `src`, `coverArt`, and `backdropUrl`. Press **Play** to test `controlsBehavior` (`hover-slide` slides away on pointer leave, `auto-hide` hides after `controlsHideDelayMs` of idle pointer, and `static` anchors the bar permanently), or switch `src` to **Stargate (1994) Official Trailer (YouTube Embed)**.',
      },
      source: {
        code: `import React, { useRef } from 'react';
import { MediaPlayer, type MediaPlayerHandle } from '@emeraldemperaur/mito-ui';

export const StargateCinemaPlayer = () => {
  const playerRef = useRef<MediaPlayerHandle>(null);

  return (
    <MediaPlayer
      ref={playerRef}
      mode="video"
      design="skeuomorphic"
      controlsBehavior="hover-slide"
      transparentControls
      darkMode
      src="https://cdn.home-server.lan/movies/stargate-1994-4k.mp4"
      movieName="Stargate"
      title="Stargate"
      artist="Roland Emmerich"
      year={1994}
      contentRating="PG-13"
      rating={8.4}
      coverArt="https://image.tmdb.org/t/p/w500/435v2c4e2X9bf2tF65A2oB4dG5z.jpg"
      backdropUrl="https://image.tmdb.org/t/p/w1280/s3TBrRGB1iav7gFOCNx3H31MoES.jpg"
      synopsis="An interstellar teleportation device, unearthed at Giza in 1928, leads Colonel Jack O’Neil and Egyptologist Dr. Daniel Jackson through a wormhole to the desert world of Abydos."
      streamSpecs={{ resolution: '4K UHD', spatialOrHdr: 'Dolby Vision • Atmos', codec: 'HEVC' }}
      subtitles={[
        { id: 'en', src: '/subs/stargate.en.vtt', srclang: 'en', label: 'English (CC)', default: true },
        { id: 'fr', src: '/subs/stargate.fr.vtt', srclang: 'fr', label: 'Français' },
      ]}
    />
  );
};`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 2. VARIANT: NEUMORPHIC + TRUEGLASS AUDIO MODE (COLOR CHECKER & MEDIA SESSION)
// ---------------------------------------------------------------------------
export const NeumorphicAudioColorChecker: Story = {
  render: () => {
    const synthAudioUri = useMemo(() => createSciFiSynthSuiteWavDataUri(), []);
    const [paletteIdx, setPaletteIdx] = useState(0);
    const [status, setStatus] = useState(
      'Click Play for the 16-second sci-fi arpeggio & synth pad, or click "Swap Album Cover" to watch `enableColorChecker` re-tint the aura!'
    );

    const albums = useMemo(
      () => [
        {
          songTitle: 'Solaris Acoustic Suite',
          artist: 'Vanguard Chamber Ensemble',
          album: 'Aphelion Sessions (Deluxe)',
          cover: SOLARIS_COVER,
        },
        {
          songTitle: 'Overture to Abydos',
          artist: 'David Arnold & Sinfonia of London',
          album: 'Stargate (Original Motion Picture Soundtrack)',
          cover: STARGATE_KEY_POSTER,
        },
        {
          songTitle: 'Sub-Zero Telemetry',
          artist: 'Lumon Modular Collective',
          album: 'Kier Acoustic Tapes',
          cover: makeKeyArtDataUri('KIER TAPES', 'DOLBY ATMOS', '#064e3b', '#022c22', '#10b981'),
        },
      ],
      []
    );

    const activeAlbum = albums[paletteIdx % albums.length];

    return (
      <div
        style={{
          padding: '32px',
          borderRadius: '24px',
          background:
            'radial-gradient(circle at 20% 20%, rgba(99, 102, 241, 0.25) 0%, transparent 50%), #090d16',
        }}
      >
        <PlayerTelemetryBar
          darkMode
          status={status}
          actions={
            <Button
              variant="material"
              darkMode
              backgroundColor="#a855f7"
              darkBackgroundColor="#a855f7"
              textColor="#ffffff"
              darkTextColor="#ffffff"
              onClick={() => setPaletteIdx((i) => i + 1)}
            >
              Swap Album Cover (Test Color Checker)
            </Button>
          }
        />

        <div style={{ maxWidth: '780px', margin: '0 auto' }}>
          <MediaPlayer
            mode="audio"
            design="neumorphic"
            trueGlass
            darkMode
            enableColorChecker
            enableMediaSession
            loop
            src={synthAudioUri}
            mimeType="audio/wav"
            songTitle={activeAlbum.songTitle}
            artist={activeAlbum.artist}
            album={activeAlbum.album}
            totalTime="00:16"
            durationSeconds={16}
            year={2026}
            rating={4.9}
            coverArt={activeAlbum.cover}
            streamSpecs={{
              codec: 'FLAC',
              resolution: '24-bit / 96kHz',
              bitrateOrMode: 'Direct Play',
            }}
            synopsis="Four-chord arpeggiated studio synth & pad progression with zero dynamic compression."
            genres={['Soundtrack', 'Spatial Audio']}
            fontFamily="Inter, system-ui, sans-serif"
            onAmbientColorChange={(hex) =>
              setStatus(`useDominantColor sampled "${hex}" from "${activeAlbum.album}" cover art.`)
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
          'Apple / YouTube Music inspired `mode="audio"` player using `design="neumorphic"`, `trueGlass`, `enableColorChecker` (dynamically re-tinting the radial stage aura and `MediaControls` accent from `coverArt`), and `enableMediaSession`.',
      },
      source: {
        code: `import React from 'react';
import { MediaPlayer } from '@emeraldemperaur/mito-ui';

export const LosslessAudioPlayer = () => (
  <MediaPlayer
    mode="audio"
    design="neumorphic"
    trueGlass
    darkMode
    enableColorChecker
    enableMediaSession
    src="/media/stargate-overture.flac"
    songTitle="Overture to Abydos"
    artist="David Arnold & Sinfonia of London"
    album="Stargate (Original Motion Picture Soundtrack)"
    totalTime="03:48"
    coverArt="/artwork/stargate-ost.jpg"
    streamSpecs={{ codec: 'FLAC', resolution: '24-bit / 96kHz', bitrateOrMode: 'Direct Play' }}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 3. VARIANT: SKEUOMORPHIC CINEMA VIDEO (STARGATE: HOVER-SLIDE vs TRAILER SWITCH)
// ---------------------------------------------------------------------------
export const SkeuomorphicCinemaVideoSubtitles: Story = {
  name: 'Skeuomorphic Cinema Video (Stargate)',
  render: () => {
    const [playOfficialTrailer, setPlayOfficialTrailer] = useState(false);
    const [behavior, setBehavior] = useState<'hover-slide' | 'auto-hide' | 'static'>('hover-slide');
    const [status, setStatus] = useState(
      'Stargate (1994) — Click Play on the 12-minute sci-fi stream and move your cursor off the player to test `hover-slide`, or toggle the Official YouTube Trailer!'
    );

    return (
      <div style={{ padding: '28px', backgroundColor: '#070a12', borderRadius: '22px' }}>
        <PlayerTelemetryBar
          darkMode
          status={status}
          actions={
            <>
              <Button
                variant="material"
                darkMode
                backgroundColor="#0284c7"
                darkBackgroundColor="#38bdf8"
                textColor="#ffffff"
                darkTextColor="#090d16"
                onClick={() => {
                  const next = !playOfficialTrailer;
                  setPlayOfficialTrailer(next);
                  setStatus(
                    next
                      ? 'Switched `src` to Official Stargate (1994) Theatrical Trailer via YouTube Auto-Embed!'
                      : 'Switched `src` to native HTML5 MP4 sci-fi cinema stream with WebVTT [CC] captions.'
                  );
                }}
              >
                {playOfficialTrailer ? 'Switch to Native MP4 + [CC]' : 'Watch Stargate Trailer (YT)'}
              </Button>
              <Button
                variant="outline"
                darkMode
                backgroundColor="#ffffff"
                darkBackgroundColor="#ffffff"
                textColor="#090d16"
                darkTextColor="#090d16"
                onClick={() => {
                  const order: Array<'hover-slide' | 'auto-hide' | 'static'> = [
                    'hover-slide',
                    'auto-hide',
                    'static',
                  ];
                  const next = order[(order.indexOf(behavior) + 1) % order.length];
                  setBehavior(next);
                  setStatus(`Updated controlsBehavior -> "${next}"`);
                }}
              >
                Dock: {behavior}
              </Button>
            </>
          }
        />

        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          <MediaPlayer
            mode="video"
            design="skeuomorphic"
            controlsBehavior={behavior}
            controlsHideDelayMs={2200}
            transparentControls
            darkMode
            loop
            src={playOfficialTrailer ? STARGATE_OFFICIAL_TRAILER_YT : TEARS_OF_STEEL_SCI_FI_MP4}
            movieName="Stargate"
            title="Stargate"
            artist="Roland Emmerich"
            year={1994}
            contentRating="PG-13"
            rating={8.4}
            coverArt={STARGATE_KEY_POSTER}
            backdropUrl={STARGATE_KEY_BACKDROP}
            synopsis="An interstellar teleportation device, unearthed at Giza in 1928, leads Colonel Jack O’Neil and Egyptologist Dr. Daniel Jackson through a wormhole to the desert world of Abydos—where they must liberate an ancient civilization from the alien sun-god Ra."
            genres={['Sci-Fi', 'Action', 'Adventure']}
            cast={[
              { name: 'Kurt Russell', role: "Col. Jonathan 'Jack' O'Neil" },
              { name: 'James Spader', role: 'Dr. Daniel Jackson' },
              { name: 'Jaye Davidson', role: 'Ra' },
              { name: 'Viveca Lindfors', role: 'Catherine Langford' },
            ]}
            streamSpecs={{
              resolution: '4K UHD',
              spatialOrHdr: 'Dolby Vision • Atmos',
              codec: 'HEVC',
              bitrateOrMode: 'Direct Play • 58 Mbps',
            }}
            subtitles={[
              {
                id: 'en',
                src: EN_SUBTITLES_VTT,
                srclang: 'en',
                label: 'English (CC)',
                default: true,
              },
              { id: 'fr', src: FR_SUBTITLES_VTT, srclang: 'fr', label: 'Français' },
            ]}
            chapters={[
              { id: 'sg-1', title: 'I. Giza Excavation (1928)', startTimeSeconds: 0 },
              { id: 'sg-2', title: 'II. Creek Mountain Gate Room', startTimeSeconds: 180 },
              { id: 'sg-3', title: 'III. Abydos Nagada Mines', startTimeSeconds: 420 },
            ]}
            fontFamily="Inter, system-ui, sans-serif"
            onPlay={() =>
              setStatus(
                `Playing Stargate (${behavior}) — ${
                  behavior === 'hover-slide'
                    ? 'move cursor outside player to slide dock away.'
                    : behavior === 'auto-hide'
                      ? 'hold cursor still for 2.2s to auto-hide dock.'
                      : 'static dock stays anchored.'
                }`
              )
            }
            onPause={() => setStatus('Paused — controls dock stays pinned while paused.')}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Home theater **Stargate (1994)** showcase pairing `design="skeuomorphic"`, interactive `controlsBehavior` switching (`hover-slide`, `auto-hide`, `static`), WebVTT `[CC]` caption cycling, the `ⓘ Info` modal, and a 1-click toggle to the official **Stargate (1994)** theatrical trailer.',
      },
      source: {
        code: `import React from 'react';
import { MediaPlayer } from '@emeraldemperaur/mito-ui';

export const StargateHomeTheaterPlayer = () => (
  <MediaPlayer
    mode="video"
    design="skeuomorphic"
    controlsBehavior="hover-slide"
    transparentControls
    width="960px"
    src="https://cdn.home-server.lan/movies/stargate-1994-4k.mp4"
    movieName="Stargate"
    title="Stargate"
    artist="Roland Emmerich"
    year={1994}
    contentRating="PG-13"
    rating={8.4}
    coverArt="https://image.tmdb.org/t/p/w500/435v2c4e2X9bf2tF65A2oB4dG5z.jpg"
    backdropUrl="https://image.tmdb.org/t/p/w1280/s3TBrRGB1iav7gFOCNx3H31MoES.jpg"
    synopsis="An interstellar teleportation device, unearthed at Giza in 1928, leads Colonel Jack O’Neil and Egyptologist Dr. Daniel Jackson through a wormhole to the desert world of Abydos."
    streamSpecs={{ resolution: '4K UHD', spatialOrHdr: 'Dolby Vision • Atmos', codec: 'HEVC' }}
    subtitles={[
      { id: 'en', src: '/subs/stargate.en.vtt', srclang: 'en', label: 'English (CC)', default: true },
      { id: 'fr', src: '/subs/stargate.fr.vtt', srclang: 'fr', label: 'Français' },
    ]}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 4. VARIANT: MATERIAL + TRUEGLASS MIXED-MODALITY PLAYLIST (`mediaPlaylist`)
// ---------------------------------------------------------------------------
export const MaterialMixedModalitiesPlaylist: Story = {
  render: () => {
    const synthAudioUri = useMemo(() => createSciFiSynthSuiteWavDataUri(), []);
    const playlist = useMemo(() => buildShowcasePlaylist(synthAudioUri), [synthAudioUri]);
    const [status, setStatus] = useState(
      'Click tracks in the right-hand drawer to seamlessly morph between Synth-Pad Audio Stage, Stargate 4K Video, and SGC Live Stream!'
    );

    return (
      <div
        style={{
          padding: '28px',
          borderRadius: '24px',
          background:
            'linear-gradient(135deg, #090d16 0%, #1e1b4b 55%, #0f172a 100%)',
        }}
      >
        <PlayerTelemetryBar darkMode status={status} />
        <MediaPlayer
          mode="playlist"
          design="material"
          trueGlass
          darkMode
          mediaPlaylist={playlist}
          fontFamily="Inter, system-ui, sans-serif"
          onTrackChange={(track, idx) =>
            setStatus(
              `Switched to Track #${idx + 1}: "${track.title}" (mediaType="${track.mediaType}")`
            )
          }
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Showcases `mode="playlist"` with `design="material"` and `trueGlass` consuming a mixed-modality `MediaPlaylistSchema` JSON payload—automatically switching between `<MediaPlayerAudioStage />` for audio items and `<MediaPlayerViewport />` for Stargate video & SGC live items.',
      },
      source: {
        code: `import React from 'react';
import { MediaPlayer, type MediaPlaylistSchema } from '@emeraldemperaur/mito-ui';

const playlistJson: MediaPlaylistSchema = {
  id: 'vanguard-showcase-queue',
  title: 'Mito Multimedia Showcase',
  initialTrackIndex: 0,
  items: [
    {
      id: 'audio-flac-01',
      mediaType: 'audio',
      src: 'https://cdn.example.com/audio/solaris-suite.flac',
      title: 'Solaris Acoustic Suite',
      songTitle: 'Solaris Acoustic Suite',
      artist: 'Vanguard Chamber Ensemble',
      album: 'Aphelion Sessions (Deluxe)',
      totalTime: '03:48',
      coverArt: 'https://cdn.example.com/artwork/aphelion-deluxe.jpg',
    },
    {
      id: 'video-stargate-02',
      mediaType: 'video',
      src: 'https://cdn.example.com/movies/stargate-1994.mp4',
      title: 'Stargate',
      movieName: 'Stargate',
      artist: 'Roland Emmerich',
      totalTime: '12:14',
      backdropUrl: 'https://image.tmdb.org/t/p/w1280/s3TBrRGB1iav7gFOCNx3H31MoES.jpg',
    },
  ],
};

export const MixedPlaylistPlayer = () => (
  <MediaPlayer
    mode="playlist"
    design="material"
    trueGlass
    darkMode
    mediaPlaylist={playlistJson}
    onTrackChange={(track, idx) => console.log('Now playing:', idx, track.title)}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 5. VARIANT: OUTLINE COMPOUND ARCHITECTURE (`<MediaPlayer.Root>` + CONTEXT)
// ---------------------------------------------------------------------------
export const OutlineCompoundCustomPlayer: Story = {
  render: () => {
    const [status, setStatus] = useState(
      'Composed via `<MediaPlayer.Root design="outline">` with Sintel 4K Remaster stream and custom `useMediaPlayerContext()` telemetry!'
    );

    return (
      <div style={{ padding: '28px', backgroundColor: '#090d16', borderRadius: '20px' }}>
        <PlayerTelemetryBar darkMode status={status} />
        <div style={{ maxWidth: '880px', margin: '0 auto' }}>
          <MediaPlayer.Root
            mode="video"
            design="outline"
            controlsBehavior="static"
            transparentControls={false}
            darkMode
            darkAccentColor="#38bdf8"
            src={SINTEL_CINEMA_MP4}
            title="Woe's Hollow"
            showName="Severance"
            seasonEpisode="S02 • E04"
            artist="Ben Stiller"
            year={2025}
            contentRating="TV-MA"
            rating={9.2}
            backdropUrl={SEVERANCE_BACKDROP}
            subtitles={[
              {
                id: 'en',
                src: EN_SUBTITLES_VTT,
                srclang: 'en',
                label: 'English (CC)',
                default: true,
              },
            ]}
            streamSpecs={{ codec: 'AV1', resolution: '4K HDR10+', bitrateOrMode: 'Jellyfin NAS' }}
            fontFamily="Inter, system-ui, sans-serif"
            onRateChange={(r) => setStatus(`Playback speed updated to ${r}x`)}
          >
            <div className="mito-mplayer-body">
              <div className="mito-mplayer-stage-col">
                <MediaPlayer.Header>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <strong style={{ fontSize: '0.9rem' }}>Severance • S02E04</strong>
                    <LiveSourceInspectorBadge />
                  </div>
                  <div className="mito-mplayer-top-actions">
                    <span style={{ fontSize: '0.72rem', opacity: 0.8 }}>JELLYFIN DIRECT PLAY</span>
                  </div>
                </MediaPlayer.Header>
                <MediaPlayer.Viewport />
                <MediaPlayer.ControlsOverlay />
              </div>
            </div>
          </MediaPlayer.Root>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates full compound composition (`<MediaPlayer.Root>`, `<MediaPlayer.Header>`, `<MediaPlayer.Viewport>`, `<MediaPlayer.ControlsOverlay>`) with `design="outline"`, `controlsBehavior="static"`, and a custom child badge reading `useMediaPlayerContext()`.',
      },
      source: {
        code: `import React from 'react';
import { MediaPlayer, useMediaPlayerContext } from '@emeraldemperaur/mito-ui';

const CustomCodecPill = () => {
  const { sourceInfo, playbackRate } = useMediaPlayerContext();
  return <span>{sourceInfo.platform.toUpperCase()} • {playbackRate}x</span>;
};

export const CompoundOutlinePlayer = () => (
  <MediaPlayer.Root
    mode="video"
    design="outline"
    controlsBehavior="static"
    transparentControls={false}
    darkMode
    darkAccentColor="#38bdf8"
    src="https://jellyfin.home.lan/Videos/s02e04/stream.mp4"
    title="Woe's Hollow"
    showName="Severance"
    seasonEpisode="S02 • E04"
  >
    <div className="mito-mplayer-body">
      <div className="mito-mplayer-stage-col">
        <MediaPlayer.Header>
          <strong>Severance • S02E04</strong>
          <CustomCodecPill />
        </MediaPlayer.Header>
        <MediaPlayer.Viewport />
        <MediaPlayer.ControlsOverlay />
      </div>
    </div>
  </MediaPlayer.Root>
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 6. PLATFORMS: YOUTUBE (STARGATE TRAILER), VIMEO, SPOTIFY & SOUNDCLOUD EMBEDS
// ---------------------------------------------------------------------------
export const PlatformWebEmbedsShowcase: Story = {
  render: () => {
    const embedCatalog: MediaTrackItem[] = [
      {
        id: 'yt-stargate',
        mediaType: 'video',
        src: STARGATE_OFFICIAL_TRAILER_YT,
        title: 'Stargate (1994) — Official Theatrical Trailer',
        artist: 'MGM Studios • YouTube Auto-Embed via detectMediaSourceInfo()',
        totalTime: '02:31',
        coverArt: STARGATE_KEY_POSTER,
      },
      {
        id: 'yt-lofi',
        mediaType: 'video',
        src: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
        title: 'YouTube Live Stream Embed',
        artist: 'Lofi Girl • Live Stream',
        totalTime: 'LIVE',
        isLive: true,
        coverArt: makeKeyArtDataUri('YOUTUBE', 'LIVE', '#dc2626', '#090d16', '#ef4444'),
      },
      {
        id: 'vimeo-4k',
        mediaType: 'video',
        src: 'https://vimeo.com/76979871',
        title: 'Vimeo Cinema Showcase',
        artist: 'Vimeo Player SDK Auto-Embed',
        totalTime: '01:02',
        coverArt: makeKeyArtDataUri('VIMEO', 'EMBED', '#0284c7', '#090d16', '#38bdf8'),
      },
      {
        id: 'spotify-track',
        mediaType: 'audio',
        src: 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT',
        title: 'Spotify Audio Embed Stage',
        artist: 'Spotify Web Embed Resolver',
        totalTime: '03:33',
        coverArt: makeKeyArtDataUri('SPOTIFY', 'AUDIO', '#15803d', '#090d16', '#22c55e'),
      },
      {
        id: 'soundcloud-synth',
        mediaType: 'audio',
        src: 'https://soundcloud.com/forss/flickermood',
        title: 'SoundCloud Waveform Embed',
        artist: 'Forss • Flickermood',
        totalTime: '04:08',
        coverArt: makeKeyArtDataUri('SOUNDCLOUD', 'AUDIO', '#ea580c', '#090d16', '#f97316'),
      },
    ];

    const [activeIdx, setActiveIdx] = useState(0);
    const activeItem = embedCatalog[activeIdx];
    const resolved = detectMediaSourceInfo(activeItem.src);

    return (
      <div style={{ padding: '28px', backgroundColor: '#090d16', borderRadius: '20px' }}>
        <PlayerTelemetryBar
          darkMode
          status={`detectMediaSourceInfo("${activeItem.src}") → platform="${resolved.platform}" • isEmbed=${resolved.isEmbed}`}
        />
        <MediaPlayer
          mode="playlist"
          design="material"
          darkMode
          mediaPlaylist={{
            id: 'external-platforms-queue',
            title: 'Supported Web Platforms',
            items: embedCatalog,
          }}
          activeTrackIndex={activeIdx}
          onTrackChange={(_trk, idx) => setActiveIdx(idx)}
          fontFamily="Inter, system-ui, sans-serif"
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates `detectMediaSourceInfo()` automatically converting standard **YouTube** (starting with the *Stargate* official trailer), **Vimeo**, **Spotify**, and **SoundCloud** share URLs into sandboxed player embeds.',
      },
      source: {
        code: `import React from 'react';
import { MediaPlayer, type MediaPlaylistSchema } from '@emeraldemperaur/mito-ui';

const externalPlatformsQueue: MediaPlaylistSchema = {
  id: 'external-platforms-queue',
  title: 'Supported Web Platforms',
  items: [
    {
      id: 'yt-stargate',
      mediaType: 'video',
      src: 'https://www.youtube.com/watch?v=kiJtZUPvJxY',
      title: 'Stargate (1994) — Official Theatrical Trailer',
    },
    {
      id: 'sp-1',
      mediaType: 'audio',
      src: 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT',
      title: 'Spotify Track Embed',
    },
    {
      id: 'vm-1',
      mediaType: 'video',
      src: 'https://vimeo.com/76979871',
      title: 'Vimeo Showcase',
    },
  ],
};

export const WebPlatformPlayer = () => (
  <MediaPlayer mode="playlist" design="material" darkMode mediaPlaylist={externalPlatformsQueue} />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 7. PLATFORMS: LIVE HLS / DASH STREAM ENGINE (`onAttachStreamEngine`)
// ---------------------------------------------------------------------------
export const PlatformHLSAndHomeMediaServers: Story = {
  render: () => {
    const [status, setStatus] = useState(
      'Live Broadcast (`mode="stream"`) — locks timeline scrubbing, displays `LIVE` telemetry, and exposes `onAttachStreamEngine` for hls.js / dash.js!'
    );

    return (
      <div style={{ padding: '28px', backgroundColor: '#070a12', borderRadius: '20px' }}>
        <PlayerTelemetryBar darkMode status={status} />
        <div style={{ maxWidth: '880px', margin: '0 auto' }}>
          <MediaPlayer
            mode="stream"
            design="skeuomorphic"
            trueGlass
            darkMode
            darkAccentColor="#10b981"
            controlsBehavior="static"
            src={FOR_BIGGER_BLAZES_STREAM_MP4}
            title="SGC MALP Wormhole Telemetry — Abydos Gate"
            artist="Cheyenne Mountain Relay • Plex Live TV / HLS"
            totalTime="LIVE"
            backdropUrl={ORBITAL_LIVE_BACKDROP}
            synopsis="Low-latency adaptive bitrate telemetry feed routed through Stargate Command HLS/WebRTC gateway."
            streamSpecs={{
              codec: 'HLS / HEVC',
              resolution: '1080p60',
              bitrateOrMode: 'Adaptive Bitrate',
            }}
            fontFamily="Inter, system-ui, sans-serif"
            onAttachStreamEngine={(_mediaEl, srcUrl, platform) => {
              setStatus(`onAttachStreamEngine() attached ${platform.toUpperCase()} MSE engine to ${srcUrl}`);
              return () => {
                // Destroy Hls / Dash instance on unmount or track switch
              };
            }}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates `mode="stream"` for live HLS (`.m3u8`), MPEG-DASH (`.mpd`), Jellyfin Live TV, and Plex DVR streams, including the `onAttachStreamEngine` lifecycle hook for attaching `hls.js` or `dashjs` without bundling bloat.',
      },
      source: {
        code: `import React from 'react';
import Hls from 'hls.js';
import { MediaPlayer } from '@emeraldemperaur/mito-ui';

export const LiveHLSStreamPlayer = ({ m3u8Url }: { m3u8Url: string }) => (
  <MediaPlayer
    mode="stream"
    design="skeuomorphic"
    trueGlass
    darkMode
    src={m3u8Url}
    title="SGC MALP Wormhole Telemetry — Abydos Gate"
    artist="Cheyenne Mountain Relay"
    streamSpecs={{ codec: 'HLS / HEVC', resolution: '1080p60', bitrateOrMode: 'Adaptive Bitrate' }}
    onAttachStreamEngine={(mediaEl, src, platform) => {
      if (platform === 'hls' && Hls.isSupported()) {
        const hls = new Hls({ lowLatencyMode: true });
        hls.loadSource(src);
        hls.attachMedia(mediaEl);
        return () => hls.destroy();
      }
    }}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 8. RICH BRANDED METADATA HEADER WITH LOGO (`headerNode` + `useMediaPlayerContext`)
// ---------------------------------------------------------------------------
const MitoCinemaCrestLogo: React.FC<{ accent?: string }> = ({ accent = '#38bdf8' }) => (
  <svg
    width="26"
    height="26"
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <rect
      x="2"
      y="2"
      width="28"
      height="28"
      rx="8"
      fill="rgba(15, 23, 42, 0.85)"
      stroke={accent}
      strokeWidth="1.75"
    />
    <circle cx="16" cy="16" r="8.5" stroke="rgba(255,255,255,0.35)" strokeWidth="1.4" strokeDasharray="3 2" />
    <path d="M13.2 11.5L21 16L13.2 20.5V11.5Z" fill={accent} />
  </svg>
);

const SeveranceNetworkLogo: React.FC<{ accent?: string }> = ({ accent = '#10b981' }) => (
  <svg
    width="26"
    height="26"
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <rect
      x="2"
      y="2"
      width="28"
      height="28"
      rx="8"
      fill="rgba(6, 78, 59, 0.72)"
      stroke={accent}
      strokeWidth="1.75"
    />
    <path
      d="M9 16H23M16 9V23"
      stroke="rgba(255,255,255,0.35)"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <circle cx="16" cy="16" r="4.5" stroke={accent} strokeWidth="2" />
  </svg>
);

const BrandedMediaHeader: React.FC<{
  logo: React.ReactNode;
  networkLabel: string;
}> = ({ logo, networkLabel }) => {
  const {
    activeTrack,
    playlist,
    sourceInfo,
    ambientColor,
    activeSubtitleId,
    playlistOpen,
    setPlaylistOpen,
    isFullscreen,
    cycleSubtitles,
    togglePictureInPicture,
    toggleFullscreen,
    openInfoModal,
  } = useMediaPlayerContext();

  const activeSub = activeTrack.subtitles?.find((s) => s.id === activeSubtitleId);
  const metaLine = [
    activeTrack.year,
    activeTrack.artist,
    activeTrack.genres?.slice(0, 2).join(' / '),
  ]
    .filter(Boolean)
    .join(' • ');

  return (
    <MediaPlayer.Header
      style={{
        padding: '1rem 1.35rem 1.65rem',
        alignItems: 'flex-start',
        background:
          'linear-gradient(180deg, rgba(5, 7, 14, 0.9) 0%, rgba(5, 7, 14, 0.52) 62%, transparent 100%)',
      }}
    >
      {/* Left: Brand Logo + Multi-Tier Title & Technical Metadata */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', minWidth: 0 }}>
        <div
          style={{
            width: '46px',
            height: '46px',
            borderRadius: '13px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            background: 'rgba(15, 23, 42, 0.68)',
            backdropFilter: 'blur(14px)',
            WebkitBackdropFilter: 'blur(14px)',
            border: `1px solid color-mix(in srgb, ${ambientColor} 55%, rgba(255,255,255,0.2))`,
            boxShadow: `0 8px 22px -4px color-mix(in srgb, ${ambientColor} 45%, rgba(0,0,0,0.6))`,
          }}
        >
          {logo}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.26rem', minWidth: 0 }}>
          {/* Eyebrow: Studio / Server Source + Series Episode Code */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              flexWrap: 'wrap',
              fontSize: '0.66rem',
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              color: ambientColor,
            }}
          >
            <span>{networkLabel}</span>
            {activeTrack.showName && (
              <span style={{ color: 'rgba(248, 250, 252, 0.78)' }}>
                • {activeTrack.showName}
              </span>
            )}
            {activeTrack.seasonEpisode && (
              <span
                style={{
                  padding: '0.08rem 0.42rem',
                  borderRadius: '5px',
                  background: 'rgba(255, 255, 255, 0.12)',
                  color: '#f8fafc',
                }}
              >
                {activeTrack.seasonEpisode}
              </span>
            )}
          </div>

          {/* Primary Title + Maturity Certification + Star Score */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <h4
              className="mito-mplayer-top-title"
              style={{ fontSize: '1.08rem', letterSpacing: '-0.01em' }}
            >
              {activeTrack.songTitle || activeTrack.title}
            </h4>

            {activeTrack.contentRating && (
              <span
                style={{
                  fontSize: '0.64rem',
                  fontWeight: 800,
                  letterSpacing: '0.06em',
                  padding: '0.12rem 0.42rem',
                  borderRadius: '5px',
                  border: '1px solid rgba(255, 255, 255, 0.28)',
                  background: 'rgba(15, 23, 42, 0.55)',
                  color: '#f8fafc',
                }}
              >
                {activeTrack.contentRating}
              </span>
            )}

            {typeof activeTrack.rating === 'number' && activeTrack.rating > 0 && (
              <span
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  color: '#fbbf24',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.2rem',
                }}
              >
                ★ {activeTrack.rating.toFixed(1)}
              </span>
            )}
          </div>

          {/* Credits + Technical Stream Specs Pills */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              flexWrap: 'wrap',
              fontSize: '0.73rem',
              color: 'rgba(226, 232, 240, 0.8)',
            }}
          >
            {metaLine && <span>{metaLine}</span>}

            {activeTrack.streamSpecs?.resolution && (
              <span
                style={{
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                  fontSize: '0.63rem',
                  fontWeight: 700,
                  padding: '0.1rem 0.4rem',
                  borderRadius: '4px',
                  background: 'rgba(56, 189, 248, 0.16)',
                  border: '1px solid rgba(56, 189, 248, 0.38)',
                  color: '#e0f2fe',
                }}
              >
                {activeTrack.streamSpecs.resolution}
              </span>
            )}

            {activeTrack.streamSpecs?.spatialOrHdr && (
              <span
                style={{
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                  fontSize: '0.63rem',
                  fontWeight: 700,
                  padding: '0.1rem 0.4rem',
                  borderRadius: '4px',
                  background: 'rgba(168, 85, 247, 0.18)',
                  border: '1px solid rgba(168, 85, 247, 0.4)',
                  color: '#f3e8ff',
                }}
              >
                {activeTrack.streamSpecs.spatialOrHdr}
              </span>
            )}

            {activeTrack.streamSpecs?.codec && (
              <span
                style={{
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                  fontSize: '0.63rem',
                  fontWeight: 700,
                  padding: '0.1rem 0.4rem',
                  borderRadius: '4px',
                  background: 'rgba(16, 185, 129, 0.16)',
                  border: '1px solid rgba(16, 185, 129, 0.38)',
                  color: '#d1fae5',
                }}
              >
                {activeTrack.streamSpecs.codec}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right: Interactive Context Utility Pills ([CC], Queue, PiP, Info, Fullscreen) */}
      <div className="mito-mplayer-top-actions">
        {activeTrack.subtitles && activeTrack.subtitles.length > 0 && !sourceInfo.isEmbed && (
          <button
            type="button"
            className={`mito-mplayer-icon-pill ${activeSubtitleId ? 'is-active' : ''}`}
            onClick={cycleSubtitles}
            title="Cycle Subtitles / Captions"
            aria-label="Toggle Subtitles"
          >
            CC{activeSub ? ` • ${activeSub.srclang.toUpperCase()}` : ''}
          </button>
        )}

        {playlist.items.length > 1 && (
          <button
            type="button"
            className={`mito-mplayer-icon-pill ${playlistOpen ? 'is-active' : ''}`}
            onClick={() => setPlaylistOpen((prev) => !prev)}
            title="Toggle Playlist Queue"
            aria-label="Toggle Playlist Queue"
          >
            ☰ {playlist.items.length}
          </button>
        )}

        {!sourceInfo.isEmbed && (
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

        <button
          type="button"
          className="mito-mplayer-icon-pill"
          onClick={openInfoModal}
          title="Open Vanguard Metadata & Credits"
          aria-label="Open Multimedia Info Modal"
        >
          ⓘ Info
        </button>

        <button
          type="button"
          className="mito-mplayer-icon-pill"
          onClick={() => void toggleFullscreen()}
          title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
        >
          {isFullscreen ? '⤡' : '⤢'}
        </button>
      </div>
    </MediaPlayer.Header>
  );
};

export const RichLogoMetadataHeader: Story = {
  name: 'Rich Metadata Header w/ Studio Logo',
  render: () => {
    const [preset, setPreset] = useState<'stargate' | 'severance'>('stargate');
    const isStargate = preset === 'stargate';

    const [status, setStatus] = useState(
      'Injected `<BrandedMediaHeader />` via `headerNode` — includes studio logo, maturity/rating pills, 4K HDR stream badges, and live `hover-slide` choreography!'
    );

    return (
      <div style={{ padding: '28px', backgroundColor: '#070a12', borderRadius: '22px' }}>
        <PlayerTelemetryBar
          darkMode
          status={status}
          actions={
            <Button
              variant="material"
              darkMode
              backgroundColor="#38bdf8"
              darkBackgroundColor="#38bdf8"
              textColor="#090d16"
              darkTextColor="#090d16"
              onClick={() => {
                const next = isStargate ? 'severance' : 'stargate';
                setPreset(next);
                setStatus(
                  next === 'severance'
                    ? 'Switched to Episodic Broadcast Header (Severance • S02 • E04) with Lumon Network crest.'
                    : 'Switched to Feature Film Header (Stargate • 1994) with Mito Cinema 4K crest.'
                );
              }}
            >
              {isStargate ? 'Switch to Episodic Show Header' : 'Switch to Feature Film Header'}
            </Button>
          }
        />

        <div style={{ maxWidth: '920px', margin: '0 auto' }}>
          <MediaPlayer
            key={preset}
            mode="video"
            design="skeuomorphic"
            trueGlass
            darkMode
            controlsBehavior="hover-slide"
            transparentControls
            loop
            src={isStargate ? TEARS_OF_STEEL_SCI_FI_MP4 : SINTEL_CINEMA_MP4}
            title={isStargate ? 'Stargate' : "Woe's Hollow"}
            movieName={isStargate ? 'Stargate' : undefined}
            showName={isStargate ? undefined : 'Severance'}
            seasonEpisode={isStargate ? undefined : 'S02 • E04'}
            artist={isStargate ? 'Roland Emmerich' : 'Ben Stiller'}
            year={isStargate ? 1994 : 2025}
            contentRating={isStargate ? 'PG-13' : 'TV-MA'}
            rating={isStargate ? 8.4 : 9.2}
            coverArt={isStargate ? STARGATE_KEY_POSTER : SEVERANCE_BACKDROP}
            backdropUrl={isStargate ? STARGATE_KEY_BACKDROP : SEVERANCE_BACKDROP}
            genres={
              isStargate
                ? ['Sci-Fi', 'Adventure', 'Action']
                : ['Sci-Fi', 'Psychological Thriller']
            }
            cast={
              isStargate
                ? [
                    { name: 'Kurt Russell', role: "Col. Jonathan 'Jack' O'Neil" },
                    { name: 'James Spader', role: 'Dr. Daniel Jackson' },
                    { name: 'Jaye Davidson', role: 'Ra' },
                  ]
                : [
                    { name: 'Adam Scott', role: 'Mark Scout' },
                    { name: 'Britt Lower', role: 'Helly Riggs' },
                    { name: 'John Turturro', role: 'Irving Bailiff' },
                  ]
            }
            synopsis={
              isStargate
                ? 'An interstellar teleportation device, unearthed at Giza in 1928, leads Colonel Jack O’Neil and Egyptologist Dr. Daniel Jackson through a wormhole to the desert world of Abydos.'
                : 'The Macrodata Refinement team embarks on an outdoor retreat and team-building occurrence in the frozen wilderness.'
            }
            streamSpecs={
              isStargate
                ? {
                    resolution: '4K UHD',
                    spatialOrHdr: 'Dolby Vision • Atmos',
                    codec: 'HEVC • Direct Play',
                  }
                : {
                    resolution: '2160p HDR10+',
                    spatialOrHdr: 'TrueHD 7.1',
                    codec: 'AV1 • Jellyfin NAS',
                  }
            }
            subtitles={[
              {
                id: 'en',
                src: EN_SUBTITLES_VTT,
                srclang: 'en',
                label: 'English (CC)',
                default: true,
              },
              { id: 'fr', src: FR_SUBTITLES_VTT, srclang: 'fr', label: 'Français' },
            ]}
            headerNode={
              <BrandedMediaHeader
                networkLabel={isStargate ? 'MITO CINEMA VAULT' : 'LUMON STREAMING ARCHIVE'}
                logo={
                  isStargate ? (
                    <MitoCinemaCrestLogo accent="#38bdf8" />
                  ) : (
                    <SeveranceNetworkLogo accent="#10b981" />
                  )
                }
              />
            }
            fontFamily="Inter, system-ui, sans-serif"
            onPlay={(s) =>
              setStatus(
                `Playing "${s.activeTrack.title}" — move cursor outside frame to watch the branded logo header slide away with the controls!`
              )
            }
            onPause={() => setStatus('Paused — branded logo header pinned visible.')}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates injecting a custom studio/network logo and multi-row metadata header via the turnkey `headerNode` prop. Because `BrandedMediaHeader` wraps `<MediaPlayer.Header>` and reads `useMediaPlayerContext()`, it automatically inherits Color-Checker accent tokens (`ambientColor`), `hover-slide` / `auto-hide` visibility transitions, `[CC]` subtitle language cycling, and the `ⓘ Info` modal trigger.',
      },
      source: {
        code: `import React from 'react';
import {
  MediaPlayer,
  useMediaPlayerContext,
  Icon,
} from '@emeraldemperaur/mito-ui';

const BrandedMediaHeader: React.FC<{ logo: React.ReactNode; networkLabel: string }> = ({
  logo,
  networkLabel,
}) => {
  const {
    activeTrack,
    ambientColor,
    activeSubtitleId,
    isFullscreen,
    cycleSubtitles,
    openInfoModal,
    toggleFullscreen,
  } = useMediaPlayerContext();

  return (
    <MediaPlayer.Header style={{ padding: '1rem 1.35rem', alignItems: 'flex-start' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', minWidth: 0 }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(15, 23, 42, 0.7)',
            border: \`1px solid \${ambientColor}\`,
          }}
        >
          {logo}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', minWidth: 0 }}>
          <span style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', color: ambientColor }}>
            {networkLabel} {activeTrack.seasonEpisode ? \`• \${activeTrack.seasonEpisode}\` : ''}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <h4 className="mito-mplayer-top-title">{activeTrack.title}</h4>
            {activeTrack.contentRating && <span>{activeTrack.contentRating}</span>}
            {activeTrack.rating && <span style={{ color: '#fbbf24' }}>★ {activeTrack.rating}</span>}
          </div>

          <span className="mito-mplayer-top-sub">
            {[
              activeTrack.year,
              activeTrack.artist,
              activeTrack.streamSpecs?.resolution,
              activeTrack.streamSpecs?.spatialOrHdr,
            ]
              .filter(Boolean)
              .join(' • ')}
          </span>
        </div>
      </div>

      <div className="mito-mplayer-top-actions">
        {activeTrack.subtitles?.length ? (
          <button
            type="button"
            className={\`mito-mplayer-icon-pill \${activeSubtitleId ? 'is-active' : ''}\`}
            onClick={cycleSubtitles}
          >
            CC
          </button>
        ) : null}
        <button type="button" className="mito-mplayer-icon-pill" onClick={openInfoModal}>
          ⓘ Info
        </button>
        <button type="button" className="mito-mplayer-icon-pill" onClick={() => void toggleFullscreen()}>
          {isFullscreen ? '⤡' : '⤢'}
        </button>
      </div>
    </MediaPlayer.Header>
  );
};

export const BrandedCinemaPlayer = () => (
  <MediaPlayer
    mode="video"
    design="skeuomorphic"
    trueGlass
    darkMode
    controlsBehavior="hover-slide"
    src="https://cdn.home-server.lan/movies/stargate-1994-4k.mp4"
    title="Stargate"
    artist="Roland Emmerich"
    year={1994}
    contentRating="PG-13"
    rating={8.4}
    streamSpecs={{ resolution: '4K UHD', spatialOrHdr: 'Dolby Vision • Atmos', codec: 'HEVC' }}
    headerNode={
      <BrandedMediaHeader
        networkLabel="MITO CINEMA VAULT"
        logo={<Icon name="rocket" width="22" height="22" color="#38bdf8" />}
      />
    }
  />
);`,
      },
    },
  },
};