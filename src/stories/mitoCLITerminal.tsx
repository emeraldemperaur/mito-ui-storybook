"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type MitoTerminalChassis = "obsidian" | "silver";

export interface TerminalOutputLine {
  text: string;
  tone?: "success" | "info" | "muted" | "accent" | "warn";
}

export interface TerminalCommandStep {
  command: string;
  comment?: string;
  unlocksSession?: boolean;
  processingMs?: number;
  output: TerminalOutputLine[];
}

export interface TerminalScenario {
  id: string;
  label: string;
  cwd: string;
  initiallyAuthenticated?: boolean;
  steps: TerminalCommandStep[];
}

export interface MitoCliTerminalProps {
  /** Outer skeuomorphic bezel finish: "obsidian" (dark anodized) or "silver" (matches Zaibatsu light portal) */
  chassis?: MitoTerminalChassis;
  /** Initial workflow tab ID */
  defaultScenarioId?: string;
  /** Automatically type commands on mount */
  autoPlay?: boolean;
  /** Milliseconds per typed character */
  typingSpeedMs?: number;
  /** Fixed pixel/CSS height for the console viewport so surrounding page layout never shifts (default: 350) */
  viewportHeight?: number | string;
  /** Optional custom scenarios override */
  scenarios?: TerminalScenario[];
  /** Optional CSS class on root wrapper */
  className?: string;
}

const DEFAULT_SCENARIOS: TerminalScenario[] = [
  {
    id: "onboarding",
    label: "1. Login → MCP → Scaffold",
    cwd: "~/enterprise-portal",
    initiallyAuthenticated: false,
    steps: [
      {
        comment: "# Authenticate workstation (binds 1 of 3 hardware seats)",
        command: "npx @emeraldemperaur/mito-ui login --key mk_live_9f4a8c2e71b0d3f6••••••••",
        unlocksSession: true,
        processingMs: 420,
        output: [
          {
            text: "✓ Unlocked @emeraldemperaur/mito-ui CLI (PRO) • architect@enterprise.io",
            tone: "success",
          },
          {
            text: "  Machine Seat ID: 9c4e7f1a02b8d63e51a94c70f2e83b1d",
            tone: "muted",
          },
        ],
      },
      {
        comment: "# Register keyless Remote HTTP MCP (OAuth 2.1 + PKCE) in Cursor",
        command: "npx @emeraldemperaur/mito-ui init-mcp --oauth",
        processingMs: 280,
        output: [
          {
            text: '✓ Registered "mito-ui" (Remote HTTP OAuth 2.1 PKCE) MCP in .cursor/mcp.json',
            tone: "success",
          },
        ],
      },
      {
        comment: "# Scaffold typed xFormSchema wizard in codex mode with strictValidation",
        command:
          "npx @emeraldemperaur/mito-ui vectorsigma --mode schema --display codex --feature OnboardingWizard --design skeuomorphic",
        processingMs: 360,
        output: [
          {
            text: "✓ Wrote src/components/OnboardingWizard.tsx (VectorSigma • schema • codex)",
            tone: "success",
          },
          {
            text: "✓ Wrote src/schemas/onboardingWizard.schema.ts (strictValidation: true)",
            tone: "info",
          },
        ],
      },
      {
        comment: "# Run AST & variant-encapsulation CI gate across src/",
        command: "npx @emeraldemperaur/mito-ui doctor src --strict",
        processingMs: 340,
        output: [
          {
            text: "✓ Audited 24 TypeScript/TSX files • 0 variant violations • 0 hallucinated props",
            tone: "success",
          },
        ],
      },
    ],
  },
  {
    id: "mcp-setup",
    label: "2. IDE MCP Setup",
    cwd: "~/monorepo",
    initiallyAuthenticated: true,
    steps: [
      {
        comment: "# Verify active Pro session & 32-char hardware seat fingerprint",
        command: "npx @emeraldemperaur/mito-ui whoami",
        processingMs: 240,
        output: [
          {
            text: "✓ @emeraldemperaur/mito-ui (PRO) • architect@enterprise.io • Seat 9c4e7f1a02…3b1d",
            tone: "success",
          },
        ],
      },
      {
        comment: "# Configure VS Code Copilot & Claude Code with Git-safe OAuth 2.1 PKCE",
        command: "npx @emeraldemperaur/mito-ui init-mcp --vscode --oauth",
        processingMs: 240,
        output: [
          {
            text: '✓ Registered "mito-ui" (Remote HTTP OAuth 2.1 PKCE) MCP in .vscode/mcp.json',
            tone: "success",
          },
        ],
      },
      {
        comment: "# Air-gapped alternative: configure offline Local stdio MCP",
        command: "npx @emeraldemperaur/mito-ui init-mcp --local --claude",
        processingMs: 260,
        output: [
          {
            text: '✓ Registered "mito-ui" (Local stdio) MCP in .mcp.json',
            tone: "success",
          },
        ],
      },
    ],
  },
  {
    id: "sportello-ai",
    label: "3. AISportello & Templates",
    cwd: "~/ai-workbench",
    initiallyAuthenticated: true,
    steps: [
      {
        comment: "# Scaffold streaming AISportello RAG console + Vercel AI SDK BFF route",
        command:
          "npx @emeraldemperaur/mito-ui sportello --platform vercel-ai --feature SecurityCopilot --design neumorphic --true-glass",
        processingMs: 400,
        output: [
          {
            text: "✓ Wrote src/components/SecurityCopilot.tsx (AISportello • neumorphic • trueGlass)",
            tone: "success",
          },
          {
            text: "✓ Wrote src/app/api/sportello/route.ts (Vercel AI SDK streamText • SSE)",
            tone: "info",
          },
        ],
      },
      {
        comment: "# Hydrate licensed ButterflyMX access-relay backend template",
        command: "npx @emeraldemperaur/mito-ui add communication/ButterflyMX --dir ./src/server",
        processingMs: 360,
        output: [
          {
            text: "✓ Wrote src/server/communication/ButterflyMX/accessRelay.ts",
            tone: "success",
          },
          {
            text: "✓ Wrote src/server/communication/ButterflyMX/webhookVerifier.ts",
            tone: "info",
          },
        ],
      },
    ],
  },
  {
    id: "workspace-catalog",
    label: "4. Workspace & Flagships",
    cwd: "~/platform",
    initiallyAuthenticated: true,
    steps: [
      {
        comment: "# Bootstrap Next.js 15 App Router workspace with GlobalUIProvider",
        command: "npx @emeraldemperaur/mito-ui scaffold workspace nextjs-vercel --dir ./apps/portal",
        processingMs: 380,
        output: [
          {
            text: "✓ Scaffolded workspace preset 'nextjs-vercel' (7 files) in ./apps/portal",
            tone: "success",
          },
        ],
      },
      {
        comment: "# Scaffold 3D Coverflow ProductCard showcase wired to Shopify",
        command:
          "npx @emeraldemperaur/mito-ui scaffold component ProductCard --backend Shopify --layout showcase --carousel --3d",
        processingMs: 360,
        output: [
          {
            text: "✓ Wrote src/components/ProductCardShowcase.tsx (ProductCard.Carousel • coverflow3D)",
            tone: "success",
          },
          {
            text: "✓ Wrote src/server/e-commerce/Shopify/storefrontGateway.ts",
            tone: "info",
          },
        ],
      },
    ],
  },
];

