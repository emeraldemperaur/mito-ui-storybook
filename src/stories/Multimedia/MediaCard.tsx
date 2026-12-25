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
import { Button } from "../Buttons/Button";

/* -------------------------------------------------------------------------- */
/* STRICT ENTERPRISE TYPES & MCP CONTEXT-INJECTION CONTRACTS                  */
/* -------------------------------------------------------------------------- */

/**
- @type MediaCardDesignVariant
- @description Supported enterprise architectural design variants governing surface depth, borders, and tactile lighting.
 */
export type MediaCardDesignVariant = "material" | "outline" | "neumorphic" | "skeuomorphic";

/**
- @type MediaCardLayout
- @description Structural presentation preset adapting the three reference movie card paradigms plus compact server tiles.
- - `'cinematic'`: Widescreen showcase with floating mini-poster (`locandina`), right-aligned backdrop art, and ambient glow.
- - `'poster'`: Vertical 2:3 theatrical card with a hover/focus-activated sliding drawer, genre tags, and cast avatars.
- - `'banner'`: Widescreen backdrop card with directional scrim, star ratings, synopsis, and stateful Watch/Resume CTA.
- - `'compact'`: Streamlined horizontal media tile tailored for queues, episode rows, music players, or pill/circle shapes.
 */
export type MediaCardLayout = "cinematic" | "poster" | "banner" | "compact";

/**
- @type MediaCardShape
- @description Geometric outer contour of the `MediaCard` container.
 */
export type MediaCardShape = "rounded" | "rectangle" | "squircle" | "square" | "circle" | "pill";

/**
- @type MediaContentType
- @description Classification of the media asset for home media server libraries and streaming catalogs.
 */
export type MediaContentType = "movie" | "series" | "episode" | "music" | "audiobook" | "live";

/**
- @interface MediaGenreTag
- @description Rich genre or category tag supporting custom badge accent colors.
 */
export interface MediaGenreTag {
  /** Human-readable genre or category label (e.g., `'Sci-Fi'`, `'Action'`, `'Cyberpunk'`). */
  label: string;
  /** Optional CSS color token tinting the genre pill background and border. */
  color?: string;
}

/**
- @interface MediaCastMember
- @description Actor, director, or creator descriptor rendered in the circular cast avatar strip.
 */
export interface MediaCastMember {
  /** Unique identifier or actor slug. */
  id?: string;
  /** Full name of the cast or crew member. */
  name: string;
  /** Optional character name or production role displayed in the avatar tooltip. */
  character?: string;
  /** Avatar headshot image URL. Falls back to monogram initials when omitted. */
  avatarUrl?: string;
}

/**
- @interface MediaStreamMetadata
- @description Technical encoding and playback stream telemetry for home media servers (Plex, Jellyfin, Emby).
 */
export interface MediaStreamMetadata {
  /** Video resolution badge (e.g., `'4K'`, `'1080p'`, `'720p'`). */
  resolution?: string;
  /** Dynamic range format badge (e.g., `'Dolby Vision'`, `'HDR10+'`, `'HDR'`). */
  hdrFormat?: string;
  /** Audio codec or channel badge (e.g., `'Dolby Atmos'`, `'DTS-HD MA'`, `'TrueHD 7.1'`). */
  audioCodec?: string;
  /** Video codec or container format (e.g., `'HEVC'`, `'AV1'`, `'MKV'`). */
  videoCodec?: string;
  /** Active transcode/playback mode on the media server (`'Direct Play'`, `'Direct Stream'`, `'Transcoding'`). */
  deliveryMode?: "Direct Play" | "Direct Stream" | "Transcoding" | (string & {});
  /** Optional media server source name (e.g., `'Jellyfin NAS'`, `'Plex Media Server'`). */
  serverName?: string;
}

/**
- @interface MediaItemData
- @description Standardized, framework-agnostic media payload consumed and emitted by `MediaCard` and its server normalizers.
 */
export interface MediaItemData {
  /** Unique media library or database identifier (e.g., TMDB ID, IMDb ID, Jellyfin ItemId, Plex ratingKey). */
  id: string;
  /** Primary display title of the movie, episode, series, or album. */
  title: string;
  /** Optional secondary subtitle, tagline, or episode title. */
  subtitle?: string;
  /** Release year (e.g., `2018` or `'2018'`). */
  year?: string | number;
  /** Director, showrunner, or primary artist name (e.g., `'Ryan Coogler'`). */
  creator?: string;
  /** Duration in minutes (e.g., `134`). */
  runtimeMinutes?: number;
  /** Numeric critic or audience rating (e.g., `4.5` out of `5`, or `8.4` out of `10`). */
  rating?: number;
  /** Rating scale ceiling (`5` or `10`). @default 5 */
  maxRating?: number;
  /** Official maturity/content rating certification (e.g., `'PG-13'`, `'R'`, `'TV-MA'`). */
  contentRating?: string;
  /** Plot summary or episode synopsis. */
  synopsis?: string;
  /** Vertical theatrical poster / `locandina` image URL. */
  posterUrl?: string;
  /** Widescreen landscape fanart / backdrop image URL. */
  backdropUrl?: string;
  /** Optional muted video trailer URL previewed on card hover. */
  trailerUrl?: string;
  /** Array of genre strings or colored `MediaGenreTag` descriptors. */
  genres?: Array<string | MediaGenreTag>;
  /** Array of cast/crew members rendered in the avatar strip. */
  cast?: MediaCastMember[];
  /** Asset modality classification (`'movie'`, `'series'`, `'episode'`, `'music'`, etc.). @default 'movie' */
  mediaType?: MediaContentType;
  /** Optional season/episode code for TV episodes (e.g., `'S02 • E04'`). */
  seasonEpisode?: string;
  /** Indicates whether the user has previously completed watching this item. */
  hasWatched?: boolean;
  /** Indicates whether the item is marked as a user favorite. */
  isFavorite?: boolean;
  /** Indicates whether the item is saved in the user's watchlist / queue. */
  inWatchlist?: boolean;
  /** Saved playback resume offset in seconds for home media server continuation. */
  resumePositionSeconds?: number;
  /** Total media duration in seconds used alongside `resumePositionSeconds` to compute progress. */
  durationSeconds?: number;
  /** Explicit playback progress percentage (`0` to `100`), overriding `resumePositionSeconds` calculation when provided. */
  progressPercent?: number;
  /** Technical video/audio stream metadata badges for home media server dashboards. */
  streamInfo?: MediaStreamMetadata;
  /** Optional raw upstream server/API object preserved for downstream callbacks. */
  rawSource?: Record<string, unknown>;
}

/**
- @interface MediaCardHandle
- @description Imperative ref handle exposed by `MediaCard` for keyboard navigation, remote controls, and downstream automation.
 */
export interface MediaCardHandle {
  /** Triggers the primary Play / Resume action for the active media item. */
  play: () => void;
  /** Toggles the internal or controlled `hasWatched` state and invokes `onToggleWatched`. */
  toggleWatched: () => void;
  /** Toggles the internal or controlled `isFavorite` state and invokes `onToggleFavorite`. */
  toggleFavorite: () => void;
  /** Toggles the internal or controlled `inWatchlist` state and invokes `onToggleWatchlist`. */
  toggleWatchlist: () => void;
  /** Returns the normalized `MediaItemData` snapshot reflecting current interactive states. */
  getMediaData: () => MediaItemData;
}

/* -------------------------------------------------------------------------- */
/* HOME MEDIA SERVER & MOVIE DB CONVENIENCE HELPERS (PLEX / JELLYFIN / TMDB)  */
/* -------------------------------------------------------------------------- */

/**
- @function formatMediaRuntime
- @description Formats a duration in minutes into either `'2h 14m'` (`'hm'`) or `'134 min'` (`'minutes'`).
 */
export const formatMediaRuntime = (
  minutes?: number,
  format: "hm" | "minutes" = "minutes"
): string => {
  if (minutes === undefined || minutes === null || Number.isNaN(minutes) || minutes <= 0) {
    return "";
  }
  const rounded = Math.round(minutes);
  if (format === "minutes") return `${rounded} min`;
  const hrs = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hrs === 0) return `${mins}m`;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
};

/**
- @function formatPlaybackTimestamp
- @description Formats a playback position in seconds into `'MM:SS'` or `'H:MM:SS'` for resume buttons and tooltips.
 */
