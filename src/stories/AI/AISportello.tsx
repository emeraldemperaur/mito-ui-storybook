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
  escapeRegExp,
  buildHiddenSystemContext,
  extractMessageArtifacts,
  saveSportelloArtifact,
  exportSportelloTranscript,
  executeNativeProviderRequest,
} from "./AISportello.utils";
import {
  ArtifactTypeIcon,
  SportelloWebViewer,
  SportelloDocumentViewer,
  SportelloFullScreenModal,
} from "./AISportelloModal";
import type {
  AISportelloHandle,
  AISportelloProps,
  FileAttachButtonProps,
  LinkAttachButtonProps,
  PromptToolDropdownProps,
  SportelloAdapterResponse,
  SportelloAgentActivity,
  SportelloArtifact,
  SportelloAttachment,
  SportelloBubbleStyle,
  SportelloDesignVariant,
  SportelloHeaderProps,
  SportelloMessageData,
  SportelloMessageProps,
  SportelloPromptOption,
  SportelloSendPayload,
  SportelloWindowProps,
  TerminalActionButtonProps,
  TerminalConsoleProps,
} from "./AISportello.types";

export * from "./AISportello.types";
export * from "./AISportello.utils";
export {
  SportelloWebViewer,
  SportelloDocumentViewer,
  SportelloFullScreenModal,
} from "./AISportelloModal";

/* -------------------------------------------------------------------------- */
/* ZERO-DEPENDENCY VECTOR ICONS & STRUCTURED MARKDOWN / CODE RENDERER         */
/* -------------------------------------------------------------------------- */

const NOISE_SVG = `url("data:image/svg+xml;utf8,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E")`;

const TesseractAvatarIcon = ({ spinning = false }: { spinning?: boolean }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={spinning ? "mito-sp-spin-slow" : ""}
    aria-hidden="true"
  >
    <path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" />
    <path d="M12 22V12" />
    <path d="M21 7l-9 5-9-5" />
    <path d="M12 6.5L7.5 9v5l4.5 2.5 4.5-2.5V9L12 6.5z" opacity="0.7" />
  </svg>
);