/** Tokenizes a `mito-ui` CLI command string for crisp syntax highlighting */
function renderHighlightedCommand(cmd: string): React.ReactNode {
  const tokens = cmd.split(/(\s+)/);
  return tokens.map((tok, idx) => {
    if (/^\s+$/.test(tok)) return <span key={idx}>{tok}</span>;
    if (idx === 0 && (tok === "npx" || tok === "pnpm")) {
      return (
        <span key={idx} className="mito-term-tok-bin">
          {tok}
        </span>
      );
    }
    if (tok.startsWith("@emeraldemperaur/")) {
      return (
        <span key={idx} className="mito-term-tok-pkg">
          {tok}
        </span>
      );
    }
    if (tok.startsWith("--") || tok.startsWith("-")) {
      return (
        <span key={idx} className="mito-term-tok-flag">
          {tok}
        </span>
      );
    }
    if (tok.startsWith("mk_")) {
      return (
        <span key={idx} className="mito-term-tok-secret">
          {tok}
        </span>
      );
    }
    if (
      [
        "login",
        "whoami",
        "logout",
        "init-mcp",
        "vectorsigma",
        "sportello",
        "scaffold",
        "workspace",
        "component",
        "add",
        "doctor",
        "list",
        "doc",
      ].includes(tok)
    ) {
      return (
        <span key={idx} className="mito-term-tok-sub">
          {tok}
        </span>
      );
    }
    return (
      <span key={idx} className="mito-term-tok-arg">
        {tok}
      </span>
    );
  });
}