export const formatPlaybackTimestamp = (seconds?: number): string => {
  if (seconds === undefined || seconds === null || Number.isNaN(seconds) || seconds < 0) {
    return "0:00";
  }
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`;
};

/**
- @function calculatePlaybackProgress
- @description Computes a clamped `0`–`100` progress percentage from resume and total duration seconds.
 */
export const calculatePlaybackProgress = (
  resumePositionSeconds?: number,
  durationSeconds?: number
): number => {
  if (!resumePositionSeconds || !durationSeconds || durationSeconds <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((resumePositionSeconds / durationSeconds) * 100)));
};

/**
- @function normalizeTMDBMedia
- @description Convenience adapter converting a raw TMDB API movie or TV object into `MediaItemData`.
 */
export const normalizeTMDBMedia = (
  raw: Record<string, unknown>,
  options: {
    imageBaseUrl?: string;
    posterSize?: string;
    backdropSize?: string;
    genreMap?: Record<number, string>;
  } = {}
): MediaItemData => {
  const {
    imageBaseUrl = "https://image.tmdb.org/t/p",
    posterSize = "w500",
    backdropSize = "w1280",
    genreMap = {},
  } = options;

  const releaseStr = String(raw.release_date || raw.first_air_date || "");
  const year = releaseStr ? releaseStr.slice(0, 4) : undefined;
  const rawGenreIds = Array.isArray(raw.genre_ids) ? (raw.genre_ids as number[]) : [];
  const rawGenresObj = Array.isArray(raw.genres)
    ? (raw.genres as Array<{ id: number; name: string }>)
    : [];

  const genres: string[] =
    rawGenresObj.length > 0
      ? rawGenresObj.map((g) => g.name)
      : rawGenreIds.map((id) => genreMap[id]).filter(Boolean);

  return {
    id: String(raw.id ?? ""),
    title: String(raw.title || raw.name || "Untitled"),
    subtitle: raw.tagline ? String(raw.tagline) : undefined,
    year,
    runtimeMinutes: typeof raw.runtime === "number" ? raw.runtime : undefined,
    rating: typeof raw.vote_average === "number" ? Number(raw.vote_average.toFixed(1)) : undefined,
    maxRating: 10,
    synopsis: raw.overview ? String(raw.overview) : undefined,
    posterUrl: raw.poster_path ? `${imageBaseUrl}/${posterSize}${raw.poster_path}` : undefined,
    backdropUrl: raw.backdrop_path
      ? `${imageBaseUrl}/${backdropSize}${raw.backdrop_path}`
      : undefined,
    genres,
    mediaType: raw.first_air_date ? "series" : "movie",
    rawSource: raw,
  };
};

/**
- @function normalizeJellyfinMedia
- @description Convenience adapter converting a Jellyfin or Emby `BaseItemDto` payload into `MediaItemData`.
 */
export const normalizeJellyfinMedia = (
  raw: Record<string, unknown>,
  serverUrl: string
): MediaItemData => {
  const baseUrl = serverUrl.replace(/\/+$/, "");
  const id = String(raw.Id ?? "");
  const ticks = typeof raw.RunTimeTicks === "number" ? raw.RunTimeTicks : 0;
  const durationSeconds = ticks > 0 ? Math.round(ticks / 10_000_000) : undefined;
  const runtimeMinutes = durationSeconds ? Math.round(durationSeconds / 60) : undefined;

  const userData = (raw.UserData as Record<string, unknown> | undefined) || {};
  const posTicks =
    typeof userData.PlaybackPositionTicks === "number" ? userData.PlaybackPositionTicks : 0;
  const resumePositionSeconds = posTicks > 0 ? Math.round(posTicks / 10_000_000) : undefined;
  const progressPercent =
    typeof userData.PlayedPercentage === "number"
      ? Math.round(userData.PlayedPercentage)
      : calculatePlaybackProgress(resumePositionSeconds, durationSeconds);

  const people = Array.isArray(raw.People)
    ? (raw.People as Array<Record<string, unknown>>)
    : [];
  const director = people.find((p) => p.Type === "Director")?.Name as string | undefined;
  const cast: MediaCastMember[] = people
    .filter((p) => p.Type === "Actor")
    .slice(0, 6)
    .map((actor) => ({
      id: String(actor.Id ?? actor.Name ?? ""),
      name: String(actor.Name ?? ""),
      character: actor.Role ? String(actor.Role) : undefined,
      avatarUrl: actor.Id ? `${baseUrl}/Items/${actor.Id}/Images/Primary?maxHeight=120` : undefined,
    }));

  const streams = Array.isArray(raw.MediaStreams)
    ? (raw.MediaStreams as Array<Record<string, unknown>>)
    : [];
  const videoStream = streams.find((s) => s.Type === "Video");
  const audioStream = streams.find((s) => s.Type === "Audio");
  const widthPx = typeof videoStream?.Width === "number" ? videoStream.Width : 0;
  const resolution =
    widthPx >= 3800 ? "4K" : widthPx >= 1900 ? "1080p" : widthPx >= 1200 ? "720p" : undefined;

  const seasonNum = typeof raw.ParentIndexNumber === "number" ? raw.ParentIndexNumber : undefined;
  const epNum = typeof raw.IndexNumber === "number" ? raw.IndexNumber : undefined;

  return {
    id,
    title: String(raw.SeriesName || raw.Name || "Untitled"),
    subtitle: raw.SeriesName && raw.Name ? String(raw.Name) : undefined,
    year: typeof raw.ProductionYear === "number" ? raw.ProductionYear : undefined,
    creator: director,
    runtimeMinutes,
    rating:
      typeof raw.CommunityRating === "number"
        ? Number(raw.CommunityRating.toFixed(1))
        : undefined,
    maxRating: 10,
    contentRating: raw.OfficialRating ? String(raw.OfficialRating) : undefined,
    synopsis: raw.Overview ? String(raw.Overview) : undefined,
    posterUrl: id ? `${baseUrl}/Items/${id}/Images/Primary?maxHeight=600` : undefined,
    backdropUrl: id ? `${baseUrl}/Items/${id}/Images/Backdrop/0?maxWidth=1280` : undefined,
    genres: Array.isArray(raw.Genres) ? (raw.Genres as string[]) : undefined,
    cast,
    mediaType: raw.Type === "Episode" ? "episode" : raw.Type === "Series" ? "series" : "movie",
    seasonEpisode:
      seasonNum !== undefined && epNum !== undefined
        ? `S${String(seasonNum).padStart(2, "0")} • E${String(epNum).padStart(2, "0")}`
        : undefined,
    hasWatched: Boolean(userData.Played),
    isFavorite: Boolean(userData.IsFavorite),
    resumePositionSeconds,
    durationSeconds,
    progressPercent,
    streamInfo: {
      resolution,
      hdrFormat:
        videoStream?.VideoRangeType && videoStream.VideoRangeType !== "SDR"
          ? String(videoStream.VideoRangeType)
          : undefined,
      audioCodec: audioStream?.DisplayTitle
        ? String(audioStream.DisplayTitle)
        : audioStream?.Codec
          ? String(audioStream.Codec).toUpperCase()
          : undefined,
      videoCodec: videoStream?.Codec ? String(videoStream.Codec).toUpperCase() : undefined,
    },
    rawSource: raw,
  };
};

/**
- @function normalizePlexMedia
- @description Convenience adapter converting a Plex Media Server `Metadata` item into `MediaItemData`.
 */
export const normalizePlexMedia = (
  raw: Record<string, unknown>,
  serverUrl: string,
  plexToken?: string
): MediaItemData => {
  const baseUrl = serverUrl.replace(/\/+$/, "");
  const tokenQuery = plexToken ? `?X-Plex-Token=${encodeURIComponent(plexToken)}` : "";
  const durationMs = typeof raw.duration === "number" ? raw.duration : 0;
  const viewOffsetMs = typeof raw.viewOffset === "number" ? raw.viewOffset : 0;
  const durationSeconds = durationMs > 0 ? Math.round(durationMs / 1000) : undefined;
  const resumePositionSeconds = viewOffsetMs > 0 ? Math.round(viewOffsetMs / 1000) : undefined;

  const directors = Array.isArray(raw.Director)
    ? (raw.Director as Array<{ tag?: string }>)
    : [];
  const genres = Array.isArray(raw.Genre)
    ? (raw.Genre as Array<{ tag?: string }>).map((g) => g.tag || "").filter(Boolean)
    : [];
  const roles = Array.isArray(raw.Role) ? (raw.Role as Array<Record<string, unknown>>) : [];
  const mediaArr = Array.isArray(raw.Media) ? (raw.Media as Array<Record<string, unknown>>) : [];
  const primaryMedia = mediaArr[0] || {};
  const rawRes = primaryMedia.videoResolution ? String(primaryMedia.videoResolution) : "";

  return {
    id: String(raw.ratingKey ?? ""),
    title: String(raw.grandparentTitle || raw.title || "Untitled"),
    subtitle: raw.grandparentTitle && raw.title ? String(raw.title) : undefined,
    year: typeof raw.year === "number" ? raw.year : undefined,
    creator: directors[0]?.tag,
    runtimeMinutes: durationSeconds ? Math.round(durationSeconds / 60) : undefined,
    rating:
      typeof raw.audienceRating === "number"
        ? raw.audienceRating
        : typeof raw.rating === "number"
          ? raw.rating
          : undefined,
    maxRating: 10,
    contentRating: raw.contentRating ? String(raw.contentRating) : undefined,
    synopsis: raw.summary ? String(raw.summary) : undefined,
    posterUrl: raw.thumb ? `${baseUrl}${raw.thumb}${tokenQuery}` : undefined,
    backdropUrl: raw.art ? `${baseUrl}${raw.art}${tokenQuery}` : undefined,
    genres,
    cast: roles.slice(0, 6).map((r) => ({
      id: String(r.id ?? r.tag ?? ""),
      name: String(r.tag ?? ""),
      character: r.role ? String(r.role) : undefined,
      avatarUrl: r.thumb ? `${baseUrl}${String(r.thumb)}${tokenQuery}` : undefined,
    })),
    mediaType: raw.type === "episode" ? "episode" : raw.type === "show" ? "series" : "movie",
    seasonEpisode:
      typeof raw.parentIndex === "number" && typeof raw.index === "number"
        ? `S${String(raw.parentIndex).padStart(2, "0")} • E${String(raw.index).padStart(2, "0")}`
        : undefined,
    hasWatched: typeof raw.viewCount === "number" && raw.viewCount > 0,
    resumePositionSeconds,
    durationSeconds,
    progressPercent: calculatePlaybackProgress(resumePositionSeconds, durationSeconds),
    streamInfo: {
      resolution: rawRes === "4k" ? "4K" : rawRes ? `${rawRes}p` : undefined,
      audioCodec: primaryMedia.audioCodec
        ? String(primaryMedia.audioCodec).toUpperCase()
        : undefined,
      videoCodec: primaryMedia.videoCodec
        ? String(primaryMedia.videoCodec).toUpperCase()
        : undefined,
    },
    rawSource: raw,
  };
};

/* -------------------------------------------------------------------------- */
/* ZERO-DEPENDENCY VECTOR ICONS & CONTRAST HELPERS                            */
/* -------------------------------------------------------------------------- */

const NOISE_SVG = `url("data:image/svg+xml;utf8,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E")`;

const getInitials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

const getReadableContrast = (color: string, fallback = "#ffffff"): string => {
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
      return fallback;
    }
  } else if (c.startsWith("rgb")) {
    const m = c.match(/\d+/g);
    if (!m || m.length < 3) return fallback;
    r = Number(m[0]);
    g = Number(m[1]);
    b = Number(m[2]);
  } else {
    return fallback;
  }

  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 165 ? "#0a0a0c" : "#ffffff";
};

const safeHoverColor = (color: string, delta: number): string => {
  try {
    if (color.startsWith("#") || color.startsWith("rgb")) {
      return adjustColor(color, delta);
    }
    return color;
  } catch {
    return color;
  }
};

const ensureReadableOnLightSurface = (color: string): string => {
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
  return yiq > 140 ? safeHoverColor(c, -52) : color;
};

const StarRatingStrip: React.FC<{
  rating?: number;
  maxRating?: number;
  starColor?: string;
}> = ({ rating, maxRating = 5, starColor = "#f59e0b" }) => {
  if (rating === undefined || rating === null || Number.isNaN(rating)) return null;

  const safeMax = maxRating > 0 ? maxRating : 5;
  const normalizedFive = Math.max(0, Math.min(5, (rating / safeMax) * 5));

  return (
    <span
      className="mito-mc-stars"
      aria-label={`Rated ${rating} out of ${safeMax}`}
      title={`${rating} / ${safeMax}`}
    >
      <span className="mito-mc-stars-icons" style={{ color: starColor }} aria-hidden="true">
        {Array.from({ length: 5 }, (_, idx) => {
          const fillRatio = Math.max(0, Math.min(1, normalizedFive - idx));
          if (fillRatio >= 0.85) {
            return (
              <svg key={idx} width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            );
          }
          if (fillRatio >= 0.35) {
            return (
              <svg key={idx} width="13" height="13" viewBox="0 0 24 24">
                <defs>
                  <linearGradient id={`mito-half-${idx}`}>
                    <stop offset="50%" stopColor="currentColor" />
                    <stop offset="50%" stopColor="transparent" />
                  </linearGradient>
                </defs>
                <path
                  fill={`url(#mito-half-${idx})`}
                  stroke="currentColor"
                  strokeWidth="1.8"
                  d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                />
              </svg>
            );
          }
          return (
            <svg
              key={idx}
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              opacity="0.45"
            >
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          );
        })}
      </span>
      <span className="mito-mc-stars-score">
        {rating}
        <small>/{safeMax}</small>
      </span>
    </span>
  );
};

/* -------------------------------------------------------------------------- */
/* INTERNAL MEDIACARD CONTEXT                                                 */
/* -------------------------------------------------------------------------- */

interface MediaCardContextValue {
  media: MediaItemData;
  layout: MediaCardLayout;
  shape: MediaCardShape;
  design: MediaCardDesignVariant;
  darkMode: boolean;
  effectiveButtonDark: boolean;
  trueGlass: boolean;
  fontFamily: string;
  resolvedAccent: string;
  resolvedSurface: string;
  resolvedText: string;
  buttonAnimate: boolean;
  buttonAnimation: "bubble" | "prism" | "none";
  runtimeFormat: "hm" | "minutes";
  watched: boolean;
  favorite: boolean;
  watchlist: boolean;
  computedProgress: number;
  watchButtonLabel: ReactNode;
  showWatchButton: boolean;
  showSocialActions: boolean;
  showCast: boolean;
  maxSynopsisLines: number;
  triggerPlay: () => void;
  triggerToggleWatched: () => void;
  triggerToggleFavorite: () => void;
  triggerToggleWatchlist: () => void;
  triggerShare?: () => void;
  triggerDetails?: () => void;
  onCastClick?: (member: MediaCastMember, media: MediaItemData) => void;
  onGenreClick?: (genre: string, media: MediaItemData) => void;
}

const MediaCardContext = createContext<MediaCardContextValue | undefined>(undefined);

/**
- @function useMediaCardContext
- @description Hook providing composite subcomponents (`MediaCardHeader`, `MediaCardContent`, `MediaCardFooter`, etc.) access to the active `MediaCard` state and handlers.
 */
export const useMediaCardContext = (): MediaCardContextValue => {
  const ctx = useContext(MediaCardContext);
  if (!ctx) {
    throw new Error(
      "[Mito UI - MediaCard] Composite subcomponents must be rendered within <MediaCard> or <MediaCard.Root>."
    );
  }
  return ctx;
};

/* -------------------------------------------------------------------------- */
/* COMPOSITE SUBCOMPONENTS (HEADER, CONTENT, FOOTER, BADGES, CAST, ACTIONS)   */
/* -------------------------------------------------------------------------- */

/**
- @interface MediaCardBadgesProps
- @description Props for rendering technical stream, maturity, runtime, and genre badges.
 */
export interface MediaCardBadgesProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Toggles display of genre tags inside the badge strip. @default true */
  showGenres?: boolean;
  /** Toggles display of home media server stream badges (`4K`, `HDR`, `Atmos`, `Direct Play`). @default true */
  showStreamBadges?: boolean;
  /** Delegates rendering to the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
- @component MediaCardBadges
- @description Renders enterprise-styled runtime, maturity certification, 4K/HDR/Atmos server stream pills, and colored genre tags.
 */
export const MediaCardBadges = forwardRef<HTMLDivElement, MediaCardBadgesProps>(
  ({ showGenres = true, showStreamBadges = true, asChild = false, className = "", ...props }, ref) => {
    const { media, runtimeFormat, onGenreClick } = useMediaCardContext();
    const Comp = asChild ? Slot : "div";

    const formattedRuntime = formatMediaRuntime(media.runtimeMinutes, runtimeFormat);
    const stream = media.streamInfo;

    return (
      <Comp ref={ref} className={`mito-mc-badges ${className}`.trim()} {...props}>
        {media.seasonEpisode && (
          <span className="mito-mc-pill mito-mc-pill-accent">{media.seasonEpisode}</span>
        )}
        {media.contentRating && (
          <span className="mito-mc-pill mito-mc-pill-cert">{media.contentRating}</span>
        )}
        {formattedRuntime && <span className="mito-mc-pill">{formattedRuntime}</span>}

        {showStreamBadges && stream?.resolution && (
          <span className="mito-mc-pill mito-mc-pill-tech">{stream.resolution}</span>
        )}
        {showStreamBadges && stream?.hdrFormat && (
          <span className="mito-mc-pill mito-mc-pill-tech">{stream.hdrFormat}</span>
        )}
        {showStreamBadges && stream?.audioCodec && (
          <span className="mito-mc-pill mito-mc-pill-tech">{stream.audioCodec}</span>
        )}
        {showStreamBadges && stream?.deliveryMode && (
          <span className="mito-mc-pill mito-mc-pill-stream">{stream.deliveryMode}</span>
        )}

        {showGenres &&
          media.genres &&
          media.genres.map((g, idx) => {
            const label = typeof g === "string" ? g : g.label;
            const customColor = typeof g === "object" ? g.color : undefined;
            const InteractiveTag = onGenreClick ? "button" : "span";

            return (
              <InteractiveTag
                key={`${label}-${idx}`}
                type={onGenreClick ? "button" : undefined}
                className={`mito-mc-genre-tag ${onGenreClick ? "is-clickable" : ""}`}
                style={
                  customColor
                    ? ({
                        backgroundColor: `color-mix(in srgb, ${customColor} 28%, transparent)`,
                        borderColor: `color-mix(in srgb, ${customColor} 62%, transparent)`,
                      } as CSSProperties)
                    : undefined
                }
                onClick={
                  onGenreClick
                    ? (e: React.MouseEvent) => {
                        e.stopPropagation();
                        onGenreClick(label, media);
                      }
                    : undefined
                }
              >
                {label}
              </InteractiveTag>
            );
          })}
      </Comp>
    );
  }
);
MediaCardBadges.displayName = "MediaCardBadges";

