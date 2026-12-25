"use client";

import { forwardRef, useState, useEffect, useMemo, type JSX } from "react";
import { createPortal } from "react-dom";
import { isSafeArtifactUri, saveSportelloArtifact } from "./AISportello.utils";
import type {
  SportelloArtifactType,
  SportelloDocumentViewerProps,
  SportelloFullScreenModalProps,
  SportelloWebViewerProps,
} from "./AISportello.types";

export const ArtifactTypeIcon = ({ type }: { type: SportelloArtifactType }): JSX.Element => {
  switch (type) {
    case "web":
      return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      );
    case "code":
      return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      );
    case "media":
      return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      );
    default:
      return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
      );
  }
};

const MODAL_PORTAL_STYLES = `
  .mito-sp-modal-backdrop, .mito-sp-modal-backdrop *, .mito-sp-modal-backdrop *::before, .mito-sp-modal-backdrop *::after {
    box-sizing: border-box;
  }
  .mito-sp-modal-backdrop {
    --mito-sp-modal-text: #0f172a;
    --mito-sp-modal-border: rgba(15, 23, 42, 0.16);
    --mito-sp-modal-mono: "Google Sans Code", ui-monospace, SFMono-Regular, Menlo, monospace;
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: 2147483000;
    background: rgba(8, 10, 15, 0.78);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    padding: clamp(0.75rem, 2vw, 1.5rem);
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: Inter, system-ui, -apple-system, sans-serif;
  }
  .mito-sp-modal-backdrop.mito-sp-dark {
    --mito-sp-modal-text: #f8fafc;
    --mito-sp-modal-border: rgba(255, 255, 255, 0.16);
  }
  .mito-sp-modal-backdrop .mito-sp-modal-frame {
    width: 100%;
    height: 100%;
    max-width: 1520px;
    border-radius: 18px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    background: #ffffff;
    color: #0f172a;
    border: 1px solid rgba(255, 255, 255, 0.16);
    box-shadow: 0 30px 70px rgba(0, 0, 0, 0.55);
  }
  .mito-sp-modal-backdrop.mito-sp-dark .mito-sp-modal-frame {
    background: #0d1017;
    color: #f8fafc;
  }
  .mito-sp-modal-backdrop .mito-sp-modal-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.75rem 1.15rem;
    border-bottom: 1px solid var(--mito-sp-modal-border);
    flex-wrap: wrap;
    flex-shrink: 0;
  }
  .mito-sp-modal-backdrop .mito-sp-modal-title-group {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    min-width: 0;
  }
  .mito-sp-modal-backdrop .mito-sp-traffic-dots {
    display: inline-flex;
    gap: 6px;
    margin-right: 0.35rem;
  }
  .mito-sp-modal-backdrop .mito-sp-traffic-dots span {
    width: 11px;
    height: 11px;
    border-radius: 50%;
    display: inline-block;
  }
  .mito-sp-modal-backdrop .mito-sp-traffic-dots .dot-close { background: #ff5f56; cursor: pointer; }
  .mito-sp-modal-backdrop .mito-sp-traffic-dots .dot-min { background: #ffbd2e; }
  .mito-sp-modal-backdrop .mito-sp-traffic-dots .dot-max { background: #27c93f; }
  .mito-sp-modal-backdrop .mito-sp-modal-title {
    font-size: 0.9rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: min(420px, 48vw);
  }
  .mito-sp-modal-backdrop .mito-sp-modal-badge {
    font-family: var(--mito-sp-modal-mono);
    font-size: 0.65rem;
    padding: 0.12rem 0.42rem;
    border-radius: 5px;
    background: rgba(128, 128, 128, 0.15);
  }
  .mito-sp-modal-backdrop .mito-sp-modal-controls {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
  .mito-sp-modal-backdrop .mito-sp-segmented {
    display: inline-flex;
    padding: 2px;
    border-radius: 8px;
    background: rgba(128, 128, 128, 0.12);
  }
  .mito-sp-modal-backdrop .mito-sp-segmented button {
    border: none;
    background: transparent;
    color: inherit;
    padding: 0.28rem 0.65rem;
    border-radius: 6px;
    font-size: 0.73rem;
    font-weight: 600;
    cursor: pointer;
  }
  .mito-sp-modal-backdrop .mito-sp-segmented button.is-active {
    background: #800020;
    color: #ffffff;
  }
  .mito-sp-modal-backdrop .mito-sp-toolbar-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.35rem;
    padding: 0.35rem 0.7rem;
    border-radius: 8px;
    border: 1px solid var(--mito-sp-modal-border);
    background: rgba(128, 128, 128, 0.08);
    color: var(--mito-sp-modal-text);
    font-family: var(--mito-sp-modal-mono);
    font-size: 0.73rem;
    font-weight: 600;
    text-decoration: none;
    cursor: pointer;
  }
  .mito-sp-modal-backdrop .mito-sp-toolbar-btn:hover {
    border-color: #800020;
    background: rgba(128, 128, 128, 0.16);
  }
  .mito-sp-modal-backdrop .mito-sp-modal-body {
    flex: 1;
    min-height: 0;
    display: flex;
  }
  .mito-sp-modal-backdrop .mito-sp-viewer-shell {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
    width: 100%;
  }
  .mito-sp-modal-backdrop .mito-sp-viewer-subbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.5rem 1.15rem;
    border-bottom: 1px solid rgba(128, 128, 128, 0.16);
    font-family: var(--mito-sp-modal-mono);
    font-size: 0.74rem;
    flex-wrap: wrap;
  }
  .mito-sp-modal-backdrop .mito-sp-viewer-uri {
    opacity: 0.65;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 50vw;
  }
  .mito-sp-modal-backdrop .mito-sp-viewer-stage {
    flex: 1;
    min-height: 0;
    overflow: auto;
    display: flex;
    justify-content: center;
    background: rgba(128, 128, 128, 0.06);
    padding: 1rem;
  }
  .mito-sp-modal-backdrop .mito-sp-web-iframe {
    height: 100%;
    min-height: 420px;
    border: 1px solid rgba(128, 128, 128, 0.22);
    border-radius: 10px;
    background: #ffffff;
    transition: width 0.25s ease;
  }
  .mito-sp-modal-backdrop .mito-sp-viewer-code {
    width: 100%;
    margin: 0;
    padding: 1.25rem;
    border-radius: 12px;
    background: #0b0d13;
    color: #e2e8f0;
    font-family: var(--mito-sp-modal-mono);
    font-size: 0.84rem;
    line-height: 1.55;
    overflow: auto;
  }
  .mito-sp-modal-backdrop .mito-sp-media-preview {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    border-radius: 12px;
    margin: auto;
  }
  .mito-sp-modal-backdrop .mito-sp-csv-wrap {
    width: 100%;
    overflow: auto;
  }
  .mito-sp-modal-backdrop .mito-sp-csv-table {
    width: 100%;
    border-collapse: collapse;
    font-family: var(--mito-sp-modal-mono);
    font-size: 0.8rem;
  }
  .mito-sp-modal-backdrop .mito-sp-csv-table th,
  .mito-sp-modal-backdrop .mito-sp-csv-table td {
    padding: 0.6rem 0.85rem;
    border: 1px solid rgba(128, 128, 128, 0.22);
    text-align: left;
  }
  .mito-sp-modal-backdrop .mito-sp-csv-table th {
    background: rgba(128, 128, 128, 0.14);
    font-weight: 700;
  }
`;

