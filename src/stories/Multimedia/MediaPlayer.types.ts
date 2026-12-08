import type React from "react";
import type { ReactNode } from "react";
import type { MediaChapter } from "./MediaControls";

/**
 * @type MediaPlayerDesignVariant
 * @description Enterprise architectural design variants governing surface depth, bevels, and borders.
 */
export type MediaPlayerDesignVariant = "material" | "outline" | "neumorphic" | "skeuomorphic";

/**
 * @type MediaPlayerMode
 * @description Operational presentation mode of `MediaPlayer`.
 * - `'video'`: Widescreen cinema viewport with subtitles, fullscreen, and translucent overlay controls.
 * - `'audio'`: Apple/YouTube Music inspired stage with album cover art and dynamic Color Checker ambient lighting.
 * - `'stream'`: Live broadcast / HLS stream viewport with `LIVE` telemetry and stream codec badges.
 * - `'playlist'`: Integrated multi-track audio/video theater paired with an interactive queue drawer.
 */
export type MediaPlayerMode = "audio" | "video" | "stream" | "playlist";

/**
 * @type MediaControlsVisibilityMode
 * @description Governs how the transport control dock behaves relative to focus, hover, and playback activity.
 * - `'static'`: Transport controls remain permanently visible without sliding away.
 * - `'hover-slide'`: Translucent controls smoothly slide up on hover, focus, or pause, and slide down when idle during playback.
 * - `'auto-hide'`: Controls fade and slide down after `controlsHideDelayMs` of pointer inactivity, even while hovered.
 */
export type MediaControlsVisibilityMode = "static" | "hover-slide" | "auto-hide";

/**
 * @type MediaSourcePlatform
 * @description Detected playback engine or third-party web streaming platform for a given media URL.
 */
export type MediaSourcePlatform =
  | "native-video"
  | "native-audio"
  | "hls"
  | "dash"
  | "youtube"
  | "vimeo"
  | "spotify"
  | "soundcloud";

/**
 * @interface MediaSubtitleTrack
 * @description WebVTT (`.vtt`) or caption track descriptor attached to native video streams.
 */
export interface MediaSubtitleTrack {
  /** Unique identifier for the subtitle/caption track. */
  id: string;
  /** URL pointing to the `.vtt` or subtitle resource. */
  src: string;
  /** BCP-47 language tag (e.g., `'en'`, `'es'`, `'fr'`, `'ja'`). */
  srclang: string;
  /** Human-readable language label displayed in the CC menu (e.g., `'English (CC)'`). */
  label: string;
  /** Marks this track as active by default when the media loads. @default false */
  default?: boolean;
}

/**
 * @interface MediaCastCredit
 * @description Performer, director, producer, or featured artist credit displayed in the Vanguard Info Modal.
 */
export interface MediaCastCredit {
  /** Full name of the artist, actor, or crew member. */
  name: string;
  /** Role, instrument, or character name (e.g., `'Director'`, `'Lead Vocals'`, `'ellen Ripley'`). */
  role?: string;
  /** Optional headshot or avatar image URL. */
  avatarUrl?: string;
}

/**
 * @interface MediaStreamSpecs
 * @description Technical audio/video encoding metadata surfaced in headers and the Vanguard Info Modal.
 */
export interface MediaStreamSpecs {
  /** Container or codec label (e.g., `'HEVC 4K'`, `'FLAC 24-bit/96kHz'`, `'AV1'`, `'Opus'`). */
  codec?: string;
  /** Video resolution or audio sample-rate label (e.g., `'2160p UHD'`, `'1080p'`, `'96 kHz'`). */
  resolution?: string;
  /** Dynamic range or spatial audio badge (e.g., `'Dolby Vision'`, `'HDR10+'`, `'Dolby Atmos'`). */
  spatialOrHdr?: string;
  /** Bitrate or server delivery mode (e.g., `'Direct Play • 48 Mbps'`, `'320 kbps'`). */
  bitrateOrMode?: string;
}

