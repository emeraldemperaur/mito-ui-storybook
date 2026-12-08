import { useState, useEffect } from "react";
import { parseMediaTime } from "./MediaControls";
import type {
  MediaPlaylistSchema,
  MediaSourcePlatform,
  MediaTrackItem,
} from "./MediaPlayer.types";

export interface ResolvedSourceInfo {
  platform: MediaSourcePlatform;
  isEmbed: boolean;
  embedUrl?: string;
  inferredMimeType?: string;
}

/**
 * @function detectMediaSourceInfo
 * @description Detects popular audio/video file codecs (`.mp4`, `.webm`, `.ogg`, `.m3u8`, `.mpd`, `.mp3`, `.flac`, `.wav`, `.aac`, `.m4a`)
 * as well as third-party web streaming URLs (**YouTube, Vimeo, Spotify, SoundCloud**) and builds clean embed URLs.
 */
export const detectMediaSourceInfo = (
  rawUrl: string,
  options: { autoPlay?: boolean; darkMode?: boolean; explicitMime?: string } = {}
): ResolvedSourceInfo => {
  const url = (rawUrl || "").trim();
  const lower = url.toLowerCase();

  // 1. YouTube (watch, shorts, youtu.be, embed)
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch) {
    const id = ytMatch[1];
    return {
      platform: "youtube",
      isEmbed: true,
      embedUrl: `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1&playsinline=1&autoplay=${
        options.autoPlay ? 1 : 0
      }`,
    };
  }

  // 2. Vimeo
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch) {
    return {
      platform: "vimeo",
      isEmbed: true,
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=${
        options.autoPlay ? 1 : 0
      }`,
    };
  }

  // 3. Spotify (track, album, playlist, episode, show)
  const spotifyMatch = url.match(
    /open\.spotify\.com\/(track|album|playlist|episode|show)\/([a-zA-Z0-9]+)/
  );
  if (spotifyMatch) {
    const [, kind, id] = spotifyMatch;
    return {
      platform: "spotify",
      isEmbed: true,
      embedUrl: `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=${
        options.darkMode ? "0" : "1"
      }`,
    };
  }

  // 4. SoundCloud
  if (lower.includes("soundcloud.com/")) {
    return {
      platform: "soundcloud",
      isEmbed: true,
      embedUrl: `https://w.soundcloud.com/player/?url=${encodeURIComponent(
        url
      )}&auto_play=${Boolean(options.autoPlay)}&hide_related=true&show_comments=false&visual=true`,
    };
  }

  // 5. Adaptive Streaming Protocols (HLS / MPEG-DASH)
  if (
    lower.includes(".m3u8") ||
    options.explicitMime === "application/vnd.apple.mpegurl" ||
    options.explicitMime === "application/x-mpegurl"
  ) {
    return {
      platform: "hls",
      isEmbed: false,
      inferredMimeType: options.explicitMime || "application/vnd.apple.mpegurl",
    };
  }
  if (lower.includes(".mpd") || options.explicitMime === "application/dash+xml") {
    return {
      platform: "dash",
      isEmbed: false,
      inferredMimeType: "application/dash+xml",
    };
  }

  // 6. Popular Native Audio Formats
  if (/\.(mp3)(\?|$)/.test(lower)) {
    return { platform: "native-audio", isEmbed: false, inferredMimeType: "audio/mpeg" };
  }
  if (/\.(flac)(\?|$)/.test(lower)) {
    return { platform: "native-audio", isEmbed: false, inferredMimeType: "audio/flac" };
  }
  if (/\.(wav)(\?|$)/.test(lower)) {
    return { platform: "native-audio", isEmbed: false, inferredMimeType: "audio/wav" };
  }
  if (/\.(m4a|aac)(\?|$)/.test(lower)) {
    return { platform: "native-audio", isEmbed: false, inferredMimeType: "audio/mp4" };
  }
  if (/\.(oga|opus)(\?|$)/.test(lower)) {
    return { platform: "native-audio", isEmbed: false, inferredMimeType: "audio/ogg" };
  }

  // 7. Popular Native Video Formats
  if (/\.(webm)(\?|$)/.test(lower)) {
    return { platform: "native-video", isEmbed: false, inferredMimeType: "video/webm" };
  }
  if (/\.(ogv|ogg)(\?|$)/.test(lower)) {
    return {
      platform: "native-video",
      isEmbed: false,
      inferredMimeType: options.explicitMime || "video/ogg",
    };
  }
  if (/\.(mov)(\?|$)/.test(lower)) {
    return { platform: "native-video", isEmbed: false, inferredMimeType: "video/quicktime" };
  }

  return {
    platform: options.explicitMime?.startsWith("audio/") ? "native-audio" : "native-video",
    isEmbed: false,
    inferredMimeType: options.explicitMime || "video/mp4",
  };
};

/**
 * @function createMediaPlaylist
 * @description Convenience factory validating and normalizing a `MediaPlaylistSchema` or `MediaTrackItem[]` payload,
 * automatically computing `durationSeconds` from `totalTime` strings (`"MM:SS"`) when needed.
 */
export const createMediaPlaylist = (
  input?: MediaPlaylistSchema | MediaTrackItem[],
  fallbackSingleTrack?: MediaTrackItem
): MediaPlaylistSchema => {
  const rawItems = Array.isArray(input)
    ? input
    : input?.items && input.items.length > 0
      ? input.items
      : fallbackSingleTrack
        ? [fallbackSingleTrack]
        : [];

  const normalizedItems = rawItems.map((item, idx) => ({
    ...item,
    id: item.id || `mito-track-${idx + 1}`,
    title: item.songTitle || item.title || item.movieName || `Track ${idx + 1}`,
    durationSeconds:
      item.durationSeconds !== undefined
        ? item.durationSeconds
        : item.totalTime
          ? parseMediaTime(item.totalTime)
          : undefined,
  }));

  if (Array.isArray(input)) {
    return { items: normalizedItems };
  }
  return {
    id: input?.id,
    title: input?.title,
    description: input?.description,
    coverArt: input?.coverArt,
    initialTrackIndex: input?.initialTrackIndex ?? 0,
    items: normalizedItems,
  };
};

// Deterministic rich hue fallback if an external CDN image lacks CORS headers for pixel sampling
const hashFallbackColor = (seed: string, fallback: string): string => {
  if (!seed) return fallback;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, 68%, 46%)`;
};