/**
 * @component SportelloWebViewer
 * @description Opaque-origin sandboxed Web/HTML artifact viewer (`sandbox="allow-scripts allow-forms"` without `allow-same-origin`
 * so untrusted LLM HTML/JS can never access parent DOM, cookies, or `localStorage`).
 */
export const SportelloWebViewer = forwardRef<HTMLDivElement, SportelloWebViewerProps>(
  ({ artifact, defaultViewport = "desktop", className = "", ...props }, ref): JSX.Element => {
    const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">(defaultViewport);
    const [viewSource, setViewSource] = useState<boolean>(false);

    const frameWidth =
      viewport === "mobile" ? "390px" : viewport === "tablet" ? "768px" : "100%";

    const safeExternalSrc = !artifact.content
      ? isSafeArtifactUri(artifact.uri)
        ? artifact.uri
        : "about:blank"
      : undefined;

    return (
      <div ref={ref} className={`mito-sp-viewer-shell ${className}`.trim()} {...props}>
        <div className="mito-sp-viewer-subbar">
          <div className="mito-sp-segmented">
            {(["desktop", "tablet", "mobile"] as const).map((vp) => (
              <button
                key={vp}
                type="button"
                className={viewport === vp && !viewSource ? "is-active" : ""}
                onClick={() => {
                  setViewport(vp);
                  setViewSource(false);
                }}
              >
                {vp.charAt(0).toUpperCase() + vp.slice(1)}
              </button>
            ))}
            {artifact.content && (
              <button
                type="button"
                className={viewSource ? "is-active" : ""}
                onClick={() => setViewSource((p) => !p)}
              >
                Source
              </button>
            )}
          </div>
          <span className="mito-sp-viewer-uri">{artifact.uri}</span>
        </div>

        <div className="mito-sp-viewer-stage mito-sp-scroll">
          {viewSource && artifact.content ? (
            <pre className="mito-sp-viewer-code mito-sp-scroll">
              <code>{artifact.content}</code>
            </pre>
          ) : (
            <iframe
              title={artifact.label || "Sportello Web Preview"}
              sandbox="allow-scripts allow-forms"
              referrerPolicy="no-referrer"
              srcDoc={artifact.content}
              src={safeExternalSrc}
              className="mito-sp-web-iframe"
              style={{ width: frameWidth }}
            />
          )}
        </div>
      </div>
    );
  }
);
SportelloWebViewer.displayName = "SportelloWebViewer";