const UserDefaultAvatarIcon = () => (
  <svg
    width="17"
    height="17"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const renderInlineTokens = (text: string): ReactNode[] => {
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
  return text.split(regex).map((seg, i) => {
    if (seg.startsWith("**") && seg.endsWith("**")) {
      return <strong key={i}>{seg.slice(2, -2)}</strong>;
    }
    if (seg.startsWith("`") && seg.endsWith("`")) {
      return (
        <code key={i} className="mito-sp-inline-code">
          {seg.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = seg.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={i}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="mito-sp-md-link"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <React.Fragment key={i}>{seg}</React.Fragment>;
  });
};

const BuiltInMessageRenderer: React.FC<{
  content: string;
  message: SportelloMessageData;
  onInspectArtifact: (art: SportelloArtifact) => void;
  onSaveArtifact: (art: SportelloArtifact) => void;
}> = ({ content, message, onInspectArtifact, onSaveArtifact }) => {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const blocks = useMemo(() => {
    const parts: Array<{ kind: "text" | "code"; lang?: string; value: string }> = [];
    const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ kind: "text", value: content.slice(lastIndex, match.index) });
      }
      parts.push({ kind: "code", lang: match[1] || "code", value: match[2] });
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < content.length) {
      parts.push({ kind: "text", value: content.slice(lastIndex) });
    }
    return parts;
  }, [content]);

  return (
    <div className="mito-sp-markdown">
      {blocks.map((blk, bIdx) => {
        if (blk.kind === "code") {
          const langLower = (blk.lang || "text").toLowerCase();
          const isPreviewableWeb = langLower === "html" || langLower === "svg";
          const artifactObj: SportelloArtifact = {
            id: `${message.id}-fence-${bIdx}`,
            type: isPreviewableWeb ? "web" : langLower === "csv" ? "document" : "code",
            uri: `artifact://${message.id}/snippet-${bIdx + 1}.${langLower}`,
            label: `${langLower.toUpperCase()} Output #${bIdx + 1}`,
            content: blk.value,
            language: langLower,
            mimeType:
              langLower === "html"
                ? "text/html"
                : langLower === "svg"
                  ? "image/svg+xml"
                  : langLower === "csv"
                    ? "text/csv"
                    : "text/plain",
          };

          return (
            <div key={bIdx} className="mito-sp-code-card">
              <div className="mito-sp-code-header">
                <span className="mito-sp-code-lang">{langLower}</span>
                <div className="mito-sp-code-actions">
                  <button
                    type="button"
                    className="mito-sp-code-btn"
                    onClick={() => onInspectArtifact(artifactObj)}
                    title="Open in FullScreen Viewer"
                  >
                    {isPreviewableWeb ? "Live Preview" : "Expand"}
                  </button>
                  <button
                    type="button"
                    className="mito-sp-code-btn"
                    onClick={() => onSaveArtifact(artifactObj)}
                    title="Save Artifact"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    className="mito-sp-code-btn"
                    onClick={() => {
                      navigator.clipboard?.writeText(blk.value);
                      setCopiedIdx(bIdx);
                      setTimeout(() => setCopiedIdx(null), 1600);
                    }}
                  >
                    {copiedIdx === bIdx ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>
              <pre className="mito-sp-pre mito-sp-scroll">
                <code>{blk.value}</code>
              </pre>
            </div>
          );
        }

        return (
          <React.Fragment key={bIdx}>
            {blk.value.split(/\n{2,}/).map((para, pIdx) => {
              const trimmed = para.trim();
              if (!trimmed) return null;
              const lines = trimmed.split("\n");

              if (lines.every((l) => /^[-*]\s+/.test(l.trim()))) {
                return (
                  <ul key={pIdx} className="mito-sp-md-list">
                    {lines.map((li, lIdx) => (
                      <li key={lIdx}>{renderInlineTokens(li.trim().replace(/^[-*]\s+/, ""))}</li>
                    ))}
                  </ul>
                );
              }
              if (lines[0].startsWith("### ")) {
                return (
                  <h4 key={pIdx} className="mito-sp-md-h4">
                    {renderInlineTokens(lines[0].slice(4))}
                  </h4>
                );
              }
              if (lines[0].startsWith("## ")) {
                return (
                  <h3 key={pIdx} className="mito-sp-md-h3">
                    {renderInlineTokens(lines[0].slice(3))}
                  </h3>
                );
              }
              if (lines[0].startsWith("> ")) {
                return (
                  <blockquote key={pIdx} className="mito-sp-md-quote">
                    {renderInlineTokens(lines.map((l) => l.replace(/^>\s?/, "")).join(" "))}
                  </blockquote>
                );
              }

              return (
                <p key={pIdx} className="mito-sp-md-p">
                  {lines.map((line, lIdx) => (
                    <React.Fragment key={lIdx}>
                      {renderInlineTokens(line)}
                      {lIdx < lines.length - 1 && <br />}
                    </React.Fragment>
                  ))}
                </p>
              );
            })}
          </React.Fragment>
        );
      })}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* SCOPED COMPONENT STYLES (ZERO GLOBAL / PARENT STYLE POLLUTION)             */
/* -------------------------------------------------------------------------- */

const SPORTELLO_STYLES = `
  .mito-sp-root, .mito-sp-root *, .mito-sp-root *::before, .mito-sp-root *::after {
    box-sizing: border-box;
  }
  .mito-sp-root {
    position: relative; width: 100%; max-width: 100%; min-width: 0;
    display: flex; flex-direction: column;
    font-family: var(--mito-sp-font); color: var(--mito-sp-text);
    background-color: var(--mito-sp-bg); border-radius: 22px;
    overflow: hidden; isolation: isolate;
    transition: background-color 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease;
  }

  /* 4 Enterprise Design Variants */
  .mito-sp-design-material {
    border: 1px solid var(--mito-sp-border);
    box-shadow: var(--mito-sp-custom-shadow, 0 18px 42px rgba(0, 0, 0, 0.1));
  }
  .mito-sp-dark.mito-sp-design-material {
    box-shadow: var(--mito-sp-custom-shadow, 0 22px 50px rgba(0, 0, 0, 0.55));
  }
  .mito-sp-design-outline {
    border: 1.5px solid var(--mito-sp-border);
    box-shadow: var(--mito-sp-custom-shadow, none);
  }
  .mito-sp-design-neumorphic {
    background-color: var(--mito-sp-env-bg);
    border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 26px;
    box-shadow: var(
      --mito-sp-custom-shadow,
      var(--mito-sp-x, 10px) var(--mito-sp-y, 10px) var(--mito-sp-blur, 20px) var(--mito-sp-shadow-dark, rgba(0,0,0,0.2)),
      calc(var(--mito-sp-x, 10px) * -1) calc(var(--mito-sp-y, 10px) * -1) var(--mito-sp-blur, 20px) var(--mito-sp-shadow-light, rgba(255,255,255,0.75))
    );
  }
  .mito-sp-dark.mito-sp-design-neumorphic { border: 1px solid rgba(255, 255, 255, 0.05); }
  .mito-sp-design-skeuomorphic {
    background-color: var(--mito-sp-env-bg);
    background-image: linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.1) 18%, rgba(0,0,0,0.02) 75%, rgba(0,0,0,0.12) 100%);
    border: 1px solid rgba(0,0,0,0.22); border-top: 1px solid rgba(255,255,255,0.82);
    box-shadow: var(--mito-sp-custom-shadow, inset 0 1px 1px rgba(255,255,255,0.85), 0 20px 44px rgba(0,0,0,0.22));
  }
  .mito-sp-dark.mito-sp-design-skeuomorphic {
    background-image: linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.02) 20%, rgba(0,0,0,0.22) 75%, rgba(0,0,0,0.46) 100%);
    border: 1px solid rgba(0,0,0,0.65); border-top: 1px solid rgba(255,255,255,0.16);
    box-shadow: var(--mito-sp-custom-shadow, inset 0 1px 1px rgba(255,255,255,0.16), 0 24px 52px rgba(0,0,0,0.65));
  }

  /* Apotheosis TrueGlass Optics */
  .mito-sp-glass {
    background: var(--mito-sp-glass-bg) !important; background-image: none !important;
    backdrop-filter: blur(24px) saturate(1.65); -webkit-backdrop-filter: blur(24px) saturate(1.65);
    border: 1px solid var(--mito-sp-glass-border) !important;
    box-shadow: var(--mito-sp-custom-shadow, 0 24px 48px rgba(0, 0, 0, 0.2), inset 0 1px 1px rgba(255, 255, 255, 0.14)) !important;
  }
  .mito-sp-noise {
    position: absolute; inset: 0; pointer-events: none;
    background: ${NOISE_SVG}; mix-blend-mode: overlay; z-index: 0;
  }

  /* Variant-Aware macOS Scrollbars */
  .mito-sp-scroll { scrollbar-width: thin; scrollbar-color: rgba(128, 128, 128, 0.35) transparent; }
  .mito-sp-scroll::-webkit-scrollbar { width: 8px; height: 8px; }
  .mito-sp-scroll::-webkit-scrollbar-track { background: transparent; margin: 6px; }
  .mito-sp-design-neumorphic .mito-sp-scroll::-webkit-scrollbar-track {
    background: rgba(0, 0, 0, 0.04); border-radius: 999px;
    box-shadow: inset 1px 1px 2px var(--mito-sp-shadow-dark, rgba(0,0,0,0.18));
  }
  .mito-sp-scroll::-webkit-scrollbar-thumb {
    background-color: rgba(120, 128, 142, 0.38); border-radius: 999px;
    border: 2px solid transparent; background-clip: padding-box; transition: background-color 0.2s ease;
  }
  .mito-sp-scroll::-webkit-scrollbar-thumb:hover { background-color: var(--mito-sp-accent); }
  .mito-sp-design-skeuomorphic .mito-sp-scroll::-webkit-scrollbar-thumb {
    background-color: rgba(110, 118, 132, 0.55); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45);
  }
  .mito-sp-glass .mito-sp-scroll::-webkit-scrollbar-thumb { background-color: rgba(255, 255, 255, 0.28); }

  /* Header */
  .mito-sp-header {
    position: relative; z-index: 3; display: flex; align-items: center; justify-content: space-between;
    gap: 1rem; padding: 0.95rem 1.35rem; border-bottom: 1px solid var(--mito-sp-border);
    background: color-mix(in srgb, var(--mito-sp-bg) 80%, transparent);
    backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); flex-shrink: 0; min-width: 0;
  }
  .mito-sp-design-neumorphic:not(.mito-sp-glass) .mito-sp-header { background: var(--mito-sp-env-bg); }
  .mito-sp-header-brand { display: flex; align-items: center; gap: 0.85rem; min-width: 0; }
  .mito-sp-header-titles { min-width: 0; }
  .mito-sp-logo-top, .mito-sp-logo-bottom { flex-direction: column; align-items: flex-start; gap: 0.45rem; }
  .mito-sp-header-logo {
    display: inline-flex; align-items: center; justify-content: center;
    flex-shrink: 0; border-radius: 10px; overflow: hidden;
  }
  .mito-sp-header-logo img, .mito-sp-header-logo svg { max-width: 100%; max-height: 100%; object-fit: contain; }
  .mito-sp-header-title-row { display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; }
  .mito-sp-title { margin: 0; font-size: 1.05rem; font-weight: 700; letter-spacing: -0.01em; }
  .mito-sp-status-pill {
    font-family: var(--mito-sp-mono); font-size: 0.65rem; font-weight: 700;
    letter-spacing: 0.06em; text-transform: uppercase; padding: 0.16rem 0.48rem;
    border-radius: 999px; background: rgba(16, 185, 129, 0.14); color: #10b981;
    border: 1px solid rgba(16, 185, 129, 0.32);
  }
  .mito-sp-subtitle { font-size: 0.78rem; color: var(--mito-sp-muted); margin-top: 0.12rem; overflow-wrap: anywhere; }
  .mito-sp-engine-code { font-family: var(--mito-sp-mono); font-size: 0.74rem; color: var(--mito-sp-accent); font-weight: 600; }
  .mito-sp-header-right { display: flex; align-items: center; gap: 0.5rem; flex-shrink: 0; }
  .mito-sp-token-pill {
    font-family: var(--mito-sp-mono); font-size: 0.72rem; padding: 0.25rem 0.55rem;
    border-radius: 8px; background: rgba(128, 128, 128, 0.09);
    border: 1px solid var(--mito-sp-border); color: var(--mito-sp-muted);
  }
  .mito-sp-toolbar-btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem;
    padding: 0.35rem 0.7rem; border-radius: 8px; border: 1px solid var(--mito-sp-border);
    background: rgba(128, 128, 128, 0.06); color: var(--mito-sp-text);
    font-family: var(--mito-sp-mono); font-size: 0.73rem; font-weight: 600;
    text-decoration: none; cursor: pointer;
    transition: border-color 0.2s ease, background-color 0.2s ease;
  }
  .mito-sp-toolbar-btn:hover:not(:disabled) { border-color: var(--mito-sp-accent); background: rgba(128, 128, 128, 0.12); }
  .mito-sp-toolbar-btn:disabled { opacity: 0.45; cursor: not-allowed; }

  /* Conversation Window & Bubble Styles */
  .mito-sp-window {
    position: relative; z-index: 1; flex: 1 1 auto; min-height: 0; min-width: 0;
    overflow-y: auto; overflow-x: hidden;
    padding: 1.5rem; display: flex; flex-direction: column; gap: 1.35rem;
    background: radial-gradient(120% 80% at 50% 0%, color-mix(in srgb, var(--mito-sp-accent) 5%, transparent) 0%, transparent 70%);
  }
  .mito-sp-design-neumorphic:not(.mito-sp-glass) .mito-sp-window {
    margin: 0.85rem 1rem 0 1rem; border-radius: 18px; background: var(--mito-sp-env-bg);
    box-shadow: inset calc(var(--mito-sp-x, 10px) * 0.5) calc(var(--mito-sp-y, 10px) * 0.5) calc(var(--mito-sp-blur, 20px) * 0.6) var(--mito-sp-shadow-dark, rgba(0,0,0,0.18)),
                inset calc(var(--mito-sp-x, 10px) * -0.5) calc(var(--mito-sp-y, 10px) * -0.5) calc(var(--mito-sp-blur, 20px) * 0.6) var(--mito-sp-shadow-light, rgba(255,255,255,0.75));
  }

  @keyframes mitoSpBubbleEnter {
    0% { opacity: 0; transform: translateY(12px) scale(0.985); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes mitoSpSpin { to { transform: rotate(360deg); } }
  .mito-sp-spin-slow { animation: mitoSpSpin 3.2s linear infinite; }

  .mito-sp-msg-row {
    position: relative; display: flex; gap: 0.85rem; min-width: 0; max-width: min(86%, 780px);
    animation: mitoSpBubbleEnter 0.36s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }
  .mito-sp-msg-row.is-ai { align-self: flex-start; align-items: flex-end; }
  .mito-sp-msg-row.is-user { align-self: flex-end; align-items: flex-end; }

  .mito-sp-avatar {
    width: 36px; height: 36px; border-radius: 12px;
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    border: 1px solid var(--mito-sp-border); background: var(--mito-sp-ai-bg);
    backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.25);
    overflow: hidden;
  }
  .mito-sp-avatar-user {
    background: var(--mito-sp-user-bg); color: var(--mito-sp-user-text);
    border-color: color-mix(in srgb, var(--mito-sp-user-bg) 70%, #ffffff);
  }
  .mito-sp-avatar img { width: 100%; height: 100%; object-fit: cover; }

  .mito-sp-bubble {
    position: relative; padding: 0.95rem 1.2rem; border-radius: 18px;
    background: var(--mito-sp-ai-bg); color: var(--mito-sp-ai-text);
    border: 1px solid var(--mito-sp-border);
    backdrop-filter: blur(16px) saturate(1.4); -webkit-backdrop-filter: blur(16px) saturate(1.4);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.22);
    min-width: min(120px, 100%); max-width: 100%; flex: 0 1 auto;
  }
  .mito-sp-dark .mito-sp-bubble { box-shadow: 0 10px 28px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.08); }
  .mito-sp-msg-row.is-user .mito-sp-bubble {
    background: linear-gradient(145deg, color-mix(in srgb, var(--mito-sp-user-bg) 92%, #ffffff) 0%, var(--mito-sp-user-bg) 100%);
    color: var(--mito-sp-user-text);
    border-color: color-mix(in srgb, var(--mito-sp-user-bg) 75%, rgba(255,255,255,0.35));
    box-shadow: 0 10px 24px color-mix(in srgb, var(--mito-sp-user-bg) 28%, transparent), inset 0 1px 0 rgba(255, 255, 255, 0.28);
  }
  .mito-sp-design-neumorphic:not(.mito-sp-glass) .mito-sp-msg-row.is-ai .mito-sp-bubble {
    background: var(--mito-sp-env-bg); border: none;
    box-shadow: 5px 5px 11px var(--mito-sp-shadow-dark, rgba(0,0,0,0.18)), -5px -5px 11px var(--mito-sp-shadow-light, rgba(255,255,255,0.75));
  }

  .mito-sp-bstyle-standard.is-ai .mito-sp-bubble { border-bottom-left-radius: 5px; }
  .mito-sp-bstyle-standard.is-user .mito-sp-bubble { border-bottom-right-radius: 5px; }

  .mito-sp-bstyle-comic { align-items: flex-start !important; }
  .mito-sp-bstyle-comic .mito-sp-avatar { margin-top: 6px; border-radius: 50%; border-width: 1.5px; }
  .mito-sp-bstyle-comic .mito-sp-bubble { border-width: 1.5px; border-radius: 16px; }
  .mito-sp-bstyle-comic.is-ai .mito-sp-bubble::before {
    content: ""; position: absolute; top: 16px; left: -8px; width: 14px; height: 14px;
    background: inherit; border-left: 1.5px solid var(--mito-sp-border);
    border-bottom: 1.5px solid var(--mito-sp-border); transform: rotate(45deg); border-bottom-left-radius: 3px;
  }
  .mito-sp-bstyle-comic.is-user .mito-sp-bubble::before {
    content: ""; position: absolute; top: 16px; right: -8px; width: 14px; height: 14px;
    background: var(--mito-sp-user-bg);
    border-right: 1.5px solid color-mix(in srgb, var(--mito-sp-user-bg) 75%, rgba(255,255,255,0.35));
    border-top: 1.5px solid color-mix(in srgb, var(--mito-sp-user-bg) 75%, rgba(255,255,255,0.35));
    transform: rotate(45deg); border-top-right-radius: 3px;
  }

  .mito-sp-bstyle-vanguard { align-items: flex-start !important; gap: 0 !important; padding-top: 8px; }
  .mito-sp-bstyle-vanguard .mito-sp-avatar {
    position: relative; z-index: 3; width: 38px; height: 38px; border-radius: 13px; margin-top: -10px;
    border: 2px solid var(--mito-sp-accent);
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.22), 0 0 0 3px color-mix(in srgb, var(--mito-sp-bg) 88%, transparent);
  }
  .mito-sp-bstyle-vanguard.is-ai .mito-sp-avatar { margin-right: -14px; }
  .mito-sp-bstyle-vanguard.is-user .mito-sp-avatar { margin-left: -14px; }
  .mito-sp-bstyle-vanguard.is-ai .mito-sp-bubble {
    padding-left: 1.65rem; border-top-left-radius: 6px; border-top: 2px solid var(--mito-sp-accent);
  }
  .mito-sp-bstyle-vanguard.is-user .mito-sp-bubble {
    padding-right: 1.65rem; border-top-right-radius: 6px; border-top: 2px solid rgba(255, 255, 255, 0.45);
  }

  /* Bubble Metadata, Markdown & Code Cards */
  .mito-sp-bubble-meta {
    display: flex; align-items: center; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 0.45rem;
    font-family: var(--mito-sp-mono); font-size: 0.67rem; font-weight: 600;
    letter-spacing: 0.05em; text-transform: uppercase; opacity: 0.72;
  }
  .mito-sp-role-tag {
    padding: 0.08rem 0.4rem; border-radius: 5px; font-size: 0.6rem;
    background: color-mix(in srgb, var(--mito-sp-accent) 18%, transparent);
    border: 1px solid color-mix(in srgb, var(--mito-sp-accent) 42%, transparent);
  }
  .mito-sp-turn-context-pills { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-bottom: 0.5rem; max-width: 100%; }
  .mito-sp-mini-pill {
    font-family: var(--mito-sp-mono); font-size: 0.68rem; padding: 0.15rem 0.45rem;
    border-radius: 6px; background: rgba(0, 0, 0, 0.14);
    max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .mito-sp-bubble-body { font-size: 0.925rem; line-height: 1.62; word-break: break-word; min-width: 0; }
  .mito-sp-markdown { min-width: 0; max-width: 100%; }
  .mito-sp-md-p { margin: 0 0 0.65rem 0; }
  .mito-sp-md-p:last-child { margin-bottom: 0; }
  .mito-sp-md-h3, .mito-sp-md-h4 { margin: 0.5rem 0 0.35rem 0; line-height: 1.3; }
  .mito-sp-md-list { margin: 0.35rem 0 0.65rem 1.25rem; padding: 0; }
  .mito-sp-md-quote { margin: 0.5rem 0; padding-left: 0.75rem; border-left: 3px solid var(--mito-sp-accent); opacity: 0.88; }
  .mito-sp-md-link { color: inherit; text-decoration: underline; text-underline-offset: 2px; font-weight: 600; overflow-wrap: anywhere; }
  .mito-sp-inline-code {
    font-family: var(--mito-sp-mono); font-size: 0.84em; padding: 0.12rem 0.38rem;
    border-radius: 5px; background: rgba(128, 128, 128, 0.16);
    overflow-wrap: anywhere; word-break: break-word;
  }

  .mito-sp-code-card {
    width: 100%; max-width: 100%; min-width: 0;
    margin: 0.65rem 0; border-radius: 11px; overflow: hidden;
    border: 1px solid var(--mito-sp-border); background: rgba(10, 12, 18, 0.84); color: #e2e8f0;
  }
  .mito-sp-code-header {
    display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.4rem;
    padding: 0.4rem 0.75rem; min-width: 0;
    background: rgba(255, 255, 255, 0.05); border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    font-family: var(--mito-sp-mono); font-size: 0.7rem;
  }
  .mito-sp-code-lang { text-transform: uppercase; letter-spacing: 0.06em; opacity: 0.75; }
  .mito-sp-code-actions { display: flex; flex-wrap: wrap; gap: 0.35rem; }
  .mito-sp-code-btn {
    background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.14);
    color: #f8fafc; border-radius: 5px; padding: 0.14rem 0.45rem;
    font-family: var(--mito-sp-mono); font-size: 0.68rem; cursor: pointer;
  }
  .mito-sp-code-btn:hover { background: var(--mito-sp-accent); border-color: var(--mito-sp-accent); }
  .mito-sp-pre { margin: 0; padding: 0.85rem; max-width: 100%; overflow-x: auto; font-family: var(--mito-sp-mono); font-size: 0.82rem; line-height: 1.5; }
  .mito-sp-stream-cursor {
    display: inline-block; width: 7px; height: 15px; margin-left: 4px; vertical-align: text-bottom;
    background: var(--mito-sp-accent); border-radius: 2px; animation: mitoSpBlink 0.9s steps(2, start) infinite;
  }
  @keyframes mitoSpBlink { to { visibility: hidden; } }

  /* Citations, HITL & Micro-Toolbar */
  .mito-sp-citations { margin-top: 0.85rem; padding-top: 0.7rem; border-top: 1px solid var(--mito-sp-border); max-width: 100%; }
  .mito-sp-msg-row.is-user .mito-sp-citations { border-top-color: rgba(255, 255, 255, 0.22); }
  .mito-sp-citations-label {
    display: block; font-family: var(--mito-sp-mono); font-size: 0.66rem; font-weight: 700;
    letter-spacing: 0.07em; text-transform: uppercase; opacity: 0.72; margin-bottom: 0.45rem;
  }
  .mito-sp-citations-grid { display: flex; flex-wrap: wrap; gap: 0.45rem; max-width: 100%; }
  .mito-sp-citation-chip {
    display: inline-flex; align-items: stretch; max-width: 100%; min-width: 0; border-radius: 9px;
    border: 1px solid var(--mito-sp-border); background: rgba(128, 128, 128, 0.08);
    backdrop-filter: blur(8px); overflow: hidden; transition: border-color 0.2s ease, transform 0.15s ease;
  }
  .mito-sp-citation-chip:hover { border-color: var(--mito-sp-accent); transform: translateY(-1px); }
  .mito-sp-citation-open {
    display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.3rem 0.55rem;
    background: none; border: none; color: inherit; font-family: var(--mito-sp-mono);
    font-size: 0.72rem; cursor: pointer; max-width: 220px; min-width: 0;
  }
  .mito-sp-citation-idx {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 16px; height: 16px; padding: 0 4px; border-radius: 4px; flex-shrink: 0;
    font-size: 0.64rem; font-weight: 700; background: var(--mito-sp-accent); color: #ffffff;
  }
  .mito-sp-citation-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; min-width: 0; }
  .mito-sp-citation-score { font-size: 0.64rem; opacity: 0.65; flex-shrink: 0; }
  .mito-sp-citation-save {
    border: none; border-left: 1px solid var(--mito-sp-border); flex-shrink: 0;
    background: rgba(128, 128, 128, 0.06); color: inherit; padding: 0 0.45rem; font-size: 0.74rem; cursor: pointer;
  }
  .mito-sp-citation-save:hover { background: var(--mito-sp-accent); color: #ffffff; }

  .mito-sp-hitl-box {
    margin-top: 0.75rem; padding: 0.65rem 0.8rem; border-radius: 10px;
    border: 1px solid var(--mito-sp-border); background: rgba(128, 128, 128, 0.07);
    font-size: 0.8rem; overflow-wrap: anywhere;
  }
  .mito-sp-hitl-prompt { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; }
  .mito-sp-hitl-btns { display: flex; gap: 0.4rem; }
  .mito-sp-hitl-btn { border: none; border-radius: 6px; padding: 0.28rem 0.65rem; font-size: 0.74rem; font-weight: 600; cursor: pointer; color: #ffffff; }
  .mito-sp-hitl-btn.approve { background: #10b981; }
  .mito-sp-hitl-btn.deny { background: #ef4444; }
  .mito-sp-hitl-approved { color: #10b981; font-weight: 600; }
  .mito-sp-hitl-denied { color: #ef4444; font-weight: 600; }

  .mito-sp-msg-toolbar { display: flex; align-items: center; gap: 0.35rem; margin-top: 0.55rem; opacity: 0.7; }
  .mito-sp-micro-btn {
    background: none; border: 1px solid transparent; border-radius: 5px;
    padding: 0.12rem 0.4rem; font-family: var(--mito-sp-mono); font-size: 0.68rem; color: inherit; cursor: pointer;
  }
  .mito-sp-micro-btn:hover, .mito-sp-micro-btn.is-selected { border-color: var(--mito-sp-border); background: rgba(128, 128, 128, 0.1); }

  /* Empty State, Pagination & Thinking Stack */
  .mito-sp-empty-state {
    margin: auto; max-width: 520px; width: 100%; text-align: center; padding: 1.5rem 1rem;
    display: flex; flex-direction: column; align-items: center; gap: 0.65rem;
  }
  .mito-sp-empty-orb {
    width: 48px; height: 48px; border-radius: 16px; display: flex; align-items: center; justify-content: center;
    color: var(--mito-sp-accent); border: 1px solid var(--mito-sp-border); background: rgba(128, 128, 128, 0.06);
  }
  .mito-sp-empty-title { margin: 0; font-size: 1.15rem; font-weight: 700; }
  .mito-sp-empty-desc { margin: 0; font-size: 0.85rem; color: var(--mito-sp-muted); }
  .mito-sp-starter-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(190px, 100%), 1fr)); gap: 0.6rem; width: 100%; margin-top: 0.75rem; }
  .mito-sp-starter-card {
    text-align: left; padding: 0.7rem 0.85rem; border-radius: 12px; border: 1px solid var(--mito-sp-border);
    background: rgba(128, 128, 128, 0.05); color: var(--mito-sp-text); font-family: inherit; cursor: pointer;
    display: flex; flex-direction: column; gap: 0.2rem; transition: border-color 0.2s ease, transform 0.15s ease;
  }
  .mito-sp-starter-card:hover { border-color: var(--mito-sp-accent); transform: translateY(-1px); }
  .mito-sp-starter-card strong { font-size: 0.82rem; }
  .mito-sp-starter-card span { font-size: 0.74rem; color: var(--mito-sp-muted); }

  .mito-sp-load-more-row { display: flex; justify-content: center; }
  .mito-sp-load-more-btn {
    background: rgba(128, 128, 128, 0.06); border: 1px solid var(--mito-sp-border);
    border-radius: 999px; padding: 0.35rem 0.9rem; font-family: var(--mito-sp-mono);
    font-size: 0.72rem; color: var(--mito-sp-muted); cursor: pointer;
  }

  .mito-sp-thinking-stack {
    align-self: flex-start; display: flex; flex-direction: column; gap: 0.5rem;
    margin-left: 2.75rem; max-width: calc(100% - 2.75rem); min-width: 0;
  }
  .mito-sp-thinking-pill {
    display: inline-flex; align-items: center; gap: 0.6rem; padding: 0.65rem 1rem; max-width: 100%;
    border-radius: 14px; border: 1px solid var(--mito-sp-border); background: var(--mito-sp-ai-bg);
    font-family: var(--mito-sp-mono); font-size: 0.78rem; color: var(--mito-sp-muted);
  }
  .mito-sp-dot-pulse { display: inline-flex; gap: 3px; flex-shrink: 0; }
  .mito-sp-dot-pulse i {
    width: 5px; height: 5px; border-radius: 50%; background: var(--mito-sp-accent);
    animation: mitoSpPulse 1.2s infinite ease-in-out;
  }
  .mito-sp-dot-pulse i:nth-child(2) { animation-delay: 0.18s; }
  .mito-sp-dot-pulse i:nth-child(3) { animation-delay: 0.36s; }
  @keyframes mitoSpPulse {
    0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
    40% { transform: scale(1); opacity: 1; }
  }

  .mito-sp-activity-card {
    display: flex; align-items: center; gap: 0.6rem; padding: 0.55rem 0.85rem; max-width: 100%; min-width: 0;
    border-radius: 10px; border: 1px solid var(--mito-sp-border); background: rgba(128, 128, 128, 0.06);
    font-family: var(--mito-sp-mono); font-size: 0.72rem;
  }
  .mito-sp-activity-indicator { width: 8px; height: 8px; border-radius: 50%; background: #10b981; box-shadow: 0 0 8px #10b981; flex-shrink: 0; }
  .mito-sp-activity-meta { display: flex; flex-direction: column; min-width: 0; overflow-wrap: anywhere; }
  .mito-sp-activity-meta strong { color: var(--mito-sp-accent); }
  .mito-sp-activity-meta span { color: var(--mito-sp-muted); }

  /* Terminal Console & Popovers */
  .mito-sp-console {
    position: relative; z-index: 4; padding: 0.85rem 1.25rem 1rem 1.25rem;
    border-top: 1px solid var(--mito-sp-border);
    background: color-mix(in srgb, var(--mito-sp-bg) 86%, transparent);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
    display: flex; flex-direction: column; gap: 0.55rem; flex-shrink: 0; min-width: 0;
  }
  .mito-sp-console.is-dragging { outline: 2px dashed var(--mito-sp-accent); outline-offset: -4px; }
  .mito-sp-design-neumorphic:not(.mito-sp-glass) .mito-sp-console { background: var(--mito-sp-env-bg); border-top: none; }

  .mito-sp-console-error {
    display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0.45rem 0.75rem;
    border-radius: 8px; background: rgba(239, 68, 68, 0.12); border: 1px solid rgba(239, 68, 68, 0.35);
    color: #ef4444; font-family: var(--mito-sp-mono); font-size: 0.74rem; overflow-wrap: anywhere;
  }
  .mito-sp-console-error button { background: none; border: none; color: inherit; cursor: pointer; flex-shrink: 0; }
  .mito-sp-staged-files { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .mito-sp-file-chip {
    display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.22rem 0.55rem; max-width: 100%;
    border-radius: 7px; border: 1px solid var(--mito-sp-border); background: rgba(128, 128, 128, 0.1);
    font-family: var(--mito-sp-mono); font-size: 0.72rem;
  }
  .mito-sp-file-chip span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mito-sp-file-chip button { background: none; border: none; color: var(--mito-sp-accent); cursor: pointer; padding: 0; font-size: 0.74rem; flex-shrink: 0; }

  .mito-sp-dock-toolbar { display: flex; align-items: center; flex-wrap: wrap; gap: 0.45rem; min-width: 0; }
  .mito-sp-dock-btn {
    position: relative; height: 32px; min-width: 32px; max-width: 100%; padding: 0 0.55rem; border-radius: 9px;
    border: 1px solid var(--mito-sp-border); background: rgba(128, 128, 128, 0.06);
    color: var(--mito-sp-text); font-family: var(--mito-sp-mono); font-size: 0.73rem; font-weight: 600;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem;
    cursor: pointer; transition: border-color 0.2s ease, background-color 0.2s ease;
  }
  .mito-sp-dock-btn.is-pill { padding: 0 0.75rem; }
  .mito-sp-dock-btn.is-pill > span:not(.mito-sp-dock-badge) {
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .mito-sp-dock-btn:hover:not(:disabled), .mito-sp-dock-btn.is-active { border-color: var(--mito-sp-accent); color: var(--mito-sp-accent); }
  .mito-sp-design-neumorphic:not(.mito-sp-glass) .mito-sp-dock-btn {
    background: var(--mito-sp-env-bg); border: none;
    box-shadow: 3px 3px 6px var(--mito-sp-shadow-dark, rgba(0,0,0,0.18)), -3px -3px 6px var(--mito-sp-shadow-light, rgba(255,255,255,0.75));
  }
  .mito-sp-dock-badge {
    position: absolute; top: -5px; right: -5px; min-width: 16px; height: 16px; padding: 0 4px;
    border-radius: 999px; background: var(--mito-sp-accent); color: #ffffff;
    font-size: 0.62rem; font-weight: 700; display: flex; align-items: center; justify-content: center;
  }
  .mito-sp-context-active-hint { margin-left: auto; font-family: var(--mito-sp-mono); font-size: 0.68rem; color: var(--mito-sp-accent); opacity: 0.88; }

  .mito-sp-popover-anchor { position: relative; min-width: 0; }
  .mito-sp-clickaway { position: fixed; inset: 0; z-index: 90; }
  .mito-sp-popover {
    position: absolute; bottom: calc(100% + 8px); left: 0; min-width: 260px; max-width: 320px; max-height: 280px;
    overflow-y: auto; padding: 0.45rem; border-radius: 14px; border: 1px solid var(--mito-sp-border);
    background: var(--mito-sp-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.22); z-index: 95; display: flex; flex-direction: column; gap: 0.25rem;
  }
  .mito-sp-popover-item {
    text-align: left; padding: 0.5rem 0.65rem; border-radius: 9px; border: none;
    background: transparent; color: var(--mito-sp-text); font-family: inherit; cursor: pointer;
    display: flex; flex-direction: column; gap: 0.15rem;
  }
  .mito-sp-popover-item:hover, .mito-sp-popover-item.is-selected { background: rgba(128, 128, 128, 0.12); }
  .mito-sp-popover-item-title { display: flex; align-items: center; gap: 0.4rem; font-size: 0.82rem; font-weight: 600; }
  .mito-sp-popover-item-desc { font-size: 0.72rem; color: var(--mito-sp-muted); }

  .mito-sp-links-popover { width: 290px; padding: 0.75rem; gap: 0.55rem; }
  .mito-sp-links-header { display: flex; justify-content: space-between; align-items: center; font-family: var(--mito-sp-mono); font-size: 0.72rem; font-weight: 700; }
  .mito-sp-links-clear { background: none; border: none; color: #ef4444; font-family: var(--mito-sp-mono); font-size: 0.7rem; cursor: pointer; }
  .mito-sp-links-input-row { display: flex; gap: 0.35rem; min-width: 0; }
  .mito-sp-links-input-row input {
    flex: 1; min-width: 0; padding: 0.4rem 0.55rem; border-radius: 7px; border: 1px solid var(--mito-sp-border);
    background: rgba(128, 128, 128, 0.06); color: var(--mito-sp-text);
    font-family: var(--mito-sp-mono); font-size: 0.74rem; outline: none;
  }
  .mito-sp-links-input-row button {
    padding: 0 0.65rem; border-radius: 7px; border: none; flex-shrink: 0;
    background: var(--mito-sp-accent); color: #ffffff; font-weight: 700; cursor: pointer;
  }
  .mito-sp-links-err { color: #ef4444; font-size: 0.7rem; }
  .mito-sp-links-list { display: flex; flex-direction: column; gap: 0.3rem; max-height: 150px; overflow-y: auto; }
  .mito-sp-links-empty { font-size: 0.72rem; color: var(--mito-sp-muted); text-align: center; padding: 0.35rem 0; }
  .mito-sp-link-row {
    display: flex; align-items: center; justify-content: space-between; gap: 0.4rem;
    padding: 0.3rem 0.5rem; border-radius: 6px; background: rgba(128, 128, 128, 0.07);
    font-family: var(--mito-sp-mono); font-size: 0.7rem; min-width: 0;
  }
  .mito-sp-link-row span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; min-width: 0; }
  .mito-sp-link-row button { background: none; border: none; color: #ef4444; cursor: pointer; flex-shrink: 0; }

  .mito-sp-input-row { display: flex; align-items: flex-end; gap: 0.65rem; min-width: 0; }
  .mito-sp-textarea {
    flex: 1; min-width: 0; padding: 0.78rem 1rem; border-radius: 13px; border: 1.5px solid var(--mito-sp-border);
    background: rgba(128, 128, 128, 0.04); color: var(--mito-sp-text); font-family: var(--mito-sp-mono);
    font-size: 0.88rem; line-height: 1.48; resize: none; max-height: 130px; outline: none;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }
  .mito-sp-design-neumorphic:not(.mito-sp-glass) .mito-sp-textarea {
    background: var(--mito-sp-env-bg); border: none;
    box-shadow: inset 3px 3px 7px var(--mito-sp-shadow-dark, rgba(0,0,0,0.18)), inset -3px -3px 7px var(--mito-sp-shadow-light, rgba(255,255,255,0.75));
  }
  .mito-sp-design-skeuomorphic:not(.mito-sp-glass) .mito-sp-textarea {
    background: rgba(0, 0, 0, 0.05); box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.14), 0 1px 0 rgba(255, 255, 255, 0.65);
  }
  .mito-sp-dark.mito-sp-design-skeuomorphic:not(.mito-sp-glass) .mito-sp-textarea {
    background: rgba(0, 0, 0, 0.35); box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.6), 0 1px 0 rgba(255, 255, 255, 0.1);
  }
  .mito-sp-textarea:focus {
    border-color: var(--mito-sp-accent);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--mito-sp-accent) 20%, transparent);
  }
  .mito-sp-send-btn {
    height: 44px; min-width: 48px; padding: 0 1rem; border-radius: 13px; border: none;
    background: var(--mito-sp-accent); color: #ffffff; font-family: var(--mito-sp-mono);
    font-weight: 700; display: inline-flex; align-items: center; justify-content: center;
    cursor: pointer; flex-shrink: 0; transition: transform 0.15s ease, opacity 0.2s ease, box-shadow 0.2s ease;
  }
  .mito-sp-send-btn:hover:not(:disabled) {
    transform: translateY(-1px); box-shadow: 0 8px 18px color-mix(in srgb, var(--mito-sp-accent) 34%, transparent);
  }
  .mito-sp-send-btn:disabled { opacity: 0.45; cursor: not-allowed; }
  .mito-sp-send-btn.is-stop { background: #ef4444; }

  @media (max-width: 768px) {
    .mito-sp-header { padding: 0.75rem 1rem; flex-wrap: wrap; }
    .mito-sp-window { padding: 1rem; gap: 1rem; }
    .mito-sp-msg-row { max-width: 95%; }
    .mito-sp-console { padding: 0.7rem 0.9rem; }
    .mito-sp-context-active-hint { width: 100%; margin-left: 0; }
  }

  /* Mobile-Only Viewport Safeguards (<= 640px; Desktop & Tablet Untouched) */
  @media (max-width: 640px) {
    .mito-sp-root { border-radius: 18px; }
    .mito-sp-design-neumorphic { border-radius: 20px; }
    .mito-sp-design-neumorphic:not(.mito-sp-glass) .mito-sp-window {
      margin: 0.55rem 0.65rem 0 0.65rem; border-radius: 14px;
    }
    .mito-sp-header { padding: 0.75rem 0.85rem; gap: 0.65rem; }
    .mito-sp-header-brand { gap: 0.65rem; max-width: 100%; }
    .mito-sp-header-right { flex-wrap: wrap; max-width: 100%; gap: 0.4rem; }
    .mito-sp-title { font-size: 0.96rem; }
    .mito-sp-subtitle { font-size: 0.72rem; }

    .mito-sp-window { padding: 0.85rem 0.75rem; gap: 0.95rem; }
    .mito-sp-msg-row { max-width: 100%; gap: 0.55rem; }
    .mito-sp-avatar { width: 30px; height: 30px; border-radius: 10px; }
    .mito-sp-bubble { min-width: 0; padding: 0.8rem 0.9rem; border-radius: 15px; }
    .mito-sp-bubble-body { font-size: 0.875rem; line-height: 1.56; }

    .mito-sp-bstyle-vanguard .mito-sp-avatar {
      width: 32px; height: 32px; border-radius: 11px; margin-top: -8px;
    }
    .mito-sp-bstyle-vanguard.is-ai .mito-sp-avatar { margin-right: -10px; }
    .mito-sp-bstyle-vanguard.is-user .mito-sp-avatar { margin-left: -10px; }
    .mito-sp-bstyle-vanguard.is-ai .mito-sp-bubble { padding-left: 1.2rem; }
    .mito-sp-bstyle-vanguard.is-user .mito-sp-bubble { padding-right: 1.2rem; }

    .mito-sp-pre { padding: 0.65rem; font-size: 0.75rem; }
    .mito-sp-citation-open { max-width: 185px; }
    .mito-sp-thinking-stack { margin-left: 0.4rem; max-width: calc(100% - 0.4rem); }
    .mito-sp-thinking-pill { padding: 0.55rem 0.8rem; font-size: 0.73rem; }

    .mito-sp-console { padding: 0.68rem 0.75rem 0.8rem; gap: 0.5rem; }
    .mito-sp-dock-toolbar { position: relative; gap: 0.38rem; }
    .mito-sp-popover-anchor { position: static; }
    .mito-sp-popover,
    .mito-sp-links-popover {
      left: 0; right: 0; width: auto; min-width: 0; max-width: 100%;
    }
    .mito-sp-dock-btn { height: 30px; min-width: 30px; font-size: 0.69rem; padding: 0 0.5rem; }
    .mito-sp-dock-btn.is-pill { padding: 0 0.6rem; max-width: calc(100vw - 4rem); }
    .mito-sp-dock-btn.is-pill > span:not(.mito-sp-dock-badge) { max-width: 135px; }

    .mito-sp-input-row { gap: 0.5rem; }
    /* 16px prevents iOS Safari automatic zoom-in on input focus */
    .mito-sp-textarea,
    .mito-sp-links-input-row input { font-size: 16px; }
    .mito-sp-textarea { padding: 0.62rem 0.8rem; }
    .mito-sp-send-btn { height: 42px; min-width: 44px; padding: 0 0.8rem; }
  }
`;

/* -------------------------------------------------------------------------- */
/* HMR-SAFE SPORTELLO CONTEXT                                                 */
/* -------------------------------------------------------------------------- */

interface SportelloContextValue {
  messages: SportelloMessageData[];
  isAiTyping: boolean;
  darkMode: boolean;
  design: SportelloDesignVariant;
  trueGlass: boolean;
  bubbleStyle: SportelloBubbleStyle;
  inputValue: string;
  setInputValue: (val: string) => void;
  attachments: SportelloAttachment[];
  addFiles: (files: File[]) => Promise<void>;
  removeAttachment: (id: string) => void;
  hyperlinks: string[];
  setHyperlinks: (urls: string[]) => void;
  activeToolId?: string;
  setActiveToolId: (id?: string) => void;
  submitPrompt: (overridePrompt?: string) => Promise<void>;
  stopGeneration: () => void;
  exportTranscript: (format?: "markdown" | "json") => string;
  openArtifactViewer: (artifact: SportelloArtifact) => void;
  triggerArtifactSave: (artifact: SportelloArtifact, message?: SportelloMessageData) => void;
  assistantAvatar?: ReactNode;
  userAvatar?: ReactNode;
  systemAvatar?: ReactNode;
  thinkingIndicator?: ReactNode;
  agentActivity?: SportelloAgentActivity | null;
  preFlightTitle?: ReactNode;
  preFlightDescription?: ReactNode;
  starterPrompts?: SportelloPromptOption[];
  promptOptions?: SportelloPromptOption[];
  toolOptions?: SportelloPromptOption[];
  consoleActions?: ReactNode;
  maxFileSizeMB: number;
  maxUrlCount: number;
  readOnly: boolean;
  errorBanner: string | null;
  setErrorBanner: (err: string | null) => void;
  renderMarkdown?: (content: string, message: SportelloMessageData) => ReactNode;
  enableCopy: boolean;
  enableFeedback: boolean;
  onMessageCopy?: (content: string, message: SportelloMessageData) => void;
  onMessageFeedback?: (
    messageId: string,
    feedback: "positive" | "negative",
    message: SportelloMessageData
  ) => void;
  onToolApproval?: (toolName: string, approved: boolean, message: SportelloMessageData) => void;
  systemAuthTag: string;
  initialPageSize: number;
}

const SPORTELLO_CTX_KEY = "__MITO_SPORTELLO_CONTEXT__";

const SportelloContext: React.Context<SportelloContextValue | undefined> =
  ((globalThis as Record<string, unknown>)[SPORTELLO_CTX_KEY] as
    | React.Context<SportelloContextValue | undefined>
    | undefined) ??
  (() => {
    const created = createContext<SportelloContextValue | undefined>(undefined);
    (globalThis as Record<string, unknown>)[SPORTELLO_CTX_KEY] = created;
    return created;
  })();

/**
- @function useOptionalSportelloContext
- @description Non-throwing context reader returning `undefined` when mounted outside `<AISportello>` or `<AISportello.Root>`.
 */
export const useOptionalSportelloContext = (): SportelloContextValue | undefined =>
  useContext(SportelloContext);

/**
- @function useSportelloContext
- @description Hook providing child subcomponents access to the active `AISportello` state and dispatchers.
 */
export const useSportelloContext = (): SportelloContextValue => {
  const ctx = useContext(SportelloContext);
  if (!ctx) {
    throw new Error(
      "[Mito UI - AISportello] Subcomponents must be rendered inside <AISportello> or <AISportello.Root>."
    );
  }
  return ctx;
};

/* -------------------------------------------------------------------------- */
/* COMPOSITE SUBCOMPONENTS                                                    */
/* -------------------------------------------------------------------------- */

/**
- @component SportelloHeader
- @description Executive header bar for `AISportello` featuring 4-way `logoPosition` placement,
- engine metadata, cumulative token telemetry, 1-click Markdown transcript export, and custom action slots.
 */
export const SportelloHeader = forwardRef<HTMLDivElement, SportelloHeaderProps>(
  (
    {
      title = "Prometheus",
      subtitle,
      statusBadge,
      logo,
      logoWidth,
      logoHeight,
      logoPosition = "left",
      showExportButton = true,
      showTokenCounter = true,
      headerActions,
      asChild = false,
      className = "",
      children,
      ...props
    },
    ref
  ): JSX.Element => {
    const { messages, exportTranscript } = useSportelloContext();
    const RootEl = asChild ? Slot : "div";

    const totalTokens = useMemo(
      () => messages.reduce((sum, m) => sum + (m.tokenUsage?.totalTokens || 0), 0),
      [messages]
    );

    const resolvedW = typeof logoWidth === "number" ? `${logoWidth}px` : logoWidth;
    const resolvedH = typeof logoHeight === "number" ? `${logoHeight}px` : logoHeight;

    const logoEl = logo ? (
      <div className="mito-sp-header-logo" style={{ width: resolvedW, height: resolvedH }}>
        {logo}
      </div>
    ) : null;

    return (
      <RootEl ref={ref} className={`mito-sp-header ${className}`.trim()} {...props}>
        <div className={`mito-sp-header-brand mito-sp-logo-${logoPosition}`}>
          {(logoPosition === "left" || logoPosition === "top") && logoEl}
          <div className="mito-sp-header-titles">
            <div className="mito-sp-header-title-row">
              {title && <h3 className="mito-sp-title">{title}</h3>}
              {statusBadge && <span className="mito-sp-status-pill">{statusBadge}</span>}
            </div>
            {subtitle && <div className="mito-sp-subtitle">{subtitle}</div>}
          </div>
          {(logoPosition === "right" || logoPosition === "bottom") && logoEl}
        </div>

        <div className="mito-sp-header-right">
          {showTokenCounter && totalTokens > 0 && (
            <span className="mito-sp-token-pill" title="Cumulative Session Tokens">
              {totalTokens.toLocaleString()} tok
            </span>
          )}
          {showExportButton && (
            <button
              type="button"
              className="mito-sp-toolbar-btn"
              disabled={messages.length === 0}
              onClick={() => exportTranscript("markdown")}
              title="Export Session Transcript (.md)"
            >
              Export
            </button>
          )}
          {headerActions}
          {children}
        </div>
      </RootEl>
    );
  }
);
SportelloHeader.displayName = "SportelloHeader";

/**
- @component SportelloMessage
- @description Renders a single fluidly animated conversational node supporting `'standard'`, `'comic'`,
- and `'vanguard'` bubble geometries, custom role avatars, HITL tool approvals, and interactive RAG citation chips.
 */
export const SportelloMessage = forwardRef<HTMLDivElement, SportelloMessageProps>(
  (
    { message, bubbleStyle: bubbleOverride, avatar, isLatest = false, className = "", ...props },
    ref
  ): JSX.Element => {
    const {
      bubbleStyle: contextBubbleStyle,
      isAiTyping,
      assistantAvatar,
      userAvatar,
      systemAvatar,
      openArtifactViewer,
      triggerArtifactSave,
      renderMarkdown,
      enableCopy,
      enableFeedback,
      onMessageCopy,
      onMessageFeedback,
      onToolApproval,
      systemAuthTag,
    } = useSportelloContext();

    const [copied, setCopied] = useState(false);
    const [feedbackGiven, setFeedbackGiven] = useState<"positive" | "negative" | null>(null);
    const [hitlStatus, setHitlStatus] = useState<"pending" | "approved" | "denied">("pending");

    const isUser = message.role === "USER";
    const isSystem = message.role === "SYSTEM";
    const activeStyle = bubbleOverride || contextBubbleStyle;

    const rawContent = message.content || "";
    const safeAuthTag = escapeRegExp(systemAuthTag);
    const hitlMatchRegex = new RegExp(`<${safeAuthTag}>(.*?)<\\/${safeAuthTag}>`);
    const hitlStripRegex = new RegExp(`<${safeAuthTag}>[\\s\\S]*?<\\/${safeAuthTag}>`, "g");

    const hitlMatch = rawContent.match(hitlMatchRegex);
    const hitlToolRaw = hitlMatch ? hitlMatch[1] : null;
    const isPreApproved = hitlToolRaw?.startsWith("approved_");
    const hitlToolName = isPreApproved ? hitlToolRaw?.slice(9) : hitlToolRaw;
    const cleanDisplayContent = rawContent.replace(hitlStripRegex, "").trim();

    const resolvedAvatar =
      avatar ??
      (isUser ? (
        userAvatar ?? <UserDefaultAvatarIcon />
      ) : isSystem ? (
        systemAvatar ?? <TesseractAvatarIcon />
      ) : (
        assistantAvatar ?? (
          <TesseractAvatarIcon
            spinning={Boolean((isAiTyping && isLatest) || message.isStreaming)}
          />
        )
      ));

    const speakerLabel =
      message.senderName || (isUser ? "YOU" : isSystem ? "SYSTEM" : "SPORTELLO AI");

    const formattedTime = useMemo(() => {
      const d = new Date(message.createdAt || Date.now());
      return Number.isNaN(d.getTime())
        ? ""
        : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }, [message.createdAt]);

    return (
      <div
        ref={ref}
        className={`mito-sp-msg-row ${
          isUser ? "is-user" : "is-ai"
        } mito-sp-bstyle-${activeStyle} ${className}`.trim()}
        {...props}
      >
        {!isUser && (
          <div className="mito-sp-avatar mito-sp-avatar-ai" aria-hidden="true">
            {resolvedAvatar}
          </div>
        )}

        <div className="mito-sp-bubble">
          <div className="mito-sp-bubble-meta">
            <span className="mito-sp-speaker">{speakerLabel}</span>
            {formattedTime && <span className="mito-sp-time">• {formattedTime}</span>}
            {!isUser && message.agentRole && message.agentRole !== "STANDARD" && (
              <span className="mito-sp-role-tag">{message.agentRole}</span>
            )}
            {message.tokenUsage && (
              <span className="mito-sp-msg-tokens">{message.tokenUsage.totalTokens} tok</span>
            )}
          </div>

          {message.attachedFileNames?.length || message.attachedLinks?.length ? (
            <div className="mito-sp-turn-context-pills">
              {message.attachedFileNames?.map((fn, i) => (
                <span key={`f-${i}`} className="mito-sp-mini-pill">
                  🖇️ {fn}
                </span>
              ))}
              {message.attachedLinks?.map((lnk, i) => (
                <span key={`l-${i}`} className="mito-sp-mini-pill" title={lnk}>
                  🔗 {lnk.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]}
                </span>
              ))}
            </div>
          ) : null}

          <div className="mito-sp-bubble-body">
            {renderMarkdown ? (
              renderMarkdown(cleanDisplayContent, message)
            ) : (
              <BuiltInMessageRenderer
                content={cleanDisplayContent}
                message={message}
                onInspectArtifact={openArtifactViewer}
                onSaveArtifact={(art) => triggerArtifactSave(art, message)}
              />
            )}
            {message.isStreaming && <span className="mito-sp-stream-cursor" aria-hidden="true" />}
          </div>

          {hitlToolName && !isUser && (
            <div className="mito-sp-hitl-box">
              {isPreApproved || hitlStatus === "approved" ? (
                <span className="mito-sp-hitl-approved">✓ Action Approved: {hitlToolName}</span>
              ) : hitlStatus === "denied" ? (
                <span className="mito-sp-hitl-denied">✕ Action Declined: {hitlToolName}</span>
              ) : (
                <div className="mito-sp-hitl-prompt">
                  <span>
                    Authorize execution of <strong>{hitlToolName}</strong>?
                  </span>
                  <div className="mito-sp-hitl-btns">
                    <button
                      type="button"
                      className="mito-sp-hitl-btn approve"
                      onClick={() => {
                        setHitlStatus("approved");
                        onToolApproval?.(hitlToolName, true, message);
                      }}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="mito-sp-hitl-btn deny"
                      onClick={() => {
                        setHitlStatus("denied");
                        onToolApproval?.(hitlToolName, false, message);
                      }}
                    >
                      Deny
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {message.contextSources && message.contextSources.length > 0 && (
            <div className="mito-sp-citations">
              <span className="mito-sp-citations-label">Retrieved Sources & Artifacts</span>
              <div className="mito-sp-citations-grid">
                {message.contextSources.map((src, idx) => (
                  <div key={src.id || idx} className="mito-sp-citation-chip">
                    <button
                      type="button"
                      className="mito-sp-citation-open"
                      onClick={() => openArtifactViewer(src)}
                      title={`Inspect ${src.label || src.uri}`}
                    >
                      <span className="mito-sp-citation-idx">{idx + 1}</span>
                      <ArtifactTypeIcon type={src.type} />
                      <span className="mito-sp-citation-name">
                        {src.label || src.uri.split("/").pop() || src.type.toUpperCase()}
                      </span>
                      {typeof src.score === "number" && (
                        <span className="mito-sp-citation-score">
                          {Math.round(src.score * 100)}%
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      className="mito-sp-citation-save"
                      onClick={() => triggerArtifactSave(src, message)}
                      title="Save / Download Artifact"
                      aria-label={`Save ${src.label || src.id}`}
                    >
                      ↓
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!isUser && !message.isStreaming && (enableCopy || enableFeedback) && (
            <div className="mito-sp-msg-toolbar">
              {enableCopy && (
                <button
                  type="button"
                  className="mito-sp-micro-btn"
                  onClick={() => {
                    navigator.clipboard?.writeText(cleanDisplayContent);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                    onMessageCopy?.(cleanDisplayContent, message);
                  }}
                >
                  {copied ? "Copied" : "Copy"}
                </button>
              )}
              {enableFeedback && (
                <>
                  <button
                    type="button"
                    aria-label="Helpful response"
                    className={`mito-sp-micro-btn ${
                      feedbackGiven === "positive" ? "is-selected" : ""
                    }`}
                    onClick={() => {
                      setFeedbackGiven("positive");
                      onMessageFeedback?.(message.id, "positive", message);
                    }}
                  >
                    👍
                  </button>
                  <button
                    type="button"
                    aria-label="Unhelpful response"
                    className={`mito-sp-micro-btn ${
                      feedbackGiven === "negative" ? "is-selected" : ""
                    }`}
                    onClick={() => {
                      setFeedbackGiven("negative");
                      onMessageFeedback?.(message.id, "negative", message);
                    }}
                  >
                    👎
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {isUser && (
          <div className="mito-sp-avatar mito-sp-avatar-user" aria-hidden="true">
            {resolvedAvatar}
          </div>
        )}
      </div>
    );
  }
);
SportelloMessage.displayName = "SportelloMessage";

/**
- @component SportelloWindow
- @description Glossy glassmorphic chat viewport featuring macOS-inspired variant scrollbars,
- pagination for large RAG histories, starter prompt cards, live agentic tool telemetry, and fluid bubble animations.
 */
export const SportelloWindow = forwardRef<HTMLDivElement, SportelloWindowProps>(
  (
    {
      ariaLabel = "AI Conversation History",
      bubbleStyle: windowBubbleOverride,
      emptyState,
      preFlightTitle: windowPreFlightTitle,
      preFlightDescription: windowPreFlightDescription,
      asChild = false,
      className = "",
      children,
      ...props
    },
    ref
  ): JSX.Element => {
    const {
      messages,
      isAiTyping,
      thinkingIndicator,
      agentActivity,
      preFlightTitle: contextPreFlightTitle,
      preFlightDescription: contextPreFlightDescription,
      starterPrompts,
      submitPrompt,
      initialPageSize,
    } = useSportelloContext();

    const resolvedPreFlightTitle =
      windowPreFlightTitle !== undefined ? windowPreFlightTitle : contextPreFlightTitle;
    const resolvedPreFlightDescription =
      windowPreFlightDescription !== undefined
        ? windowPreFlightDescription
        : contextPreFlightDescription;

    const [visibleLimit, setVisibleLimit] = useState<number>(initialPageSize);
    const windowElRef = useRef<HTMLDivElement | null>(null);
    const hasMountedRef = useRef<boolean>(false);

    useEffect(() => {
      const container = windowElRef.current;
      if (!container) return;

      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        container.scrollTop = container.scrollHeight;
        return;
      }

      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth",
      });
    }, [messages.length, isAiTyping, agentActivity?.id]);

    const visibleMessages = useMemo(
      () => messages.slice(-visibleLimit),
      [messages, visibleLimit]
    );
    const hasOlderMessages = messages.length > visibleLimit;
    const isStreamingAlreadyRendered =
      messages.length > 0 && Boolean(messages[messages.length - 1]?.isStreaming);

    const RootEl = asChild ? Slot : "div";

    return (
      <RootEl
        ref={(node: HTMLDivElement | null) => {
          windowElRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
        }}
        role="log"
        aria-live="polite"
        aria-atomic="false"
        aria-label={ariaLabel}
        className={`mito-sp-window mito-sp-scroll ${className}`.trim()}
        {...props}
      >
        {hasOlderMessages && (
          <div className="mito-sp-load-more-row">
            <button
              type="button"
              className="mito-sp-load-more-btn"
              onClick={() => setVisibleLimit((prev) => prev + initialPageSize)}
            >
              ↑ Load Previous Messages ({messages.length - visibleLimit} earlier)
            </button>
          </div>
        )}

        {children ? (
          children
        ) : messages.length === 0 ? (
          emptyState || (
            <div className="mito-sp-empty-state">
              <div className="mito-sp-empty-orb">
                <TesseractAvatarIcon />
              </div>
              {resolvedPreFlightTitle && (
                <h4 className="mito-sp-empty-title">{resolvedPreFlightTitle}</h4>
              )}
              {resolvedPreFlightDescription && (
                <p className="mito-sp-empty-desc">{resolvedPreFlightDescription}</p>
              )}
              {starterPrompts && starterPrompts.length > 0 && (
                <div className="mito-sp-starter-grid">
                  {starterPrompts.map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      className="mito-sp-starter-card"
                      onClick={() => void submitPrompt(sp.prompt || sp.label)}
                    >
                      <strong>{sp.label}</strong>
                      {sp.description && <span>{sp.description}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )
        ) : (
          visibleMessages.map((msg, idx) => (
            <SportelloMessage
              key={msg.id}
              message={msg}
              bubbleStyle={windowBubbleOverride}
              isLatest={idx === visibleMessages.length - 1}
            />
          ))
        )}

        {isAiTyping && !isStreamingAlreadyRendered && (
          <div className="mito-sp-thinking-stack" role="status" aria-label="Assistant is thinking">
            <div className="mito-sp-thinking-pill">
              <span className="mito-sp-dot-pulse" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span>{thinkingIndicator || "Synthesizing multimodal context..."}</span>
            </div>

            {agentActivity && agentActivity.state === "RUNNING" && (
              <div className="mito-sp-activity-card">
                <div className="mito-sp-activity-indicator" />
                <div className="mito-sp-activity-meta">
                  <strong>Action: {agentActivity.toolName}</strong>
                  {agentActivity.thoughtLog && <span>{agentActivity.thoughtLog}</span>}
                </div>
              </div>
            )}
          </div>
        )}
      </RootEl>
    );
  }
);
SportelloWindow.displayName = "SportelloWindow";

/**
- @component TerminalActionButton
- @description Reusable tactile action button primitive inside `TerminalConsole` for custom tools, drawers, or workflows.
 */
export const TerminalActionButton = forwardRef<HTMLButtonElement, TerminalActionButtonProps>(
  ({ badgeCount, isActive = false, label, className = "", children, ...props }, ref): JSX.Element => (
    <button
      ref={ref}
      type="button"
      className={`mito-sp-dock-btn ${label ? "is-pill" : ""} ${
        isActive ? "is-active" : ""
      } ${className}`.trim()}
      {...props}
    >
      {children}
      {label && <span>{label}</span>}
      {typeof badgeCount === "number" && badgeCount > 0 && (
        <span className="mito-sp-dock-badge">{badgeCount}</span>
      )}
    </button>
  )
);
TerminalActionButton.displayName = "TerminalActionButton";

/**
- @component PromptToolDropdown
- @description Composable popover dropdown for `TerminalConsole` enabling 1-click prompt template insertion or active tool switching.
 */
export const PromptToolDropdown = forwardRef<HTMLDivElement, PromptToolDropdownProps>(
  (
    { label = "Prompt Options", options, mode = "prompt", onSelect, icon, className = "", ...props },
    ref
  ): JSX.Element | null => {
    const { setInputValue, activeToolId, setActiveToolId, readOnly } = useSportelloContext();
    const [open, setOpen] = useState(false);

    const activeOption = useMemo(
      () => (mode === "tool" ? options.find((o) => o.id === activeToolId) : undefined),
      [mode, options, activeToolId]
    );

    if (!options || options.length === 0) return null;

    return (
      <div ref={ref} className={`mito-sp-popover-anchor ${className}`.trim()} {...props}>
        <TerminalActionButton
          disabled={readOnly}
          isActive={open || Boolean(activeOption)}
          label={activeOption ? activeOption.label : label}
          onClick={() => setOpen((p) => !p)}
        >
          {icon || (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
            </svg>
          )}
        </TerminalActionButton>

        {open && (
          <>
            <div className="mito-sp-clickaway" onClick={() => setOpen(false)} />
            <div className="mito-sp-popover mito-sp-scroll" role="menu">
              {options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="menuitem"
                  className={`mito-sp-popover-item ${activeToolId === opt.id ? "is-selected" : ""}`}
                  onClick={() => {
                    if (mode === "tool") {
                      setActiveToolId(activeToolId === opt.id ? undefined : opt.id);
                    } else {
                      setInputValue(opt.prompt || opt.label);
                    }
                    onSelect?.(opt);
                    setOpen(false);
                  }}
                >
                  <div className="mito-sp-popover-item-title">
                    {opt.icon}
                    <span>{opt.label}</span>
                  </div>
                  {opt.description && (
                    <span className="mito-sp-popover-item-desc">{opt.description}</span>
                  )}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }
);
PromptToolDropdown.displayName = "PromptToolDropdown";

/**
- @component FileAttachButton
- @description Tactile `ActionButton` triggering multi-file attachment validation and hidden system context injection.
 */
export const FileAttachButton = forwardRef<HTMLButtonElement, FileAttachButtonProps>(
  ({ accept, multiple = true, title = "Attach Files to Context", ...props }, ref): JSX.Element => {
    const { attachments, addFiles, readOnly } = useSportelloContext();
    const inputRef = useRef<HTMLInputElement | null>(null);

    return (
      <>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          style={{ display: "none" }}
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              void addFiles(Array.from(e.target.files));
            }
            if (inputRef.current) inputRef.current.value = "";
          }}
        />
        <TerminalActionButton
          ref={ref}
          title={title}
          disabled={readOnly}
          isActive={attachments.length > 0}
          badgeCount={attachments.length}
          onClick={() => inputRef.current?.click()}
          {...props}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
          </svg>
        </TerminalActionButton>
      </>
    );
  }
);
FileAttachButton.displayName = "FileAttachButton";

/**
- @component LinkAttachButton
- @description Tactile `ActionButton` + glassmorphic URL manager popover that validates and injects hyperlinks into the hidden system context.
 */
export const LinkAttachButton = forwardRef<HTMLDivElement, LinkAttachButtonProps>(
  ({ buttonTitle = "Attach Web Links for Context", className = "", ...props }, ref): JSX.Element => {
    const { hyperlinks, setHyperlinks, maxUrlCount, readOnly } = useSportelloContext();
    const [open, setOpen] = useState(false);
    const [urlDraft, setUrlDraft] = useState("");
    const [localErr, setLocalErr] = useState("");

    const handleAddUrl = (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      setLocalErr("");
      const trimmed = urlDraft.trim();
      if (!trimmed) return;

      try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          setLocalErr("Enter a valid http:// or https:// URL.");
          return;
        }
      } catch {
        setLocalErr("Enter a valid http:// or https:// URL.");
        return;
      }

      if (hyperlinks.length >= maxUrlCount) {
        setLocalErr(`Maximum of ${maxUrlCount} web links reached.`);
        return;
      }
      if (hyperlinks.includes(trimmed)) {
        setLocalErr("Link already attached.");
        return;
      }

      setHyperlinks([...hyperlinks, trimmed]);
      setUrlDraft("");
    };

    return (
      <div ref={ref} className={`mito-sp-popover-anchor ${className}`.trim()} {...props}>
        <TerminalActionButton
          title={buttonTitle}
          disabled={readOnly}
          isActive={open || hyperlinks.length > 0}
          badgeCount={hyperlinks.length}
          onClick={() => {
            setOpen((p) => !p);
            setLocalErr("");
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
        </TerminalActionButton>

        {open && (
          <>
            <div className="mito-sp-clickaway" onClick={() => setOpen(false)} />
            <div className="mito-sp-popover mito-sp-links-popover">
              <div className="mito-sp-links-header">
                <span>
                  Web Context ({hyperlinks.length}/{maxUrlCount})
                </span>
                {hyperlinks.length > 0 && (
                  <button
                    type="button"
                    className="mito-sp-links-clear"
                    onClick={() => setHyperlinks([])}
                  >
                    Clear All
                  </button>
                )}
              </div>

              <div className="mito-sp-links-input-row">
                <input
                  type="url"
                  placeholder="https://docs.example.com"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddUrl();
                    }
                  }}
                />
                <button type="button" onClick={() => handleAddUrl()} disabled={!urlDraft.trim()}>
                  +
                </button>
              </div>

              {localErr && <div className="mito-sp-links-err">{localErr}</div>}

              <div className="mito-sp-links-list mito-sp-scroll">
                {hyperlinks.length === 0 ? (
                  <div className="mito-sp-links-empty">
                    Attached URLs are injected into the hidden system context automatically.
                  </div>
                ) : (
                  hyperlinks.map((lnk, idx) => (
                    <div key={`${lnk}-${idx}`} className="mito-sp-link-row">
                      <span title={lnk}>{lnk}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${lnk}`}
                        onClick={() => setHyperlinks(hyperlinks.filter((_, i) => i !== idx))}
                      >
                        ✕
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>
    );
  }
);
LinkAttachButton.displayName = "LinkAttachButton";

/**
- @component TerminalConsole
- @description Composable command console dock supporting `PromptToolDropdown`s, `FileAttachButton`,
- `LinkAttachButton`, custom `TerminalActionButton`s, drag-and-drop file staging, and live stream cancellation.
 */
export const TerminalConsole = forwardRef<HTMLDivElement, TerminalConsoleProps>(
  (
    {
      placeholder = "Ask AISportello a question or attach context...",
      showFileAttach = true,
      showLinkAttach = true,
      toolbarSlot,
      sendButtonContent,
      asChild = false,
      className = "",
      onDragOver,
      onDragLeave,
      onDrop,
      children,
      ...props
    },
    ref
  ): JSX.Element => {
    const {
      inputValue,
      setInputValue,
      isAiTyping,
      attachments,
      addFiles,
      removeAttachment,
      hyperlinks,
      submitPrompt,
      stopGeneration,
      promptOptions,
      toolOptions,
      consoleActions,
      readOnly,
      errorBanner,
      setErrorBanner,
    } = useSportelloContext();

    const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    const [isDragging, setIsDragging] = useState(false);

    useEffect(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.style.height = "auto";
      if (inputValue) {
        el.style.height = `${Math.min(el.scrollHeight, 130)}px`;
      }
    }, [inputValue]);

    const canSubmit =
      !readOnly && !isAiTyping && (inputValue.trim().length > 0 || attachments.length > 0);

    const RootEl = asChild ? Slot : "div";

    return (
      <RootEl
        ref={ref}
        className={`mito-sp-console ${isDragging ? "is-dragging" : ""} ${className}`.trim()}
        onDragOver={(e: React.DragEvent<HTMLDivElement>) => {
          if (!readOnly) {
            e.preventDefault();
            setIsDragging(true);
          }
          onDragOver?.(e);
        }}
        onDragLeave={(e: React.DragEvent<HTMLDivElement>) => {
          setIsDragging(false);
          onDragLeave?.(e);
        }}
        onDrop={(e: React.DragEvent<HTMLDivElement>) => {
          if (!readOnly) {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
              void addFiles(Array.from(e.dataTransfer.files));
            }
          }
          onDrop?.(e);
        }}
        {...props}
      >
        {errorBanner && (
          <div className="mito-sp-console-error" role="alert">
            <span>⚠ {errorBanner}</span>
            <button type="button" onClick={() => setErrorBanner(null)} aria-label="Dismiss error">
              ✕
            </button>
          </div>
        )}

        {attachments.length > 0 && (
          <div className="mito-sp-staged-files">
            {attachments.map((att) => (
              <div key={att.id} className="mito-sp-file-chip">
                <span>🖇️ {att.name}</span>
                <button
                  type="button"
                  onClick={() => removeAttachment(att.id)}
                  aria-label={`Remove ${att.name}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mito-sp-dock-toolbar">
          {toolbarSlot ? (
            toolbarSlot
          ) : (
            <>
              {promptOptions && promptOptions.length > 0 && (
                <PromptToolDropdown label="Prompt Options" options={promptOptions} mode="prompt" />
              )}
              {toolOptions && toolOptions.length > 0 && (
                <PromptToolDropdown label="Tools" options={toolOptions} mode="tool" />
              )}
              {showFileAttach && <FileAttachButton />}
              {showLinkAttach && <LinkAttachButton />}
              {consoleActions}
              {children}
            </>
          )}

          {(attachments.length > 0 || hyperlinks.length > 0) && (
            <span className="mito-sp-context-active-hint">
              Context Armed ({attachments.length} file{attachments.length === 1 ? "" : "s"},{" "}
              {hyperlinks.length} link{hyperlinks.length === 1 ? "" : "s"})
            </span>
          )}
        </div>

        <form
          className="mito-sp-input-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (canSubmit) void submitPrompt();
          }}
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={inputValue}
            disabled={readOnly}
            placeholder={readOnly ? "This session is read-only." : placeholder}
            aria-label="Prompt input"
            className="mito-sp-textarea mito-sp-scroll"
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (canSubmit) void submitPrompt();
              }
            }}
          />

          {isAiTyping ? (
            <button
              type="button"
              className="mito-sp-send-btn is-stop"
              onClick={stopGeneration}
              title="Stop Generation"
              aria-label="Stop Generation"
            >
              ■
            </button>
          ) : (
            <button
              type="submit"
              className="mito-sp-send-btn"
              disabled={!canSubmit}
              aria-label="Send Prompt"
            >
              {sendButtonContent || (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <line x1="22" y1="2" x2="11" y2="13" />
                  <polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              )}
            </button>
          )}
        </form>
      </RootEl>
    );
  }
);
TerminalConsole.displayName = "TerminalConsole";

/* -------------------------------------------------------------------------- */
/* MASTER AISPORTELLO ROOT ORCHESTRATOR                                       */
/* -------------------------------------------------------------------------- */

const AISportelloBase = forwardRef<AISportelloHandle, AISportelloProps>(
  (
    {
      messages: controlledMessages,
      defaultMessages = [],
      onMessagesChange,
      inputValue: controlledInput,
      onInputChange,
      isAiTyping: controlledTyping,
      persistKey,
      provider = "custom",
      endpoint,
      apiKey,
      modelId,
      systemPrompt,
      stream = true,
      requestHeaders,
      ephemeralSecrets,
      sessionId,
      onSendMessage,
      onStopGeneration,
      systemContextTag = "vanguard_system_context",
      systemAuthTag = "vanguard_auth_request",
      onUploadFiles,
      hyperlinks: controlledLinks,
      defaultHyperlinks = [],
      onHyperlinksChange,
      maxFileSizeMB = 25,
      maxUrlCount = 20,
      showHeader = true,
      headerNode,
      title = "Prometheus",
      subtitle,
      statusBadge,
      logo,
      logoWidth = 38,
      logoHeight = 38,
      logoPosition = "left",
      headerActions,
      bubbleStyle = "standard",
      preFlightTitle = "Ready to Synthesize",
      preFlightDescription = "Ask a question, attach documents, or link live web sources to ground responses in context.",
      assistantAvatar,
      userAvatar,
      systemAvatar,
      thinkingIndicator,
      agentActivity = null,
      starterPrompts,
      renderMarkdown,
      initialPageSize = 25,
      showConsole = true,
      terminalNode,
      placeholder,
      promptOptions,
      toolOptions,
      consoleActions,
      readOnly = false,
      onArtifactSave,
      onArtifactOpen,
      onTranscriptExport,
      enableCopy = true,
      enableFeedback = false,
      onMessageCopy,
      onMessageFeedback,
      onToolApproval,
      design,
      variant,
      trueGlass = false,
      dropShadow,
      height = "680px",
      fontFamily = '"Bodoni Moda Variable", -apple-system, BlinkMacSystemFont, sans-serif',
      monoFontFamily = '"Google Sans Code", ui-monospace, SFMono-Regular, Menlo, monospace',
      darkMode,
      isDarkMode,
      darkModeColors,
      primaryColor,
      darkPrimaryColor,
      backgroundColor,
      darkBackgroundColor,
      textColor,
      darkTextColor,
      theme,
      elevation = 10,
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
    const resolvedDark = Boolean(darkMode ?? isDarkMode ?? false);
    const resolvedDesign: SportelloDesignVariant = design || variant || "material";

    const rootDomRef = useRef<HTMLDivElement | null>(null);
    const abortControllerRef = useRef<AbortController | null>(null);

    const [internalMessages, setInternalMessages] =
      useState<SportelloMessageData[]>(defaultMessages);
    const [internalInput, setInternalInput] = useState<string>("");
    const [internalTyping, setInternalTyping] = useState<boolean>(false);
    const [attachments, setAttachments] = useState<SportelloAttachment[]>([]);
    const [internalLinks, setInternalLinks] = useState<string[]>(defaultHyperlinks);
    const [activeToolId, setActiveToolId] = useState<string | undefined>(undefined);
    const [viewerArtifact, setViewerArtifact] = useState<SportelloArtifact | null>(null);
    const [errorBanner, setErrorBanner] = useState<string | null>(null);
    const [neuVars, setNeuVars] = useState<CSSProperties>({});

    const isControlledMessages = controlledMessages !== undefined;
    const isControlledLinks = controlledLinks !== undefined;

    const activeMessages = isControlledMessages ? controlledMessages : internalMessages;
    const activeInput = controlledInput !== undefined ? controlledInput : internalInput;
    const activeTyping = controlledTyping !== undefined ? controlledTyping : internalTyping;
    const activeLinks = isControlledLinks ? controlledLinks : internalLinks;

    // Live refs eliminate stale closures during multi-await controlled streaming without clobbering mid-batch updates
    const messagesRef = useRef<SportelloMessageData[]>(activeMessages);
    const lastControlledMessagesRef = useRef<SportelloMessageData[] | undefined>(
      controlledMessages
    );
    const linksRef = useRef<string[]>(activeLinks);
    const lastControlledLinksRef = useRef<string[] | undefined>(controlledLinks);
    const isControlledMessagesRef = useRef<boolean>(isControlledMessages);
    const isControlledLinksRef = useRef<boolean>(isControlledLinks);

    isControlledMessagesRef.current = isControlledMessages;
    isControlledLinksRef.current = isControlledLinks;

    if (isControlledMessages) {
      if (controlledMessages !== lastControlledMessagesRef.current) {
        lastControlledMessagesRef.current = controlledMessages;
        messagesRef.current = controlledMessages;
      }
    } else {
      messagesRef.current = internalMessages;
    }

    if (isControlledLinks) {
      if (controlledLinks !== lastControlledLinksRef.current) {
        lastControlledLinksRef.current = controlledLinks;
        linksRef.current = controlledLinks;
      }
    } else {
      linksRef.current = internalLinks;
    }

    // Abort any in-flight stream on component unmount
    useEffect(() => {
      return () => {
        abortControllerRef.current?.abort();
        abortControllerRef.current = null;
      };
    }, []);

    // Rehydrate persisted session strictly when `persistKey` mounts or changes
    useEffect(() => {
      if (!persistKey || typeof window === "undefined") return;
      try {
        const raw = window.localStorage.getItem(persistKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.messages) && !isControlledMessagesRef.current) {
            messagesRef.current = parsed.messages;
            setInternalMessages(parsed.messages);
          }
          if (Array.isArray(parsed.hyperlinks) && !isControlledLinksRef.current) {
            linksRef.current = parsed.hyperlinks;
            setInternalLinks(parsed.hyperlinks);
          }
        }
      } catch {
        // Ignore malformed storage entries
      }
    }, [persistKey]);

    // Pure, ref-backed updater safe for React 18/19 Strict Mode and rapid streaming tokens
    const updateMessages = useCallback(
      (updater: (prev: SportelloMessageData[]) => SportelloMessageData[]) => {
        const next = updater(messagesRef.current);
        messagesRef.current = next;

        if (!isControlledMessagesRef.current) {
          setInternalMessages(next);
        }
        onMessagesChange?.(next);

        if (persistKey && typeof window !== "undefined") {
          try {
            window.localStorage.setItem(
              persistKey,
              JSON.stringify({ messages: next, hyperlinks: linksRef.current })
            );
          } catch {
            // Ignore storage quota limits
          }
        }
      },
      [onMessagesChange, persistKey]
    );

    const setInputValue = useCallback(
      (val: string) => {
        if (controlledInput === undefined) setInternalInput(val);
        onInputChange?.(val);
      },
      [controlledInput, onInputChange]
    );

    const setHyperlinks = useCallback(
      (urls: string[]) => {
        linksRef.current = urls;
        if (!isControlledLinksRef.current) {
          setInternalLinks(urls);
        }
        onHyperlinksChange?.(urls);

        if (persistKey && typeof window !== "undefined") {
          try {
            window.localStorage.setItem(
              persistKey,
              JSON.stringify({ messages: messagesRef.current, hyperlinks: urls })
            );
          } catch {
            // Ignore quota errors
          }
        }
      },
      [onHyperlinksChange, persistKey]
    );

    const addFiles = useCallback(
      async (files: File[]) => {
        setErrorBanner(null);
        const valid: File[] = [];
        for (const f of files) {
          if (f.size > maxFileSizeMB * 1024 * 1024) {
            setErrorBanner(`"${f.name}" exceeds the ${maxFileSizeMB}MB attachment limit.`);
            continue;
          }
          valid.push(f);
        }
        if (valid.length === 0) return;

        let uploadResults: Array<{ uri: string; extractedText?: string }> | undefined;
        if (onUploadFiles) {
          try {
            uploadResults = await onUploadFiles(valid);
          } catch (err: unknown) {
            setErrorBanner(err instanceof Error ? err.message : "File upload failed.");
            return;
          }
        }

        const staged: SportelloAttachment[] = await Promise.all(
          valid.map(async (file, idx) => {
            let extractedText = uploadResults?.[idx]?.extractedText;
            if (
              !extractedText &&
              !onUploadFiles &&
              file.size <= 256 * 1024 &&
              (file.type.startsWith("text/") ||
                /\.(md|txt|csv|json|ts|tsx|js|py|html|xml)$/i.test(file.name))
            ) {
              try {
                extractedText = await file.text();
              } catch {
                // Binary or unreadable file
              }
            }

            return {
              id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              file,
              name: file.name,
              size: file.size,
              mimeType: file.type || "application/octet-stream",
              uploadedUri: uploadResults?.[idx]?.uri,
              extractedText,
            };
          })
        );

        setAttachments((prev) => [...prev, ...staged]);
      },
      [maxFileSizeMB, onUploadFiles]
    );

    const removeAttachment = useCallback((id: string) => {
      setAttachments((prev) => prev.filter((a) => a.id !== id));
    }, []);

    const stopGeneration = useCallback(() => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      setInternalTyping(false);
      updateMessages((prev) =>
        prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m))
      );
      onStopGeneration?.();
    }, [onStopGeneration, updateMessages]);

    const submitPrompt = useCallback(
      async (overridePrompt?: string) => {
        const rawText = (overridePrompt !== undefined ? overridePrompt : activeInput).trim();
        if ((!rawText && attachments.length === 0) || activeTyping || readOnly) return;

        const currentAttachments = [...attachments];
        const currentLinks = [...linksRef.current];
        const hiddenContext = buildHiddenSystemContext(
          currentAttachments,
          currentLinks,
          systemContextTag
        );

        const displayPrompt =
          rawText || `Analyze the ${currentAttachments.length} attached file(s).`;
        const enrichedPrompt = hiddenContext
          ? `${hiddenContext}\n\n${displayPrompt}`
          : displayPrompt;

        if (overridePrompt === undefined) {
          setInputValue("");
        }
        setAttachments([]);
        setErrorBanner(null);

        const userMsg: SportelloMessageData = {
          id: `usr-${Date.now()}`,
          role: "USER",
          content: displayPrompt,
          createdAt: new Date().toISOString(),
          attachedFileNames: currentAttachments.map((a) => a.name),
          attachedLinks: currentLinks.length > 0 ? currentLinks : undefined,
        };

        abortControllerRef.current?.abort();
        const historySnapshot = [...messagesRef.current];
        updateMessages((prev) => [...prev, userMsg]);
        setInternalTyping(true);

        const controller = new AbortController();
        abortControllerRef.current = controller;

        const sendPayload: SportelloSendPayload = {
          prompt: displayPrompt,
          enrichedPrompt,
          hiddenSystemContext: hiddenContext,
          attachments: currentAttachments,
          hyperlinks: currentLinks,
          activeToolId,
          history: historySnapshot,
          provider,
          modelId,
          systemPrompt,
          signal: controller.signal,
          ephemeralSecrets,
        };

        try {
          let result: string | SportelloAdapterResponse | AsyncIterable<string> | void = undefined;

          if (onSendMessage) {
            result = await onSendMessage(sendPayload);
          } else if (provider !== "custom" || endpoint) {
            result = await executeNativeProviderRequest(sendPayload, {
              endpoint,
              apiKey,
              headers: requestHeaders,
              sessionId,
              stream,
            });
          } else {
            result = {
              content:
                `Connected to **AISportello** (\`${resolvedDesign}\` variant • \`${bubbleStyle}\` bubble).` +
                (hiddenContext
                  ? `\n\nSuccessfully ingested hidden \`<${systemContextTag}>\` with **${currentAttachments.length}** file(s) and **${currentLinks.length}** web link(s).`
                  : `\n\nConfigure \`provider\` (e.g. \`"aws-bedrock"\`, \`"vercel-ai"\`, \`"openai"\`, \`"anthropic"\`, \`"gemini"\`, \`"n8n"\`) or pass \`onSendMessage\` to stream live model responses.`),
            };
          }

          if (controller.signal.aborted) return;

          if (result && typeof result === "object" && Symbol.asyncIterator in result) {
            const assistantId = `ai-${Date.now()}`;
            updateMessages((prev) => [
              ...prev,
              {
                id: assistantId,
                role: "ASSISTANT",
                content: "",
                createdAt: new Date().toISOString(),
                isStreaming: true,
              },
            ]);

            let accumulated = "";
            for await (const chunk of result as AsyncIterable<string>) {
              if (controller.signal.aborted) break;
              accumulated += chunk;
              const snapshot = accumulated;
              updateMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, content: snapshot } : m))
              );
            }

            if (!controller.signal.aborted) {
              updateMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, isStreaming: false } : m))
              );
            }
          } else if (typeof result === "string") {
            updateMessages((prev) => [
              ...prev,
              {
                id: `ai-${Date.now()}`,
                role: "ASSISTANT",
                content: result,
                createdAt: new Date().toISOString(),
              },
            ]);
          } else if (result && typeof result === "object" && "content" in result) {
            updateMessages((prev) => [
              ...prev,
              {
                id: `ai-${Date.now()}`,
                role: "ASSISTANT",
                content: result.content,
                contextSources: result.contextSources,
                tokenUsage: result.tokenUsage,
                agentRole: result.agentRole,
                createdAt: new Date().toISOString(),
              },
            ]);
          }
        } catch (err: unknown) {
          if (!controller.signal.aborted && (err as { name?: string })?.name !== "AbortError") {
            const msg = err instanceof Error ? err.message : "Pipeline execution failed.";
            setErrorBanner(msg);
          }
        } finally {
          if (abortControllerRef.current === controller) {
            abortControllerRef.current = null;
            setInternalTyping(false);
          }
        }
      },
      [
        activeInput,
        attachments,
        activeTyping,
        readOnly,
        systemContextTag,
        setInputValue,
        updateMessages,
        activeToolId,
        provider,
        modelId,
        systemPrompt,
        ephemeralSecrets,
        onSendMessage,
        endpoint,
        apiKey,
        requestHeaders,
        sessionId,
        stream,
        resolvedDesign,
        bubbleStyle,
      ]
    );

    const openArtifactViewer = useCallback(
      (artifact: SportelloArtifact) => {
        setViewerArtifact(artifact);
        onArtifactOpen?.(artifact);
      },
      [onArtifactOpen]
    );

    const triggerArtifactSave = useCallback(
      (artifact: SportelloArtifact, message?: SportelloMessageData) => {
        if (onArtifactSave) {
          void onArtifactSave(artifact, message);
        } else {
          saveSportelloArtifact(artifact);
        }
      },
      [onArtifactSave]
    );

    const handleExportTranscript = useCallback(
      (format: "markdown" | "json" = "markdown"): string => {
        const currentList = messagesRef.current;
        const serialized = exportSportelloTranscript(currentList, {
          title: typeof title === "string" ? title : "AISportello Session",
          provider,
          modelId: modelId || "foundation-model",
          format,
          download: true,
          systemAuthTag,
        });
        onTranscriptExport?.(format, serialized, currentList);
        return serialized;
      },
      [title, provider, modelId, systemAuthTag, onTranscriptExport]
    );

    useImperativeHandle(
      ref,
      () => ({
        sendMessage: (text: string) => submitPrompt(text),
        stopGeneration,
        clearMessages: () => {
          abortControllerRef.current?.abort();
          abortControllerRef.current = null;
          setInternalTyping(false);
          messagesRef.current = [];
          if (!isControlledMessagesRef.current) {
            setInternalMessages([]);
          }
          onMessagesChange?.([]);
          if (persistKey && typeof window !== "undefined") {
            window.localStorage.removeItem(persistKey);
          }
        },
        exportTranscript: handleExportTranscript,
        openViewer: openArtifactViewer,
        closeViewer: () => setViewerArtifact(null),
        injectHyperlinks: (urls: string[]) =>
          setHyperlinks(Array.from(new Set([...linksRef.current, ...urls])).slice(0, maxUrlCount)),
        getArtifacts: () => messagesRef.current.flatMap((m) => extractMessageArtifacts(m)),
      }),
      [
        submitPrompt,
        stopGeneration,
        onMessagesChange,
        persistKey,
        handleExportTranscript,
        openArtifactViewer,
        setHyperlinks,
        maxUrlCount,
      ]
    );

    // Global theme + luminance-guarded parent-aware Neumorphic / Skeuomorphic calibration (-22/+22 Mito UI standard)
    const globalContext = useGlobalUIContext();
    const modePalette = resolvedDark ? theme?.dark : theme?.light;

    const resolvedPrimary = resolvedDark
      ? darkPrimaryColor ||
        primaryColor ||
        modePalette?.userBubble?.backgroundColor ||
        darkModeColors?.dark ||
        globalContext.themeColors?.dark ||
        "#800020"
      : primaryColor ||
        modePalette?.userBubble?.backgroundColor ||
        darkModeColors?.light ||
        globalContext.themeColors?.light ||
        "#800020";

    const resolvedSurfaceBg = resolvedDark
      ? darkBackgroundColor || backgroundColor || modePalette?.background || "#0d0f14"
      : backgroundColor || modePalette?.background || "#f8fafc";

    const resolvedText = resolvedDark
      ? darkTextColor || textColor || modePalette?.text || "#f8fafc"
      : textColor || modePalette?.text || "#0f172a";

    useEffect(() => {
      if (
        (resolvedDesign === "neumorphic" || resolvedDesign === "skeuomorphic") &&
        rootDomRef.current
      ) {
        const explicitBg = resolvedDark
          ? darkBackgroundColor || backgroundColor || modePalette?.background
          : backgroundColor || modePalette?.background;

        const sampledParent =
          !explicitBg && typeof document !== "undefined"
            ? getNearestParentBackground(rootDomRef.current.parentElement || document.body)
            : null;

        const envBg =
          explicitBg || resolveThemeSafeEnvBg(sampledParent, resolvedSurfaceBg, resolvedDark);

        const x = lightSource.includes("left") ? elevation : -elevation;
        const y = lightSource.includes("top") ? elevation : -elevation;
        const blur = elevation * 2;

        setNeuVars({
          "--mito-sp-env-bg": envBg,
          "--mito-sp-shadow-dark": adjustColor(envBg, -22 * neuIntensity),
          "--mito-sp-shadow-light": adjustColor(envBg, 22 * neuIntensity),
          "--mito-sp-x": `${x}px`,
          "--mito-sp-y": `${y}px`,
          "--mito-sp-blur": `${blur}px`,
        } as CSSProperties);
      } else {
        setNeuVars({});
      }
    }, [
      resolvedDesign,
      elevation,
      lightSource,
      neuIntensity,
      backgroundColor,
      darkBackgroundColor,
      modePalette?.background,
      resolvedDark,
      resolvedSurfaceBg,
    ]);

    const resolvedHeight = typeof height === "number" ? `${height}px` : height;

    const cssVars = {
      "--mito-sp-font": fontFamily,
      "--mito-sp-mono": monoFontFamily,
      "--mito-sp-bg": resolvedSurfaceBg,
      "--mito-sp-text": resolvedText,
      "--mito-sp-muted":
        modePalette?.subtext || (resolvedDark ? "rgba(255, 255, 255, 0.58)" : "#64748b"),
      "--mito-sp-accent": resolvedPrimary,
      "--mito-sp-border":
        modePalette?.border ||
        (resolvedDark ? "rgba(255, 255, 255, 0.11)" : "rgba(15, 23, 42, 0.1)"),
      "--mito-sp-user-bg": modePalette?.userBubble?.backgroundColor || resolvedPrimary,
      "--mito-sp-user-text": modePalette?.userBubble?.textColor || "#ffffff",
      "--mito-sp-ai-bg":
        modePalette?.aiBubble?.backgroundColor ||
        (resolvedDark ? "rgba(30, 35, 48, 0.78)" : "rgba(255, 255, 255, 0.88)"),
      "--mito-sp-ai-text": modePalette?.aiBubble?.textColor || resolvedText,
      "--mito-sp-glass-bg": resolvedDark
        ? "rgba(14, 16, 22, 0.62)"
        : "rgba(255, 255, 255, 0.58)",
      "--mito-sp-glass-border": resolvedDark
        ? "rgba(255, 255, 255, 0.12)"
        : "rgba(15, 23, 42, 0.1)",
      ...(dropShadow ? { "--mito-sp-custom-shadow": dropShadow } : {}),
      ...neuVars,
    } as CSSProperties;

    const contextValue: SportelloContextValue = {
      messages: activeMessages,
      isAiTyping: activeTyping,
      darkMode: resolvedDark,
      design: resolvedDesign,
      trueGlass,
      bubbleStyle,
      inputValue: activeInput,
      setInputValue,
      attachments,
      addFiles,
      removeAttachment,
      hyperlinks: activeLinks,
      setHyperlinks,
      activeToolId,
      setActiveToolId,
      submitPrompt,
      stopGeneration,
      exportTranscript: handleExportTranscript,
      openArtifactViewer,
      triggerArtifactSave,
      assistantAvatar,
      userAvatar,
      systemAvatar,
      thinkingIndicator,
      agentActivity,
      preFlightTitle,
      preFlightDescription,
      starterPrompts,
      promptOptions,
      toolOptions,
      consoleActions,
      maxFileSizeMB,
      maxUrlCount,
      readOnly,
      errorBanner,
      setErrorBanner,
      renderMarkdown,
      enableCopy,
      enableFeedback,
      onMessageCopy,
      onMessageFeedback,
      onToolApproval,
      systemAuthTag,
      initialPageSize,
    };

    const defaultSubtitle =
      subtitle ??
      (provider !== "custom" || modelId ? (
        <span>
          Engine:{" "}
          <strong className="mito-sp-engine-code">
            {provider.toUpperCase()}
            {modelId ? ` • ${modelId}` : ""}
          </strong>
        </span>
      ) : undefined);

    const RootEl = asChild ? Slot : "div";

    return (
      <SportelloContext.Provider value={contextValue}>
        <RootEl
          ref={rootDomRef}
          className={`mito-sp-root mito-sp-design-${resolvedDesign} ${
            resolvedDark ? "mito-sp-dark" : ""
          } ${trueGlass ? "mito-sp-glass" : ""} ${className}`.trim()}
          style={{ ...cssVars, height: resolvedHeight, ...style }}
          {...props}
        >
          <style dangerouslySetInnerHTML={{ __html: SPORTELLO_STYLES }} />
          {trueGlass && <div className="mito-sp-noise" aria-hidden="true" />}

          {children ? (
            children
          ) : (
            <>
              {showHeader &&
                (headerNode !== undefined ? (
                  headerNode
                ) : (
                  <SportelloHeader
                    title={title}
                    subtitle={defaultSubtitle}
                    statusBadge={statusBadge}
                    logo={logo}
                    logoWidth={logoWidth}
                    logoHeight={logoHeight}
                    logoPosition={logoPosition}
                    headerActions={headerActions}
                  />
                ))}
              <SportelloWindow />
              {showConsole &&
                (terminalNode !== undefined ? (
                  terminalNode
                ) : (
                  <TerminalConsole placeholder={placeholder} />
                ))}
            </>
          )}

          <SportelloFullScreenModal
            isOpen={Boolean(viewerArtifact)}
            artifact={viewerArtifact}
            darkMode={resolvedDark}
            onClose={() => setViewerArtifact(null)}
            onSaveArtifact={(art) => triggerArtifactSave(art)}
          />
        </RootEl>
      </SportelloContext.Provider>
    );
  }
);
AISportelloBase.displayName = "AISportello";

/**
- @component SportelloRoot
- @description Explicit compound-component root alias for `AISportello` when building custom composite layouts.
 */
export const SportelloRoot = AISportelloBase;

/**
- @component AISportello
- @description Enterprise-grade AI, RAG, and Multi-Agent Conversational Terminal supporting turnkey declarative props
- and full compound-component extensibility (`AISportello.Header`, `AISportello.Window`, `AISportello.TerminalConsole`, etc.).
 */
export const AISportello = Object.assign(AISportelloBase, {
  Root: SportelloRoot,
  Header: SportelloHeader,
  Window: SportelloWindow,
  Message: SportelloMessage,
  TerminalConsole: TerminalConsole,
  PromptDropdown: PromptToolDropdown,
  FileAttach: FileAttachButton,
  LinkAttach: LinkAttachButton,
  ActionButton: TerminalActionButton,
  FullScreenModal: SportelloFullScreenModal,
  WebViewer: SportelloWebViewer,
  DocumentViewer: SportelloDocumentViewer,
});

export default AISportello;