/**
 * @interface MediaTrackItem
 * @description JSON-serializable schema representing a single audio track, video title, or live stream in `mediaPlaylist`.
 */
export interface MediaTrackItem {
  /** Unique track or media asset identifier. */
  id: string;
  /** Direct media URL (`.mp4`, `.webm`, `.m3u8`, `.mp3`, `.flac`, `.wav`, `.ogg`) or web URL (YouTube, Spotify, SoundCloud, Vimeo). */
  src: string;
  /** Explicit MIME type hint (e.g., `'video/mp4'`, `'audio/flac'`, `'application/vnd.apple.mpegurl'`). Auto-inferred when omitted. */
  mimeType?: string;
  /** Modality hint for mixed audio/video playlists (`'audio'`, `'video'`, or `'stream'`). */
  mediaType?: "audio" | "video" | "stream";
  /** Primary display title (song title, episode title, or movie title). */
  title: string;
  /** Explicit song title alias used for music library payloads. */
  songTitle?: string;
  /** Primary recording artist, band, composer, or creator name. */
  artist?: string;
  /** Album title for music or audiobook items. */
  album?: string;
  /** Feature film title when representing cinema content. */
  movieName?: string;
  /** Series or podcast show name when representing episodic content. */
  showName?: string;
  /** Season and episode code (e.g., `'S02 • E07'`). */
  seasonEpisode?: string;
  /** Human-readable total duration string (e.g., `'04:18'` or `'1:54:20'`) parsed automatically if `durationSeconds` is omitted. */
  totalTime?: string;
  /** Numeric total duration in seconds (e.g., `258`). */
  durationSeconds?: number;
  /** Square album cover or vertical movie poster URL (sampled by the dynamic Color Checker). */
  coverArt?: string;
  /** Widescreen landscape fanart or video poster frame URL. */
  backdropUrl?: string;
  /** Release year (e.g., `2026`). */
  year?: string | number;
  /** Official maturity or parental advisory badge (e.g., `'PG-13'`, `'TV-MA'`, `'EXPLICIT'`). */
  contentRating?: string;
  /** Critic or listener score (e.g., `4.8` or `9.1`). */
  rating?: number;
  /** Plot synopsis, episode summary, or song liner notes / lyrics displayed in the Info Modal. */
  synopsis?: string;
  /** Genre tags (e.g., `['Synthwave', 'Electronic']` or `['Sci-Fi', 'Thriller']`). */
  genres?: string[];
  /** Cast, crew, or featured artist credits displayed in the Info Modal. */
  cast?: MediaCastCredit[];
  /** WebVTT subtitle / caption tracks for native video playback. */
  subtitles?: MediaSubtitleTrack[];
  /** Timeline chapter markers forwarded to `MediaControls`. */
  chapters?: MediaChapter[];
  /** Technical codec, resolution, HDR, andserver stream specifications. */
  streamSpecs?: MediaStreamSpecs;
  /** Marks the item as a continuous live broadcast. @default false */
  isLive?: boolean;
}

/**
 * @interface MediaPlaylistSchema
 * @description Component-compliant JSON playlist schema accepted by the `mediaPlaylist` prop.
 */
export interface MediaPlaylistSchema {
  /** Optional unique identifier for the playlist or queue collection. */
  id?: string;
  /** Optional display title of the playlist, album, or series queue. */
  title?: string;
  /** Optional curator name or playlist description. */
  description?: string;
  /** Optional default cover image URL for the playlist header. */
  coverArt?: string;
  /** Index of the initial track to load on mount (`0`-based). @default 0 */
  initialTrackIndex?: number;
  /** Ordered array of `MediaTrackItem` media objects comprising the playlist. */
  items: MediaTrackItem[];
}

/**
 * @interface MediaPlayerStateSnapshot
 * @description Downstream telemetry snapshot emitted to callbacks and `getPlayerState()`.
 */