/**
 * @function useDominantColor
 * @description Dynamic "Color Checker" hook that samples the vibrant dominant accent color from `imageUrl`
 * via an offscreen 24x24 HTML5 Canvas (weighting saturation so dark borders don't dull the glow).
 */
export const useDominantColor = (
  imageUrl: string | undefined,
  enabled: boolean,
  fallbackColor: string
): string => {
  const [color, setColor] = useState<string>(fallbackColor);

  useEffect(() => {
    if (!enabled || !imageUrl || typeof window === "undefined") {
      setColor(fallbackColor);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "Anonymous";

    img.onload = () => {
      if (cancelled) return;
      try {
        const canvas = document.createElement("canvas");
        const size = 24;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let weightSum = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 128) continue;

          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const chroma = max - min;
          const luma = (r * 299 + g * 587 + b * 114) / 1000;

          // Favor saturated mid-tone pixels (Apple Music / Spotify cover art weighting)
          const lumaPenalty = luma < 24 || luma > 238 ? 0.15 : 1;
          const weight = (1 + (chroma / 255) * 4) * lumaPenalty;

          rSum += r * weight;
          gSum += g * weight;
          bSum += b * weight;
          weightSum += weight;
        }

        if (weightSum > 0) {
          setColor(
            `rgb(${Math.round(rSum / weightSum)}, ${Math.round(
              gSum / weightSum
            )}, ${Math.round(bSum / weightSum)})`
          );
        } else {
          setColor(fallbackColor);
        }
      } catch {
        // Tainted cross-origin canvas fallback: derive a smooth deterministic tint from image URL
        setColor(hashFallbackColor(imageUrl, fallbackColor));
      }
    };

    img.onerror = () => {
      if (!cancelled) setColor(fallbackColor);
    };

    img.src = imageUrl;
    return () => {
      cancelled = true;
    };
  }, [imageUrl, enabled, fallbackColor]);

  return color;
};

/**
 * @function useMediaSessionSync
 * @description Synchronizes active track metadata, cover artwork, playback position, and OS hardware media keys
 * with the browser's `navigator.mediaSession` API.
 */
export const useMediaSessionSync = (params: {
  enabled: boolean;
  track: MediaTrackItem;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSeekBackward: () => void;
  onSeekForward: () => void;
  onSeekTo: (time: number) => void;
}): void => {
  const {
    enabled,
    track,
    isPlaying,
    currentTime,
    duration,
    playbackRate,
    onPlay,
    onPause,
    onStop,
    onPrevious,
    onNext,
    onSeekBackward,
    onSeekForward,
    onSeekTo,
  } = params;

  useEffect(() => {
    if (
      !enabled ||
      typeof navigator === "undefined" ||
      !("mediaSession" in navigator) ||
      typeof MediaMetadata === "undefined"
    ) {
      return;
    }

    const artworkUrl = track.coverArt || track.backdropUrl;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.songTitle || track.title,
      artist: track.artist || track.showName || track.movieName || "",
      album: track.album || track.seasonEpisode || "",
      artwork: artworkUrl
        ? [
            { src: artworkUrl, sizes: "256x256" },
            { src: artworkUrl, sizes: "512x512" },
          ]
        : [],
    });
  }, [
    enabled,
    track.songTitle,
    track.title,
    track.artist,
    track.showName,
    track.movieName,
    track.album,
    track.seasonEpisode,
    track.coverArt,
    track.backdropUrl,
  ]);

  useEffect(() => {
    if (!enabled || typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused";
  }, [enabled, isPlaying]);

  useEffect(() => {
    if (!enabled || typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;

    const safeSet = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // Ignore unsupported actions in older user-agents
      }
    };

    safeSet("play", onPlay);
    safeSet("pause", onPause);
    safeSet("stop", onStop);
    safeSet("previoustrack", onPrevious);
    safeSet("nexttrack", onNext);
    safeSet("seekbackward", onSeekBackward);
    safeSet("seekforward", onSeekForward);
    safeSet("seekto", (details) => {
      if (typeof details.seekTime === "number") onSeekTo(details.seekTime);
    });

    return () => {
      safeSet("play", null);
      safeSet("pause", null);
      safeSet("stop", null);
      safeSet("previoustrack", null);
      safeSet("nexttrack", null);
      safeSet("seekbackward", null);
      safeSet("seekforward", null);
      safeSet("seekto", null);
    };
  }, [enabled, onPlay, onPause, onStop, onPrevious, onNext, onSeekBackward, onSeekForward, onSeekTo]);

  useEffect(() => {
    if (
      !enabled ||
      typeof navigator === "undefined" ||
      !("mediaSession" in navigator) ||
      typeof navigator.mediaSession.setPositionState !== "function" ||
      duration <= 0
    ) {
      return;
    }
    try {
      navigator.mediaSession.setPositionState({
        duration: Math.max(0, duration),
        playbackRate: playbackRate || 1,
        position: Math.min(duration, Math.max(0, currentTime)),
      });
    } catch {
      // Ignore transient range mismatches during track switches
    }
  }, [enabled, currentTime, duration, playbackRate]);
};