/**
- @interface MediaCardHeaderProps
- @description Props configuring the `MediaCardHeader` composite subcomponent.
 */
export interface MediaCardHeaderProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** Optional custom title overriding `media.title`. */
  title?: ReactNode;
  /** Optional custom subtitle overriding the `year • creator` metadata line. */
  subtitle?: ReactNode;
  /** Shows the mini floating poster (`locandina`) when rendered in `'cinematic'` or `'compact'` layouts. @default true */
  showThumbnail?: boolean;
  /** Shows the SVG star rating strip in the header. @default true */
  showRating?: boolean;
  /** Shows the `MediaCardBadges` row inside the header. @default true */
  showBadges?: boolean;
  /** Delegates rendering to the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
- @component MediaCardHeader
- @description Composite header slot displaying the optional mini-poster (`locandina`), media title,
- release year/director credit, star rating, and stream/genre badges.
 */
export const MediaCardHeader = forwardRef<HTMLDivElement, MediaCardHeaderProps>(
  (
    {
      title,
      subtitle,
      showThumbnail = true,
      showRating = true,
      showBadges = true,
      asChild = false,
      className = "",
      children,
      ...props
    },
    ref
  ) => {
    const { media, layout, shape, watched } = useMediaCardContext();
    const Comp = asChild ? Slot : "div";

    const displayTitle = title !== undefined ? title : media.title;
    const defaultMetaLine = [media.year, media.creator, media.subtitle]
      .filter(Boolean)
      .join(" • ");
    const displaySubtitle = subtitle !== undefined ? subtitle : defaultMetaLine;

    const shouldRenderLocandina =
      showThumbnail &&
      Boolean(media.posterUrl) &&
      (layout === "cinematic" || layout === "compact") &&
      shape !== "circle";

    return (
      <Comp ref={ref} className={`mito-mc-header ${className}`.trim()} {...props}>
        {children ? (
          children
        ) : (
          <>
            {shouldRenderLocandina && (
              <div className="mito-mc-locandina-wrap">
                <img
                  src={media.posterUrl}
                  alt={`${media.title} poster`}
                  className="mito-mc-locandina"
                  loading="lazy"
                />
                {watched && (
                  <span className="mito-mc-watched-corner" title="Watched" aria-label="Watched">
                    ✓
                  </span>
                )}
              </div>
            )}

            <div className="mito-mc-header-meta">
              <div className="mito-mc-title-row">
                <h3 className="mito-mc-title">{displayTitle}</h3>
                {watched && !shouldRenderLocandina && (
                  <span className="mito-mc-watched-pill" title="Watched">
                    ✓ Watched
                  </span>
                )}
              </div>

              {displaySubtitle && <p className="mito-mc-subtitle">{displaySubtitle}</p>}

              {showRating && media.rating !== undefined && (
                <div className="mito-mc-rating-row">
                  <StarRatingStrip rating={media.rating} maxRating={media.maxRating} />
                </div>
              )}

              {showBadges && shape !== "circle" && shape !== "pill" && <MediaCardBadges />}
            </div>
          </>
        )}
      </Comp>
    );
  }
);
MediaCardHeader.displayName = "MediaCardHeader";

/**
- @interface MediaCardCastProps
- @description Props configuring the circular cast avatar strip adapted from the RockyKev Movie Card UI.
 */
export interface MediaCardCastProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Maximum number of cast avatars displayed before showing a `+N` overflow badge. @default 5 */
  maxVisible?: number;
  /** Heading label rendered above or beside the cast avatars. Set to `null` or `''` to hide. @default 'Cast' */
  heading?: ReactNode;
  /** Delegates rendering to the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
- @component MediaCardCast
- @description Renders overlapping or spaced circular actor headshots with character tooltips and click extensibility.
 */
export const MediaCardCast = forwardRef<HTMLDivElement, MediaCardCastProps>(
  ({ maxVisible = 5, heading = "Cast", asChild = false, className = "", ...props }, ref) => {
    const { media, onCastClick } = useMediaCardContext();
    if (!media.cast || media.cast.length === 0) return null;

    const visibleCast = media.cast.slice(0, maxVisible);
    const remainingCount = Math.max(0, media.cast.length - maxVisible);
    const Comp = asChild ? Slot : "div";

    return (
      <Comp ref={ref} className={`mito-mc-cast-section ${className}`.trim()} {...props}>
        {heading && <span className="mito-mc-cast-heading">{heading}</span>}
        <div className="mito-mc-cast-list" role="list">
          {visibleCast.map((member, idx) => {
            const tooltip = member.character
              ? `${member.name} as ${member.character}`
              : member.name;
            const AvatarTag = onCastClick ? "button" : "div";

            return (
              <AvatarTag
                key={member.id || `${member.name}-${idx}`}
                role="listitem"
                type={onCastClick ? "button" : undefined}
                title={tooltip}
                aria-label={tooltip}
                className={`mito-mc-cast-avatar ${onCastClick ? "is-clickable" : ""}`}
                onClick={
                  onCastClick
                    ? (e: React.MouseEvent) => {
                        e.stopPropagation();
                        onCastClick(member, media);
                      }
                    : undefined
                }
              >
                {member.avatarUrl ? (
                  <img src={member.avatarUrl} alt={member.name} loading="lazy" />
                ) : (
                  <span>{getInitials(member.name)}</span>
                )}
              </AvatarTag>
            );
          })}
          {remainingCount > 0 && (
            <div className="mito-mc-cast-avatar mito-mc-cast-more" title={`${remainingCount} more`}>
              <span>+{remainingCount}</span>
            </div>
          )}
        </div>
      </Comp>
    );
  }
);
MediaCardCast.displayName = "MediaCardCast";

/**
- @interface MediaCardContentProps
- @description Props configuring the `MediaCardContent` composite subcomponent.
 */
export interface MediaCardContentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Optional custom synopsis text or ReactNode overriding `media.synopsis`. */
  synopsis?: ReactNode;
  /** Overrides the line-clamp truncation limit on the synopsis paragraph. */
  maxLines?: number;
  /** Controls whether `MediaCardCast` renders inside the content block when `media.cast` is populated. */
  showCast?: boolean;
  /** Delegates rendering to the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
- @component MediaCardContent
- @description Composite body slot rendering the line-clamped plot synopsis and optional circular cast avatar strip.
 */
export const MediaCardContent = forwardRef<HTMLDivElement, MediaCardContentProps>(
  ({ synopsis, maxLines, showCast, asChild = false, className = "", children, ...props }, ref) => {
    const {
      media,
      layout,
      shape,
      showCast: ctxShowCast,
      maxSynopsisLines,
    } = useMediaCardContext();

    const Comp = asChild ? Slot : "div";
    const resolvedSynopsis = synopsis !== undefined ? synopsis : media.synopsis;
    const resolvedLines = maxLines ?? maxSynopsisLines;
    const shouldShowCast =
      (showCast ?? ctxShowCast) && shape !== "pill" && shape !== "circle" && layout !== "compact";

    if (!children && !resolvedSynopsis && (!shouldShowCast || !media.cast?.length)) {
      return null;
    }

    return (
      <Comp ref={ref} className={`mito-mc-content ${className}`.trim()} {...props}>
        {children ? (
          children
        ) : (
          <>
            {resolvedSynopsis && shape !== "pill" && (
              <p
                className="mito-mc-synopsis"
                style={
                  {
                    WebkitLineClamp: shape === "circle" ? 2 : resolvedLines,
                  } as CSSProperties
                }
              >
                {resolvedSynopsis}
              </p>
            )}
            {shouldShowCast && <MediaCardCast />}
          </>
        )}
      </Comp>
    );
  }
);
MediaCardContent.displayName = "MediaCardContent";

/**
- @interface MediaCardActionsProps
- @description Props configuring the interactive playback CTA and social/media-server utility buttons.
 */
export interface MediaCardActionsProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Overrides visibility of the primary Watch / Resume CTA button. */
  showWatchButton?: boolean;
  /** Overrides visibility of secondary utility icons (Favorite, Watchlist, Watched, Share, Details). */
  showUtilityIcons?: boolean;
  /** Optional variant override specifically for the buttons inside `MediaCardActions` (defaults to matching the card's `design`). */
  buttonVariant?: MediaCardDesignVariant;
  /** Custom trailing action nodes appended to the utility bar. */
  extraActions?: ReactNode;
  /** Delegates rendering to the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
- @component MediaCardActions
- @description Renders the stateful `"Watch Movie"` / `"Resume"` / `"Watch Again"` CTA and secondary utility triggers
- using Mito UI's `<Button />` primitive so all interactive controls strictly match the library's variant aesthetic.
 */