export interface MediaPlayerStateSnapshot {
  /** Currently active `MediaTrackItem`. */
  activeTrack: MediaTrackItem;
  /** Zero-based index of the active track within the resolved playlist. */
  activeTrackIndex: number;
  /** Indicates whether media is actively playing. */
  isPlaying: boolean;
  /** Current playback position in seconds. */
  currentTime: number;
  /** Total duration of the active item in seconds. */
  duration: number;
  /** Current audio volume (`0` to `1`). */
  volume: number;
  /** Indicates whether audio is muted. */
  muted: boolean;
  /** Active playback speed multiplier. */
  playbackRate: number;
  /** Indicates whether the player is currently in Fullscreen mode. */
  isFullscreen: boolean;
  /** Active subtitle track ID, or `null` if captions are off. */
  activeSubtitleId: string | null;
  /** Dynamically extracted CSS `rgb(...)` ambient color from the active cover art. */
  ambientColor: string;
}

/**
 * @interface MediaPlayerHandle
 * @description Imperative ref API exposed by `MediaPlayer` for external controllers, hotkeys, and home media server automation.
 */
export interface MediaPlayerHandle {
  /** Starts playback of the active track or video. */
  play: () => void;
  /** Pauses playback of the active track or video. */
  pause: () => void;
  /** Toggles between play and pause states. */
  togglePlay: () => void;
  /** Stops playback and resets position to `0:00`. */
  stop: () => void;
  /** Seeks to an exact position in seconds. */
  seek: (seconds: number) => void;
  /** Advances to the next item in the playlist (wraps if `loopPlaylist` is true). */
  nextTrack: () => void;
  /** Returns to the previous item in the playlist (or restarts current track if >3s elapsed). */
  previousTrack: () => void;
  /** Jumps directly to a specific zero-based playlist index. */
  selectTrack: (index: number, autoPlay?: boolean) => void;
  /** Enters or exits Fullscreen mode on the player container. */
  toggleFullscreen: () => Promise<void>;
  /** Enters or exits Picture-in-Picture mode when playing native video. */
  togglePictureInPicture: () => Promise<void>;
  /** Opens the Vanguard Fullscreen Metadata Modal. */
  openInfoModal: () => void;
  /** Closes the Vanguard Fullscreen Metadata Modal. */
  closeInfoModal: () => void;
  /** Activates a subtitle track by `id`, or disables captions when `null` is passed. */
  setSubtitleTrack: (trackId: string | null) => void;
  /** Returns the currently loaded `MediaTrackItem`. */
  getActiveTrack: () => MediaTrackItem;
  /** Returns a complete synchronous `MediaPlayerStateSnapshot`. */
  getPlayerState: () => MediaPlayerStateSnapshot;
  /** Returns the underlying `<video>` or `<audio>` DOM element (if using native playback). */
  getMediaElement: () => HTMLMediaElement | null;
}

/**
 * @interface MediaPlayerInfoModalProps
 * @description Props configuring the Vanguard Fullscreen Multimedia Metadata Modal.
 */
export interface MediaPlayerInfoModalProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Controls whether the fullscreen metadata modal is open. */
  isOpen: boolean;
  /** Callback fired when the user dismisses the modal via close button, backdrop, or `Escape`. */
  onClose: () => void;
  /** Active `MediaTrackItem` whose rich metadata, cast, specs, and chapters are displayed. */
  track: MediaTrackItem;
  /** Dynamically extracted dominant color (`rgb(...)` or hex) from the active cover art for the ambient Vanguard hero glow. */
  ambientColor?: string;
  /** Forces dark mode styling inside the portaled modal. @default true */
  darkMode?: boolean;
  /** Custom primary CSS font-family string inherited from `MediaPlayer`. */
  fontFamily?: string;
  /** Optional callback fired when a user clicks a chapter pill inside the modal to jump directly to that timestamp. */
  onSelectChapter?: (startTimeSeconds: number) => void;
  /** Optional callback fired when the primary Play/Resume button inside the modal hero is clicked. */
  onPlayAction?: () => void;
  /** Indicates whether the active track is currently playing. @default false */
  isPlaying?: boolean;
  /** Optional custom portal mount target (pass `false` to render inline without portaling). */
  portalContainer?: Element | DocumentFragment | null | false;
}