export function MitoCliTerminal({
  chassis = "silver",
  defaultScenarioId = "onboarding",
  autoPlay = true,
  typingSpeedMs = 22,
  viewportHeight = 350,
  scenarios = DEFAULT_SCENARIOS,
  className = "",
}: MitoCliTerminalProps) {
  const [activeScenarioId, setActiveScenarioId] = useState<string>(defaultScenarioId);
  const activeScenario = useMemo(
    () => scenarios.find((s) => s.id === activeScenarioId) || scenarios[0],
    [scenarios, activeScenarioId]
  );

  // Window state controls (_, fullscreen, x)
  const [isMinimized, setIsMinimized] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isClosedState, setIsClosedState] = useState(false);

  // Simulation playback state
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [typedChars, setTypedChars] = useState<number>(0);
  const [isProcessingCommand, setIsProcessingCommand] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
  const [copied, setCopied] = useState<boolean>(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const prevScrollHeightRef = useRef<number>(0);
  const userScrolledUpRef = useRef<boolean>(false);
  const prefersReducedMotionRef = useRef<boolean>(false);

  const resolvedViewportHeight =
    typeof viewportHeight === "number" ? `${viewportHeight}px` : viewportHeight;

  const isFinished = completedCount >= activeScenario.steps.length;

  const isSessionAuthenticated = useMemo(() => {
    if (activeScenario.initiallyAuthenticated) return true;
    for (let i = 0; i < completedCount; i += 1) {
      if (activeScenario.steps[i]?.unlocksSession) return true;
    }
    return false;
  }, [activeScenario, completedCount]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const el = viewportRef.current;
    if (!el) return;
    const effectiveBehavior = prefersReducedMotionRef.current ? "auto" : behavior;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: effectiveBehavior,
    });
    prevScrollHeightRef.current = el.scrollHeight;
  }, []);

  const resetAndPlay = useCallback((playImmediately = true) => {
    userScrolledUpRef.current = false;
    prevScrollHeightRef.current = 0;
    setIsClosedState(false);
    setIsMinimized(false);
    setCompletedCount(0);
    setTypedChars(0);
    setIsProcessingCommand(false);
    setIsPlaying(playImmediately);
    if (viewportRef.current) {
      viewportRef.current.scrollTo({ top: 0, behavior: "auto" });
    }
  }, []);

  const selectScenario = useCallback(
    (id: string) => {
      setActiveScenarioId(id);
      resetAndPlay(true);
    },
    [resetAndPlay]
  );

  const completeInstantly = useCallback(() => {
    userScrolledUpRef.current = false;
    setIsClosedState(false);
    setIsMinimized(false);
    setIsPlaying(false);
    setIsProcessingCommand(false);
    setTypedChars(0);
    setCompletedCount(activeScenario.steps.length);
    requestAnimationFrame(() => {
      scrollToBottom("smooth");
    });
  }, [activeScenario.steps.length, scrollToBottom]);

  // Respect prefers-reduced-motion on initial mount
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      prefersReducedMotionRef.current = true;
      completeInstantly();
    }
  }, [completeInstantly]);

  // Typewriter & command-execution state machine
  useEffect(() => {
    if (!isPlaying || isMinimized || isClosedState || isFinished) return;

    const currentStep = activeScenario.steps[completedCount];
    if (!currentStep) return;

    let timer: ReturnType<typeof setTimeout>;

    if (typedChars < currentStep.command.length) {
      timer = setTimeout(() => {
        setTypedChars((prev) => prev + 1);
      }, typingSpeedMs);
    } else if (!isProcessingCommand) {
      timer = setTimeout(() => {
        setIsProcessingCommand(true);
      }, 140);
    } else {
      timer = setTimeout(() => {
        setIsProcessingCommand(false);
        setTypedChars(0);
        setCompletedCount((prev) => prev + 1);
      }, currentStep.processingMs ?? 320);
    }

    return () => clearTimeout(timer);
  }, [
    activeScenario,
    completedCount,
    isClosedState,
    isFinished,
    isMinimized,
    isPlaying,
    isProcessingCommand,
    typedChars,
    typingSpeedMs,
  ]);

  // Smoothly track active command & output whenever new lines appear, without interrupting in-flight scroll
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || userScrolledUpRef.current) return;

    if (completedCount === 0 && typedChars === 0 && !isProcessingCommand) {
      prevScrollHeightRef.current = el.scrollHeight;
      return;
    }

    if (el.scrollHeight !== prevScrollHeightRef.current) {
      scrollToBottom("smooth");
    }
  }, [completedCount, isProcessingCommand, scrollToBottom, typedChars]);

  // Ensure step transitions always bring the active prompt smoothly into view
  useEffect(() => {
    if (userScrolledUpRef.current) return;
    if (completedCount > 0 || isProcessingCommand) {
      scrollToBottom("smooth");
    }
  }, [completedCount, isProcessingCommand, scrollToBottom]);

  // Allow user to inspect earlier lines with wheel/trackpad without fighting auto-scroll
  const handleViewportWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (e.deltaY < 0) {
      userScrolledUpRef.current = true;
    } else {
      const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
      if (distanceFromBottom <= 36) {
        userScrolledUpRef.current = false;
      }
    }
  }, []);

  const handleViewportScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom <= 20) {
      userScrolledUpRef.current = false;
    }
  }, []);

  const handleCopyCommands = useCallback(async () => {
    const script = activeScenario.steps.map((s) => s.command).join("\n");
    try {
      await navigator.clipboard.writeText(script);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS iframe
    }
  }, [activeScenario]);

  const currentStep = !isFinished ? activeScenario.steps[completedCount] : null;

  return (
    <div
      className={`mito-term-wrapper ${isExpanded ? "is-expanded" : ""} ${className}`.trim()}
      data-chassis={chassis}
      style={{ ["--mito-term-viewport-h" as string]: resolvedViewportHeight }}
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `
          .mito-term-wrapper,
          .mito-term-wrapper *,
          .mito-term-wrapper *::before,
          .mito-term-wrapper *::after {
            box-sizing: border-box;
          }

          .mito-term-wrapper {
            width: 100%;
            min-width: 0;
            max-width: 880px;
            margin: 1.5rem auto;
            font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            transition: max-width 0.26s cubic-bezier(0.22, 1, 0.36, 1);
          }

          .mito-term-wrapper.is-expanded {
            max-width: 1140px;
          }

          /* ---------------------------------------------------- */
          /* SKEUOMORPHIC MACHINED CHASSIS (SILVER & OBSIDIAN)    */
          /* ---------------------------------------------------- */
          .mito-term-chassis {
            border-radius: 20px;
            padding: 0.75rem 0.85rem 0.85rem;
            display: flex;
            flex-direction: column;
            gap: 0.65rem;
            position: relative;
            transition: background 0.2s ease, box-shadow 0.2s ease;
          }

          .mito-term-wrapper[data-chassis="silver"] .mito-term-chassis {
            background-color: #eef1f6;
            background-image: linear-gradient(
              180deg,
              #ffffff 0%,
              #f1f4f9 16%,
              #e4e9f2 82%,
              #d8dfe9 100%
            );
            border: 1px solid rgba(15, 23, 42, 0.22);
            border-top: 1px solid rgba(255, 255, 255, 0.96);
            box-shadow:
              inset 0 2px 2px rgba(255, 255, 255, 0.92),
              inset 0 -1px 2px rgba(15, 23, 42, 0.08),
              0 24px 48px rgba(15, 23, 42, 0.18),
              0 6px 14px rgba(15, 23, 42, 0.1);
            color: #0f172a;
          }

          .mito-term-wrapper[data-chassis="obsidian"] .mito-term-chassis {
            background-color: #000000;
            background-image: linear-gradient(
              180deg,
              #000000 0%,
              #000000 18%,
              #0c0c0c 85%,
              #1e1e1e 100%
            );
            border: 1px solid rgba(0, 0, 0, 0.72);
            border-top: 1px solid rgba(255, 255, 255, 0.18);
            box-shadow:
              inset 0 1px 1px rgba(255, 255, 255, 0.14),
              0 26px 52px rgba(2, 6, 23, 0.45),
              0 6px 16px rgba(2, 6, 23, 0.28);
            color: #e2e8f0;
          }

          /* ---------------------------------------------------- */
          /* MACOS STYLE HEADER (x, _, fullscreen)                */
          /* ---------------------------------------------------- */
          .mito-term-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 0.75rem;
            padding: 0.15rem 0.35rem;
            user-select: none;
          }

          .mito-term-window-controls {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            padding: 0.28rem 0.5rem;
            border-radius: 999px;
            background: rgba(15, 23, 42, 0.06);
            box-shadow:
              inset 0 1px 2px rgba(0, 0, 0, 0.14),
              0 1px 0 rgba(255, 255, 255, 0.55);
          }

          .mito-term-wrapper[data-chassis="obsidian"] .mito-term-window-controls {
            background: rgba(0, 0, 0, 0.36);
            box-shadow:
              inset 0 1px 3px rgba(0, 0, 0, 0.65),
              0 1px 0 rgba(255, 255, 255, 0.08);
          }

          .mito-term-win-btn {
            width: 15px;
            height: 15px;
            border-radius: 50%;
            border: 1px solid rgba(0, 0, 0, 0.28);
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 0;
            cursor: pointer;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 10px;
            font-weight: 800;
            line-height: 1;
            color: rgba(15, 23, 42, 0.72);
            box-shadow:
              inset 0 1px 1px rgba(255, 255, 255, 0.55),
              0 1px 2px rgba(0, 0, 0, 0.18);
            transition: transform 0.12s ease, filter 0.15s ease;
          }

          .mito-term-win-btn:hover {
            filter: brightness(1.06);
            transform: scale(1.07);
            color: #090d16;
          }

          .mito-term-win-btn:active {
            transform: scale(0.95);
          }

          .mito-term-win-close {
            background: linear-gradient(180deg, #ff7b73 0%, #ff5f56 55%, #e0443e 100%);
          }

          .mito-term-win-min {
            background: linear-gradient(180deg, #ffd269 0%, #ffbd2e 55%, #dea123 100%);
          }

          .mito-term-win-full {
            background: linear-gradient(180deg, #52df68 0%, #27c93f 55%, #1aab29 100%);
          }

          .mito-term-win-glyph {
            display: block;
            transform: translateY(-0.5px);
          }

          .mito-term-win-min .mito-term-win-glyph {
            transform: translateY(-2px);
          }

          /* Title & Live License Status Pill */
          .mito-term-title-group {
            display: flex;
            align-items: center;
            gap: 0.55rem;
            flex-wrap: wrap;
            justify-content: center;
          }

          .mito-term-title {
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 0.76rem;
            font-weight: 600;
            letter-spacing: 0.02em;
            opacity: 0.82;
          }

          .mito-term-seat-badge {
            display: inline-flex;
            align-items: center;
            gap: 0.36rem;
            padding: 0.18rem 0.55rem;
            border-radius: 999px;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 0.68rem;
            font-weight: 700;
            letter-spacing: 0.05em;
            text-transform: uppercase;
            border: 1px solid rgba(15, 23, 42, 0.16);
            background: linear-gradient(180deg, #ffffff 0%, #e7ecf4 100%);
            color: #334155;
            box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08), inset 0 1px 0 #ffffff;
          }

          .mito-term-wrapper[data-chassis="obsidian"] .mito-term-seat-badge {
            background: linear-gradient(180deg, #252f42 0%, #19202e 100%);
            border-color: rgba(255, 255, 255, 0.12);
            color: #cbd5e1;
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 1px 2px rgba(0, 0, 0, 0.4);
          }

          .mito-term-led {
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: #f59e0b;
            box-shadow: 0 0 6px rgba(245, 158, 11, 0.75);
            transition: background 0.25s ease, box-shadow 0.25s ease;
          }

          .mito-term-led.is-pro {
            background: #10b981;
            box-shadow: 0 0 8px rgba(16, 185, 129, 0.9);
          }

          /* Tactile Header Action Buttons */
          .mito-term-actions {
            display: inline-flex;
            align-items: center;
            gap: 0.38rem;
          }

          .mito-term-tactile-btn {
            min-width: 68px;
            text-align: center;
            padding: 0.28rem 0.62rem;
            border-radius: 8px;
            font-family: inherit;
            font-size: 0.72rem;
            font-weight: 600;
            cursor: pointer;
            border: 1px solid rgba(15, 23, 42, 0.2);
            border-top-color: rgba(255, 255, 255, 0.95);
            background: linear-gradient(180deg, #ffffff 0%, #e9eef5 100%);
            color: #0f172a;
            box-shadow:
              inset 0 1px 0 #ffffff,
              0 2px 4px rgba(15, 23, 42, 0.08);
            transition: transform 0.12s ease, box-shadow 0.12s ease;
          }

          .mito-term-wrapper[data-chassis="obsidian"] .mito-term-tactile-btn {
            background: linear-gradient(180deg, #2a3447 0%, #1c2433 100%);
            border-color: rgba(0, 0, 0, 0.65);
            border-top-color: rgba(255, 255, 255, 0.16);
            color: #e2e8f0;
            box-shadow:
              inset 0 1px 0 rgba(255, 255, 255, 0.1),
              0 2px 5px rgba(0, 0, 0, 0.4);
          }

          .mito-term-tactile-btn:hover {
            transform: translateY(-0.5px);
          }

          .mito-term-tactile-btn:active {
            transform: translateY(0.5px);
            box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.18);
          }

          /* ---------------------------------------------------- */
          /* RECESSED SCENARIO TAB WELL                           */
          /* ---------------------------------------------------- */
          .mito-term-tabbar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 0.5rem;
            flex-wrap: wrap;
            padding: 0.32rem;
            border-radius: 12px;
            background: rgba(15, 23, 42, 0.06);
            border: 1px solid rgba(15, 23, 42, 0.13);
            box-shadow:
              inset 0 2px 4px rgba(15, 23, 42, 0.11),
              0 1px 0 rgba(255, 255, 255, 0.8);
          }

          .mito-term-wrapper[data-chassis="obsidian"] .mito-term-tabbar {
            background: rgba(0, 0, 0, 0.34);
            border-color: rgba(0, 0, 0, 0.6);
            box-shadow:
              inset 0 2px 5px rgba(0, 0, 0, 0.65),
              0 1px 0 rgba(255, 255, 255, 0.07);
          }

          .mito-term-tabs {
            display: flex;
            align-items: center;
            gap: 0.28rem;
            flex-wrap: wrap;
          }

          .mito-term-tab {
            padding: 0.32rem 0.68rem;
            border-radius: 8px;
            border: 1px solid transparent;
            background: transparent;
            font-family: inherit;
            font-size: 0.74rem;
            font-weight: 600;
            color: inherit;
            opacity: 0.68;
            cursor: pointer;
            transition: all 0.15s ease;
          }

          .mito-term-tab:hover {
            opacity: 0.95;
          }

          .mito-term-tab.is-active {
            opacity: 1;
            background: linear-gradient(180deg, #ffffff 0%, #eef2f8 100%);
            color: #0f172a;
            border-color: rgba(15, 23, 42, 0.18);
            box-shadow:
              0 2px 5px rgba(15, 23, 42, 0.12),
              inset 0 1px 0 #ffffff;
          }

          .mito-term-wrapper[data-chassis="obsidian"] .mito-term-tab.is-active {
            background: linear-gradient(180deg, #2d384d 0%, #1f2737 100%);
            color: #f8fafc;
            border-color: rgba(255, 255, 255, 0.14);
            box-shadow:
              0 2px 6px rgba(0, 0, 0, 0.5),
              inset 0 1px 0 rgba(255, 255, 255, 0.14);
          }

          .mito-term-playback-controls {
            display: inline-flex;
            align-items: center;
            gap: 0.35rem;
            padding-right: 0.2rem;
          }

          /* ---------------------------------------------------- */
          /* LOCKED-HEIGHT CONSOLE VIEWPORT & MACOS SCROLLBAR     */
          /* ---------------------------------------------------- */
          .mito-term-viewport {
            position: relative;
            height: var(--mito-term-viewport-h, 350px);
            flex-shrink: 0;
            overflow-y: auto;
            overflow-x: hidden;
            overscroll-behavior: contain;
            scrollbar-gutter: stable;
            padding: 1.05rem 0.95rem 1.25rem 1.2rem;
            border-radius: 14px;
            background-color: #090d16;
            background-image:
              radial-gradient(circle at 18% 0%, rgba(56, 189, 248, 0.07) 0%, transparent 52%),
              linear-gradient(180deg, #070a12 0%, #0b101b 100%);
            border: 1px solid rgba(0, 0, 0, 0.85);
            box-shadow:
              inset 0 4px 12px rgba(0, 0, 0, 0.85),
              inset 0 1px 2px rgba(0, 0, 0, 0.9),
              0 1px 0 rgba(255, 255, 255, 0.7);
            color: #e2e8f0;
            font-family: "Google Sans Code", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 0.8rem;
            line-height: 1.62;
          }

          .mito-term-wrapper[data-chassis="obsidian"] .mito-term-viewport {
            box-shadow:
              inset 0 4px 12px rgba(0, 0, 0, 0.9),
              0 1px 0 rgba(255, 255, 255, 0.08);
          }

          /* macOS Skeuomorphic Recessed Track & Cylindrical Capsule Thumb */
          .mito-term-viewport::-webkit-scrollbar {
            width: 14px;
            height: 14px;
          }

          .mito-term-viewport::-webkit-scrollbar-track {
            margin: 8px 0;
            border-radius: 999px;
            background: linear-gradient(
              90deg,
              #04060b 0%,
              #090e19 52%,
              #0d1422 100%
            );
            border-left: 1px solid rgba(0, 0, 0, 0.92);
            box-shadow:
              inset 2px 0 4px rgba(0, 0, 0, 0.95),
              inset -1px 0 0 rgba(255, 255, 255, 0.06);
          }

          .mito-term-viewport::-webkit-scrollbar-thumb {
            min-height: 40px;
            border-radius: 999px;
            border: 3px solid #070b13;
            background-color: #475569;
            background-image: linear-gradient(
              90deg,
              #94a3b8 0%,
              #64748b 38%,
              #334155 78%,
              #1e293b 100%
            );
            box-shadow:
              inset 1px 1px 1px rgba(255, 255, 255, 0.42),
              inset -1px -1px 1px rgba(0, 0, 0, 0.65),
              0 2px 4px rgba(0, 0, 0, 0.75);
          }

          .mito-term-viewport::-webkit-scrollbar-thumb:hover {
            background-image: linear-gradient(
              90deg,
              #cbd5e1 0%,
              #94a3b8 38%,
              #475569 78%,
              #334155 100%
            );
          }

          .mito-term-viewport::-webkit-scrollbar-thumb:active {
            background-image: linear-gradient(
              90deg,
              #7dd3fc 0%,
              #38bdf8 42%,
              #0284c7 85%,
              #0369a1 100%
            );
          }

          .mito-term-viewport::-webkit-scrollbar-corner {
            background: transparent;
          }

          /* Firefox fallback scoped so Chromium/Safari keep WebKit skeuomorphic thumb */
          @supports not selector(::-webkit-scrollbar) {
            .mito-term-viewport {
              scrollbar-width: thin;
              scrollbar-color: #64748b #060911;
            }
          }

          .mito-term-step-block {
            margin-bottom: 0.88rem;
          }

          .mito-term-step-block:last-child {
            margin-bottom: 0;
          }

          .mito-term-comment {
            color: #64748b;
            font-style: italic;
            user-select: none;
          }

          .mito-term-prompt-line {
            display: flex;
            align-items: flex-start;
            gap: 0.5rem;
            word-break: break-word;
          }

          .mito-term-prompt {
            color: #38bdf8;
            font-weight: 700;
            user-select: none;
            flex-shrink: 0;
          }

          .mito-term-cwd {
            color: #94a3b8;
            user-select: none;
            flex-shrink: 0;
          }

          .mito-term-cmd-text {
            color: #f8fafc;
            flex: 1;
            min-width: 0;
            overflow-wrap: anywhere;
          }

          /* Syntax Tokens */
          .mito-term-tok-bin { color: #c084fc; font-weight: 600; }
          .mito-term-tok-pkg { color: #38bdf8; font-weight: 600; }
          .mito-term-tok-sub { color: #fbbf24; font-weight: 600; }
          .mito-term-tok-flag { color: #7dd3fc; }
          .mito-term-tok-secret { color: #a78bfa; }
          .mito-term-tok-arg { color: #f1f5f9; }

          .mito-term-output {
            margin-top: 0.25rem;
            padding-left: 0.15rem;
            display: flex;
            flex-direction: column;
            gap: 0.12rem;
            min-width: 0;
            overflow-wrap: anywhere;
          }

          .mito-term-out-success { color: #34d399; }
          .mito-term-out-info    { color: #93c5fd; }
          .mito-term-out-muted   { color: #94a3b8; }
          .mito-term-out-accent  { color: #c084fc; }
          .mito-term-out-warn    { color: #fbbf24; }

          .mito-term-cursor {
            display: inline-block;
            width: 8px;
            height: 1.05em;
            vertical-align: text-bottom;
            margin-left: 2px;
            background: #38bdf8;
            box-shadow: 0 0 8px rgba(56, 189, 248, 0.8);
            animation: mito-term-blink 1s steps(2, start) infinite;
          }

          @keyframes mito-term-blink {
            0%, 100% { opacity: 1; }
            50% { opacity: 0; }
          }

          .mito-term-closed-banner {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 0.65rem;
            height: 100%;
            text-align: center;
            color: #94a3b8;
          }

          /* Footer Status Strip */
          .mito-term-statusbar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 0.75rem;
            padding: 0.05rem 0.4rem 0;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 0.7rem;
            opacity: 0.72;
          }

          @media (max-width: 640px) {
            .mito-term-chassis {
              border-radius: 16px;
              padding: 0.6rem;
              gap: 0.5rem;
            }

            .mito-term-header {
              flex-wrap: wrap;
              gap: 0.45rem;
              padding: 0.1rem 0.15rem;
            }

            .mito-term-title {
              display: none;
            }

            .mito-term-seat-badge {
              font-size: 0.62rem;
              padding: 0.16rem 0.45rem;
            }

            .mito-term-tactile-btn {
              min-width: auto;
              padding: 0.26rem 0.52rem;
              font-size: 0.68rem;
            }

            .mito-term-tabbar {
              flex-direction: column;
              align-items: stretch;
              gap: 0.4rem;
              padding: 0.3rem;
            }

            .mito-term-tabs {
              flex-wrap: nowrap;
              overflow-x: auto;
              -webkit-overflow-scrolling: touch;
              scrollbar-width: none;
              padding-bottom: 2px;
            }

            .mito-term-tabs::-webkit-scrollbar {
              display: none;
            }

            .mito-term-tab {
              flex-shrink: 0;
              white-space: nowrap;
              font-size: 0.7rem;
              padding: 0.3rem 0.6rem;
            }

            .mito-term-playback-controls {
              justify-content: flex-end;
              padding-right: 0;
            }

            .mito-term-viewport {
              height: 300px;
              font-size: 0.72rem;
              line-height: 1.55;
              padding: 0.8rem 0.65rem 0.95rem 0.8rem;
              -webkit-overflow-scrolling: touch;
            }

            .mito-term-viewport::-webkit-scrollbar {
              width: 10px;
            }

            .mito-term-cwd {
              display: none;
            }

            .mito-term-statusbar {
              flex-wrap: wrap;
              gap: 0.25rem 0.75rem;
              font-size: 0.64rem;
              padding: 0 0.2rem;
            }
          }
        `,
        }}
      />

      <section className="mito-term-chassis" aria-label="Mito UI Pro CLI Interactive Terminal Simulation">
        {/* macOS Header Bar with x, _, fullscreen buttons */}
        <header className="mito-term-header">
          <div className="mito-term-window-controls" role="group" aria-label="Terminal window controls">
            <button
              type="button"
              className="mito-term-win-btn mito-term-win-close"
              onClick={() => setIsClosedState(true)}
              title="Close / Clear Session (x)"
              aria-label="Close terminal session"
            >
              <span className="mito-term-win-glyph" aria-hidden="true">
                ×
              </span>
            </button>
            <button
              type="button"
              className="mito-term-win-btn mito-term-win-min"
              onClick={() => setIsMinimized((prev) => !prev)}
              title={isMinimized ? "Restore Terminal (_)" : "Minimize Terminal (_)"}
              aria-label={isMinimized ? "Restore terminal" : "Minimize terminal"}
            >
              <span className="mito-term-win-glyph" aria-hidden="true">
                _
              </span>
            </button>
            <button
              type="button"
              className="mito-term-win-btn mito-term-win-full"
              onClick={() => {
                setIsMinimized(false);
                setIsExpanded((prev) => !prev);
              }}
              title={isExpanded ? "Restore Width" : "Expand Fullscreen"}
              aria-label={isExpanded ? "Restore terminal width" : "Expand terminal width"}
            >
              <span className="mito-term-win-glyph" aria-hidden="true">
                {isExpanded ? "↙" : "⤢"}
              </span>
            </button>
          </div>

          <div className="mito-term-title-group">
            <span className="mito-term-title">zsh — {activeScenario.cwd} — mito-ui</span>
            <span className="mito-term-seat-badge">
              <span className={`mito-term-led ${isSessionAuthenticated ? "is-pro" : ""}`} />
              {isSessionAuthenticated ? "PRO • SEAT 1/3" : "UNAUTHENTICATED"}
            </span>
          </div>

          <div className="mito-term-actions">
            <button
              type="button"
              className="mito-term-tactile-btn"
              onClick={handleCopyCommands}
              aria-label="Copy scenario CLI commands"
            >
              {copied ? "✓ Copied" : "Copy CLI"}
            </button>
          </div>
        </header>

        {/* Scenario Switcher & Playback Controls (hidden when minimized) */}
        {!isMinimized && (
          <>
            <div className="mito-term-tabbar">
              <div className="mito-term-tabs" role="tablist" aria-label="CLI simulation workflows">
                {scenarios.map((scenario) => {
                  const active = scenario.id === activeScenario.id;
                  return (
                    <button
                      key={scenario.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={`mito-term-tab ${active ? "is-active" : ""}`}
                      onClick={() => selectScenario(scenario.id)}
                    >
                      {scenario.label}
                    </button>
                  );
                })}
              </div>

              <div className="mito-term-playback-controls">
                {!isFinished ? (
                  <>
                    <button
                      type="button"
                      className="mito-term-tactile-btn"
                      onClick={() => {
                        setIsPlaying((prev) => {
                          const next = !prev;
                          if (next) {
                            userScrolledUpRef.current = false;
                            scrollToBottom("smooth");
                          }
                          return next;
                        });
                      }}
                    >
                      {isPlaying ? "Pause" : "Resume"}
                    </button>
                    <button
                      type="button"
                      className="mito-term-tactile-btn"
                      onClick={completeInstantly}
                    >
                      Skip ⏭
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="mito-term-tactile-btn"
                    onClick={() => resetAndPlay(true)}
                  >
                    ↻ Replay
                  </button>
                )}
              </div>
            </div>

            {/* Locked-Height Recessed Obsidian Console Screen */}
            <div
              className="mito-term-viewport"
              ref={viewportRef}
              onWheel={handleViewportWheel}
              onScroll={handleViewportScroll}
              role="log"
              aria-live="polite"
            >
              {isClosedState ? (
                <div className="mito-term-closed-banner">
                  <span>Process exited (`zsh` session closed).</span>
                  <button
                    type="button"
                    className="mito-term-tactile-btn"
                    onClick={() => resetAndPlay(true)}
                  >
                    ↻ Launch New Terminal Session
                  </button>
                </div>
              ) : (
                <>
                  {/* Already executed commands & outputs */}
                  {activeScenario.steps.slice(0, completedCount).map((step, index) => (
                    <div key={`${activeScenario.id}-done-${index}`} className="mito-term-step-block">
                      {step.comment && <div className="mito-term-comment">{step.comment}</div>}
                      <div className="mito-term-prompt-line">
                        <span className="mito-term-cwd">{activeScenario.cwd}</span>
                        <span className="mito-term-prompt">❯</span>
                        <span className="mito-term-cmd-text">
                          {renderHighlightedCommand(step.command)}
                        </span>
                      </div>
                      <div className="mito-term-output">
                        {step.output.map((line, lineIdx) => (
                          <div
                            key={lineIdx}
                            className={`mito-term-out-${line.tone || "info"}`}
                          >
                            {line.text}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}

                  {/* Currently typing / executing command */}
                  {currentStep && (
                    <div className="mito-term-step-block">
                      {currentStep.comment && (
                        <div className="mito-term-comment">{currentStep.comment}</div>
                      )}
                      <div className="mito-term-prompt-line">
                        <span className="mito-term-cwd">{activeScenario.cwd}</span>
                        <span className="mito-term-prompt">❯</span>
                        <span className="mito-term-cmd-text">
                          {renderHighlightedCommand(currentStep.command.slice(0, typedChars))}
                          {!isProcessingCommand && <span className="mito-term-cursor" />}
                        </span>
                      </div>
                      {isProcessingCommand && (
                        <div className="mito-term-output">
                          <div className="mito-term-out-muted">
                            ⟳ Verifying lease with Mito UI Cloud Gate…
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Idle prompt once all steps complete */}
                  {isFinished && (
                    <div className="mito-term-prompt-line">
                      <span className="mito-term-cwd">{activeScenario.cwd}</span>
                      <span className="mito-term-prompt">❯</span>
                      <span className="mito-term-cmd-text">
                        <span className="mito-term-cursor" />
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>

            <footer className="mito-term-statusbar">
              <span>@emeraldemperaur/mito-ui • Node.js &gt;= 20 ESM</span>
              <span>
                Step {Math.min(completedCount + (isFinished ? 0 : 1), activeScenario.steps.length)} /{" "}
                {activeScenario.steps.length}
              </span>
            </footer>
          </>
        )}
      </section>
    </div>
  );
}

export default MitoCliTerminal;