export const MediaCardActions = forwardRef<HTMLDivElement, MediaCardActionsProps>(
  (
    {
      showWatchButton: overrideWatchBtn,
      showUtilityIcons: overrideSocial,
      buttonVariant,
      extraActions,
      asChild = false,
      className = "",
      ...props
    },
    ref
  ) => {
    const {
      design,
      darkMode,
      effectiveButtonDark,
      fontFamily,
      resolvedAccent,
      resolvedSurface,
      resolvedText,
      buttonAnimate,
      buttonAnimation,
      watched,
      favorite,
      watchlist,
      watchButtonLabel,
      showWatchButton,
      showSocialActions,
      shape,
      triggerPlay,
      triggerToggleWatched,
      triggerToggleFavorite,
      triggerToggleWatchlist,
      triggerShare,
      triggerDetails,
    } = useMediaCardContext();

    const Comp = asChild ? Slot : "div";
    const renderWatch = overrideWatchBtn ?? showWatchButton;
    const renderUtilities = overrideSocial ?? showSocialActions;
    const isIconOnlyPlay = shape === "pill" || shape === "circle";

    const activeBtnVariant = buttonVariant || design;
    const accentForeground = getReadableContrast(resolvedAccent);
    const neuBtnSurface =
      effectiveButtonDark && !darkMode ? "#1b202c" : resolvedSurface;
    const neuReadableAccent = effectiveButtonDark
      ? resolvedAccent
      : ensureReadableOnLightSurface(resolvedAccent);

    // Calibrate primary CTA colors per Button.tsx variant expectations
    const ctaBg =
      activeBtnVariant === "skeuomorphic"
        ? effectiveButtonDark
          ? "#2a2d36"
          : "#f8f8f8"
        : activeBtnVariant === "neumorphic"
          ? neuBtnSurface
          : resolvedAccent;

    const ctaText =
      activeBtnVariant === "neumorphic"
        ? neuReadableAccent
        : activeBtnVariant === "outline" || activeBtnVariant === "skeuomorphic"
          ? resolvedAccent
          : accentForeground;

    const ctaHoverBg =
      activeBtnVariant === "outline"
        ? resolvedAccent
        : activeBtnVariant === "neumorphic"
          ? neuBtnSurface
          : safeHoverColor(resolvedAccent, effectiveButtonDark ? 18 : -16);

    const ctaHoverText =
      activeBtnVariant === "outline" ? accentForeground : ctaText;

    // Calibrate secondary utility icon Button colors per variant
    const getUtilColors = (activeColor?: string) => {
      if (activeBtnVariant === "outline") {
        const stroke =
          activeColor ||
          (effectiveButtonDark ? "rgba(255,255,255,0.68)" : "rgba(15,23,42,0.68)");
        return {
          bg: stroke,
          text: stroke,
          hoverBg: activeColor || resolvedAccent,
          hoverText: getReadableContrast(activeColor || resolvedAccent),
        };
      }
      if (activeBtnVariant === "neumorphic") {
        const baseIconColor = effectiveButtonDark ? "#e2e8f0" : "#1e293b";
        const resolvedActive =
          activeColor && !effectiveButtonDark
            ? ensureReadableOnLightSurface(activeColor)
            : activeColor;
        return {
          bg: neuBtnSurface,
          text: resolvedActive || baseIconColor,
          hoverBg: neuBtnSurface,
          hoverText: resolvedActive || neuReadableAccent,
        };
      }
      if (activeBtnVariant === "skeuomorphic") {
        return {
          bg: effectiveButtonDark ? "#262932" : "#f4f5f7",
          text: activeColor || (effectiveButtonDark ? "#e2e8f0" : "#475569"),
          hoverBg: effectiveButtonDark ? "#2f333e" : "#ffffff",
          hoverText: activeColor || resolvedAccent,
        };
      }
      // material
      return {
        bg: activeColor
          ? `color-mix(in srgb, ${activeColor} 22%, rgba(15, 23, 42, 0.55))`
          : effectiveButtonDark
            ? "rgba(255, 255, 255, 0.12)"
            : "rgba(15, 23, 42, 0.08)",
        text: activeColor || (effectiveButtonDark ? "#f8fafc" : resolvedText),
        hoverBg: activeColor || resolvedAccent,
        hoverText: getReadableContrast(activeColor || resolvedAccent),
      };
    };

    const favColors = getUtilColors(favorite ? "#f43f5e" : undefined);
    const listColors = getUtilColors(watchlist ? resolvedAccent : undefined);
    const watchedColors = getUtilColors(watched ? "#10b981" : undefined);
    const neutralColors = getUtilColors(undefined);

    return (
      <Comp ref={ref} className={`mito-mc-actions ${className}`.trim()} {...props}>
        {renderWatch && (
          <Button
            type="button"
            variant={activeBtnVariant}
            darkMode={effectiveButtonDark}
            animate={
              buttonAnimate &&
              !isIconOnlyPlay &&
              (activeBtnVariant === "material" || activeBtnVariant === "outline")
            }
            animation={buttonAnimation}
            backgroundColor={ctaBg}
            darkBackgroundColor={ctaBg}
            textColor={ctaText}
            darkTextColor={ctaText}
            hoverColor={ctaHoverBg}
            darkHoverColor={ctaHoverBg}
            hoverTextColor={ctaHoverText}
            darkHoverTextColor={ctaHoverText}
            textSize={12}
            fontFamily={fontFamily}
            className={`mito-mc-cta-btn ${isIconOnlyPlay ? "is-icon-only" : ""}`}
            aria-label={typeof watchButtonLabel === "string" ? watchButtonLabel : "Play media"}
            title={typeof watchButtonLabel === "string" ? watchButtonLabel : "Play media"}
            onClick={(e) => {
              e.stopPropagation();
              triggerPlay();
            }}
          >
            <span className="mito-mc-btn-content">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              {!isIconOnlyPlay && <span>{watchButtonLabel}</span>}
            </span>
          </Button>
        )}

        {renderUtilities && shape !== "circle" && (
          <div className="mito-mc-social-bar" role="toolbar" aria-label="Media actions">
            <Button
              type="button"
              variant={activeBtnVariant}
              darkMode={effectiveButtonDark}
              backgroundColor={favColors.bg}
              darkBackgroundColor={favColors.bg}
              textColor={favColors.text}
              darkTextColor={favColors.text}
              hoverColor={favColors.hoverBg}
              darkHoverColor={favColors.hoverBg}
              hoverTextColor={favColors.hoverText}
              darkHoverTextColor={favColors.hoverText}
              className="mito-mc-util-btn"
              aria-pressed={favorite}
              aria-label={favorite ? "Remove from favorites" : "Add to favorites"}
              title={favorite ? "Favorited" : "Favorite"}
              onClick={(e) => {
                e.stopPropagation();
                triggerToggleFavorite();
              }}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill={favorite ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </Button>

            <Button
              type="button"
              variant={activeBtnVariant}
              darkMode={effectiveButtonDark}
              backgroundColor={listColors.bg}
              darkBackgroundColor={listColors.bg}
              textColor={listColors.text}
              darkTextColor={listColors.text}
              hoverColor={listColors.hoverBg}
              darkHoverColor={listColors.hoverBg}
              hoverTextColor={listColors.hoverText}
              darkHoverTextColor={listColors.hoverText}
              className="mito-mc-util-btn"
              aria-pressed={watchlist}
              aria-label={watchlist ? "Remove from watchlist" : "Add to watchlist"}
              title={watchlist ? "In Watchlist" : "Add to Watchlist"}
              onClick={(e) => {
                e.stopPropagation();
                triggerToggleWatchlist();
              }}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill={watchlist ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
              </svg>
            </Button>

            <Button
              type="button"
              variant={activeBtnVariant}
              darkMode={effectiveButtonDark}
              backgroundColor={watchedColors.bg}
              darkBackgroundColor={watchedColors.bg}
              textColor={watchedColors.text}
              darkTextColor={watchedColors.text}
              hoverColor={watchedColors.hoverBg}
              darkHoverColor={watchedColors.hoverBg}
              hoverTextColor={watchedColors.hoverText}
              darkHoverTextColor={watchedColors.hoverText}
              className="mito-mc-util-btn"
              aria-pressed={watched}
              aria-label={watched ? "Mark as unwatched" : "Mark as watched"}
              title={watched ? "Watched (Click to mark unwatched)" : "Mark as Watched"}
              onClick={(e) => {
                e.stopPropagation();
                triggerToggleWatched();
              }}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </Button>

            {triggerShare && (
              <Button
                type="button"
                variant={activeBtnVariant}
                darkMode={effectiveButtonDark}
                backgroundColor={neutralColors.bg}
                darkBackgroundColor={neutralColors.bg}
                textColor={neutralColors.text}
                darkTextColor={neutralColors.text}
                hoverColor={neutralColors.hoverBg}
                darkHoverColor={neutralColors.hoverBg}
                hoverTextColor={neutralColors.hoverText}
                darkHoverTextColor={neutralColors.hoverText}
                className="mito-mc-util-btn"
                aria-label="Share media"
                title="Share"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerShare();
                }}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                </svg>
              </Button>
            )}

            {triggerDetails && (
              <Button
                type="button"
                variant={activeBtnVariant}
                darkMode={effectiveButtonDark}
                backgroundColor={neutralColors.bg}
                darkBackgroundColor={neutralColors.bg}
                textColor={neutralColors.text}
                darkTextColor={neutralColors.text}
                hoverColor={neutralColors.hoverBg}
                darkHoverColor={neutralColors.hoverBg}
                hoverTextColor={neutralColors.hoverText}
                darkHoverTextColor={neutralColors.hoverText}
                className="mito-mc-util-btn"
                aria-label="Inspect media details and reviews"
                title="Details & Reviews"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerDetails();
                }}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </Button>
            )}

            {extraActions}
          </div>
        )}
      </Comp>
    );
  }
);
MediaCardActions.displayName = "MediaCardActions";

/**
- @interface MediaCardProgressProps
- @description Props for the home media server resume progress bar subcomponent.
 */
export interface MediaCardProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Optional explicit progress percentage (`0`–`100`) overriding context progress. */
  progress?: number;
  /** Delegates rendering to the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
- @component MediaCardProgress
- @description Renders an accessible playback continuation progress bar along the bottom edge of the card.
 */
export const MediaCardProgress = forwardRef<HTMLDivElement, MediaCardProgressProps>(
  ({ progress, asChild = false, className = "", ...props }, ref) => {
    const { computedProgress, media } = useMediaCardContext();
    const pct = progress !== undefined ? progress : computedProgress;
    if (pct <= 0) return null;

    const Comp = asChild ? Slot : "div";
    const label = media.resumePositionSeconds
      ? `${pct}% watched (${formatPlaybackTimestamp(media.resumePositionSeconds)})`
      : `${pct}% watched`;

    return (
      <Comp
        ref={ref}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={label}
        title={label}
        className={`mito-mc-progress-track ${className}`.trim()}
        {...props}
      >
        <div className="mito-mc-progress-fill" style={{ width: `${pct}%` }} />
      </Comp>
    );
  }
);
MediaCardProgress.displayName = "MediaCardProgress";

/**
- @interface MediaCardFooterProps
- @description Props configuring the `MediaCardFooter` composite subcomponent.
 */
export interface MediaCardFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Custom trailing action nodes passed down into `MediaCardActions`. */
  extraActions?: ReactNode;
  /** Delegates rendering to the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
- @component MediaCardFooter
- @description Composite footer slot housing `MediaCardActions` and any custom server status metadata.
 */
export const MediaCardFooter = forwardRef<HTMLDivElement, MediaCardFooterProps>(
  ({ extraActions, asChild = false, className = "", children, ...props }, ref) => {
    const Comp = asChild ? Slot : "div";
    return (
      <Comp ref={ref} className={`mito-mc-footer ${className}`.trim()} {...props}>
        {children ? children : <MediaCardActions extraActions={extraActions} />}
      </Comp>
    );
  }
);
MediaCardFooter.displayName = "MediaCardFooter";

/* -------------------------------------------------------------------------- */
/* MASTER MEDIACARD PROPS & ROOT ORCHESTRATOR                                 */
/* -------------------------------------------------------------------------- */

/**
- @interface MediaCardProps
- @description Master prop contract for `MediaCard` (and `MediaCard.Root`).
- Every prop is strictly typed and documented with rich JSDoc context for optimal downstream MCP context-injection.
 */
export interface MediaCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title" | "onPlay"> {
  // --- STRUCTURED OR DECLARATIVE MEDIA PAYLOAD ---
  /** Structured `MediaItemData` object (e.g., from `normalizeTMDBMedia`, `normalizeJellyfinMedia`, or `normalizePlexMedia`). Individual props below override matching fields when both are supplied. */
  media?: MediaItemData;
  /** Primary display title of the movie, series, episode, or audio item. @default 'Untitled Media' */
  title?: ReactNode;
  /** Optional subtitle, tagline, or episode name. */
  subtitle?: string;
  /** Release year displayed in the header metadata line. */
  year?: string | number;
  /** Director, creator, or artist name displayed alongside `year`. */
  creator?: string;
  /** Total runtime in minutes (e.g., `125`). */
  runtimeMinutes?: number;
  /** Controls whether `runtimeMinutes` formats as `'125 min'` (`'minutes'`) or `'2h 5m'` (`'hm'`). @default 'minutes' */
  runtimeFormat?: "hm" | "minutes";
  /** Critic or audience rating score (e.g., `4.5` or `8.6`). */
  rating?: number;
  /** Rating scale ceiling (`5` or `10`). @default 5 */
  maxRating?: number;
  /** Official maturity certification badge (e.g., `'PG-13'`, `'R'`, `'TV-MA'`). */
  contentRating?: string;
  /** Plot description or episode synopsis. */
  synopsis?: string;
  /** Vertical poster / `locandina` artwork URL. */
  posterUrl?: string;
  /** Landscape widescreen backdrop / fanart URL. */
  backdropUrl?: string;
  /** Optional muted video preview URL played smoothly inside the backdrop on card hover. */
  trailerUrl?: string;
  /** Array of genre names or colored `MediaGenreTag` objects. */
  genres?: Array<string | MediaGenreTag>;
  /** Array of cast/crew members rendered as circular avatars. */
  cast?: MediaCastMember[];
  /** Media classification (`'movie'`, `'series'`, `'episode'`, `'music'`, `'audiobook'`, `'live'`). @default 'movie' */
  mediaType?: MediaContentType;
  /** Season and episode badge code (e.g., `'S01 • E05'`). */
  seasonEpisode?: string;
  /** Technical video/audio encoding metadata for home media server UIs (`4K`, `Dolby Vision`, `Atmos`, `Direct Play`). */
  streamInfo?: MediaStreamMetadata;

  // --- STATEFUL PLAYBACK & WATCH/SOCIAL CONTROLS ---
  /** Controlled boolean indicating whether the item has been watched. */
  hasWatched?: boolean;
  /** Initial watched state when operating in uncontrolled mode. @default false */
  defaultWatched?: boolean;
  /** Controlled boolean indicating whether the item is favorited. */
  isFavorite?: boolean;
  /** Initial favorite state when operating in uncontrolled mode. @default false */
  defaultFavorite?: boolean;
  /** Controlled boolean indicating whether the item is in the user's watchlist. */
  inWatchlist?: boolean;
  /** Initial watchlist state when operating in uncontrolled mode. @default false */
  defaultInWatchlist?: boolean;
  /** Saved playback resume position in seconds (triggers `"Resume • MM:SS"` CTA and bottom progress bar). */
  resumePositionSeconds?: number;
  /** Total media duration in seconds used to compute resume progress percentage. */
  durationSeconds?: number;
  /** Explicit progress bar percentage (`0`–`100`), overriding `resumePositionSeconds / durationSeconds`. */
  progressPercent?: number;
  /** Custom label for the primary CTA when unwatched and no resume offset exists. @default 'Watch Movie' */
  watchText?: ReactNode;
  /** Custom label for the primary CTA when `hasWatched` is `true`. @default 'Watch Again' */
  watchAgainText?: ReactNode;
  /** Custom prefix label for the primary CTA when `resumePositionSeconds > 0`. @default 'Resume' */
  resumeText?: string;
  /** Shows the primary Watch / Resume / Watch Again `<Button />`. @default true */
  showWatchButton?: boolean;
  /** Enables micro-animations on the primary Watch `<Button />` when `design` is `'material'` or `'outline'`. @default false */
  buttonAnimate?: boolean;
  /** Micro-animation topology forwarded to the primary Watch `<Button />` (`'bubble'`, `'prism'`, or `'none'`). @default 'none' */
  buttonAnimation?: "bubble" | "prism" | "none";
  /** Shows the Favorite, Watchlist, Mark-Watched, Share, and Details `<Button />` controls. @default true */
  showSocialActions?: boolean;
  /** Shows the circular `MediaCardCast` strip when `cast` data is present. @default true */
  showCast?: boolean;
  /** Maximum lines shown in the synopsis before ellipsis truncation. @default 3 */
  maxSynopsisLines?: number;

  // --- LAYOUT, SHAPE, DIMENSIONS & COMPOSITE SLOT OVERRIDES ---
  /** Structural card archetype (`'cinematic'`, `'poster'`, `'banner'`, or `'compact'`). @default 'cinematic' */
  layout?: MediaCardLayout;
  /** Outer geometric contour (`'rounded'`, `'rectangle'`, `'squircle'`, `'square'`, `'circle'`, or `'pill'`). @default 'rounded' */
  shape?: MediaCardShape;
  /** Explicit CSS width override (e.g., `'780px'`, `'100%'`, `300`). Defaults adapt intelligently per `layout` and `shape`. */
  width?: string | number;
  /** Explicit CSS min-height/height override (e.g., `'360px'`, `420`). */
  height?: string | number;
  /** Custom ReactNode overriding `MediaCardHeader` in turnkey mode while preserving context access. */
  headerNode?: ReactNode;
  /** Custom ReactNode overriding `MediaCardContent` in turnkey mode while preserving context access. */
  contentNode?: ReactNode;
  /** Custom ReactNode overriding `MediaCardFooter` in turnkey mode while preserving context access. */
  footerNode?: ReactNode;
  /** Additional trailing action buttons injected into the default `MediaCardFooter` toolbar. */
  extraActions?: ReactNode;

  // --- EVENT & MEDIA SERVER CALLBACKS ---
  /** Invoked when the user clicks Play / Resume / Watch Again, receiving the normalized `MediaItemData` and optional resume offset. */
  onPlay?: (media: MediaItemData, resumeAtSeconds?: number) => void;
  /** Invoked when the Watched checkmark button is toggled. */
  onToggleWatched?: (watched: boolean, media: MediaItemData) => void;
  /** Invoked when the Favorite heart button is toggled. */
  onToggleFavorite?: (favorite: boolean, media: MediaItemData) => void;
  /** Invoked when the Watchlist bookmark button is toggled. */
  onToggleWatchlist?: (inWatchlist: boolean, media: MediaItemData) => void;
  /** Optional handler enabling and handling the Share action button. */
  onShare?: (media: MediaItemData) => void;
  /** Optional handler enabling and handling the Details / Reviews / Comments button. */
  onOpenDetails?: (media: MediaItemData) => void;
  /** Optional handler invoked when a circular cast member avatar is clicked. */
  onCastClick?: (member: MediaCastMember, media: MediaItemData) => void;
  /** Optional handler invoked when a genre pill is clicked (e.g., to filter a media server library). */
  onGenreClick?: (genre: string, media: MediaItemData) => void;

  // --- MULTI-VARIANT DESIGN, AMBIENT GLOW, THEME & TRUEGLASS ---
  /** Enterprise architectural design variant (`'material'`, `'outline'`, `'neumorphic'`, `'skeuomorphic'`). @default 'material' */
  design?: MediaCardDesignVariant;
  /** Toggles hyper-realistic opaque-translucent Apotheosis frosted glassmorphism across the card and info overlays. @default false */
  trueGlass?: boolean;
  /** Explicit CSS `box-shadow` string overriding the default variant and ambient glow shadows. */
  dropShadow?: string;
  /** Colored outer ambient halo inspired by SimoBerny's ColorThief movie glow (e.g., `'rgba(255, 51, 0, 0.45)'` or `'#13a086'`). */
  ambientGlowColor?: string;
  /** Automatically samples the dominant color from `posterUrl` / `backdropUrl` via HTML5 Canvas (when CORS permits) to power the ambient halo. @default false */
  autoAmbientGlow?: boolean;
  /** Custom CSS `font-family` string applied across all card typography. @default '"Bodoni Moda Variable", "Montserrat", -apple-system, sans-serif' */
  fontFamily?: string;
  /** Forces dark mode rendering independent of global UI context. @default false */
  darkMode?: boolean;
  /** Dynamic light/dark mode brand accent color mapping overriding global UI context tokens. */
  darkModeColors?: { light: string; dark: string };
  /** Explicit primary accent color override (buttons, progress fill, active icons) in light mode. */
  accentColor?: string;
  /** Explicit primary accent color override specifically for dark mode contexts. */
  darkAccentColor?: string;
  /** Explicit card surface background color override for light mode contexts. */
  backgroundColor?: string;
  /** Explicit card surface background color override specifically for dark mode contexts. */
  darkBackgroundColor?: string;
  /** Explicit primary foreground text color override for light mode contexts. */
  textColor?: string;
  /** Explicit primary foreground text color override specifically for dark mode contexts. */
  darkTextColor?: string;
  /** Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic shadow spread and offset. @default 12 */
  elevation?: number;
  /** Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity. @default 1 */
  neuIntensity?: number;
  /** Global lighting angle dictating X/Y shadow trajectories for Neumorphic and Skeuomorphic variants. @default 'top-left' */
  lightSource?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  /** Delegates root wrapper element rendering to its immediate child via Radix Slot. @default false */
  asChild?: boolean;
}

