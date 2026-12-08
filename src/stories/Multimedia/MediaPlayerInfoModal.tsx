"use client";

import { forwardRef, useEffect, type JSX, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { formatMediaTime } from "./MediaControls";
import type { MediaPlayerInfoModalProps } from "./MediaPlayer.types";

const INFO_MODAL_STYLES = `
  .mito-mp-modal-backdrop,
  .mito-mp-modal-backdrop *,
  .mito-mp-modal-backdrop *::before,
  .mito-mp-modal-backdrop *::after {
    box-sizing: border-box;
  }
  .mito-mp-modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 2147483200;
    background: rgba(6, 8, 12, 0.82);
    backdrop-filter: blur(22px);
    -webkit-backdrop-filter: blur(22px);
    padding: clamp(0.75rem, 2.5vw, 2rem);
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: var(--mito-mp-modal-font, "Bodoni Moda Variable", "Inter", -apple-system, sans-serif);
    animation: mitoMpModalFade 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }
  @keyframes mitoMpModalFade {
    from { opacity: 0; transform: scale(0.985); }
    to { opacity: 1; transform: scale(1); }
  }
  .mito-mp-modal-card {
    position: relative;
    width: 100%;
    max-width: 1120px;
    max-height: 92vh;
    border-radius: 26px;
    overflow-y: auto;
    overflow-x: hidden;
    background: #0b0d13;
    color: #f8fafc;
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow:
      0 32px 80px rgba(0, 0, 0, 0.72),
      0 0 90px -20px var(--mito-mp-modal-ambient, #6366f1);
    transition: box-shadow 0.8s ease;
  }
  .mito-mp-modal-light .mito-mp-modal-card {
    background: #f8fafc;
    color: #0f172a;
    border-color: rgba(15, 23, 42, 0.14);
  }
  .mito-mp-modal-hero {
    position: relative;
    padding: clamp(1.75rem, 4vw, 3.25rem);
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: clamp(1.5rem, 3.5vw, 2.75rem);
    align-items: end;
    overflow: hidden;
    isolation: isolate;
  }
  .mito-mp-modal-hero-bg {
    position: absolute;
    inset: 0;
    z-index: -2;
    background-size: cover;
    background-position: center;
    opacity: 0.28;
    filter: blur(26px) saturate(1.4);
    transform: scale(1.12);
  }
  .mito-mp-modal-hero-glow {
    position: absolute;
    inset: 0;
    z-index: -1;
    background:
      radial-gradient(85% 95% at 18% 20%, color-mix(in srgb, var(--mito-mp-modal-ambient, #6366f1) 46%, transparent) 0%, transparent 72%),
      linear-gradient(180deg, rgba(11, 13, 19, 0.15) 0%, #0b0d13 100%);
    transition: background 0.8s ease;
  }
  .mito-mp-modal-light .mito-mp-modal-hero-glow {
    background:
      radial-gradient(85% 95% at 18% 20%, color-mix(in srgb, var(--mito-mp-modal-ambient, #6366f1) 34%, transparent) 0%, transparent 72%),
      linear-gradient(180deg, rgba(248, 250, 252, 0.2) 0%, #f8fafc 100%);
  }
  .mito-mp-modal-close {
    position: absolute;
    top: 1.25rem;
    right: 1.25rem;
    z-index: 5;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.2);
    background: rgba(15, 23, 42, 0.55);
    backdrop-filter: blur(12px);
    color: #ffffff;
    font-size: 1rem;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: transform 0.18s ease, background-color 0.18s ease;
  }
  .mito-mp-modal-close:hover {
    transform: scale(1.06);
    background: var(--mito-mp-modal-ambient, #6366f1);
  }
  .mito-mp-modal-cover {
    width: clamp(140px, 20vw, 220px);
    aspect-ratio: 1 / 1;
    object-fit: cover;
    border-radius: 18px;
    border: 1px solid rgba(255, 255, 255, 0.22);
    box-shadow: 0 22px 48px rgba(0, 0, 0, 0.52);
  }
  .mito-mp-modal-cover.is-poster {
    aspect-ratio: 2 / 3;
    width: clamp(130px, 17vw, 195px);
  }
  .mito-mp-modal-eyebrow {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    opacity: 0.78;
    margin-bottom: 0.35rem;
  }
  .mito-mp-modal-title {
    margin: 0;
    font-size: clamp(1.65rem, 3.6vw, 2.75rem);
    font-weight: 800;
    letter-spacing: -0.02em;
    line-height: 1.12;
  }
  .mito-mp-modal-sub {
    margin: 0.45rem 0 0 0;
    font-size: 1rem;
    opacity: 0.82;
  }
  .mito-mp-modal-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
    margin-top: 1rem;
  }
  .mito-mp-modal-chip {
    padding: 0.24rem 0.62rem;
    border-radius: 999px;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    border: 1px solid rgba(128, 128, 128, 0.28);
    background: rgba(128, 128, 128, 0.14);
  }
  .mito-mp-modal-chip.is-accent {
    background: color-mix(in srgb, var(--mito-mp-modal-ambient, #6366f1) 26%, transparent);
    border-color: color-mix(in srgb, var(--mito-mp-modal-ambient, #6366f1) 60%, transparent);
  }
  .mito-mp-modal-cta {
    margin-top: 1.25rem;
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.72rem 1.5rem;
    border-radius: 999px;
    border: none;
    background: var(--mito-mp-modal-ambient, #6366f1);
    color: #ffffff;
    font-family: inherit;
    font-size: 0.85rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    cursor: pointer;
    box-shadow: 0 10px 26px color-mix(in srgb, var(--mito-mp-modal-ambient, #6366f1) 45%, transparent);
  }
  .mito-mp-modal-body {
    padding: 0 clamp(1.75rem, 4vw, 3.25rem) clamp(1.75rem, 4vw, 2.75rem);
    display: grid;
    grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
    gap: 2rem;
  }
  .mito-mp-modal-section-title {
    margin: 0 0 0.65rem 0;
    font-size: 0.74rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    opacity: 0.65;
  }
  .mito-mp-modal-synopsis {
    margin: 0 0 1.5rem 0;
    font-size: 0.95rem;
    line-height: 1.68;
    opacity: 0.88;
    white-space: pre-line;
  }
  .mito-mp-modal-chapters {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
  }
  .mito-mp-modal-chapter-btn {
    padding: 0.38rem 0.7rem;
    border-radius: 9px;
    border: 1px solid rgba(128, 128, 128, 0.25);
    background: rgba(128, 128, 128, 0.08);
    color: inherit;
    font-family: inherit;
    font-size: 0.78rem;
    cursor: pointer;
    transition: border-color 0.18s ease, background-color 0.18s ease;
  }
  .mito-mp-modal-chapter-btn:hover {
    border-color: var(--mito-mp-modal-ambient, #6366f1);
    background: color-mix(in srgb, var(--mito-mp-modal-ambient, #6366f1) 16%, transparent);
  }
  .mito-mp-modal-cast-grid {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  .mito-mp-modal-cast-row {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    font-size: 0.85rem;
  }
  .mito-mp-modal-cast-avatar {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    object-fit: cover;
    background: rgba(128, 128, 128, 0.22);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.72rem;
    font-weight: 700;
    flex-shrink: 0;
  }
  @media (max-width: 768px) {
    .mito-mp-modal-hero,
    .mito-mp-modal-body {
      grid-template-columns: 1fr;
    }
  }
`;

/**
 * @component MediaPlayerInfoModal
 * @description Fullscreen Vanguard Multimedia Metadata Modal (inspired by Netflix, Plex, and Spotify)
 * powered by the dynamic Color Checker ambient aura from the active cover artwork.
 */
export const MediaPlayerInfoModal = forwardRef<HTMLDivElement, MediaPlayerInfoModalProps>(
  (
    {
      isOpen,
      onClose,
      track,
      ambientColor = "#6366f1",
      darkMode = true,
      fontFamily,
      onSelectChapter,
      onPlayAction,
      isPlaying = false,
      portalContainer,
      className = "",
      style,
      ...props
    },
    ref
  ): JSX.Element | null => {
    useEffect(() => {
      if (!isOpen || typeof document === "undefined") return;
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      const handleKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") onClose();
      };
      window.addEventListener("keydown", handleKey);
      return () => {
        document.body.style.overflow = prevOverflow;
        window.removeEventListener("keydown", handleKey);
      };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const artwork = track.coverArt || track.backdropUrl;
    const bgBanner = track.backdropUrl || track.coverArt;
    const isVideoAsset = track.mediaType === "video" || Boolean(track.movieName || track.showName);
    const eyebrow = [
      track.showName || track.movieName || track.album,
      track.seasonEpisode,
      track.isLive ? "LIVE STREAM" : undefined,
    ]
      .filter(Boolean)
      .join(" • ");

    const subtitleLine = [
      track.artist,
      track.year,
      track.durationSeconds ? formatMediaTime(track.durationSeconds) : track.totalTime,
    ]
      .filter(Boolean)
      .join(" • ");

    const modalVars = {
      "--mito-mp-modal-ambient": ambientColor,
      ...(fontFamily ? { "--mito-mp-modal-font": fontFamily } : {}),
      ...style,
    } as CSSProperties;

    const modalElement = (
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={`${track.songTitle || track.title} multimedia details`}
        className={`mito-mp-modal-backdrop ${
          darkMode ? "mito-mp-modal-dark" : "mito-mp-modal-light"
        } ${className}`.trim()}
        style={modalVars}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        {...props}
      >
        <style dangerouslySetInnerHTML={{ __html: INFO_MODAL_STYLES }} />
        <div className="mito-mp-modal-card">
          <button
            type="button"
            className="mito-mp-modal-close"
            onClick={onClose}
            aria-label="Close media details modal"
          >
            ✕
          </button>

          <div className="mito-mp-modal-hero">
            {bgBanner && (
              <div
                className="mito-mp-modal-hero-bg"
                style={{ backgroundImage: `url(${bgBanner})` }}
                aria-hidden="true"
              />
            )}
            <div className="mito-mp-modal-hero-glow" aria-hidden="true" />

            {artwork && (
              <img
                src={artwork}
                alt={track.songTitle || track.title}
                className={`mito-mp-modal-cover ${isVideoAsset ? "is-poster" : ""}`}
              />
            )}

            <div>
              {eyebrow && <div className="mito-mp-modal-eyebrow">{eyebrow}</div>}
              <h2 className="mito-mp-modal-title">{track.songTitle || track.title}</h2>
              {subtitleLine && <p className="mito-mp-modal-sub">{subtitleLine}</p>}

              <div className="mito-mp-modal-chips">
                {track.contentRating && (
                  <span className="mito-mp-modal-chip">{track.contentRating}</span>
                )}
                {track.rating !== undefined && (
                  <span className="mito-mp-modal-chip is-accent">★ {track.rating}</span>
                )}
                {track.streamSpecs?.resolution && (
                  <span className="mito-mp-modal-chip is-accent">
                    {track.streamSpecs.resolution}
                  </span>
                )}
                {track.streamSpecs?.codec && (
                  <span className="mito-mp-modal-chip">{track.streamSpecs.codec}</span>
                )}
                {track.streamSpecs?.spatialOrHdr && (
                  <span className="mito-mp-modal-chip">{track.streamSpecs.spatialOrHdr}</span>
                )}
                {track.streamSpecs?.bitrateOrMode && (
                  <span className="mito-mp-modal-chip">{track.streamSpecs.bitrateOrMode}</span>
                )}
                {track.genres?.map((genre) => (
                  <span key={genre} className="mito-mp-modal-chip">
                    {genre}
                  </span>
                ))}
              </div>

              {onPlayAction && (
                <button
                  type="button"
                  className="mito-mp-modal-cta"
                  onClick={() => {
                    onPlayAction();
                    onClose();
                  }}
                >
                  {isPlaying ? "❚❚ Pause Playback" : "▶ Play Now"}
                </button>
              )}
            </div>
          </div>

          <div className="mito-mp-modal-body">
            <div>
              {track.synopsis && (
                <>
                  <h4 className="mito-mp-modal-section-title">
                    {isVideoAsset ? "Synopsis" : "About / Liner Notes"}
                  </h4>
                  <p className="mito-mp-modal-synopsis">{track.synopsis}</p>
                </>
              )}

              {track.chapters && track.chapters.length > 0 && (
                <>
                  <h4 className="mito-mp-modal-section-title">Chapters & Scenes</h4>
                  <div className="mito-mp-modal-chapters">
                    {track.chapters.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        className="mito-mp-modal-chapter-btn"
                        onClick={() => {
                          onSelectChapter?.(ch.startTimeSeconds);
                          onClose();
                        }}
                      >
                        <strong>{formatMediaTime(ch.startTimeSeconds)}</strong> • {ch.title}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div>
              {track.cast && track.cast.length > 0 && (
                <>
                  <h4 className="mito-mp-modal-section-title">Cast & Credits</h4>
                  <div className="mito-mp-modal-cast-grid">
                    {track.cast.map((person, idx) => (
                      <div key={`${person.name}-${idx}`} className="mito-mp-modal-cast-row">
                        {person.avatarUrl ? (
                          <img
                            src={person.avatarUrl}
                            alt={person.name}
                            className="mito-mp-modal-cast-avatar"
                          />
                        ) : (
                          <span className="mito-mp-modal-cast-avatar">
                            {person.name.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        <div>
                          <strong>{person.name}</strong>
                          {person.role && (
                            <div style={{ fontSize: "0.75rem", opacity: 0.7 }}>{person.role}</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {track.subtitles && track.subtitles.length > 0 && (
                <div style={{ marginTop: "1.25rem" }}>
                  <h4 className="mito-mp-modal-section-title">Available Subtitles</h4>
                  <div className="mito-mp-modal-chips">
                    {track.subtitles.map((sub) => (
                      <span key={sub.id} className="mito-mp-modal-chip">
                        CC • {sub.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );

    if (portalContainer === false || typeof document === "undefined") {
      return modalElement;
    }
    return createPortal(modalElement, portalContainer || document.body);
  }
);
MediaPlayerInfoModal.displayName = "MediaPlayerInfoModal";