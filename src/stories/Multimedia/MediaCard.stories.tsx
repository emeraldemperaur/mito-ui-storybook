import React, { useEffect, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import {
  MediaCard,
  MediaCardHeader,
  MediaCardContent,
  MediaCardFooter,
  MediaCardBadges,
  MediaCardCast,
  MediaCardActions,
  MediaCardProgress,
  normalizeTMDBMedia,
  normalizeJellyfinMedia,
  normalizePlexMedia,
  type MediaCardProps,
  type MediaCardHandle,
  type MediaGenreTag,
  type MediaCastMember,
  type MediaStreamMetadata,
} from '../Information/MediaCard';
import { Button } from '../Buttons/Button';
import '../../styles/fonts.scss';

// ---------------------------------------------------------------------------
// CURATED SHOWCASE MEDIA CATALOG & RESILIENT ARTWORK RESOLVER
// Titles: Black Panther, Avengers: Age of Ultron, Casino Royale,
//         Voltron: Legendary Defender, The 100, Fringe
// ---------------------------------------------------------------------------
const makeKeyArtSvg = (
  title: string,
  subtitle: string,
  c1: string,
  c2: string,
  aspect: 'poster' | 'backdrop'
): string => {
  const w = aspect === 'poster' ? 600 : 1280;
  const h = aspect === 'poster' ? 900 : 720;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
      <radialGradient id="glow" cx="72%" cy="32%" r="60%">
        <stop offset="0%" stop-color="rgba(255,255,255,0.24)"/>
        <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#bg)"/>
    <rect width="100%" height="100%" fill="url(#glow)"/>
    <text x="${aspect === 'poster' ? '50%' : '68%'}" y="${aspect === 'poster' ? '48%' : '46%'}"
      fill="rgba(255,255,255,0.92)" font-family="system-ui, sans-serif" font-weight="800"
      font-size="${aspect === 'poster' ? 44 : 52}" text-anchor="middle" letter-spacing="2">${title.toUpperCase()}</text>
    <text x="${aspect === 'poster' ? '50%' : '68%'}" y="${aspect === 'poster' ? '55%' : '55%'}"
      fill="rgba(255,255,255,0.68)" font-family="ui-monospace, monospace" font-weight="600"
      font-size="${aspect === 'poster' ? 18 : 20}" text-anchor="middle" letter-spacing="4">${subtitle.toUpperCase()}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

interface CatalogMediaEntry {
  title: string;
  subtitle?: string;
  year: string;
  creator: string;
  runtimeMinutes: number;
  contentRating: string;
  rating: number;
  synopsis: string;
  posterUrl: string;
  backdropUrl: string;
  fallbackPoster: string;
  fallbackBackdrop: string;
  lookupKind: 'movie' | 'tv';
  lookupQuery: string;
  ambientGlow: string;
  genres: Array<string | MediaGenreTag>;
  cast: MediaCastMember[];
}

type ShowcaseTitleKey =
  | 'blackPanther'
  | 'ageOfUltron'
  | 'casinoRoyale'
  | 'voltron'
  | 'the100'
  | 'fringe';

const SHOWCASE_CATALOG: Record<ShowcaseTitleKey, CatalogMediaEntry> = {
  blackPanther: {
    title: 'Black Panther',
    subtitle: 'Long live the king.',
    year: '2018',
    creator: 'Ryan Coogler',
    runtimeMinutes: 134,
    contentRating: 'PG-13',
    rating: 4.5,
    synopsis:
      "T'Challa, heir to the hidden but advanced kingdom of Wakanda, must step forward to lead his people into a new future and confront a challenger from his country's past.",
    posterUrl: 'https://image.tmdb.org/t/p/w500/uxzzxijgPIY7slzFvMotPv8wjKA.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/b6ZJZHUdMEFECvGiDpJjlfUWela.jpg',
    fallbackPoster: makeKeyArtSvg('Black Panther', 'Wakanda Forever', '#1e1b4b', '#78350f', 'poster'),
    fallbackBackdrop: makeKeyArtSvg('Black Panther', '2018 • Ryan Coogler', '#0f172a', '#78350f', 'backdrop'),
    lookupKind: 'movie',
    lookupQuery: 'Black Panther 2018',
    ambientGlow: 'rgba(199, 147, 75, 0.55)',
    genres: ['Action', 'Adventure', 'Sci-Fi'],
    cast: [
      { id: 'bp-1', name: 'Chadwick Boseman', character: "T'Challa / Black Panther" },
      { id: 'bp-2', name: 'Michael B. Jordan', character: 'Erik Killmonger' },
      { id: 'bp-3', name: "Lupita Nyong'o", character: 'Nakia' },
      { id: 'bp-4', name: 'Danai Gurira', character: 'Okoye' },
      { id: 'bp-5', name: 'Letitia Wright', character: 'Shuri' },
      { id: 'bp-6', name: 'Daniel Kaluuya', character: "W'Kabi" },
    ],
  },
  ageOfUltron: {
    title: 'Avengers: Age of Ultron',
    subtitle: 'A new age begins.',
    year: '2015',
    creator: 'Joss Whedon',
    runtimeMinutes: 141,
    contentRating: 'PG-13',
    rating: 4.3,
    synopsis:
      'When Tony Stark and Bruce Banner try to jump-start a dormant peacekeeping program called Ultron, things go horribly wrong and Earth’s Mightiest Heroes are put to the ultimate test.',
    posterUrl: 'https://image.tmdb.org/t/p/w500/4ssDuvEDkSArWEdyBl2X5EHvYKU.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/xnqust9Li4oxfhXD5kcPi3UC8i4.jpg',
    fallbackPoster: makeKeyArtSvg('Age of Ultron', 'Marvel Studios', '#450a0a', '#0f172a', 'poster'),
    fallbackBackdrop: makeKeyArtSvg('Age of Ultron', '2015 • Joss Whedon', '#450a0a', '#1e293b', 'backdrop'),
    lookupKind: 'movie',
    lookupQuery: 'Avengers Age of Ultron',
    ambientGlow: 'rgba(225, 29, 72, 0.48)',
    genres: [
      { label: 'Action', color: '#ef4444' },
      { label: 'Sci-Fi', color: '#38bdf8' },
      { label: 'Adventure', color: '#a855f7' },
    ],
    cast: [
      { id: 'aou-1', name: 'Robert Downey Jr.', character: 'Tony Stark / Iron Man' },
      { id: 'aou-2', name: 'Chris Evans', character: 'Steve Rogers / Captain America' },
      { id: 'aou-3', name: 'Scarlett Johansson', character: 'Natasha Romanoff' },
      { id: 'aou-4', name: 'Chris Hemsworth', character: 'Thor' },
      { id: 'aou-5', name: 'Mark Ruffalo', character: 'Bruce Banner / Hulk' },
      { id: 'aou-6', name: 'James Spader', character: 'Ultron' },
    ],
  },
  casinoRoyale: {
    title: 'Casino Royale',
    subtitle: 'Everyone has a past. Every legend has a beginning.',
    year: '2006',
    creator: 'Martin Campbell',
    runtimeMinutes: 144,
    contentRating: 'PG-13',
    rating: 4.7,
    synopsis:
      'After earning his 00 status and a licence to kill, Secret Agent James Bond sets out on his first mission as 007 to bankrupt terrorist financier Le Chiffre in a high-stakes poker game in Montenegro.',
    posterUrl: 'https://image.tmdb.org/t/p/w500/lMrxYKKhd4lqRzwUHAy5gcx9PSO.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/xq6hXdBpDPIXWjtmvbFmtLvBFJt.jpg',
    fallbackPoster: makeKeyArtSvg('Casino Royale', '007 • MI6', '#090d16', '#854d0e', 'poster'),
    fallbackBackdrop: makeKeyArtSvg('Casino Royale', '2006 • Martin Campbell', '#090d16', '#713f12', 'backdrop'),
    lookupKind: 'movie',
    lookupQuery: 'Casino Royale 2006',
    ambientGlow: 'rgba(217, 119, 6, 0.45)',
    genres: ['Action', 'Thriller', 'Espionage'],
    cast: [
      { id: 'cr-1', name: 'Daniel Craig', character: 'James Bond 007' },
      { id: 'cr-2', name: 'Eva Green', character: 'Vesper Lynd' },
      { id: 'cr-3', name: 'Mads Mikkelsen', character: 'Le Chiffre' },
      { id: 'cr-4', name: 'Judi Dench', character: 'M' },
      { id: 'cr-5', name: 'Jeffrey Wright', character: 'Felix Leiter' },
    ],
  },
  voltron: {
    title: 'Voltron: Legendary Defender',
    subtitle: 'Defenders of the Universe',
    year: '2016',
    creator: 'Joaquim Dos Santos',
    runtimeMinutes: 24,
    contentRating: 'TV-Y7',
    rating: 4.6,
    synopsis:
      'Five unsuspecting teenagers are transported from Earth into the middle of a sprawling intergalactic war and become pilots for five robotic lions in the battle to protect the universe from the Galra Empire.',
    posterUrl: 'https://image.tmdb.org/t/p/w500/fB2sH2V6X0u8mQ1rT4k9nZpY7xL.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/vL9t3mR8pW2cN5kX1yQ6zF4hJ0B.jpg',
    fallbackPoster: makeKeyArtSvg('Voltron', 'Legendary Defender', '#1e3a8a', '#7c3aed', 'poster'),
    fallbackBackdrop: makeKeyArtSvg('Voltron', 'Legendary Defender', '#172554', '#4c1d95', 'backdrop'),
    lookupKind: 'tv',
    lookupQuery: 'Voltron: Legendary Defender',
    ambientGlow: 'rgba(59, 130, 246, 0.45)',
    genres: ['Animation', 'Sci-Fi', 'Action & Adventure'],
    cast: [
      { id: 'vl-1', name: 'Josh Keaton', character: 'Takashi "Shiro" Shirogane' },
      { id: 'vl-2', name: 'Steven Yeun', character: 'Keith' },
      { id: 'vl-3', name: 'Jeremy Shada', character: 'Lance' },
      { id: 'vl-4', name: 'Bex Taylor-Klaus', character: 'Pidge' },
      { id: 'vl-5', name: 'Kimberly Brooks', character: 'Princess Allura' },
    ],
  },
  the100: {
    title: 'The 100',
    subtitle: 'Blood Must Have Blood',
    year: '2014',
    creator: 'Jason Rothenberg',
    runtimeMinutes: 43,
    contentRating: 'TV-14',
    rating: 4.4,
    synopsis:
      'Ninety-seven years after a nuclear apocalypse obliterated Earth, 100 juvenile detainees are sent back to the surface from a dying orbital space station to test whether the planet is habitable again.',
    posterUrl: 'https://image.tmdb.org/t/p/w500/wcaDIAG1QdXQLRaj4vC1EFdBT2.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/hTExot1sfn7dHZjGrk0Aiwpntxt.jpg',
    fallbackPoster: makeKeyArtSvg('The 100', 'Grounder Territory', '#064e3b', '#0f172a', 'poster'),
    fallbackBackdrop: makeKeyArtSvg('The 100', 'S02 • E16 • Polis', '#064e3b', '#111827', 'backdrop'),
    lookupKind: 'tv',
    lookupQuery: 'The 100',
    ambientGlow: 'rgba(16, 185, 129, 0.45)',
    genres: ['Sci-Fi', 'Drama', 'Post-Apocalyptic'],
    cast: [
      { id: 't100-1', name: 'Eliza Taylor', character: 'Clarke Griffin' },
      { id: 't100-2', name: 'Bob Morley', character: 'Bellamy Blake' },
      { id: 't100-3', name: 'Marie Avgeropoulos', character: 'Octavia Blake' },
      { id: 't100-4', name: 'Lindsey Morgan', character: 'Raven Reyes' },
      { id: 't100-5', name: 'Alycia Debnam-Carey', character: 'Lexa' },
    ],
  },
  fringe: {
    title: 'Fringe',
    subtitle: 'Entrada',
    year: '2008',
    creator: 'J.J. Abrams',
    runtimeMinutes: 44,
    contentRating: 'TV-14',
    rating: 4.8,
    synopsis:
      'FBI Special Agent Olivia Dunham, brilliant fringe-science researcher Walter Bishop, and his son Peter investigate unexplained parallel-universe phenomena linked to "The Pattern".',
    posterUrl: 'https://image.tmdb.org/t/p/w500/sY9hg5dLJ93RJOyKEiu1nAtBRND.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/u8pQ2wR4xT9mK1vN5yF7cZ3hL6D.jpg',
    fallbackPoster: makeKeyArtSvg('Fringe', 'Parallel Division', '#0c4a6e', '#090d16', 'poster'),
    fallbackBackdrop: makeKeyArtSvg('Fringe', 'S03 • E08 • Entrada', '#0c4a6e', '#1e1b4b', 'backdrop'),
    lookupKind: 'tv',
    lookupQuery: 'Fringe',
    ambientGlow: 'rgba(56, 189, 248, 0.45)',
    genres: ['Sci-Fi', 'Mystery', 'Thriller'],
    cast: [
      { id: 'fr-1', name: 'Anna Torv', character: 'Olivia Dunham' },
      { id: 'fr-2', name: 'Joshua Jackson', character: 'Peter Bishop' },
      { id: 'fr-3', name: 'John Noble', character: 'Dr. Walter Bishop' },
      { id: 'fr-4', name: 'Jasika Nicole', character: 'Astrid Farnsworth' },
      { id: 'fr-5', name: 'Lance Reddick', character: 'Phillip Broyles' },
    ],
  },
};

const probeImageUrl = (url: string): Promise<boolean> =>
  new Promise((resolve) => {
    if (typeof window === 'undefined' || !url || url.startsWith('data:')) {
      resolve(Boolean(url));
      return;
    }
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });


const useVerifiedCatalogArt = (key: ShowcaseTitleKey) => {
  const entry = SHOWCASE_CATALOG[key];
  const [art, setArt] = useState<{ poster: string; backdrop: string }>({
    poster: entry.fallbackPoster,
    backdrop: entry.fallbackBackdrop,
  });

  useEffect(() => {
    let cancelled = false;

    const resolveArt = async () => {
      const [posterOk, backdropOk] = await Promise.all([
        probeImageUrl(entry.posterUrl),
        probeImageUrl(entry.backdropUrl),
      ]);

      let nextPoster = posterOk ? entry.posterUrl : entry.fallbackPoster;
      let nextBackdrop = backdropOk ? entry.backdropUrl : entry.fallbackBackdrop;

      if (!posterOk || !backdropOk) {
        try {
          if (entry.lookupKind === 'tv') {
            const res = await fetch(
              `https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(
                entry.lookupQuery
              )}&embed=images`
            );
            if (res.ok) {
              const json = await res.json();
              const primaryPoster: string | undefined =
                json?.image?.original || json?.image?.medium;
              const images: Array<Record<string, any>> = json?._embedded?.images || [];
              const bgImg = images.find((im) => im.type === 'background');
              const bgUrl: string | undefined =
                bgImg?.resolutions?.original?.url || primaryPoster;

              if (!posterOk && primaryPoster) nextPoster = primaryPoster;
              if (!backdropOk && bgUrl) nextBackdrop = bgUrl;
            }
          } else {
            const res = await fetch(
              `https://itunes.apple.com/search?term=${encodeURIComponent(
                entry.lookupQuery
              )}&entity=movie&limit=1`
            );
            if (res.ok) {
              const json = await res.json();
              const rawArt: string | undefined = json?.results?.[0]?.artworkUrl100;
              if (rawArt) {
                const hiRes = rawArt.replace('100x100bb', '1000x1000bb');
                if (!posterOk) nextPoster = hiRes;
                if (!backdropOk) nextBackdrop = hiRes;
              }
            }
          }
        } catch {
          // Keep SVG key-art fallback when offline
        }
      }

      if (!cancelled) {
        setArt({ poster: nextPoster, backdrop: nextBackdrop });
      }
    };

    void resolveArt();
    return () => {
      cancelled = true;
    };
  }, [entry]);

  return art;
};

type StreamPresetKey = 'none' | 'uhdDolbyVision' | 'hdDirectStream' | 'transcoding720p';
const STREAM_INFO_PRESETS: Record<StreamPresetKey, MediaStreamMetadata | undefined> = {
  none: undefined,
  uhdDolbyVision: {
    resolution: '4K',
    hdrFormat: 'Dolby Vision',
    audioCodec: 'Dolby Atmos',
    videoCodec: 'HEVC',
    deliveryMode: 'Direct Play',
    serverName: 'Jellyfin NAS-01',
  },
  hdDirectStream: {
    resolution: '1080p',
    hdrFormat: 'HDR10',
    audioCodec: 'DTS-HD MA',
    videoCodec: 'H.264',
    deliveryMode: 'Direct Stream',
    serverName: 'Plex Media Server',
  },
  transcoding720p: {
    resolution: '720p',
    audioCodec: 'AAC 5.1',
    videoCodec: 'AV1',
    deliveryMode: 'Transcoding',
    serverName: 'Remote Edge Relay',
  },
};


const MediaTelemetryBar: React.FC<{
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
      <strong style={{ color: darkMode ? '#38bdf8' : '#800020' }}>[Media Telemetry]:</strong>{' '}
      {status}
    </div>
    {actions && <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>{actions}</div>}
  </div>
);


export interface MediaCardStoryProps extends MediaCardProps {
  streamPreset?: StreamPresetKey;
  brandLightColor?: string;
  brandDarkColor?: string;
}

const meta: Meta<MediaCardStoryProps> = {
  title: 'Multimedia/MediaCard',
  component: MediaCard as React.ComponentType<any>,
  subcomponents: {
    MediaCardHeader: MediaCardHeader as React.ComponentType<any>,
    MediaCardContent: MediaCardContent as React.ComponentType<any>,
    MediaCardFooter: MediaCardFooter as React.ComponentType<any>,
    MediaCardBadges: MediaCardBadges as React.ComponentType<any>,
    MediaCardCast: MediaCardCast as React.ComponentType<any>,
    MediaCardActions: MediaCardActions as React.ComponentType<any>,
    MediaCardProgress: MediaCardProgress as React.ComponentType<any>,
  },
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      story: { inline: true },
      description: {
        component:
          'Enterprise-grade Movie, Series, & Home Media Server Card powered by Mito UI `<Button />` controls, supporting **4 layouts** (`cinematic`, `poster`, `banner`, `compact`), **6 shapes** (`rounded`, `rectangle`, `squircle`, `square`, `circle`, `pill`), **4 architectural surfaces** (`material`, `outline`, `neumorphic`, `skeuomorphic`) + `trueGlass`, primary CTA micro-animations (`bubble`, `prism`), ambient glow, 4K/HDR/Atmos stream badges, compound composition (`<MediaCard.Root>`), and normalizers for **Jellyfin / Emby**, **Plex**, and **TMDB**.',
      },
    },
  },
  argTypes: {
    // 1. LAYOUT, SHAPE, DIMENSIONS & SLOT OVERRIDES
    layout: {
      control: 'select',
      options: ['cinematic', 'poster', 'banner', 'compact'],
      description:
        "Structural card archetype (`'cinematic'` widescreen with floating mini-poster, `'poster'` 2:3 vertical with sliding hover drawer, `'banner'` widescreen scrim, or `'compact'` horizontal tile).",
      table: {
        category: 'Layout, Shape & Slots',
        defaultValue: { summary: "'cinematic'" },
        type: { summary: "'cinematic' | 'poster' | 'banner' | 'compact'" },
      },
    },
    shape: {
      control: 'select',
      options: ['rounded', 'rectangle', 'squircle', 'square', 'circle', 'pill'],
      description: 'Outer geometric contour of the `MediaCard` container.',
      table: {
        category: 'Layout, Shape & Slots',
        defaultValue: { summary: "'rounded'" },
        type: { summary: "'rounded' | 'rectangle' | 'squircle' | 'square' | 'circle' | 'pill'" },
      },
    },
    width: {
      control: 'text',
      description:
        "Explicit CSS width override (e.g., `'780px'`, `'100%'`, `300`). Leave empty to use responsive layout defaults.",
      table: {
        category: 'Layout, Shape & Slots',
        defaultValue: { summary: "'min(820px, 100%)'" },
        type: { summary: 'string | number' },
      },
    },
    height: {
      control: 'text',
      description: "Explicit CSS height/min-height override (e.g., `'360px'`, `420`).",
      table: {
        category: 'Layout, Shape & Slots',
        defaultValue: { summary: "'auto'" },
        type: { summary: 'string | number' },
      },
    },
    headerNode: {
      control: false,
      description: 'Custom `ReactNode` overriding `MediaCardHeader` in turnkey mode while preserving context access.',
      table: {
        category: 'Layout, Shape & Slots',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    contentNode: {
      control: false,
      description: 'Custom `ReactNode` overriding `MediaCardContent` in turnkey mode while preserving context access.',
      table: {
        category: 'Layout, Shape & Slots',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    footerNode: {
      control: false,
      description: 'Custom `ReactNode` overriding `MediaCardFooter` in turnkey mode while preserving context access.',
      table: {
        category: 'Layout, Shape & Slots',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    extraActions: {
      control: false,
      description: 'Additional trailing action nodes injected into the default `MediaCardFooter` toolbar.',
      table: {
        category: 'Layout, Shape & Slots',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },

    // 2. MEDIA PAYLOAD & METADATA
    media: {
      control: false,
      description:
        'Structured `MediaItemData` object (e.g., from `normalizeTMDBMedia`, `normalizeJellyfinMedia`, or `normalizePlexMedia`). Individual props below override matching fields.',
      table: {
        category: 'Media Payload',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'MediaItemData' },
      },
    },
    title: {
      control: 'text',
      description: 'Primary display title of the movie, series, episode, or audio item.',
      table: {
        category: 'Media Payload',
        defaultValue: { summary: "'Untitled Media'" },
        type: { summary: 'ReactNode' },
      },
    },
    subtitle: {
      control: 'text',
      description: 'Optional subtitle, tagline, or episode name.',
      table: {
        category: 'Media Payload',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    year: {
      control: 'text',
      description: 'Release year displayed in the header metadata line (accepts string or number in code).',
      table: {
        category: 'Media Payload',
        defaultValue: { summary: "''" },
        type: { summary: 'string | number' },
      },
    },
    creator: {
      control: 'text',
      description: 'Director, showrunner, or primary artist name displayed alongside `year`.',
      table: {
        category: 'Media Payload',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    runtimeMinutes: {
      control: { type: 'number', min: 1, max: 600, step: 1 },
      description: 'Total runtime in minutes (e.g., `134`).',
      table: {
        category: 'Media Payload',
        defaultValue: { summary: '0' },
        type: { summary: 'number' },
      },
    },
    runtimeFormat: {
      control: 'inline-radio',
      options: ['minutes', 'hm'],
      description: "Controls whether `runtimeMinutes` formats as `'134 min'` (`'minutes'`) or `'2h 14m'` (`'hm'`).",
      table: {
        category: 'Media Payload',
        defaultValue: { summary: "'minutes'" },
        type: { summary: "'hm' | 'minutes'" },
      },
    },
    rating: {
      control: { type: 'range', min: 0, max: 10, step: 0.5 },
      description: 'Critic or audience rating score (e.g., `4.5` out of `5`, or `8.6` out of `10`).',
      table: {
        category: 'Media Payload',
        defaultValue: { summary: '0' },
        type: { summary: 'number' },
      },
    },
    maxRating: {
      control: 'select',
      options: [5, 10],
      description: 'Rating scale ceiling (`5` or `10`).',
      table: {
        category: 'Media Payload',
        defaultValue: { summary: '5' },
        type: { summary: 'number' },
      },
    },
    contentRating: {
      control: 'text',
      description: "Official maturity certification badge (e.g., `'PG-13'`, `'TV-14'`, `'TV-Y7'`).",
      table: {
        category: 'Media Payload',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    synopsis: {
      control: 'text',
      description: 'Plot description or episode synopsis.',
      table: {
        category: 'Media Payload',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    posterUrl: {
      control: 'text',
      description: 'Vertical poster / `locandina` artwork URL.',
      table: {
        category: 'Media Payload',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    backdropUrl: {
      control: 'text',
      description: 'Landscape widescreen backdrop / fanart URL.',
      table: {
        category: 'Media Payload',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    trailerUrl: {
      control: 'text',
      description: 'Optional muted video preview URL played smoothly inside the backdrop on card hover.',
      table: {
        category: 'Media Payload',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    genres: {
      control: false,
      description: 'Array of genre strings or colored `MediaGenreTag` objects (`{ label, color }`).',
      table: {
        category: 'Media Payload',
        defaultValue: { summary: '[]' },
        type: { summary: 'Array<string | MediaGenreTag>' },
      },
    },
    cast: {
      control: false,
      description: 'Array of `MediaCastMember` objects rendered as circular avatars.',
      table: {
        category: 'Media Payload',
        defaultValue: { summary: '[]' },
        type: { summary: 'MediaCastMember[]' },
      },
    },
    mediaType: {
      control: 'select',
      options: ['movie', 'series', 'episode', 'music', 'audiobook', 'live'],
      description: 'Asset modality classification for home media server libraries.',
      table: {
        category: 'Media Payload',
        defaultValue: { summary: "'movie'" },
        type: { summary: "'movie' | 'series' | 'episode' | 'music' | 'audiobook' | 'live'" },
      },
    },
    seasonEpisode: {
      control: 'text',
      description: "Season and episode badge code for TV episodes (e.g., `'S03 • E08'`).",
      table: {
        category: 'Media Payload',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    streamInfo: {
      control: false,
      description:
        'Technical video/audio encoding metadata (`resolution`, `hdrFormat`, `audioCodec`, `videoCodec`, `deliveryMode`, `serverName`). Use **`streamInfo (preset)`** below to test.',
      table: {
        category: 'Media Payload',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'MediaStreamMetadata' },
      },
    },
    streamPreset: {
      name: 'streamInfo (preset)',
      control: 'select',
      options: ['none', 'uhdDolbyVision', 'hdDirectStream', 'transcoding720p'],
      description: 'Virtual preset switcher populating `streamInfo` badges.',
      table: {
        category: 'Media Payload',
        defaultValue: { summary: "'uhdDolbyVision'" },
        type: { summary: "'none' | 'uhdDolbyVision' | 'hdDirectStream' | 'transcoding720p'" },
      },
    },

    // 3. STATEFUL PLAYBACK, BUTTON KINETICS & SOCIAL CONTROLS
    hasWatched: {
      control: false,
      description: 'Controlled boolean indicating whether the item has been watched. Omit to use `defaultWatched`.',
      table: {
        category: 'Playback, Button & Social Controls',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'boolean' },
      },
    },
    defaultWatched: {
      control: 'boolean',
      description: 'Initial watched state when operating in uncontrolled mode.',
      table: {
        category: 'Playback, Button & Social Controls',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    isFavorite: {
      control: false,
      description: 'Controlled boolean indicating whether the item is favorited. Omit to use `defaultFavorite`.',
      table: {
        category: 'Playback, Button & Social Controls',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'boolean' },
      },
    },
    defaultFavorite: {
      control: 'boolean',
      description: 'Initial favorite state when operating in uncontrolled mode.',
      table: {
        category: 'Playback, Button & Social Controls',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    inWatchlist: {
      control: false,
      description: 'Controlled boolean indicating whether the item is in the watchlist. Omit to use `defaultInWatchlist`.',
      table: {
        category: 'Playback, Button & Social Controls',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'boolean' },
      },
    },
    defaultInWatchlist: {
      control: 'boolean',
      description: 'Initial watchlist state when operating in uncontrolled mode.',
      table: {
        category: 'Playback, Button & Social Controls',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    resumePositionSeconds: {
      control: { type: 'range', min: 0, max: 8040, step: 60 },
      description: 'Saved playback resume position in seconds (triggers `"Resume • MM:SS"` CTA and bottom progress bar).',
      table: {
        category: 'Playback, Button & Social Controls',
        defaultValue: { summary: '0' },
        type: { summary: 'number' },
      },
    },
    durationSeconds: {
      control: { type: 'number', min: 60, max: 21600, step: 60 },
      description: 'Total media duration in seconds used to compute resume progress percentage.',
      table: {
        category: 'Playback, Button & Social Controls',
        defaultValue: { summary: '0' },
        type: { summary: 'number' },
      },
    },
    progressPercent: {
      control: { type: 'range', min: 0, max: 100, step: 1 },
      description:
        'Explicit progress bar percentage (`0`–`100`). Set above `0` in Controls to override `resumePositionSeconds / durationSeconds`.',
      table: {
        category: 'Playback, Button & Social Controls',
        defaultValue: { summary: '0' },
        type: { summary: 'number' },
      },
    },
    watchText: {
      control: 'text',
      description: 'Custom label for the primary CTA `<Button />` when unwatched and no resume offset exists.',
      table: {
        category: 'Playback, Button & Social Controls',
        defaultValue: { summary: "'Watch Movie'" },
        type: { summary: 'ReactNode' },
      },
    },
    watchAgainText: {
      control: 'text',
      description: 'Custom label for the primary CTA `<Button />` when `hasWatched` is `true`.',
      table: {
        category: 'Playback, Button & Social Controls',
        defaultValue: { summary: "'Watch Again'" },
        type: { summary: 'ReactNode' },
      },
    },
    resumeText: {
      control: 'text',
      description: 'Custom prefix label for the primary CTA `<Button />` when `resumePositionSeconds > 0`.',
      table: {
        category: 'Playback, Button & Social Controls',
        defaultValue: { summary: "'Resume'" },
        type: { summary: 'string' },
      },
    },
    showWatchButton: {
      control: 'boolean',
      description: 'Shows or hides the primary Watch / Resume / Watch Again `<Button />`.',
      table: {
        category: 'Playback, Button & Social Controls',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    buttonAnimate: {
      control: 'boolean',
      description:
        "Enables micro-animations on the primary Watch `<Button />` when `design` is `'material'` or `'outline'`.",
      table: {
        category: 'Playback, Button & Social Controls',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    buttonAnimation: {
      control: 'inline-radio',
      options: ['none', 'bubble', 'prism'],
      description:
        "Micro-animation topology forwarded to the primary Watch `<Button />` (`'bubble'`, `'prism'`, or `'none'`).",
      table: {
        category: 'Playback, Button & Social Controls',
        defaultValue: { summary: "'none'" },
        type: { summary: "'bubble' | 'prism' | 'none'" },
      },
    },
    showSocialActions: {
      control: 'boolean',
      description: 'Shows or hides the Favorite, Watchlist, Mark-Watched, Share, and Details `<Button />` controls.',
      table: {
        category: 'Playback, Button & Social Controls',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    showCast: {
      control: 'boolean',
      description: 'Shows or hides the circular `MediaCardCast` strip when `cast` data is present.',
      table: {
        category: 'Playback, Button & Social Controls',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    maxSynopsisLines: {
      control: { type: 'range', min: 1, max: 8, step: 1 },
      description: 'Maximum lines shown in the synopsis before ellipsis truncation.',
      table: {
        category: 'Playback, Button & Social Controls',
        defaultValue: { summary: '3' },
        type: { summary: 'number' },
      },
    },

    // 4. EVENT & MEDIA SERVER CALLBACKS
    onPlay: {
      control: false,
      description: 'Invoked when the user clicks Play / Resume / Watch Again.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(media: MediaItemData, resumeAtSeconds?: number) => void' },
      },
    },
    onToggleWatched: {
      control: false,
      description: 'Invoked when the Watched checkmark `<Button />` is toggled.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(watched: boolean, media: MediaItemData) => void' },
      },
    },
    onToggleFavorite: {
      control: false,
      description: 'Invoked when the Favorite heart `<Button />` is toggled.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(favorite: boolean, media: MediaItemData) => void' },
      },
    },
    onToggleWatchlist: {
      control: false,
      description: 'Invoked when the Watchlist bookmark `<Button />` is toggled.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(inWatchlist: boolean, media: MediaItemData) => void' },
      },
    },
    onShare: {
      control: false,
      description: 'Optional handler enabling and handling the Share `<Button />`.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(media: MediaItemData) => void' },
      },
    },
    onOpenDetails: {
      control: false,
      description: 'Optional handler enabling and handling the Details / Reviews `<Button />`.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(media: MediaItemData) => void' },
      },
    },
    onCastClick: {
      control: false,
      description: 'Optional handler invoked when a circular cast member avatar is clicked.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(member: MediaCastMember, media: MediaItemData) => void' },
      },
    },
    onGenreClick: {
      control: false,
      description: 'Optional handler invoked when a genre pill is clicked.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(genre: string, media: MediaItemData) => void' },
      },
    },

    // 5. DESIGN, AMBIENT GLOW, THEME & TRUEGLASS
    design: {
      control: 'select',
      options: ['material', 'outline', 'neumorphic', 'skeuomorphic'],
      description:
        'Enterprise architectural design variant governing both the card surface and internal Mito `<Button />` variants.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'material'" },
        type: { summary: "'material' | 'outline' | 'neumorphic' | 'skeuomorphic'" },
      },
    },
    trueGlass: {
      control: 'boolean',
      description: 'Toggles hyper-realistic opaque-translucent Apotheosis frosted glassmorphism across the card.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    ambientGlowColor: {
      control: 'color',
      description: "Colored outer ambient halo (e.g., `'rgba(199, 147, 75, 0.55)'` or `'#e11d48'`).",
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'rgba(0, 0, 0, 0.28)'" },
        type: { summary: 'string' },
      },
    },
    autoAmbientGlow: {
      control: 'boolean',
      description: 'Automatically samples the dominant color from `posterUrl` / `backdropUrl` via HTML5 Canvas (when CORS permits).',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    dropShadow: {
      control: 'text',
      description: 'Explicit CSS `box-shadow` string overriding the default variant and ambient glow shadows.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    fontFamily: {
      control: 'text',
      description: 'Custom CSS `font-family` string applied across card typography and `<Button />` labels.',
      table: {
        category: 'Design & Theming',
        defaultValue: {
          summary: '"Bodoni Moda Variable", "Montserrat", -apple-system, BlinkMacSystemFont, sans-serif',
        },
        type: { summary: 'string' },
      },
    },
    darkMode: {
      control: 'boolean',
      description: 'Forces dark mode rendering independent of global UI context.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    darkModeColors: {
      control: false,
      description: 'Dynamic light/dark mode brand accent color mapping overriding global UI context tokens.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "{ light: '#800020', dark: '#e11d48' }" },
        type: { summary: '{ light: string; dark: string }' },
      },
    },
    brandLightColor: {
      name: 'darkModeColors.light',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.light`.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#800020'" },
        type: { summary: 'string' },
      },
    },
    brandDarkColor: {
      name: 'darkModeColors.dark',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.dark`.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#e11d48'" },
        type: { summary: 'string' },
      },
    },
    accentColor: {
      control: 'color',
      description: 'Explicit primary accent color override (buttons, progress fill, active icons) in light mode.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#800020'" },
        type: { summary: 'string' },
      },
    },
    darkAccentColor: {
      control: 'color',
      description: 'Explicit primary accent color override specifically for dark mode contexts.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#e11d48'" },
        type: { summary: 'string' },
      },
    },
    backgroundColor: {
      control: 'color',
      description: 'Explicit card surface background color override for light mode contexts.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#ffffff'" },
        type: { summary: 'string' },
      },
    },
    darkBackgroundColor: {
      control: 'color',
      description: 'Explicit card surface background color override specifically for dark mode contexts.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#0d0e12'" },
        type: { summary: 'string' },
      },
    },
    textColor: {
      control: 'color',
      description: 'Explicit primary foreground text color override for light mode contexts.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#0f172a'" },
        type: { summary: 'string' },
      },
    },
    darkTextColor: {
      control: 'color',
      description: 'Explicit primary foreground text color override specifically for dark mode contexts.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#f8fafc'" },
        type: { summary: 'string' },
      },
    },
    elevation: {
      control: { type: 'range', min: 2, max: 24, step: 1 },
      description: 'Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic shadow spread and offset.',
      table: {
        category: '3D Extrusion (Neu/Skeuo)',
        defaultValue: { summary: '12' },
        type: { summary: 'number' },
      },
    },
    neuIntensity: {
      control: { type: 'range', min: 0.1, max: 2, step: 0.1 },
      description: 'Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity.',
      table: {
        category: '3D Extrusion (Neu/Skeuo)',
        defaultValue: { summary: '1' },
        type: { summary: 'number' },
      },
    },
    lightSource: {
      control: 'select',
      options: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
      description: 'Global lighting angle dictating X/Y shadow trajectories for Neumorphic and Skeuomorphic variants.',
      table: {
        category: '3D Extrusion (Neu/Skeuo)',
        defaultValue: { summary: "'top-left'" },
        type: { summary: "'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'" },
      },
    },

    // 6. UNIVERSAL ATTRIBUTES
    asChild: {
      control: 'boolean',
      description: 'Delegates root wrapper element rendering to its immediate child via Radix Slot.',
      table: {
        category: 'Universal Attributes',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    children: {
      control: false,
      description:
        'Composite child elements (`MediaCard.Header`, `MediaCard.Content`, `MediaCard.Footer`) when using `<MediaCard.Root>`.',
      table: {
        category: 'Universal Attributes',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    id: {
      control: 'text',
      description: 'Standard HTML `id` attribute applied to the root element.',
      table: {
        category: 'Universal Attributes',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    className: {
      control: 'text',
      description: 'Standard CSS class name appended directly to the root element.',
      table: {
        category: 'Universal Attributes',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    style: {
      control: false,
      description: 'Inline React `CSSProperties` applied to the root element.',
      table: {
        category: 'Universal Attributes',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'React.CSSProperties' },
      },
    },
  },
  args: {
    layout: 'cinematic',
    shape: 'rounded',
    width: '',
    height: '',
    design: 'skeuomorphic',
    trueGlass: false,
    darkMode: true,
    title: SHOWCASE_CATALOG.blackPanther.title,
    subtitle: SHOWCASE_CATALOG.blackPanther.subtitle,
    year: SHOWCASE_CATALOG.blackPanther.year,
    creator: SHOWCASE_CATALOG.blackPanther.creator,
    runtimeMinutes: SHOWCASE_CATALOG.blackPanther.runtimeMinutes,
    runtimeFormat: 'hm',
    contentRating: SHOWCASE_CATALOG.blackPanther.contentRating,
    rating: SHOWCASE_CATALOG.blackPanther.rating,
    maxRating: 5,
    synopsis: SHOWCASE_CATALOG.blackPanther.synopsis,
    posterUrl: SHOWCASE_CATALOG.blackPanther.posterUrl,
    backdropUrl: SHOWCASE_CATALOG.blackPanther.backdropUrl,
    trailerUrl: '',
    mediaType: 'movie',
    seasonEpisode: '',
    resumePositionSeconds: 2535,
    durationSeconds: 8040,
    progressPercent: 0,
    watchText: 'Watch Movie',
    watchAgainText: 'Watch Again',
    resumeText: 'Resume',
    showWatchButton: true,
    buttonAnimate: false,
    buttonAnimation: 'none',
    showSocialActions: true,
    showCast: true,
    maxSynopsisLines: 3,
    defaultWatched: false,
    defaultFavorite: false,
    defaultInWatchlist: false,
    ambientGlowColor: 'rgba(199, 147, 75, 0.55)',
    autoAmbientGlow: false,
    dropShadow: '',
    brandLightColor: '#800020',
    brandDarkColor: '#e11d48',
    accentColor: '#800020',
    darkAccentColor: '#e11d48',
    backgroundColor: '#e6ebf2',
    darkBackgroundColor: '#0d0e12',
    textColor: '#0f172a',
    darkTextColor: '#f8fafc',
    elevation: 12,
    neuIntensity: 1,
    lightSource: 'top-left',
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    asChild: false,
    id: '',
    className: '',
    streamPreset: 'uhdDolbyVision',
  },
};

export default meta;
type Story = StoryObj<MediaCardStoryProps>;

// ---------------------------------------------------------------------------
// 1. INTERACTIVE PLAYGROUND (BLACK PANTHER + IMPERATIVE MediaCardHandle)
// ---------------------------------------------------------------------------
export const Playground: Story = {
  render: ({
    streamPreset = 'uhdDolbyVision',
    brandLightColor,
    brandDarkColor,
    width,
    height,
    dropShadow,
    subtitle,
    trailerUrl,
    seasonEpisode,
    progressPercent,
    textColor,
    id,
    className,
    ...args
  }) => {
    const cardRef = useRef<MediaCardHandle>(null);
    const [telemetry, setTelemetry] = useState(
      'Click Resume, Cast avatars, Genre tags, or use the imperative MediaCardHandle remote buttons.'
    );

    const isDark = Boolean(args.darkMode);
    const isFullBleedPhoto =
      args.layout === 'poster' || args.layout === 'banner' || args.shape === 'circle';
    const safeLightText =
      !isDark && isFullBleedPhoto && textColor === '#0f172a' ? undefined : textColor || undefined;

    return (
      <div
        style={{
          padding: '28px',
          borderRadius: '20px',
          background: isDark ? '#090d16' : '#e6ebf2',
        }}
      >
        <MediaTelemetryBar
          darkMode={isDark}
          status={telemetry}
          actions={
            <>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#0f172a"
                textColor="#ffffff"
                darkBackgroundColor="#38bdf8"
                darkTextColor="#090d16"
                onClick={() => cardRef.current?.play()}
              >
                Ref: Play
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#334155"
                textColor="#ffffff"
                darkBackgroundColor="#475569"
                darkTextColor="#f8fafc"
                onClick={() => cardRef.current?.toggleWatched()}
              >
                Ref: Toggle Watched
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#800020"
                textColor="#ffffff"
                darkBackgroundColor="#e11d48"
                darkTextColor="#ffffff"
                onClick={() => cardRef.current?.toggleFavorite()}
              >
                Ref: Toggle Favorite
              </Button>
            </>
          }
        />

        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0' }}>
          <MediaCard
            ref={cardRef}
            {...args}
            width={width || undefined}
            height={height || undefined}
            dropShadow={dropShadow || undefined}
            subtitle={subtitle || undefined}
            trailerUrl={trailerUrl || undefined}
            seasonEpisode={seasonEpisode || undefined}
            progressPercent={progressPercent && progressPercent > 0 ? progressPercent : undefined}
            textColor={safeLightText}
            id={id || undefined}
            className={className || undefined}
            genres={SHOWCASE_CATALOG.blackPanther.genres}
            cast={SHOWCASE_CATALOG.blackPanther.cast}
            streamInfo={STREAM_INFO_PRESETS[streamPreset]}
            darkModeColors={
              brandLightColor || brandDarkColor
                ? { light: brandLightColor || '#800020', dark: brandDarkColor || '#e11d48' }
                : undefined
            }
            onPlay={(media, resumeSec) =>
              setTelemetry(`onPlay("${media.title}", resumeAtSeconds=${resumeSec ?? 0})`)
            }
            onToggleWatched={(w, media) =>
              setTelemetry(`onToggleWatched(${w}) on "${media.title}"`)
            }
            onToggleFavorite={(f, media) =>
              setTelemetry(`onToggleFavorite(${f}) on "${media.title}"`)
            }
            onToggleWatchlist={(wl, media) =>
              setTelemetry(`onToggleWatchlist(${wl}) on "${media.title}"`)
            }
            onShare={(media) => setTelemetry(`onShare("${media.title}") triggered`)}
            onOpenDetails={(media) => setTelemetry(`onOpenDetails("${media.title}") opened`)}
            onCastClick={(actor) =>
              setTelemetry(`onCastClick("${actor.name}" as "${actor.character || 'Cast'}")`)
            }
            onGenreClick={(genre) => setTelemetry(`onGenreClick("${genre}") — filter library`)}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Interactive workbench exposing every `MediaCard` prop (including Mito `<Button />` micro-animation controls `buttonAnimate` & `buttonAnimation`) alongside imperative `MediaCardHandle` actions (`play`, `toggleWatched`, `toggleFavorite`).',
      },
      source: {
        code: `import React, { useRef } from 'react';
import { MediaCard, type MediaCardHandle } from '@emeraldemperaur/mito-ui';

export const InteractiveMediaCard = () => {
  const cardRef = useRef<MediaCardHandle>(null);

  return (
    <MediaCard
      ref={cardRef}
      layout="cinematic"
      design="skeuomorphic"
      darkMode
      ambientGlowColor="rgba(199, 147, 75, 0.55)"
      title="Black Panther"
      year={2018}
      creator="Ryan Coogler"
      runtimeMinutes={134}
      runtimeFormat="hm"
      contentRating="PG-13"
      rating={4.5}
      posterUrl="https://image.tmdb.org/t/p/w500/uxzzxijgPIY7slzFvMotPv8wjKA.jpg"
      backdropUrl="https://image.tmdb.org/t/p/w1280/b6ZJZHUdMEFECvGiDpJjlfUWela.jpg"
      genres={['Action', 'Adventure', 'Sci-Fi']}
      streamInfo={{
        resolution: '4K',
        hdrFormat: 'Dolby Vision',
        audioCodec: 'Dolby Atmos',
        deliveryMode: 'Direct Play',
      }}
      resumePositionSeconds={2535}
      durationSeconds={8040}
      onPlay={(media, resumeSec) => console.log('Launching player at', resumeSec, media)}
    />
  );
};`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 2. DESIGN VARIANT: SKEUOMORPHIC + TRUEGLASS CINEMATIC (BLACK PANTHER)
// ---------------------------------------------------------------------------
export const SkeuomorphicTrueGlassCinematic: Story = {
  render: () => {
    const bp = SHOWCASE_CATALOG.blackPanther;
    const art = useVerifiedCatalogArt('blackPanther');
    const [status, setStatus] = useState(
      'Black Panther — `design="skeuomorphic"` + `trueGlass` widescreen showcase with Skeuomorphic `<Button />` controls.'
    );

    return (
      <div
        style={{
          padding: '32px',
          borderRadius: '24px',
          background:
            'radial-gradient(circle at 18% 25%, rgba(199, 147, 75, 0.38) 0%, transparent 45%), radial-gradient(circle at 82% 75%, rgba(128, 0, 32, 0.35) 0%, transparent 48%), #070a12',
        }}
      >
        <MediaTelemetryBar darkMode status={status} />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <MediaCard
            layout="cinematic"
            design="skeuomorphic"
            trueGlass
            darkMode
            darkAccentColor="#f59e0b"
            ambientGlowColor={bp.ambientGlow}
            title={bp.title}
            year={bp.year}
            creator={bp.creator}
            runtimeMinutes={bp.runtimeMinutes}
            runtimeFormat="hm"
            contentRating={bp.contentRating}
            rating={bp.rating}
            synopsis={bp.synopsis}
            posterUrl={art.poster}
            backdropUrl={art.backdrop}
            genres={bp.genres}
            cast={bp.cast}
            streamInfo={STREAM_INFO_PRESETS.uhdDolbyVision}
            resumePositionSeconds={2535}
            durationSeconds={8040}
            fontFamily="Inter, system-ui, sans-serif"
            onPlay={(media, resumeSec) =>
              setStatus(`Direct Play stream started for "${media.title}" at ${resumeSec}s`)
            }
            onShare={(media) => setStatus(`Copied share link for "${media.title}"`)}
            onOpenDetails={(media) => setStatus(`Opened technical stream panel for "${media.title}"`)}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Showcases **Black Panther** in `layout="cinematic"` with `design="skeuomorphic"`, `trueGlass`, golden Wakandan `ambientGlowColor`, 4K Dolby Vision/Atmos `streamInfo`, and Skeuomorphic `<Button />` triggers.',
      },
      source: {
        code: `import React from 'react';
import { MediaCard } from '@emeraldemperaur/mito-ui';

export const BlackPantherCinematicCard = () => (
  <MediaCard
    layout="cinematic"
    design="skeuomorphic"
    trueGlass
    darkMode
    darkAccentColor="#f59e0b"
    ambientGlowColor="rgba(199, 147, 75, 0.55)"
    title="Black Panther"
    year={2018}
    creator="Ryan Coogler"
    runtimeMinutes={134}
    runtimeFormat="hm"
    contentRating="PG-13"
    rating={4.5}
    posterUrl="https://image.tmdb.org/t/p/w500/uxzzxijgPIY7slzFvMotPv8wjKA.jpg"
    backdropUrl="https://image.tmdb.org/t/p/w1280/b6ZJZHUdMEFECvGiDpJjlfUWela.jpg"
    genres={['Action', 'Adventure', 'Sci-Fi']}
    streamInfo={{
      resolution: '4K',
      hdrFormat: 'Dolby Vision',
      audioCodec: 'Dolby Atmos',
      deliveryMode: 'Direct Play',
    }}
    resumePositionSeconds={2535}
    durationSeconds={8040}
    onPlay={(media, resumeSec) => console.log('Launching player at', resumeSec, media)}
    onShare={(media) => navigator.clipboard?.writeText(window.location.href)}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 3. DESIGN VARIANT: MATERIAL THEATRICAL POSTER + PRISM CTA (AVENGERS: AGE OF ULTRON)
// ---------------------------------------------------------------------------
export const MaterialTheatricalPoster: Story = {
  render: () => {
    const aou = SHOWCASE_CATALOG.ageOfUltron;
    const art = useVerifiedCatalogArt('ageOfUltron');
    const [status, setStatus] = useState(
      'Avengers: Age of Ultron — Hover the 2:3 poster to reveal the sliding drawer, colored genre tags, and `prism`-animated Material `<Button />`!'
    );

    return (
      <div style={{ padding: '28px', backgroundColor: '#090d16', borderRadius: '20px' }}>
        <MediaTelemetryBar darkMode status={status} />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <MediaCard
            layout="poster"
            shape="rounded"
            design="material"
            darkMode
            buttonAnimate
            buttonAnimation="prism"
            darkAccentColor="#e11d48"
            ambientGlowColor={aou.ambientGlow}
            title={aou.title}
            year={aou.year}
            creator={aou.creator}
            contentRating={aou.contentRating}
            rating={aou.rating}
            posterUrl={art.poster}
            backdropUrl={art.backdrop}
            synopsis={aou.synopsis}
            genres={aou.genres}
            cast={aou.cast}
            fontFamily="Inter, system-ui, sans-serif"
            onPlay={(media) => setStatus(`Playing "${media.title}"`)}
            onCastClick={(actor) =>
              setStatus(`Filter server library by actor: "${actor.name}" (${actor.character})`)
            }
            onGenreClick={(genre) => setStatus(`Filter library by genre: "${genre}"`)}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Showcases **Avengers: Age of Ultron** in a vertical 2:3 theatrical card (`layout="poster"`, `design="material"`) with a hover/focus sliding drawer, colored `MediaGenreTag` pills, interactive `MediaCardCast` avatars, and `buttonAnimate` + `buttonAnimation="prism"`.',
      },
      source: {
        code: `import React from 'react';
import { MediaCard } from '@emeraldemperaur/mito-ui';

export const AgeOfUltronPosterCard = () => (
  <MediaCard
    layout="poster"
    shape="rounded"
    design="material"
    darkMode
    buttonAnimate
    buttonAnimation="prism"
    darkAccentColor="#e11d48"
    ambientGlowColor="rgba(225, 29, 72, 0.48)"
    title="Avengers: Age of Ultron"
    year={2015}
    creator="Joss Whedon"
    contentRating="PG-13"
    rating={4.3}
    posterUrl="https://image.tmdb.org/t/p/w500/4ssDuvEDkSArWEdyBl2X5EHvYKU.jpg"
    synopsis="When Tony Stark and Bruce Banner try to jump-start a dormant peacekeeping program called Ultron, things go horribly wrong and Earth’s Mightiest Heroes are put to the ultimate test."
    genres={[
      { label: 'Action', color: '#ef4444' },
      { label: 'Sci-Fi', color: '#38bdf8' },
      { label: 'Adventure', color: '#a855f7' },
    ]}
    cast={[
      { name: 'Robert Downey Jr.', character: 'Tony Stark / Iron Man' },
      { name: 'Chris Evans', character: 'Steve Rogers / Captain America' },
      { name: 'Scarlett Johansson', character: 'Natasha Romanoff' },
      { name: 'James Spader', character: 'Ultron' },
    ]}
    onCastClick={(actor) => console.log('Filter server library by actor:', actor.name)}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 4. DESIGN VARIANT: OUTLINE COMPOSITE BANNER + BUBBLE CTA (CASINO ROYALE)
// ---------------------------------------------------------------------------
export const OutlineCompositeBanner: Story = {
  render: () => {
    const cr = SHOWCASE_CATALOG.casinoRoyale;
    const art = useVerifiedCatalogArt('casinoRoyale');
    const [status, setStatus] = useState(
      'Casino Royale (007) — `<MediaCard.Root>` compound `banner` with `design="outline"`, `buttonAnimation="bubble"`, and `hasWatched`.'
    );

    return (
      <div style={{ padding: '28px', backgroundColor: '#090d16', borderRadius: '20px' }}>
        <MediaTelemetryBar darkMode status={status} />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <MediaCard.Root
            layout="banner"
            shape="rectangle"
            design="outline"
            darkMode
            buttonAnimate
            buttonAnimation="bubble"
            darkAccentColor="#f59e0b"
            title={cr.title}
            subtitle={cr.subtitle}
            year={cr.year}
            creator={cr.creator}
            runtimeMinutes={cr.runtimeMinutes}
            runtimeFormat="hm"
            contentRating={cr.contentRating}
            rating={cr.rating}
            hasWatched
            synopsis={cr.synopsis}
            backdropUrl={art.backdrop}
            posterUrl={art.poster}
            genres={cr.genres}
            cast={cr.cast}
            fontFamily="Inter, system-ui, sans-serif"
            onPlay={(media) => setStatus(`Re-watching "${media.title}" (MI6 4K Remaster)`)}
          >
            <MediaCard.Header showThumbnail={false} />
            <MediaCard.Content maxLines={2} />
            <MediaCard.Footer
              extraActions={
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                    opacity: 0.8,
                    paddingLeft: '6px',
                  }}
                >
                  NAS-01 • 4K REMUX
                </span>
              }
            />
          </MediaCard.Root>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Showcases **Casino Royale** using compound composition (`<MediaCard.Root>`, `<MediaCard.Header>`, `<MediaCard.Content>`, `<MediaCard.Footer>`) with `design="outline"`, `layout="banner"`, `shape="rectangle"`, and `buttonAnimation="bubble"`.',
      },
      source: {
        code: `import React from 'react';
import { MediaCard } from '@emeraldemperaur/mito-ui';

export const CasinoRoyaleBannerCard = () => (
  <MediaCard.Root
    layout="banner"
    shape="rectangle"
    design="outline"
    darkMode
    buttonAnimate
    buttonAnimation="bubble"
    darkAccentColor="#f59e0b"
    title="Casino Royale"
    year={2006}
    creator="Martin Campbell"
    runtimeMinutes={144}
    runtimeFormat="hm"
    contentRating="PG-13"
    rating={4.7}
    hasWatched
    synopsis="After earning his 00 status and a licence to kill, Secret Agent James Bond sets out on his first mission as 007 to bankrupt terrorist financier Le Chiffre in Montenegro."
    backdropUrl="https://image.tmdb.org/t/p/w1280/xq6hXdBpDPIXWjtmvbFmtLvBFJt.jpg"
  >
    <MediaCard.Header showThumbnail={false} />
    <MediaCard.Content maxLines={2} />
    <MediaCard.Footer
      extraActions={<span style={{ fontSize: '0.75rem', opacity: 0.8 }}>NAS-01 • 4K REMUX</span>}
    />
  </MediaCard.Root>
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 5. DESIGN VARIANT: NEUMORPHIC + TMDB NORMALIZER (VOLTRON: LEGENDARY DEFENDER)
// ---------------------------------------------------------------------------
export const PlatformTMDBCatalog: Story = {
  name: 'Neumorphic & TMDB Normalizer (Voltron)',
  render: () => {
    const vl = SHOWCASE_CATALOG.voltron;
    const art = useVerifiedCatalogArt('voltron');
    const [status, setStatus] = useState(
      'Voltron: Legendary Defender — Normalized via `normalizeTMDBMedia()` on light porcelain `design="neumorphic"` + `shape="squircle"`.'
    );

    const mockTmdbSeries = {
      id: 66788,
      name: vl.title,
      tagline: vl.subtitle,
      first_air_date: '2016-06-10',
      runtime: vl.runtimeMinutes,
      vote_average: 8.4,
      overview: vl.synopsis,
      poster_path: '/fB2sH2V6X0u8mQ1rT4k9nZpY7xL.jpg',
      backdrop_path: '/vL9t3mR8pW2cN5kX1yQ6zF4hJ0B.jpg',
      genre_ids: [16, 10765, 10759],
    };

    const tmdbItem = {
      ...normalizeTMDBMedia(mockTmdbSeries, {
        genreMap: { 16: 'Animation', 10765: 'Sci-Fi & Fantasy', 10759: 'Action & Adventure' },
      }),
      creator: vl.creator,
      contentRating: vl.contentRating,
      posterUrl: art.poster,
      backdropUrl: art.backdrop,
      cast: vl.cast,
    };

    return (
      <div style={{ padding: '32px', backgroundColor: '#e6ebf2', borderRadius: '22px' }}>
        <MediaTelemetryBar status={status} />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <MediaCard
            media={tmdbItem}
            layout="cinematic"
            shape="squircle"
            design="neumorphic"
            darkMode={false}
            backgroundColor="#e6ebf2"
            accentColor="#2563eb"
            watchText="Watch Series"
            fontFamily="Inter, system-ui, sans-serif"
            onPlay={(item) => setStatus(`TMDB Series Launch: id=${item.id} ("${item.title}")`)}
            onGenreClick={(g) => setStatus(`TMDB Discover filter: genre="${g}"`)}
            onCastClick={(actor) => setStatus(`Voice Cast selected: ${actor.name} (${actor.character})`)}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Showcases **Voltron: Legendary Defender** hydrated via `normalizeTMDBMedia()` (`vote_average` out of `10`, `first_air_date` -> `mediaType="series"`) rendered in light-mode porcelain `design="neumorphic"` with `shape="squircle"` and Neumorphic `<Button />` controls.',
      },
      source: {
        code: `import React from 'react';
import { MediaCard, normalizeTMDBMedia } from '@emeraldemperaur/mito-ui';

export const VoltronTMDBCard = ({ tmdbSeries }: { tmdbSeries: Record<string, unknown> }) => {
  const mediaItem = normalizeTMDBMedia(tmdbSeries, {
    genreMap: { 16: 'Animation', 10765: 'Sci-Fi & Fantasy', 10759: 'Action & Adventure' },
  });

  return (
    <MediaCard
      media={mediaItem}
      layout="cinematic"
      shape="squircle"
      design="neumorphic"
      backgroundColor="#e6ebf2"
      accentColor="#2563eb"
      watchText="Watch Series"
      onPlay={(item) => console.log('Open TMDB series:', item.id)}
    />
  );
};`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 6. PLATFORM: JELLYFIN / EMBY NORMALIZER (THE 100 — CONTINUE WATCHING PILL & CARD)
// ---------------------------------------------------------------------------
export const PlatformJellyfinContinueWatching: Story = {
  name: 'Platform: Jellyfin / Emby (The 100)',
  render: () => {
    const t100 = SHOWCASE_CATALOG.the100;
    const art = useVerifiedCatalogArt('the100');
    const [status, setStatus] = useState(
      'The 100 (S02 • E16) — Normalized via `normalizeJellyfinMedia(jellyfinDto, serverUrl)` into a Neumorphic Continue Watching Pill & Episode Card.'
    );

    const mockJellyfinDto = {
      Id: 'jf-the100-s02e16',
      SeriesName: t100.title,
      Name: t100.subtitle,
      Type: 'Episode',
      ParentIndexNumber: 2,
      IndexNumber: 16,
      ProductionYear: 2015,
      OfficialRating: t100.contentRating,
      CommunityRating: 9.1,
      Overview: t100.synopsis,
      RunTimeTicks: 2580 * 10_000_000,
      Genres: t100.genres,
      People: [
        { Id: 'p1', Name: 'Dean White', Type: 'Director' },
        ...t100.cast.map((c) => ({ Id: c.id, Name: c.name, Role: c.character, Type: 'Actor' })),
      ],
      UserData: {
        Played: false,
        IsFavorite: true,
        PlaybackPositionTicks: 1490 * 10_000_000,
        PlayedPercentage: 58,
      },
      MediaStreams: [
        { Type: 'Video', Width: 3840, Codec: 'hevc', VideoRangeType: 'HDR10' },
        { Type: 'Audio', Codec: 'eac3', DisplayTitle: 'Dolby Digital+ 5.1' },
      ],
    };

    const normalized = {
      ...normalizeJellyfinMedia(mockJellyfinDto, 'https://jellyfin.home.lan'),
      posterUrl: art.poster,
      backdropUrl: art.backdrop,
      cast: t100.cast,
    };

    return (
      <div style={{ padding: '32px', backgroundColor: '#14171f', borderRadius: '22px' }}>
        <MediaTelemetryBar darkMode status={status} />
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '24px',
          }}
        >
          <MediaCard
            media={normalized}
            shape="pill"
            design="neumorphic"
            darkMode
            darkBackgroundColor="#181c26"
            darkAccentColor="#10b981"
            elevation={10}
            fontFamily="Inter, system-ui, sans-serif"
            onPlay={(item, resumeSeconds) =>
              setStatus(
                `Jellyfin HLS Direct Play: "${item.title}" (${item.seasonEpisode}) at ${resumeSeconds}s`
              )
            }
          />

          <MediaCard
            media={normalized}
            layout="cinematic"
            design="neumorphic"
            darkMode
            darkBackgroundColor="#181c26"
            darkAccentColor="#10b981"
            elevation={10}
            fontFamily="Inter, system-ui, sans-serif"
            onPlay={(item, resumeSeconds) =>
              setStatus(
                `Jellyfin HLS Direct Play: "${item.title}" (${item.seasonEpisode}) at ${resumeSeconds}s`
              )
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
          'Showcases **The 100** (`S02 • E16 — Blood Must Have Blood`) hydrated via `normalizeJellyfinMedia()` in both a compact `shape="pill"` Continue Watching widget and a full `cinematic` server card.',
      },
      source: {
        code: `import React from 'react';
import { MediaCard, normalizeJellyfinMedia } from '@emeraldemperaur/mito-ui';

export const JellyfinContinueWatching = ({ jellyfinDto }: { jellyfinDto: Record<string, unknown> }) => {
  const mediaItem = normalizeJellyfinMedia(jellyfinDto, 'https://jellyfin.home.lan');

  return (
    <MediaCard
      media={mediaItem}
      shape="pill"
      design="neumorphic"
      darkMode
      darkAccentColor="#10b981"
      onPlay={(item, resumeSeconds) => console.log('Start HLS stream:', item.id, resumeSeconds)}
    />
  );
};`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 7. PLATFORM: PLEX MEDIA SERVER NORMALIZER (FRINGE — S03 • E08)
// ---------------------------------------------------------------------------
export const PlatformPlexMediaServer: Story = {
  name: 'Platform: Plex Media Server (Fringe)',
  render: () => {
    const fr = SHOWCASE_CATALOG.fringe;
    const art = useVerifiedCatalogArt('fringe');
    const [status, setStatus] = useState(
      'Fringe (S03 • E08 "Entrada") — Normalized via `normalizePlexMedia(plexDto, serverUrl, plexToken)`.'
    );

    const mockPlexEpisodeDto = {
      ratingKey: '58204',
      type: 'episode',
      grandparentTitle: fr.title,
      title: fr.subtitle,
      parentIndex: 3,
      index: 8,
      year: 2010,
      contentRating: fr.contentRating,
      audienceRating: 9.5,
      duration: 2640 * 1000,
      viewOffset: 1320 * 1000,
      summary: fr.synopsis,
      Director: [{ tag: 'Brad Anderson' }],
      Genre: [{ tag: 'Sci-Fi' }, { tag: 'Mystery' }, { tag: 'Thriller' }],
      Role: fr.cast.map((c) => ({ id: c.id, tag: c.name, role: c.character })),
      Media: [{ videoResolution: '1080', videoCodec: 'hevc', audioCodec: 'dts-hd ma' }],
    };

    const normalizedPlex = {
      ...normalizePlexMedia(mockPlexEpisodeDto, 'https://plex.home.lan', 'demo-token'),
      posterUrl: art.poster,
      backdropUrl: art.backdrop,
    };

    return (
      <div style={{ padding: '28px', backgroundColor: '#0b0e14', borderRadius: '20px' }}>
        <MediaTelemetryBar darkMode status={status} />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <MediaCard
            media={normalizedPlex}
            layout="cinematic"
            design="material"
            darkMode
            buttonAnimate
            buttonAnimation="bubble"
            darkAccentColor="#e5a00d"
            ambientGlowColor={fr.ambientGlow}
            fontFamily="Inter, system-ui, sans-serif"
            onPlay={(item, resumeSec) =>
              setStatus(
                `Plex PlayQueue: ratingKey="${item.id}" (${item.title} ${item.seasonEpisode}) resuming at ${resumeSec}s`
              )
            }
            onCastClick={(actor) =>
              setStatus(`Plex Actor hub: ${actor.name} (${actor.character})`)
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
          'Showcases **Fringe** (`S03 • E08 — Entrada`) hydrated via `normalizePlexMedia()` (`duration` & `viewOffset` ms, `parentIndex` / `index`, `Media` streams) with Plex-amber `#e5a00d` accents and `buttonAnimation="bubble"`.',
      },
      source: {
        code: `import React from 'react';
import { MediaCard, normalizePlexMedia } from '@emeraldemperaur/mito-ui';

export const PlexFringeEpisodeCard = ({ plexDto }: { plexDto: Record<string, unknown> }) => {
  const mediaItem = normalizePlexMedia(plexDto, 'https://plex.home.lan', process.env.PLEX_TOKEN);

  return (
    <MediaCard
      media={mediaItem}
      layout="cinematic"
      design="material"
      darkMode
      buttonAnimate
      buttonAnimation="bubble"
      darkAccentColor="#e5a00d"
      onPlay={(item, resumeSec) => console.log('Launch Plex stream:', item.id, resumeSec)}
    />
  );
};`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 8. COMPACT & CIRCLE SHAPE MODALITIES (SOUNDTRACKS & AUDIOBOOKS)
// ---------------------------------------------------------------------------
export const ShapeAndMediaTypeMatrix: Story = {
  render: () => {
    const crArt = useVerifiedCatalogArt('casinoRoyale');
    const frArt = useVerifiedCatalogArt('fringe');

    return (
      <div
        style={{
          padding: '28px',
          borderRadius: '20px',
          backgroundColor: '#090d16',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '28px',
        }}
      >
        <MediaCard
          shape="circle"
          design="skeuomorphic"
          darkMode
          darkAccentColor="#f59e0b"
          mediaType="music"
          title="You Know My Name"
          subtitle="Casino Royale OST"
          year="2006"
          creator="Chris Cornell & David Arnold"
          rating={4.9}
          progressPercent={68}
          backdropUrl={crArt.backdrop}
          fontFamily="Inter, system-ui, sans-serif"
        />

        <MediaCard
          layout="compact"
          shape="rounded"
          design="material"
          darkMode
          darkAccentColor="#38bdf8"
          mediaType="audiobook"
          title="September's Notebook"
          subtitle="Fringe Field Archive"
          year="2013"
          creator="Tara Bennett & Paul Terry"
          runtimeMinutes={380}
          runtimeFormat="hm"
          posterUrl={frArt.poster}
          backdropUrl={frArt.backdrop}
          watchText="Listen"
          fontFamily="Inter, system-ui, sans-serif"
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates non-video `mediaType` presets (`music` in a `shape="circle"` medallion with `progressPercent={68}`, and `audiobook` in a `layout="compact"` queue tile) with distinct **Casino Royale** and **Fringe** companion artwork.',
      },
      source: {
        code: `import React from 'react';
import { MediaCard } from '@emeraldemperaur/mito-ui';

export const AudioAndQueueCards = () => (
  <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
    <MediaCard
      shape="circle"
      design="skeuomorphic"
      darkMode
      darkAccentColor="#f59e0b"
      mediaType="music"
      title="You Know My Name"
      subtitle="Casino Royale OST"
      year="2006"
      creator="Chris Cornell & David Arnold"
      rating={4.9}
      progressPercent={68}
      backdropUrl="https://image.tmdb.org/t/p/w1280/xq6hXdBpDPIXWjtmvbFmtLvBFJt.jpg"
    />
    <MediaCard
      layout="compact"
      shape="rounded"
      design="material"
      darkMode
      darkAccentColor="#38bdf8"
      mediaType="audiobook"
      title="September's Notebook"
      subtitle="Fringe Field Archive"
      year="2013"
      creator="Tara Bennett & Paul Terry"
      runtimeMinutes={380}
      runtimeFormat="hm"
      posterUrl="https://image.tmdb.org/t/p/w500/sY9hg5dLJ93RJOyKEiu1nAtBRND.jpg"
      watchText="Listen"
    />
  </div>
);`,
      },
    },
  },
};