const MediaCardBase = forwardRef<MediaCardHandle, MediaCardProps>(
  (
    {
      media: mediaProp,
      title,
      subtitle,
      year,
      creator,
      runtimeMinutes,
      runtimeFormat = "minutes",
      rating,
      maxRating,
      contentRating,
      synopsis,
      posterUrl,
      backdropUrl,
      trailerUrl,
      genres,
      cast,
      mediaType,
      seasonEpisode,
      streamInfo,
      hasWatched: controlledWatched,
      defaultWatched = false,
      isFavorite: controlledFavorite,
      defaultFavorite = false,
      inWatchlist: controlledWatchlist,
      defaultInWatchlist = false,
      resumePositionSeconds,
      durationSeconds,
      progressPercent,
      watchText = "Watch Movie",
      watchAgainText = "Watch Again",
      resumeText = "Resume",
      showWatchButton = true,
      buttonAnimate = false,
      buttonAnimation = "none",
      showSocialActions = true,
      showCast = true,
      maxSynopsisLines = 3,
      layout = "cinematic",
      shape = "rounded",
      width,
      height,
      headerNode,
      contentNode,
      footerNode,
      extraActions,
      onPlay,
      onToggleWatched,
      onToggleFavorite,
      onToggleWatchlist,
      onShare,
      onOpenDetails,
      onCastClick,
      onGenreClick,
      design = "material",
      trueGlass = false,
      dropShadow,
      ambientGlowColor,
      autoAmbientGlow = false,
      fontFamily = '"Bodoni Moda Variable", "Montserrat", -apple-system, BlinkMacSystemFont, sans-serif',
      darkMode = false,
      darkModeColors,
      accentColor,
      darkAccentColor,
      backgroundColor,
      darkBackgroundColor,
      textColor,
      darkTextColor,
      elevation = 12,
      neuIntensity = 1,
      lightSource = "top-left",
      asChild = false,
      className = "",
      style,
      children,
      ...props
    },
    ref
  ): JSX.Element => {
    const rootRef = useRef<HTMLDivElement | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);

    const [internalWatched, setInternalWatched] = useState<boolean>(
      mediaProp?.hasWatched ?? defaultWatched
    );
    const [internalFavorite, setInternalFavorite] = useState<boolean>(
      mediaProp?.isFavorite ?? defaultFavorite
    );
    const [internalWatchlist, setInternalWatchlist] = useState<boolean>(
      mediaProp?.inWatchlist ?? defaultInWatchlist
    );
    const [isHovered, setIsHovered] = useState<boolean>(false);
    const [extractedGlow, setExtractedGlow] = useState<string | null>(null);
    const [neuVars, setNeuVars] = useState<CSSProperties>({});

    const activeWatched =
      controlledWatched !== undefined
        ? controlledWatched
        : mediaProp?.hasWatched !== undefined
          ? mediaProp.hasWatched
          : internalWatched;

    const activeFavorite =
      controlledFavorite !== undefined
        ? controlledFavorite
        : mediaProp?.isFavorite !== undefined
          ? mediaProp.isFavorite
          : internalFavorite;

    const activeWatchlist =
      controlledWatchlist !== undefined
        ? controlledWatchlist
        : mediaProp?.inWatchlist !== undefined
          ? mediaProp.inWatchlist
          : internalWatchlist;

    const mergedMedia: MediaItemData = useMemo(
      () => ({
        id: mediaProp?.id || "media-item",
        title:
          typeof title === "string"
            ? title
            : mediaProp?.title || "Untitled Media",
        subtitle: subtitle ?? mediaProp?.subtitle,
        year: year ?? mediaProp?.year,
        creator: creator ?? mediaProp?.creator,
        runtimeMinutes: runtimeMinutes ?? mediaProp?.runtimeMinutes,
        rating: rating ?? mediaProp?.rating,
        maxRating: maxRating ?? mediaProp?.maxRating ?? 5,
        contentRating: contentRating ?? mediaProp?.contentRating,
        synopsis: synopsis ?? mediaProp?.synopsis,
        posterUrl: posterUrl ?? mediaProp?.posterUrl,
        backdropUrl: backdropUrl ?? mediaProp?.backdropUrl,
        trailerUrl: trailerUrl ?? mediaProp?.trailerUrl,
        genres: genres ?? mediaProp?.genres,
        cast: cast ?? mediaProp?.cast,
        mediaType: mediaType ?? mediaProp?.mediaType ?? "movie",
        seasonEpisode: seasonEpisode ?? mediaProp?.seasonEpisode,
        hasWatched: activeWatched,
        isFavorite: activeFavorite,
        inWatchlist: activeWatchlist,
        resumePositionSeconds: resumePositionSeconds ?? mediaProp?.resumePositionSeconds,
        durationSeconds: durationSeconds ?? mediaProp?.durationSeconds,
        progressPercent: progressPercent ?? mediaProp?.progressPercent,
        streamInfo: streamInfo ?? mediaProp?.streamInfo,
        rawSource: mediaProp?.rawSource,
      }),
      [
        mediaProp,
        title,
        subtitle,
        year,
        creator,
        runtimeMinutes,
        rating,
        maxRating,
        contentRating,
        synopsis,
        posterUrl,
        backdropUrl,
        trailerUrl,
        genres,
        cast,
        mediaType,
        seasonEpisode,
        activeWatched,
        activeFavorite,
        activeWatchlist,
        resumePositionSeconds,
        durationSeconds,
        progressPercent,
        streamInfo,
      ]
    );

    const computedProgress = useMemo(() => {
      if (mergedMedia.progressPercent !== undefined) {
        return Math.min(100, Math.max(0, Math.round(mergedMedia.progressPercent)));
      }
      return calculatePlaybackProgress(
        mergedMedia.resumePositionSeconds,
        mergedMedia.durationSeconds ||
          (mergedMedia.runtimeMinutes ? mergedMedia.runtimeMinutes * 60 : undefined)
      );
    }, [
      mergedMedia.progressPercent,
      mergedMedia.resumePositionSeconds,
      mergedMedia.durationSeconds,
      mergedMedia.runtimeMinutes,
    ]);

    const watchButtonLabel: ReactNode = useMemo(() => {
      if (mergedMedia.resumePositionSeconds && mergedMedia.resumePositionSeconds > 0) {
        return `${resumeText} • ${formatPlaybackTimestamp(mergedMedia.resumePositionSeconds)}`;
      }
      if (computedProgress > 0 && computedProgress < 98) {
        return `${resumeText} (${computedProgress}%)`;
      }
      return activeWatched ? watchAgainText : watchText;
    }, [
      mergedMedia.resumePositionSeconds,
      computedProgress,
      activeWatched,
      resumeText,
      watchAgainText,
      watchText,
    ]);

    // Optional Canvas-based dominant color extraction (zero external ColorThief dependency)
    useEffect(() => {
      const sampleSrc = mergedMedia.posterUrl || mergedMedia.backdropUrl;
      if (!autoAmbientGlow || ambientGlowColor || !sampleSrc || typeof window === "undefined") {
        setExtractedGlow(null);
        return;
      }

      let cancelled = false;
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => {
        if (cancelled) return;
        try {
          const canvas = document.createElement("canvas");
          canvas.width = 16;
          canvas.height = 16;
          const ctx = canvas.getContext("2d");
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, 16, 16);
          const { data } = ctx.getImageData(0, 0, 16, 16);
          let r = 0;
          let g = 0;
          let b = 0;
          let count = 0;
          for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] > 128) {
              r += data[i];
              g += data[i + 1];
              b += data[i + 2];
              count++;
            }
          }
          if (count > 0) {
            setExtractedGlow(
              `rgba(${Math.round(r / count)}, ${Math.round(g / count)}, ${Math.round(b / count)}, 0.52)`
            );
          }
        } catch {
          // Gracefully ignore cross-origin tainted canvases
        }
      };
      img.src = sampleSrc;
      return () => {
        cancelled = true;
      };
    }, [autoAmbientGlow, ambientGlowColor, mergedMedia.posterUrl, mergedMedia.backdropUrl]);

    // Manage hover video trailer playback
    useEffect(() => {
      const vid = videoRef.current;
      if (!vid || !mergedMedia.trailerUrl) return;
      if (isHovered) {
        vid.play().catch(() => {
          // Ignore autoplay policy rejections
        });
      } else {
        vid.pause();
        vid.currentTime = 0;
      }
    }, [isHovered, mergedMedia.trailerUrl]);

    const triggerPlay = useCallback(() => {
      onPlay?.(mergedMedia, mergedMedia.resumePositionSeconds);
    }, [onPlay, mergedMedia]);

    const triggerToggleWatched = useCallback(() => {
      const next = !activeWatched;
      if (controlledWatched === undefined) setInternalWatched(next);
      onToggleWatched?.(next, { ...mergedMedia, hasWatched: next });
    }, [activeWatched, controlledWatched, onToggleWatched, mergedMedia]);

    const triggerToggleFavorite = useCallback(() => {
      const next = !activeFavorite;
      if (controlledFavorite === undefined) setInternalFavorite(next);
      onToggleFavorite?.(next, { ...mergedMedia, isFavorite: next });
    }, [activeFavorite, controlledFavorite, onToggleFavorite, mergedMedia]);

    const triggerToggleWatchlist = useCallback(() => {
      const next = !activeWatchlist;
      if (controlledWatchlist === undefined) setInternalWatchlist(next);
      onToggleWatchlist?.(next, { ...mergedMedia, inWatchlist: next });
    }, [activeWatchlist, controlledWatchlist, onToggleWatchlist, mergedMedia]);

    useImperativeHandle(
      ref,
      () => ({
        play: triggerPlay,
        toggleWatched: triggerToggleWatched,
        toggleFavorite: triggerToggleFavorite,
        toggleWatchlist: triggerToggleWatchlist,
        getMediaData: () => mergedMedia,
      }),
      [
        triggerPlay,
        triggerToggleWatched,
        triggerToggleFavorite,
        triggerToggleWatchlist,
        mergedMedia,
      ]
    );

    // Theme & Ambient Parent-Aware Neumorphic / Skeuomorphic Calibration (-22/+22 Mito UI standard)
    const globalContext = useGlobalUIContext();
    const resolvedAccent = darkMode
      ? darkAccentColor ||
        accentColor ||
        darkModeColors?.dark ||
        globalContext.themeColors?.dark ||
        "#e11d48"
      : accentColor ||
        darkModeColors?.light ||
        globalContext.themeColors?.light ||
        "#800020";

    const effectiveLayout: MediaCardLayout =
      shape === "pill" ? "compact" : layout;

    // In Light Mode Neumorphic, `banner` uses a sculpted light porcelain directional scrim
    const isLightNeumorphicBanner =
      !darkMode && design === "neumorphic" && effectiveLayout === "banner" && shape !== "circle";

    const isFullBleedDarkPhotoOverlay =
      !isLightNeumorphicBanner &&
      (effectiveLayout === "poster" || effectiveLayout === "banner" || shape === "circle") &&
      Boolean(mergedMedia.posterUrl || mergedMedia.backdropUrl);

    const effectiveButtonDark = darkMode || isFullBleedDarkPhotoOverlay;

    const defaultLightSurface =
      design === "neumorphic" || design === "skeuomorphic" ? "#e4ebf5" : "#ffffff";
    const defaultDarkSurface =
      design === "neumorphic" || design === "skeuomorphic" ? "#181c26" : "#0d0e12";

    const resolvedSurface = darkMode
      ? darkBackgroundColor || backgroundColor || defaultDarkSurface
      : backgroundColor || defaultLightSurface;

    const resolvedText = darkMode
      ? darkTextColor || textColor || "#f8fafc"
      : textColor || (isFullBleedDarkPhotoOverlay ? "#f8fafc" : "#0f172a");

    const resolvedMuted =
      darkMode || isFullBleedDarkPhotoOverlay ? "rgba(226, 232, 240, 0.76)" : "#334155";

    useEffect(() => {
      if ((design === "neumorphic" || design === "skeuomorphic") && rootRef.current) {
        const explicitBg = darkMode ? darkBackgroundColor || backgroundColor : backgroundColor;
        const sampledParent =
          !explicitBg && typeof document !== "undefined"
            ? getNearestParentBackground(rootRef.current.parentElement || document.body)
            : null;

        const envBg =
          explicitBg || resolveThemeSafeEnvBg(sampledParent, resolvedSurface, darkMode);

        const x = lightSource.includes("left") ? elevation : -elevation;
        const y = lightSource.includes("top") ? elevation : -elevation;
        const blur = elevation * 2;

        setNeuVars({
          "--mito-mc-env-bg": envBg,
          "--mito-mc-shadow-dark": adjustColor(envBg, -22 * neuIntensity),
          "--mito-mc-shadow-light": adjustColor(envBg, 22 * neuIntensity),
          "--mito-mc-x": `${x}px`,
          "--mito-mc-y": `${y}px`,
          "--mito-mc-blur": `${blur}px`,
        } as CSSProperties);
      } else {
        setNeuVars({});
      }
    }, [
      design,
      elevation,
      lightSource,
      neuIntensity,
      backgroundColor,
      darkBackgroundColor,
      darkMode,
      resolvedSurface,
    ]);

    const primaryBackdropImg =
      effectiveLayout === "poster"
        ? mergedMedia.posterUrl || mergedMedia.backdropUrl
        : mergedMedia.backdropUrl || mergedMedia.posterUrl;

    const activeSurfaceToken =
      (neuVars as Record<string, string>)["--mito-mc-env-bg"] || resolvedSurface;

    const resolvedGlow = ambientGlowColor || extractedGlow;

    const defaultWidth =
      shape === "circle"
        ? "300px"
        : shape === "square"
          ? "340px"
          : shape === "pill"
            ? "min(560px, 100%)"
            : effectiveLayout === "poster"
              ? "300px"
              : effectiveLayout === "compact"
                ? "min(520px, 100%)"
                : "min(820px, 100%)";

    const resolvedW =
      width !== undefined ? (typeof width === "number" ? `${width}px` : width) : defaultWidth;
    const resolvedH =
      height !== undefined ? (typeof height === "number" ? `${height}px` : height) : undefined;

    const cssVars = {
      "--mito-mc-font": fontFamily,
      "--mito-mc-w": resolvedW,
      ...(resolvedH ? { "--mito-mc-h": resolvedH } : {}),
      "--mito-mc-surface": activeSurfaceToken,
      "--mito-mc-text": resolvedText,
      "--mito-mc-muted": resolvedMuted,
      "--mito-mc-accent": resolvedAccent,
      "--mito-mc-border": darkMode
        ? "rgba(255, 255, 255, 0.13)"
        : "rgba(15, 23, 42, 0.12)",
      "--mito-mc-glass-bg": darkMode
        ? "rgba(14, 16, 22, 0.58)"
        : "rgba(255, 255, 255, 0.62)",
      "--mito-mc-glass-border": darkMode
        ? "rgba(255, 255, 255, 0.14)"
        : "rgba(255, 255, 255, 0.55)",
      ...(resolvedGlow ? { "--mito-mc-glow": resolvedGlow } : {}),
      ...(dropShadow ? { "--mito-mc-custom-shadow": dropShadow } : {}),
      ...neuVars,
    } as CSSProperties;

    const contextValue: MediaCardContextValue = {
      media: mergedMedia,
      layout: effectiveLayout,
      shape,
      design,
      darkMode,
      effectiveButtonDark,
      trueGlass,
      fontFamily,
      resolvedAccent,
      resolvedSurface: activeSurfaceToken,
      resolvedText,
      buttonAnimate,
      buttonAnimation,
      runtimeFormat,
      watched: activeWatched,
      favorite: activeFavorite,
      watchlist: activeWatchlist,
      computedProgress,
      watchButtonLabel,
      showWatchButton,
      showSocialActions,
      showCast,
      maxSynopsisLines,
      triggerPlay,
      triggerToggleWatched,
      triggerToggleFavorite,
      triggerToggleWatchlist,
      triggerShare: onShare ? () => onShare(mergedMedia) : undefined,
      triggerDetails: onOpenDetails ? () => onOpenDetails(mergedMedia) : undefined,
      onCastClick,
      onGenreClick,
    };

    const Comp = asChild ? Slot : "article";

    return (
      <MediaCardContext.Provider value={contextValue}>
        <Comp
          ref={rootRef}
          className={`mito-mc-root mito-mc-layout-${effectiveLayout} mito-mc-shape-${shape} mito-mc-design-${design} ${
            darkMode ? "mito-mc-dark" : "mito-mc-light"
          } ${trueGlass ? "mito-mc-glass" : ""} ${
            primaryBackdropImg ? "has-media-art" : "no-media-art"
          } ${className}`.trim()}
          style={{ ...cssVars, ...style }}
          onMouseEnter={(e: React.MouseEvent<HTMLDivElement>) => {
            setIsHovered(true);
            props.onMouseEnter?.(e);
          }}
          onMouseLeave={(e: React.MouseEvent<HTMLDivElement>) => {
            setIsHovered(false);
            props.onMouseLeave?.(e);
          }}
          {...props}
        >
          <style
            dangerouslySetInnerHTML={{
              __html: `
            .mito-mc-root, .mito-mc-root *, .mito-mc-root *::before, .mito-mc-root *::after {
              box-sizing: border-box;
            }
            .mito-mc-root {
              position: relative;
              width: var(--mito-mc-w);
              max-width: 100%;
              font-family: var(--mito-mc-font);
              color: var(--mito-mc-text);
              background-color: var(--mito-mc-surface);
              overflow: hidden;
              isolation: isolate;
              backface-visibility: hidden;
              -webkit-backface-visibility: hidden;
              transition:
                transform 0.38s cubic-bezier(0.22, 1, 0.36, 1),
                box-shadow 0.38s ease,
                border-color 0.3s ease;
            }
            .mito-mc-root:hover {
              transform: translateY(-2px) scale(1.012);
            }

            /* --------------------------------------------- */
            /* SHAPE SILHOUETTES                             */
            /* --------------------------------------------- */
            .mito-mc-shape-rounded { border-radius: 18px; }
            .mito-mc-shape-rectangle { border-radius: 6px; }
            .mito-mc-shape-squircle { border-radius: 32px; }
            .mito-mc-shape-square {
              border-radius: 16px;
              aspect-ratio: 1 / 1;
            }
            .mito-mc-shape-circle {
              border-radius: 9999px;
              aspect-ratio: 1 / 1;
              text-align: center;
            }
            .mito-mc-shape-pill {
              border-radius: 9999px;
            }

            /* --------------------------------------------- */
            /* MULTI-VARIANT ARCHITECTURAL SURFACES          */
            /* --------------------------------------------- */
            .mito-mc-design-material {
              border: 1px solid var(--mito-mc-border);
              box-shadow: var(
                --mito-mc-custom-shadow,
                0 20px 50px -15px var(--mito-mc-glow, rgba(0, 0, 0, 0.28)),
                0 8px 20px rgba(0, 0, 0, 0.12)
              );
            }
            .mito-mc-design-material:hover {
              box-shadow: var(
                --mito-mc-custom-shadow,
                0 24px 65px -12px var(--mito-mc-glow, rgba(0, 0, 0, 0.38)),
                0 12px 28px rgba(0, 0, 0, 0.18)
              );
            }
            .mito-mc-design-outline {
              border: 1.5px solid var(--mito-mc-border);
              box-shadow: var(--mito-mc-custom-shadow, none);
            }
            .mito-mc-design-outline:hover {
              border-color: var(--mito-mc-accent);
            }
            .mito-mc-design-neumorphic {
              background-color: var(--mito-mc-env-bg, var(--mito-mc-surface));
              border: 1px solid rgba(255, 255, 255, 0.86);
              box-shadow: var(
                --mito-mc-custom-shadow,
                inset 1px 1px 0 rgba(255, 255, 255, 0.92),
                inset -1px -1px 0 rgba(15, 23, 42, 0.06),
                0 0 0 1px rgba(15, 23, 42, 0.04),
                8px 8px 18px var(--mito-mc-shadow-dark, rgba(15, 23, 42, 0.16)),
                -6px -6px 14px var(--mito-mc-shadow-light, rgba(255, 255, 255, 0.9))
              );
            }
            .mito-mc-dark.mito-mc-design-neumorphic {
              border: 1px solid rgba(255, 255, 255, 0.07);
              box-shadow: var(
                --mito-mc-custom-shadow,
                inset 1px 1px 0 rgba(255, 255, 255, 0.06),
                var(--mito-mc-x, 10px) var(--mito-mc-y, 10px) var(--mito-mc-blur, 20px) var(--mito-mc-shadow-dark, rgba(0, 0, 0, 0.55)),
                calc(var(--mito-mc-x, 10px) * -1) calc(var(--mito-mc-y, 10px) * -1) var(--mito-mc-blur, 20px) var(--mito-mc-shadow-light, rgba(255, 255, 255, 0.06))
              );
            }
            .mito-mc-design-skeuomorphic {
              background-color: var(--mito-mc-env-bg, var(--mito-mc-surface));
              background-image: linear-gradient(
                180deg,
                rgba(255, 255, 255, 0.36) 0%,
                rgba(255, 255, 255, 0.06) 22%,
                rgba(0, 0, 0, 0.04) 75%,
                rgba(0, 0, 0, 0.16) 100%
              );
              border: 1px solid rgba(0, 0, 0, 0.24);
              border-top: 1px solid rgba(255, 255, 255, 0.78);
              box-shadow: var(
                --mito-mc-custom-shadow,
                inset 0 1px 1px rgba(255, 255, 255, 0.75),
                0 22px 48px -12px var(--mito-mc-glow, rgba(0, 0, 0, 0.34)),
                0 6px 14px rgba(0, 0, 0, 0.18)
              );
            }
            .mito-mc-dark.mito-mc-design-skeuomorphic {
              background-image: linear-gradient(
                180deg,
                rgba(255, 255, 255, 0.12) 0%,
                rgba(255, 255, 255, 0.02) 22%,
                rgba(0, 0, 0, 0.24) 75%,
                rgba(0, 0, 0, 0.5) 100%
              );
              border: 1px solid rgba(0, 0, 0, 0.7);
              border-top: 1px solid rgba(255, 255, 255, 0.18);
              box-shadow: var(
                --mito-mc-custom-shadow,
                inset 0 1px 1px rgba(255, 255, 255, 0.16),
                0 26px 56px -12px var(--mito-mc-glow, rgba(0, 0, 0, 0.68))
              );
            }

            /* Apotheosis TrueGlass Optics */
            .mito-mc-glass {
              background: var(--mito-mc-glass-bg) !important;
              backdrop-filter: blur(24px) saturate(1.7);
              -webkit-backdrop-filter: blur(24px) saturate(1.7);
              border: 1px solid var(--mito-mc-glass-border) !important;
              box-shadow: var(
                --mito-mc-custom-shadow,
                0 24px 54px -12px var(--mito-mc-glow, rgba(0, 0, 0, 0.28)),
                inset 0 1px 1px rgba(255, 255, 255, 0.25)
              ) !important;
            }
            .mito-mc-noise {
              position: absolute;
              inset: 0;
              pointer-events: none;
              background: ${NOISE_SVG};
              mix-blend-mode: overlay;
              z-index: 2;
            }

            /* --------------------------------------------- */
            /* BACKDROP ARTWORK, ALPHA MASKS & HOVER TRAILER */
            /* --------------------------------------------- */
            .mito-mc-media-layer {
              position: absolute;
              top: 0;
              right: 0;
              bottom: 0;
              width: 100%;
              z-index: 0;
              overflow: hidden;
              pointer-events: none;
            }

            /* Smooth alpha-mask dissolve prevents subpixel compositing seams on hover scale across all 4 variants */
            .mito-mc-layout-cinematic:not(.mito-mc-shape-circle):not(.mito-mc-shape-square) .mito-mc-media-layer {
              width: 72%;
              mask-image: linear-gradient(
                90deg,
                transparent 0%,
                transparent 3%,
                rgba(0, 0, 0, 0.18) 18%,
                rgba(0, 0, 0, 0.72) 42%,
                #000000 66%,
                #000000 100%
              );
              -webkit-mask-image: linear-gradient(
                90deg,
                transparent 0%,
                transparent 3%,
                rgba(0, 0, 0, 0.18) 18%,
                rgba(0, 0, 0, 0.72) 42%,
                #000000 66%,
                #000000 100%
              );
            }
            .mito-mc-layout-compact .mito-mc-media-layer {
              width: 52%;
              opacity: 0.3;
              mask-image: linear-gradient(90deg, transparent 0%, #000000 65%);
              -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000000 65%);
            }

            .mito-mc-backdrop-img,
            .mito-mc-trailer-video {
              display: block;
              width: 100%;
              height: 100%;
              object-fit: cover;
              transform-origin: right center;
              backface-visibility: hidden;
              -webkit-backface-visibility: hidden;
              transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease;
            }
            .mito-mc-root:hover .mito-mc-backdrop-img {
              transform: scale(1.045);
            }
            .mito-mc-trailer-video {
              position: absolute;
              inset: 0;
              opacity: 0;
            }
            .mito-mc-trailer-video.is-playing {
              opacity: 1;
            }

            /* Scrims for Full-Bleed Layouts (Banner, Poster, Circle) */
            .mito-mc-scrim {
              position: absolute;
              inset: 0;
              z-index: 1;
              pointer-events: none;
            }
            .mito-mc-layout-cinematic:not(.mito-mc-shape-circle):not(.mito-mc-shape-square) .mito-mc-scrim {
              background: linear-gradient(
                90deg,
                transparent 0%,
                rgba(0, 0, 0, 0.08) 100%
              );
            }
            .mito-mc-layout-banner.has-media-art .mito-mc-scrim {
              background: linear-gradient(
                90deg,
                rgba(12, 14, 22, 0.92) 0%,
                rgba(16, 18, 28, 0.74) 55%,
                rgba(16, 18, 28, 0.25) 100%
              );
            }
            .mito-mc-light.mito-mc-design-neumorphic.mito-mc-layout-banner.has-media-art .mito-mc-scrim {
              background: linear-gradient(
                90deg,
                var(--mito-mc-surface) 0%,
                color-mix(in srgb, var(--mito-mc-surface) 95%, transparent) 48%,
                color-mix(in srgb, var(--mito-mc-surface) 66%, transparent) 78%,
                color-mix(in srgb, var(--mito-mc-surface) 30%, transparent) 100%
              );
            }
            .mito-mc-light.mito-mc-design-neumorphic.mito-mc-layout-compact .mito-mc-media-layer {
              width: 46%;
              opacity: 0.16;
              mask-image: linear-gradient(90deg, transparent 0%, transparent 22%, #000000 85%);
              -webkit-mask-image: linear-gradient(90deg, transparent 0%, transparent 22%, #000000 85%);
            }
            .mito-mc-layout-poster.has-media-art .mito-mc-scrim {
              background: linear-gradient(
                180deg,
                rgba(8, 10, 15, 0.06) 0%,
                rgba(8, 10, 15, 0.45) 48%,
                rgba(8, 10, 15, 0.95) 85%,
                rgba(8, 10, 15, 0.98) 100%
              );
            }
            .mito-mc-shape-circle.has-media-art .mito-mc-scrim {
              background: radial-gradient(
                circle,
                rgba(10, 12, 18, 0.52) 0%,
                rgba(10, 12, 18, 0.88) 100%
              );
            }

            /* --------------------------------------------- */
            /* FOREGROUND STAGE LAYOUTS                      */
            /* --------------------------------------------- */
            .mito-mc-stage {
              position: relative;
              z-index: 3;
              width: 100%;
              height: var(--mito-mc-h, 100%);
              display: flex;
              flex-direction: column;
              justify-content: space-between;
              padding: 1.65rem 1.85rem;
              gap: 1.1rem;
            }

            /* Layout 1: Cinematic (SimoBerny) */
            .mito-mc-layout-cinematic:not(.mito-mc-shape-circle):not(.mito-mc-shape-square) .mito-mc-stage {
              min-height: var(--mito-mc-h, 330px);
            }
            .mito-mc-layout-cinematic:not(.mito-mc-shape-circle):not(.mito-mc-shape-square) .mito-mc-header,
            .mito-mc-layout-cinematic:not(.mito-mc-shape-circle):not(.mito-mc-shape-square) .mito-mc-content {
              max-width: 62%;
            }

            /* Layout 2: Poster (RockyKev Sliding Hover Drawer) */
            .mito-mc-layout-poster:not(.mito-mc-shape-circle):not(.mito-mc-shape-square) {
              min-height: var(--mito-mc-h, 430px);
            }
            .mito-mc-layout-poster .mito-mc-stage {
              min-height: var(--mito-mc-h, 430px);
              justify-content: flex-end;
              padding: 1.35rem;
              gap: 0.75rem;
            }
            .mito-mc-layout-poster .mito-mc-drawer {
              display: grid;
              grid-template-rows: 0fr;
              opacity: 0;
              transition:
                grid-template-rows 0.36s cubic-bezier(0.22, 1, 0.36, 1),
                opacity 0.3s ease;
            }
            .mito-mc-layout-poster:hover .mito-mc-drawer,
            .mito-mc-layout-poster:focus-within .mito-mc-drawer {
              grid-template-rows: 1fr;
              opacity: 1;
            }
            .mito-mc-layout-poster .mito-mc-drawer-inner {
              overflow: hidden;
              display: flex;
              flex-direction: column;
              gap: 0.85rem;
              padding-top: 0.35rem;
            }

            /* Layout 3: Banner (Cheryl-codes Widescreen) */
            .mito-mc-layout-banner .mito-mc-stage {
              min-height: var(--mito-mc-h, 290px);
            }
            .mito-mc-layout-banner:not(.mito-mc-shape-circle):not(.mito-mc-shape-square) .mito-mc-content {
              max-width: 65%;
            }

            /* Layout 4: Compact & Pill */
            .mito-mc-layout-compact .mito-mc-stage {
              flex-direction: row;
              align-items: center;
              justify-content: space-between;
              padding: 0.9rem 1.25rem;
              min-height: var(--mito-mc-h, auto);
              gap: 1rem;
            }
            .mito-mc-shape-pill .mito-mc-stage {
              padding: 0.65rem 1.15rem 0.65rem 0.75rem;
            }
            .mito-mc-shape-pill .mito-mc-locandina {
              width: 54px !important;
              height: 54px !important;
              border-radius: 50% !important;
            }

            /* Circle Medallion Overrides */
            .mito-mc-shape-circle .mito-mc-stage {
              align-items: center;
              justify-content: center;
              padding: 2rem;
              gap: 0.65rem;
            }
            .mito-mc-shape-circle .mito-mc-header {
              flex-direction: column;
              align-items: center;
              text-align: center;
            }
            .mito-mc-shape-circle .mito-mc-title-row {
              justify-content: center;
            }
            .mito-mc-shape-circle .mito-mc-rating-row {
              justify-content: center;
            }

            /* --------------------------------------------- */
            /* HEADER, LOCANDINA, STARS & BADGES             */
            /* --------------------------------------------- */
            .mito-mc-header {
              display: flex;
              align-items: flex-start;
              gap: 1.15rem;
            }
            .mito-mc-locandina-wrap {
              position: relative;
              flex-shrink: 0;
            }
            .mito-mc-locandina {
              width: 84px;
              height: 122px;
              object-fit: cover;
              border-radius: 10px;
              border: 1px solid rgba(255, 255, 255, 0.18);
              box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35);
              display: block;
            }
            .mito-mc-layout-compact .mito-mc-locandina {
              width: 58px;
              height: 80px;
            }
            .mito-mc-watched-corner {
              position: absolute;
              top: -6px;
              right: -6px;
              width: 20px;
              height: 20px;
              border-radius: 999px;
              background: #10b981;
              color: #ffffff;
              font-size: 0.68rem;
              font-weight: 800;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 2px 8px rgba(16, 185, 129, 0.45);
            }
            .mito-mc-header-meta {
              display: flex;
              flex-direction: column;
              gap: 0.35rem;
              min-width: 0;
            }
            .mito-mc-title-row {
              display: flex;
              align-items: center;
              gap: 0.55rem;
              flex-wrap: wrap;
            }
            .mito-mc-title {
              margin: 0;
              font-size: clamp(1.2rem, 2.2vw, 1.65rem);
              font-weight: 700;
              letter-spacing: -0.02em;
              line-height: 1.2;
            }
            .mito-mc-layout-poster .mito-mc-title {
              font-size: 1.25rem;
            }
            .mito-mc-layout-compact .mito-mc-title {
              font-size: 1.02rem;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
            }
            .mito-mc-watched-pill {
              font-size: 0.65rem;
              font-weight: 700;
              text-transform: uppercase;
              letter-spacing: 0.06em;
              padding: 0.14rem 0.45rem;
              border-radius: 999px;
              background: rgba(16, 185, 129, 0.16);
              color: #10b981;
              border: 1px solid rgba(16, 185, 129, 0.38);
            }
            .mito-mc-subtitle {
              margin: 0;
              font-size: 0.84rem;
              font-weight: 500;
              color: var(--mito-mc-muted);
            }
            .mito-mc-rating-row {
              display: flex;
              align-items: center;
              gap: 0.5rem;
              margin-top: 0.1rem;
            }
            .mito-mc-stars {
              display: inline-flex;
              align-items: center;
              gap: 0.38rem;
            }
            .mito-mc-stars-icons {
              display: inline-flex;
              align-items: center;
              gap: 2px;
            }
            .mito-mc-stars-score {
              font-size: 0.78rem;
              font-weight: 700;
              font-variant-numeric: tabular-nums;
            }
            .mito-mc-stars-score small {
              opacity: 0.65;
              font-weight: 500;
            }

            /* Badges & Genre Pills */
            .mito-mc-badges {
              display: flex;
              align-items: center;
              flex-wrap: wrap;
              gap: 0.38rem;
              margin-top: 0.25rem;
            }
            .mito-mc-pill,
            .mito-mc-genre-tag {
              display: inline-flex;
              align-items: center;
              padding: 0.18rem 0.52rem;
              border-radius: 6px;
              font-size: 0.7rem;
              font-weight: 600;
              letter-spacing: 0.02em;
              border: 1px solid var(--mito-mc-border);
              background: rgba(128, 128, 128, 0.1);
              color: inherit;
              font-family: inherit;
            }
            .mito-mc-light.mito-mc-design-neumorphic:not(.mito-mc-layout-poster) .mito-mc-pill,
            .mito-mc-light.mito-mc-design-neumorphic:not(.mito-mc-layout-poster) .mito-mc-genre-tag {
              background: var(--mito-mc-env-bg, var(--mito-mc-surface));
              border: 1px solid rgba(255, 255, 255, 0.82);
              color: #1e293b;
              box-shadow:
                1.5px 1.5px 3.5px var(--mito-mc-shadow-dark, rgba(15, 23, 42, 0.12)),
                -1.5px -1.5px 3.5px rgba(255, 255, 255, 0.9);
            }
            .mito-mc-pill-cert {
              font-weight: 700;
              letter-spacing: 0.05em;
            }
            .mito-mc-pill-accent {
              background: color-mix(in srgb, var(--mito-mc-accent) 20%, transparent);
              border-color: color-mix(in srgb, var(--mito-mc-accent) 48%, transparent);
            }
            .mito-mc-pill-tech {
              font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
              font-size: 0.66rem;
              background: rgba(56, 189, 248, 0.14);
              border-color: rgba(56, 189, 248, 0.35);
            }
            .mito-mc-pill-stream {
              font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
              font-size: 0.66rem;
              background: rgba(16, 185, 129, 0.14);
              border-color: rgba(16, 185, 129, 0.35);
            }
            .mito-mc-genre-tag.is-clickable {
              cursor: pointer;
              transition: transform 0.15s ease, border-color 0.2s ease;
            }
            .mito-mc-genre-tag.is-clickable:hover {
              transform: translateY(-1px);
              border-color: var(--mito-mc-accent);
            }

            /* --------------------------------------------- */
            /* CONTENT: SYNOPSIS & CIRCULAR CAST AVATARS     */
            /* --------------------------------------------- */
            .mito-mc-content {
              display: flex;
              flex-direction: column;
              gap: 0.85rem;
            }
            .mito-mc-synopsis {
              margin: 0;
              font-size: 0.875rem;
              line-height: 1.58;
              color: var(--mito-mc-muted);
              display: -webkit-box;
              -webkit-box-orient: vertical;
              overflow: hidden;
            }
            .mito-mc-cast-section {
              display: flex;
              flex-direction: column;
              gap: 0.4rem;
            }
            .mito-mc-cast-heading {
              font-size: 0.68rem;
              font-weight: 700;
              text-transform: uppercase;
              letter-spacing: 0.08em;
              opacity: 0.72;
            }
            .mito-mc-cast-list {
              display: flex;
              align-items: center;
              gap: 0.45rem;
              flex-wrap: wrap;
            }
            .mito-mc-cast-avatar {
              width: 36px;
              height: 36px;
              border-radius: 50%;
              border: 2px solid rgba(255, 255, 255, 0.72);
              background: rgba(128, 128, 128, 0.22);
              color: inherit;
              font-size: 0.68rem;
              font-weight: 700;
              display: inline-flex;
              align-items: center;
              justify-content: center;
              overflow: hidden;
              padding: 0;
              box-shadow: 0 4px 10px rgba(0, 0, 0, 0.25);
              transition: transform 0.18s ease, border-color 0.18s ease;
            }
            .mito-mc-light.mito-mc-design-neumorphic:not(.mito-mc-layout-poster) .mito-mc-cast-avatar {
              border-color: rgba(255, 255, 255, 0.92);
              background: var(--mito-mc-env-bg, var(--mito-mc-surface));
              color: #1e293b;
              box-shadow:
                2px 2px 5px var(--mito-mc-shadow-dark, rgba(15, 23, 42, 0.16)),
                -2px -2px 5px rgba(255, 255, 255, 0.9);
            }
            .mito-mc-light:not(.has-media-art) .mito-mc-cast-avatar {
              border-color: rgba(15, 23, 42, 0.18);
            }
            .mito-mc-cast-avatar.is-clickable {
              cursor: pointer;
            }
            .mito-mc-cast-avatar:hover {
              transform: translateY(-2px) scale(1.06);
              border-color: var(--mito-mc-accent);
            }
            .mito-mc-cast-avatar img {
              width: 100%;
              height: 100%;
              object-fit: cover;
            }

            /* --------------------------------------------- */
            /* FOOTER & MITO <Button /> PROPORTIONAL SCALING */
            /* --------------------------------------------- */
            .mito-mc-footer {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 0.75rem;
              flex-wrap: wrap;
            }
            .mito-mc-actions {
              display: flex;
              align-items: center;
              gap: 0.75rem;
              flex-wrap: wrap;
              width: 100%;
              justify-content: space-between;
            }
            .mito-mc-layout-compact .mito-mc-actions,
            .mito-mc-shape-circle .mito-mc-actions {
              width: auto;
              justify-content: center;
            }

            .mito-mc-btn-content {
              display: inline-flex;
              align-items: center;
              justify-content: center;
              gap: 0.5rem;
              white-space: nowrap;
            }

            /* Compact card-proportioned padding on Mito <Button /> while preserving its exact variant shadows/borders */
            .mito-mc-root .mito-btn.mito-mc-cta-btn {
              padding: 11px 22px;
              white-space: nowrap;
            }
            .mito-mc-root .mito-mc-cta-btn .mito-btn-prism-placeholder,
            .mito-mc-root .mito-mc-cta-btn .mito-btn-prism-face {
              padding: 11px 22px;
            }
            .mito-mc-root .mito-btn.mito-mc-cta-btn.is-icon-only {
              width: 42px;
              height: 42px;
              min-width: 42px;
              padding: 0;
              border-radius: 999px;
            }

            .mito-mc-social-bar {
              display: inline-flex;
              align-items: center;
              gap: 0.45rem;
            }
            .mito-mc-root .mito-btn.mito-mc-util-btn {
              width: 36px;
              height: 36px;
              min-width: 36px;
              padding: 0;
              letter-spacing: 0;
              backdrop-filter: blur(8px);
              -webkit-backdrop-filter: blur(8px);
            }
            .mito-mc-design-neumorphic .mito-btn.mito-mc-util-btn {
              backdrop-filter: none;
              -webkit-backdrop-filter: none;
            }

            /* Light-mode Neumorphic CTA & recessed corner utility well (eliminates white halo bloom over dark photos) */
            .mito-mc-light.mito-mc-design-neumorphic:not(.mito-mc-layout-poster) .mito-mc-social-bar {
              padding: 5px 6px;
              border-radius: 14px;
              background: color-mix(in srgb, var(--mito-mc-env-bg, #e4ebf5) 95%, #ffffff);
              border: 1px solid rgba(255, 255, 255, 0.88);
              box-shadow:
                0 6px 16px rgba(15, 23, 42, 0.18),
                inset 2px 2px 4px var(--mito-mc-shadow-dark, rgba(15, 23, 42, 0.14)),
                inset -2px -2px 4px rgba(255, 255, 255, 0.92);
            }
            .mito-mc-light.mito-mc-design-neumorphic:not(.mito-mc-layout-poster) .mito-btn-neumorphic.mito-mc-cta-btn {
              background-color: var(--mito-mc-env-bg, var(--mito-mc-surface)) !important;
              border: 1px solid rgba(255, 255, 255, 0.88) !important;
              font-weight: 700;
              text-shadow: none !important;
              box-shadow:
                3px 3px 7px rgba(15, 23, 42, 0.15),
                -2.5px -2.5px 6px rgba(255, 255, 255, 0.92),
                inset 0 1px 0 rgba(255, 255, 255, 0.95) !important;
            }
            .mito-mc-light.mito-mc-design-neumorphic:not(.mito-mc-layout-poster) .mito-btn-neumorphic.mito-mc-util-btn {
              width: 34px;
              height: 34px;
              min-width: 34px;
              border-radius: 10px;
              background-color: var(--mito-mc-env-bg, var(--mito-mc-surface)) !important;
              border: 1px solid rgba(255, 255, 255, 0.84) !important;
              box-shadow:
                2px 2px 4px rgba(15, 23, 42, 0.14),
                -1.5px -1.5px 3.5px rgba(255, 255, 255, 0.94),
                inset 0 1px 0 rgba(255, 255, 255, 0.9) !important;
            }
            .mito-mc-light.mito-mc-design-neumorphic:not(.mito-mc-layout-poster) .mito-btn-neumorphic.mito-mc-cta-btn:hover,
            .mito-mc-light.mito-mc-design-neumorphic:not(.mito-mc-layout-poster) .mito-btn-neumorphic.mito-mc-util-btn:hover {
              transform: translateY(-1px);
            }
            .mito-mc-light.mito-mc-design-neumorphic:not(.mito-mc-layout-poster) .mito-btn-neumorphic.mito-mc-cta-btn:active,
            .mito-mc-light.mito-mc-design-neumorphic:not(.mito-mc-layout-poster) .mito-btn-neumorphic.mito-mc-util-btn:active {
              transform: translateY(0);
              box-shadow:
                inset 2.5px 2.5px 5px var(--mito-mc-shadow-dark, rgba(15, 23, 42, 0.2)),
                inset -2px -2px 4px rgba(255, 255, 255, 0.9) !important;
            }

            /* Dark-mode & Dark Poster-Drawer Neumorphic Buttons */
            .mito-mc-dark.mito-mc-design-neumorphic .mito-btn-neumorphic.mito-mc-cta-btn,
            .mito-mc-dark.mito-mc-design-neumorphic .mito-btn-neumorphic.mito-mc-util-btn,
            .mito-mc-light.mito-mc-design-neumorphic.mito-mc-layout-poster .mito-btn-neumorphic.mito-mc-cta-btn,
            .mito-mc-light.mito-mc-design-neumorphic.mito-mc-layout-poster .mito-btn-neumorphic.mito-mc-util-btn {
              background-color: #1b202c !important;
              border: 1px solid rgba(255, 255, 255, 0.08) !important;
              box-shadow:
                4px 4px 9px rgba(0, 0, 0, 0.55),
                -2px -2px 6px rgba(255, 255, 255, 0.06) !important;
            }
            .mito-mc-dark.mito-mc-design-neumorphic .mito-btn-neumorphic.mito-mc-cta-btn:active,
            .mito-mc-dark.mito-mc-design-neumorphic .mito-btn-neumorphic.mito-mc-util-btn:active,
            .mito-mc-light.mito-mc-design-neumorphic.mito-mc-layout-poster .mito-btn-neumorphic.mito-mc-cta-btn:active,
            .mito-mc-light.mito-mc-design-neumorphic.mito-mc-layout-poster .mito-btn-neumorphic.mito-mc-util-btn:active {
              box-shadow:
                inset 3px 3px 7px rgba(0, 0, 0, 0.65),
                inset -2px -2px 5px rgba(255, 255, 255, 0.05) !important;
            }

            /* Bottom Media Server Progress Track */
            .mito-mc-progress-track {
              position: absolute;
              left: 0;
              right: 0;
              bottom: 0;
              height: 4px;
              background: rgba(128, 128, 128, 0.25);
              z-index: 5;
              overflow: hidden;
            }
            .mito-mc-progress-fill {
              height: 100%;
              background: var(--mito-mc-accent);
              border-radius: 0 999px 999px 0;
              transition: width 0.3s ease;
            }

            /* --------------------------------------------- */
            /* RESPONSIVE BREAKPOINTS                        */
            /* --------------------------------------------- */
            @media (max-width: 768px) {
              .mito-mc-layout-cinematic:not(.mito-mc-shape-circle):not(.mito-mc-shape-square) .mito-mc-media-layer {
                width: 100%;
                height: 58%;
                bottom: auto;
                mask-image: linear-gradient(
                  180deg,
                  #000000 0%,
                  rgba(0, 0, 0, 0.65) 55%,
                  transparent 97%,
                  transparent 100%
                );
                -webkit-mask-image: linear-gradient(
                  180deg,
                  #000000 0%,
                  rgba(0, 0, 0, 0.65) 55%,
                  transparent 97%,
                  transparent 100%
                );
              }
              .mito-mc-layout-cinematic:not(.mito-mc-shape-circle):not(.mito-mc-shape-square) .mito-mc-stage {
                padding: 7.5rem 1.25rem 1.25rem 1.25rem;
              }
              .mito-mc-layout-cinematic:not(.mito-mc-shape-circle):not(.mito-mc-shape-square) .mito-mc-header,
              .mito-mc-layout-cinematic:not(.mito-mc-shape-circle):not(.mito-mc-shape-square) .mito-mc-content,
              .mito-mc-layout-banner:not(.mito-mc-shape-circle):not(.mito-mc-shape-square) .mito-mc-content {
                max-width: 100%;
              }
              /* Reveal poster drawer on touch viewports */
              .mito-mc-layout-poster .mito-mc-drawer {
                grid-template-rows: 1fr;
                opacity: 1;
              }
            }

            @media (max-width: 480px) {
              .mito-mc-layout-compact:not(.mito-mc-shape-pill) .mito-mc-stage {
                flex-direction: column;
                align-items: flex-start;
              }
              .mito-mc-stage {
                padding: 1.2rem;
              }
            }
          `,
            }}
          />

          {primaryBackdropImg && (
            <div className="mito-mc-media-layer" aria-hidden="true">
              <img src={primaryBackdropImg} alt="" className="mito-mc-backdrop-img" loading="lazy" />
              {mergedMedia.trailerUrl && (
                <video
                  ref={videoRef}
                  src={mergedMedia.trailerUrl}
                  muted
                  loop
                  playsInline
                  preload="none"
                  className={`mito-mc-trailer-video ${isHovered ? "is-playing" : ""}`}
                />
              )}
              <div className="mito-mc-scrim" />
            </div>
          )}

          {trueGlass && <div className="mito-mc-noise" aria-hidden="true" />}

          <div className="mito-mc-stage">
            {children ? (
              children
            ) : effectiveLayout === "poster" && shape !== "circle" ? (
              <>
                {headerNode !== undefined ? headerNode : <MediaCardHeader showThumbnail={false} />}
                <div className="mito-mc-drawer">
                  <div className="mito-mc-drawer-inner">
                    {contentNode !== undefined ? contentNode : <MediaCardContent />}
                    {footerNode !== undefined ? (
                      footerNode
                    ) : (
                      <MediaCardFooter extraActions={extraActions} />
                    )}
                  </div>
                </div>
              </>
            ) : (
              <>
                {headerNode !== undefined ? headerNode : <MediaCardHeader />}
                {effectiveLayout !== "compact" &&
                  (contentNode !== undefined ? contentNode : <MediaCardContent />)}
                {footerNode !== undefined ? (
                  footerNode
                ) : (
                  <MediaCardFooter extraActions={extraActions} />
                )}
              </>
            )}
          </div>

          <MediaCardProgress />
        </Comp>
      </MediaCardContext.Provider>
    );
  }
);
MediaCardBase.displayName = "MediaCard";

/**
- @component MediaCardRoot
- @description Explicit compound-component root alias for `MediaCard` when authoring custom composite trees.
 */
export const MediaCardRoot = MediaCardBase;

/**
- @component MediaCard
- @description Enterprise-grade responsive Movie, Series, & Home Media Server Card synthesizing cinematic backdrops,
- sliding theatrical poster drawers, cast strips, playback resume telemetry, and multi-variant 3D / `trueGlass` surfaces.
 */
export const MediaCard = Object.assign(MediaCardBase, {
  Root: MediaCardRoot,
  Header: MediaCardHeader,
  Content: MediaCardContent,
  Footer: MediaCardFooter,
  Badges: MediaCardBadges,
  Cast: MediaCardCast,
  Actions: MediaCardActions,
  Progress: MediaCardProgress,
});

export default MediaCard;