/**
 * @interface MediaPlayerSubComponentProps
 * @description Shared extensible container props for composite `MediaPlayer` subcomponents.
 */
export interface MediaPlayerSubComponentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Delegates rendering to the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
 * @interface MediaPlayerProps
 * @description Master prop contract for `MediaPlayer` (and `MediaPlayer.Root`).
 * Every prop is strictly typed and documented with rich JSDoc context for downstream MCP context-injection.
 */
export interface MediaPlayerProps
  extends Omit<
    React.HTMLAttributes<HTMLDivElement>,
    | "title"
    | "onPlay"
    | "onPause"
    | "onEnded"
    | "onVolumeChange"
    | "onRateChange"
    | "onTimeUpdate"
    | "onError"
  > {
  // --- MODE & PLAYLIST / SINGLE-SOURCE MEDIA ---
  /** Player presentation mode (`'video'`, `'audio'`, `'stream'`, or `'playlist'`). @default 'video' */
  mode?: MediaPlayerMode;
  /** Component-compliant JSON playlist object (`MediaPlaylistSchema`) or array of `MediaTrackItem` objects. */
  mediaPlaylist?: MediaPlaylistSchema | MediaTrackItem[];
  /** Controlled active track index (`0`-based) when managing playlist state externally. */
  activeTrackIndex?: number;
  /** Initial active track index (`0`-based) when operating in uncontrolled mode. @default 0 */
  defaultTrackIndex?: number;
  /** Direct media source URL (audio file, video file, `.m3u8` HLS stream, YouTube, Spotify, SoundCloud, or Vimeo URL) when playing a single item without `mediaPlaylist`. */
  src?: string;
  /** Explicit MIME type hint for `src` (e.g., `'video/mp4'`, `'audio/flac'`, `'application/vnd.apple.mpegurl'`). */
  mimeType?: string;

  // --- SINGLE-ITEM RICH AUDIO / VIDEO METADATA OVERRIDES ---
  /** Primary media title (movie title, episode name, or track title). Overrides `activeTrack.title` when provided. */
  title?: string;
  /** Explicit song title override for audio/music playback. */
  songTitle?: string;
  /** Recording artist, composer, or creator name. */
  artist?: string;
  /** Album title for audio mode and Media Session lockscreen metadata. */
  album?: string;
  /** Movie title badge/name for cinema mode and the Vanguard Info Modal. */
  movieName?: string;
  /** Series or podcast show name for episodic playback. */
  showName?: string;
  /** Season and episode identifier (e.g., `'S01 • E08'`). */
  seasonEpisode?: string;
  /** Album cover art or poster image URL (powers the Audio Mode stage, lockscreen artwork, and Color Checker). */
  coverArt?: string;
  /** Landscape video poster / backdrop image URL displayed prior to video playback and in the Info Modal. */
  backdropUrl?: string;
  /** Release year displayed in metadata headers and the Info Modal. */
  year?: string | number;
  /** Maturity rating certification (e.g., `'PG-13'`, `'R'`, `'EXPLICIT'`). */
  contentRating?: string;
  /** Numeric audience or critic rating (e.g., `4.8`). */
  rating?: number;
  /** Synopsis, liner notes, or lyrics surfaced inside the Vanguard Info Modal. */
  synopsis?: string;
  /** Genre strings displayed inside the Vanguard Info Modal. */
  genres?: string[];
  /** Cast, crew, or band credits displayed inside the Vanguard Info Modal. */
  cast?: MediaCastCredit[];
  /** Total duration string (`'MM:SS'` or `'HH:MM:SS'`) for single-item initialization before metadata loads. */
  totalTime?: string;
  /** Total duration in seconds for single-item initialization before metadata loads. */
  durationSeconds?: number;
  /** Array of WebVTT (`.vtt`) subtitle tracks attached to the video viewport. */
  subtitles?: MediaSubtitleTrack[];
  /** Array of timeline `MediaChapter` markers rendered on the scrub bar and inside the Info Modal. */
  chapters?: MediaChapter[];
  /** Technical codec, resolution, and server delivery badges (e.g., `{ codec: 'FLAC', resolution: '24-bit/96kHz' }`). */
  streamSpecs?: MediaStreamSpecs;
  /** Optional brand, channel, or studio logo rendered directly to the left of the media title. */
  logo?: ReactNode;
  /** Dynamically extracts the dominant color from `coverArt` / `backdropUrl` to adapt ambient lighting in Audio Mode, Video Glow, and the Info Modal. @default true */
  enableChromaChecker?: boolean;
  /** Explicit CSS `border-radius` override applied to the outer `MediaPlayer` container (e.g., `'0px'`, `'24px'`, `16`). @default '0px' */
  borderRadius?: string | number;

  // --- CONTROLS UX, SUBTITLES, AMBIENT COLOR CHECKER & FULLSCREEN ---
  /** Controls whether the transport bar stays `'static'` or slides up/down (`'hover-slide'` | `'auto-hide'`). Defaults to `'static'` in `'audio'` mode and `'hover-slide'` in `'video'`/`'stream'` modes. */
  controlsBehavior?: MediaControlsVisibilityMode;
  /** Inactivity timeout in milliseconds before controls slide down in `'hover-slide'` or `'auto-hide'` mode during playback. @default 2800 */
  controlsHideDelayMs?: number;
  /** Renders the `MediaControls` bar with a video-compatible translucent glass surface. @default true */
  transparentControls?: boolean;
  /** Displays the `(i)` Information button that opens the fullscreen Vanguard Metadata Modal. @default true */
  showInfoButton?: boolean;
  /** Displays the Fullscreen toggle button in the player toolbar/controls. @default true */
  showFullscreenButton?: boolean;
  /** Displays the Picture-in-Picture button when playing native HTML5 video. @default true */
  showPiPButton?: boolean;
  /** Displays the playlist queue toggle/drawer when multiple tracks exist or `mode === 'playlist'`. @default true */
  showPlaylistDrawer?: boolean;
  /** Dynamically extracts the dominant color from `coverArt` / `backdropUrl` to adapt ambient lighting in Audio Mode, Video Glow, and the Info Modal. @default true */
  enableColorChecker?: boolean;
  /** Synchronizes metadata, artwork, position state, and hardware media keys with the browser's `navigator.mediaSession` API. @default true */
  enableMediaSession?: boolean;
  /** Automatically starts playback when mounted or when switching playlist tracks. @default false */
  autoPlay?: boolean;
  /** Automatically advances to the next track in `mediaPlaylist` when a track finishes. @default true */
  autoAdvancePlaylist?: boolean;
  /** Loops back to track `0` after the final track in `mediaPlaylist` completes (or loops single track). @default false */
  loop?: boolean;
  /** Enables randomized next-track selection across `mediaPlaylist`. @default false */
  shuffle?: boolean;
  /** Initial audio volume (`0` to `1`). @default 1 */
  defaultVolume?: number;
  /** Starts audio/video muted. @default false */
  defaultMuted?: boolean;
  /** Seek step in seconds for Rewind and Forward buttons. @default 10 */
  seekStepSeconds?: number;

  // --- DIMENSIONS & COMPOSITE SLOT OVERRIDES ---
  /** Explicit CSS width of the `MediaPlayer` root container (e.g., `'100%'`, `'920px'`, `860`). @default '100%' */
  width?: string | number;
  /** Explicit CSS height of the `MediaPlayer` root container (e.g., `'520px'`, `'auto'`, `480`). */
  height?: string | number;
  /** Custom ReactNode overriding the default top header bar in turnkey mode. */
  headerNode?: ReactNode;
  /** Custom ReactNode overriding the default `MediaControls` dock in turnkey mode. */
  controlsNode?: ReactNode;
  /** Custom ReactNode overriding the default playlist sidebar/drawer in turnkey mode. */
  playlistNode?: ReactNode;

  // --- MULTI-VARIANT DESIGN, THEME & TRUEGLASS ---
  /** Enterprise architectural design variant (`'material'`, `'outline'`, `'neumorphic'`, `'skeuomorphic'`). @default 'material' */
  design?: MediaPlayerDesignVariant;
  /** Backwards-compatible alias for `design`. When `design` is provided, `design` takes precedence. */
  variant?: MediaPlayerDesignVariant;
  /** Enables hyper-realistic opaque-translucent Apotheosis frosted glassmorphism across the player and docks. @default false */
  trueGlass?: boolean;
  /** Explicit CSS `box-shadow` override applied to the outer `MediaPlayer` frame. */
  dropShadow?: string;
  /** Custom primary CSS `font-family` string applied across player typography. @default '"Bodoni Moda Variable", "Inter", -apple-system, sans-serif' */
  fontFamily?: string;
  /** Forces dark mode rendering independent of global UI context. @default true */
  darkMode?: boolean;
  /** Dynamic light/dark mode brand accent color mapping overriding global UI context tokens. */
  darkModeColors?: { light: string; dark: string };
  /** Primary brand accent color override in light mode (overrides Color Checker accent when explicitly provided). */
  accentColor?: string;
  /** Primary brand accent color override specifically for dark mode contexts. */
  darkAccentColor?: string;
  /** Explicit player surface background color override for light mode contexts. */
  backgroundColor?: string;
  /** Explicit player surface background color override specifically for dark mode contexts. */
  darkBackgroundColor?: string;
  /** Explicit primary foreground text color override for light mode contexts. */
  textColor?: string;
  /** Explicit primary foreground text color override specifically for dark mode contexts. */
  darkTextColor?: string;
  /** Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic shadow spread and offset. @default 10 */
  elevation?: number;
  /** Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity. @default 1 */
  neuIntensity?: number;
  /** Global lighting angle dictating X/Y shadow trajectories for Neumorphic and Skeuomorphic surfaces. @default 'top-left' */
  lightSource?: "top-left" | "top-right" | "bottom-left" | "bottom-right";

  // --- LIFECYCLE & DOWNSTREAM EXTENSIBILITY CALLBACKS ---
  /** Fired whenever playback starts. */
  onPlay?: (snapshot: MediaPlayerStateSnapshot) => void;
  /** Fired whenever playback pauses. */
  onPause?: (snapshot: MediaPlayerStateSnapshot) => void;
  /** Fired when a track or video finishes playing. */
  onEnded?: (snapshot: MediaPlayerStateSnapshot) => void;
  /** Fired whenever the active playlist track changes. */
  onTrackChange?: (track: MediaTrackItem, index: number) => void;
  /** Fired as playback time updates. */
  onTimeUpdate?: (currentTimeSeconds: number, snapshot: MediaPlayerStateSnapshot) => void;
  /** Fired when audio volume or mute state changes. */
  onVolumeChange?: (volume: number, muted: boolean) => void;
  /** Fired when playback rate changes. */
  onRateChange?: (playbackRate: number) => void;
  /** Fired when Fullscreen state enters or exits. */
  onFullscreenChange?: (isFullscreen: boolean) => void;
  /** Fired when the dynamic Color Checker resolves a new dominant ambient color from the active cover art. */
  onAmbientColorChange?: (rgbColor: string, track: MediaTrackItem) => void;
  /** Optional low-level hook invoked when an `.m3u8` (HLS) or `.mpd` (DASH) stream loads on `<video>`, enabling consumers to attach `hls.js` or `dashjs` instances cleanly. */
  onAttachStreamEngine?: (
    mediaElement: HTMLMediaElement,
    src: string,
    platform: MediaSourcePlatform
  ) => void | (() => void);
  /** Fired if the underlying `<video>` or `<audio>` element encounters a network or decode error. */
  onError?: (errorMessage: string, track: MediaTrackItem) => void;
  /** Delegates root wrapper rendering to its immediate child via Radix Slot. @default false */
  asChild?: boolean;
}