/**
 * @component SportelloDocumentViewer
 * @description Multi-modality document inspector supporting Markdown/Text, syntax-formatted Code,
 * auto-parsed CSV data grids, URI-sanitized PDF embeds, and generated Image/Video/Audio media previews.
 */
export const SportelloDocumentViewer = forwardRef<HTMLDivElement, SportelloDocumentViewerProps>(
  ({ artifact, className = "", ...props }, ref): JSX.Element => {
    const uriLower = (artifact.uri || "").toLowerCase();
    const mimeLower = (artifact.mimeType || "").toLowerCase();
    const safeUri = isSafeArtifactUri(artifact.uri);

    const isPdf = safeUri && (mimeLower.includes("pdf") || uriLower.endsWith(".pdf"));
    const isImage =
      safeUri &&
      (mimeLower.startsWith("image/") || /\.(png|jpe?g|webp|gif|svg)(\?|$)/.test(uriLower));
    const isVideo =
      safeUri && (mimeLower.startsWith("video/") || /\.(mp4|webm)(\?|$)/.test(uriLower));
    const isAudio =
      safeUri && (mimeLower.startsWith("audio/") || /\.(mp3|wav|ogg)(\?|$)/.test(uriLower));
    const isCsv =
      artifact.language === "csv" || mimeLower.includes("csv") || uriLower.endsWith(".csv");

    const csvRows = useMemo(() => {
      if (!isCsv || !artifact.content) return null;
      return artifact.content
        .trim()
        .split(/\r?\n/)
        .map((line) => line.split(",").map((cell) => cell.trim().replace(/^"|"$/g, "")));
    }, [isCsv, artifact.content]);

    return (
      <div
        ref={ref}
        className={`mito-sp-viewer-shell mito-sp-doc-viewer ${className}`.trim()}
        {...props}
      >
        <div className="mito-sp-viewer-stage mito-sp-scroll">
          {isImage && !artifact.content && (
            <img
              src={artifact.uri}
              alt={artifact.label || "Generated Artifact"}
              className="mito-sp-media-preview"
            />
          )}
          {isVideo && <video controls src={artifact.uri} className="mito-sp-media-preview" />}
          {isAudio && <audio controls src={artifact.uri} style={{ width: "min(520px, 90%)" }} />}
          {isPdf && (
            <iframe
              title={artifact.label || "PDF Document"}
              referrerPolicy="no-referrer"
              src={artifact.uri}
              className="mito-sp-web-iframe"
              style={{ width: "100%" }}
            />
          )}
          {csvRows && csvRows.length > 0 && (
            <div className="mito-sp-csv-wrap mito-sp-scroll">
              <table className="mito-sp-csv-table">
                <thead>
                  <tr>
                    {csvRows[0].map((col, idx) => (
                      <th key={idx}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {csvRows.slice(1).map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!isImage && !isVideo && !isAudio && !isPdf && !csvRows && (
            <pre className="mito-sp-viewer-code mito-sp-scroll">
              <code>
                {artifact.content ||
                  `Document URI: ${artifact.uri}\n\nUse "Open ↗" or "Save Output" in the top bar to inspect remote binary resources.`}
              </code>
            </pre>
          )}
        </div>
      </div>
    );
  }
);
SportelloDocumentViewer.displayName = "SportelloDocumentViewer";

/**
 * @component SportelloFullScreenModal
 * @description Dedicated full-screen enterprise inspection modal automatically routing `'web'` / HTML artifacts
 * to `SportelloWebViewer` and documents, code, CSVs, PDFs, and media to `SportelloDocumentViewer`.
 */
export const SportelloFullScreenModal = forwardRef<HTMLDivElement, SportelloFullScreenModalProps>(
  (
    {
      isOpen,
      onClose,
      artifact,
      onSaveArtifact,
      darkMode = false,
      portalContainer,
      className = "",
      ...props
    },
    ref
  ): JSX.Element | null => {
    const [viewerTab, setViewerTab] = useState<"auto" | "web" | "document">("auto");

    useEffect(() => {
      setViewerTab("auto");
    }, [artifact?.id]);

    useEffect(() => {
      if (!isOpen || typeof document === "undefined") return;
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") onClose();
      };
      window.addEventListener("keydown", onKey);
      return () => {
        document.body.style.overflow = prevOverflow;
        window.removeEventListener("keydown", onKey);
      };
    }, [isOpen, onClose]);

    if (!isOpen || !artifact) return null;

    const isNaturallyWeb =
      artifact.type === "web" ||
      artifact.language === "html" ||
      artifact.language === "svg" ||
      (!artifact.content &&
        /^https?:\/\//i.test(artifact.uri) &&
        !/\.(pdf|png|jpe?g|webp|mp4|mp3|csv|md|txt)(\?|$)/i.test(artifact.uri));

    const effectiveMode =
      viewerTab === "auto" ? (isNaturallyWeb ? "web" : "document") : viewerTab;

    const modalNode = (
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={artifact.label || "Artifact Viewer"}
        className={`mito-sp-modal-backdrop ${darkMode ? "mito-sp-dark" : ""} ${className}`.trim()}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        {...props}
      >
        <style dangerouslySetInnerHTML={{ __html: MODAL_PORTAL_STYLES }} />
        <div className="mito-sp-modal-frame">
          <div className="mito-sp-modal-topbar">
            <div className="mito-sp-modal-title-group">
              <div className="mito-sp-traffic-dots" aria-hidden="true">
                <span className="dot-close" onClick={onClose} title="Close Viewer" />
                <span className="dot-min" />
                <span className="dot-max" />
              </div>
              <ArtifactTypeIcon type={artifact.type} />
              <strong className="mito-sp-modal-title">{artifact.label || artifact.uri}</strong>
              <span className="mito-sp-modal-badge">{artifact.type.toUpperCase()}</span>
            </div>

            <div className="mito-sp-modal-controls">
              <div className="mito-sp-segmented">
                <button
                  type="button"
                  className={effectiveMode === "web" ? "is-active" : ""}
                  onClick={() => setViewerTab("web")}
                >
                  Web View
                </button>
                <button
                  type="button"
                  className={effectiveMode === "document" ? "is-active" : ""}
                  onClick={() => setViewerTab("document")}
                >
                  Document View
                </button>
              </div>

              <button
                type="button"
                className="mito-sp-toolbar-btn"
                onClick={() => {
                  if (onSaveArtifact) onSaveArtifact(artifact);
                  else saveSportelloArtifact(artifact);
                }}
              >
                Save Output
              </button>

              {/^https?:\/\//i.test(artifact.uri) && (
                <a
                  href={artifact.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mito-sp-toolbar-btn"
                >
                  Open ↗
                </a>
              )}

              <button
                type="button"
                className="mito-sp-toolbar-btn mito-sp-close-btn"
                onClick={onClose}
                aria-label="Close FullScreen Viewer"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="mito-sp-modal-body">
            {effectiveMode === "web" ? (
              <SportelloWebViewer artifact={artifact} />
            ) : (
              <SportelloDocumentViewer artifact={artifact} />
            )}
          </div>
        </div>
      </div>
    );

    if (portalContainer === false || typeof document === "undefined") {
      return modalNode;
    }

    return createPortal(modalNode, portalContainer || document.body);
  }
);
SportelloFullScreenModal.displayName = "SportelloFullScreenModal";