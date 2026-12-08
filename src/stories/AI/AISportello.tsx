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
import { createPortal } from "react-dom";
import { adjustColor, getNearestParentBackground } from "../../utils/Vinci";
import { useGlobalUIContext } from "../Layout/GlobalUIContext";

/* -------------------------------------------------------------------------- */
/* STRICT ENTERPRISE TYPES & MCP CONTEXT-INJECTION CONTRACTS                  */
/* -------------------------------------------------------------------------- */

/**
 * @type SportelloDesignVariant
 * @description Supported enterprise architectural design variants governing surface depth, borders, and scrollbars.
 */
export type SportelloDesignVariant = "material" | "outline" | "neumorphic" | "skeuomorphic";

/**
 * @type SportelloBubbleStyle
 * @description Visual geometry applied to chat message bubbles inside `SportelloWindow`.
 * - `'standard'`: Clean executive glass-sheen bubbles with asymmetric speaker corner radius.
 * - `'comic'`: Architectural speech-callout pointer connecting the role avatar directly to the bubble wall.
 * - `'vanguard'`: Signature fused crest aesthetic blending the role avatar socket into the bubble's top-outer bezel.
 */
export type SportelloBubbleStyle = "standard" | "comic" | "vanguard";

/**
 * @type SportelloLogoPosition
 * @description Placement of the injected brand `logo` inside `SportelloHeader`.
 */
export type SportelloLogoPosition = "left" | "right" | "top" | "bottom";

/**
 * @type SportelloChatRole
 * @description Standardized conversational entity roles for LLM and agentic chronology logs.
 */
export type SportelloChatRole = "USER" | "ASSISTANT" | "SYSTEM";

/**
 * @type SportelloArtifactType
 * @description Modality classification for retrieved RAG citations and LLM-generated artifacts.
 */
export type SportelloArtifactType = "media" | "asset" | "text" | "code" | "web" | "document";

/**
 * @type SportelloAIProvider
 * @description Agnostic AI framework, orchestration webhook, and direct foundation model API targets supported natively.
 */
export type SportelloAIProvider =
  | "custom"
  | "aws-bedrock"
  | "vercel-ai"
  | "amplify-ai"
  | "huggingface"
  | "n8n"
  | "openai"
  | "anthropic"
  | "gemini"
  | "grok"
  | "llama";

/**
 * @interface SportelloArtifact
 * @description Represents a multimodal RAG citation chip or generated output artifact attached to a message.
 */
export interface SportelloArtifact {
  /** Unique identifier for the citation or generated artifact. */
  id: string;
  /** Modality category dictating how the chip badge and `FullScreenModal` viewer render the item. */
  type: SportelloArtifactType;
  /** Target URL, S3 key, data URI, or reference URI for the source or generated asset. */
  uri: string;
  /** Optional human-readable title or filename displayed on the citation chip and modal header. */
  label?: string;
  /** Optional inline plaintext, Markdown, HTML, CSV, or source code content for instant modal inspection. */
  content?: string;
  /** Optional MIME type hint (e.g., `'text/html'`, `'text/csv'`, `'application/pdf'`, `'image/png'`). */
  mimeType?: string;
  /** Optional programming language identifier when `type` is `'code'` (e.g., `'tsx'`, `'python'`, `'sql'`). */
  language?: string;
  /** Optional relevance score (`0` to `1`) displayed on retrieved vector RAG citation chips. */
  score?: number;
}

/**
 * @interface SportelloTokenUsage
 * @description Granular token consumption telemetry attached to a message or session.
 */
export interface SportelloTokenUsage {
  /** Number of prompt/context input tokens billed. */
  inputTokens: number;
  /** Number of completion/generated output tokens billed. */
  outputTokens: number;
  /** Combined total computational tokens consumed. */
  totalTokens: number;
}

/**
 * @interface SportelloMessageData
 * @description Core data structure representing a single chronological message node in `AISportello`.
 */
export interface SportelloMessageData {
  /** Unique identifier for the message node. */
  id: string;
  /** Entity role that authored the message (`'USER'`, `'ASSISTANT'`, or `'SYSTEM'`). */
  role: SportelloChatRole;
  /** Visible Markdown or plaintext message body (free of hidden system context tags). */
  content: string;
  /** ISO-8601 string or `Date` object indicating when the message was created. */
  createdAt: string | Date;
  /** Optional display name override for the sender (e.g., `'Prometheus'`, `'Supervisor'`, `'Alex'`). */
  senderName?: string;
  /** Optional multi-agent hierarchy badge (`'STANDARD'`, `'SUPERVISOR'`, `'COLLABORATOR'`, or custom role). */
  agentRole?: string;
  /** Array of RAG citations or generated media/document artifacts surfaced alongside the message. */
  contextSources?: SportelloArtifact[];
  /** Optional filenames attached by the user on this turn for visual badge confirmation. */
  attachedFileNames?: string[];
  /** Optional web hyperlinks active on this turn for visual badge confirmation. */
  attachedLinks?: string[];
  /** Optional LLM token telemetry for this specific turn. */
  tokenUsage?: SportelloTokenUsage;
  /** Optional flag indicating the message is actively streaming chunks. */
  isStreaming?: boolean;
}

/**
 * @interface SportelloRoleTheme
 * @description Granular color overrides for an individual conversational role's bubble and avatar.
 */
export interface SportelloRoleTheme {
  /** Explicit bubble surface background color. */
  backgroundColor?: string;
  /** Explicit bubble foreground text color. */
  textColor?: string;
  /** Explicit border color override for the bubble. */
  borderColor?: string;
  /** Explicit foreground icon/text color inside the role avatar badge. */
  avatarColor?: string;
  /** Explicit background fill color for the role avatar badge. */
  avatarBackgroundColor?: string;
}

/**
 * @interface SportelloPaletteMode
 * @description Theme token set for a single luminance mode (`light` or `dark`).
 */
export interface SportelloPaletteMode {
  /** Root container surface color override. */
  background?: string;
  /** Structural border color override. */
  border?: string;
  /** Primary foreground typography color override. */
  text?: string;
  /** Secondary metadata and timestamp text color override. */
  subtext?: string;
  /** Custom styling tokens for `'USER'` chat bubbles. */
  userBubble?: SportelloRoleTheme;
  /** Custom styling tokens for `'ASSISTANT'` and `'SYSTEM'` chat bubbles. */
  aiBubble?: SportelloRoleTheme;
}

/**
 * @interface SportelloThemeOverrides
 * @description Dual-mode (`light` and `dark`) granular theme overrides mapped to scoped CSS variables.
 */
export interface SportelloThemeOverrides {
  /** Token overrides applied when `darkMode` is `false`. */
  light?: SportelloPaletteMode;
  /** Token overrides applied when `darkMode` is `true`. */
  dark?: SportelloPaletteMode;
}

/**
 * @interface SportelloPromptOption
 * @description Item definition for `PromptToolDropdown` menus inside `TerminalConsole`.
 */
export interface SportelloPromptOption {
  /** Unique identifier for the prompt template or agent tool option. */
  id: string;
  /** Display title rendered inside the dropdown menu item. */
  label: string;
  /** Optional secondary description explaining the prompt or tool capability. */
  description?: string;
  /** Optional prompt string injected into the console input (or executed) upon selection. */
  prompt?: string;
  /** Optional category grouping header inside the dropdown menu. */
  category?: string;
  /** Optional custom ReactNode icon displayed beside the item label. */
  icon?: ReactNode;
}

/**
 * @interface SportelloAttachment
 * @description Normalized descriptor for a user-attached file staged in `TerminalConsole`.
 */
export interface SportelloAttachment {
  /** Unique client-side identifier for the staged file. */
  id: string;
  /** Original `File` instance selected from the user's filesystem. */
  file: File;
  /** Sanitized display filename. */
  name: string;
  /** File size in bytes. */
  size: number;
  /** MIME type reported by the browser. */
  mimeType: string;
  /** Optional remote storage key, S3 URI, or data URL populated after `onUploadFiles` resolves. */
  uploadedUri?: string;
  /** Optional extracted plaintext snippet injected into the hidden system context when available. */
  extractedText?: string;
}

/**
 * @interface SportelloAgentActivity
 * @description Live telemetry descriptor for multi-step agentic tool execution or vector retrieval states.
 */
export interface SportelloAgentActivity {
  /** Unique identifier for the activity event. */
  id: string;
  /** Current execution status (`'RUNNING'`, `'COMPLETED'`, or `'FAILED'`). */
  state: "RUNNING" | "COMPLETED" | "FAILED";
  /** Public name of the active tool, workflow, or vector index being queried. */
  toolName: string;
  /** Concise reasoning trace or status log displayed to the operator. */
  thoughtLog?: string;
  /** Optional custom icon rendered inside the live activity pill. */
  icon?: ReactNode;
}

/**
 * @interface SportelloSendPayload
 * @description Rich execution payload emitted to `onSendMessage` and framework adapters on submission.
 */
export interface SportelloSendPayload {
  /** Clean, user-authored prompt string without hidden XML context wrappers. */
  prompt: string;
  /** Enriched prompt prefixed with `<vanguard_system_context>...</vanguard_system_context>` (or `systemContextTag`) when files or links are attached. */
  enrichedPrompt: string;
  /** Raw hidden system context block generated from attached files and hyperlinks (empty string if none). */
  hiddenSystemContext: string;
  /** Array of staged/uploaded file descriptors attached to this turn. */
  attachments: SportelloAttachment[];
  /** Array of active web hyperlinks attached to the session for RAG grounding. */
  hyperlinks: string[];
  /** Currently selected tool or mode ID from `TerminalConsole` (if any). */
  activeToolId?: string;
  /** Chronological conversation history prior to this turn. */
  history: SportelloMessageData[];
  /** Target AI provider configured on `AISportello`. */
  provider: SportelloAIProvider;
  /** Target foundation model identifier configured on `AISportello`. */
  modelId?: string;
  /** Active system prompt instruction configured on `AISportello`. */
  systemPrompt?: string;
  /** `AbortSignal` wired to the `TerminalConsole` Stop button for instant stream cancellation. */
  signal: AbortSignal;
  /** Optional ephemeral in-memory secrets/headers supplied by the host application. */
  ephemeralSecrets?: Record<string, string>;
}

/**
 * @interface SportelloAdapterResponse
 * @description Standardized return object from a custom `onSendMessage` or `customAdapter` implementation.
 */
export interface SportelloAdapterResponse {
  /** Assistant response text (if returning a non-streaming single payload). */
  content: string;
  /** Optional RAG citations or generated media/code artifacts to attach to the assistant message. */
  contextSources?: SportelloArtifact[];
  /** Optional token usage metrics returned by the LLM provider. */
  tokenUsage?: SportelloTokenUsage;
  /** Optional multi-agent role badge for this response. */
  agentRole?: string;
}

/**
 * @type SportelloSendHandler
 * @description Flexible handler signature supporting synchronous strings, Promises, `SportelloAdapterResponse` objects, or `AsyncIterable<string>` token streams.
 */
export type SportelloSendHandler = (
  payload: SportelloSendPayload
) =>
  | Promise<string | SportelloAdapterResponse | AsyncIterable<string> | void>
  | AsyncIterable<string>
  | string
  | SportelloAdapterResponse
  | void;

/**
 * @interface AISportelloHandle
 * @description Imperative ref API exposed by `AISportello` for programmatic orchestration and downstream automation.
 */
export interface AISportelloHandle {
  /** Programmatically dispatches a prompt through the active AI pipeline (including any staged context). */
  sendMessage: (promptText: string) => Promise<void>;
  /** Aborts an in-flight streaming generation immediately. */
  stopGeneration: () => void;
  /** Clears the internal message history (and persisted storage if `persistKey` is set). */
  clearMessages: () => void;
  /** Exports and downloads the current transcript in `'markdown'` or `'json'` format, returning the serialized string. */
  exportTranscript: (format?: "markdown" | "json") => string;
  /** Programmatically opens any `SportelloArtifact` inside the dedicated `FullScreenModal` Web or Document Viewer. */
  openViewer: (artifact: SportelloArtifact) => void;
  /** Closes the `FullScreenModal` viewer if open. */
  closeViewer: () => void;
  /** Appends one or more hyperlinks into the hidden session system context. */
  injectHyperlinks: (urls: string[]) => void;
  /** Extracts and returns a flat list of all citations and generated code/media artifacts across the session. */
  getArtifacts: () => SportelloArtifact[];
}

/* -------------------------------------------------------------------------- */
/* DOWNSTREAM CONVENIENCE & CONTEXT-INJECTION HELPERS                         */
/* -------------------------------------------------------------------------- */

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * @function buildHiddenSystemContext
 * @description Formats attached file URIs/extracts and web hyperlinks into a structured XML block for hidden LLM RAG injection.
 */
export const buildHiddenSystemContext = (
  attachments: SportelloAttachment[],
  hyperlinks: string[],
  tagName = "vanguard_system_context"
): string => {
  const parts: string[] = [];

  if (attachments.length > 0) {
    const fileLines = attachments.map((att) => {
      const ref = att.uploadedUri || att.name;
      const snippet = att.extractedText
        ? `\n  <file_excerpt name="${att.name}">\n${att.extractedText.slice(0, 8000)}\n  </file_excerpt>`
        : "";
      return `- ${ref} (${att.mimeType || "application/octet-stream"}, ${(att.size / 1024).toFixed(1)} KB)${snippet}`;
    });
    parts.push(`User has attached the following files for analysis:\n${fileLines.join("\n")}`);
  }

  if (hyperlinks.length > 0) {
    parts.push(
      `User has provided the following web hyperlinks for context and search:\n${hyperlinks
        .map((u) => `- ${u}`)
        .join("\n")}`
    );
  }

  if (parts.length === 0) return "";
  return `<${tagName}>\n${parts.join("\n\n")}\n</${tagName}>`;
};

/**
 * @function extractMessageArtifacts
 * @description Scans a `SportelloMessageData` node and extracts both explicit `contextSources` and fenced HTML/SVG/Code blocks as `SportelloArtifact` objects.
 */
export const extractMessageArtifacts = (message: SportelloMessageData): SportelloArtifact[] => {
  const results: SportelloArtifact[] = [...(message.contextSources || [])];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = fenceRegex.exec(message.content || "")) !== null) {
    const lang = (match[1] || "txt").toLowerCase();
    const code = match[2] || "";
    const isWeb = lang === "html" || lang === "svg";
    results.push({
      id: `${message.id}-code-${idx++}`,
      type: isWeb ? "web" : "code",
      uri: `artifact://${message.id}/${idx}.${lang}`,
      label: `Generated ${lang.toUpperCase()} Snippet #${idx}`,
      content: code,
      language: lang,
      mimeType: lang === "html" ? "text/html" : lang === "svg" ? "image/svg+xml" : "text/plain",
    });
  }
  return results;
};

/**
 * @function saveSportelloArtifact
 * @description Convenience helper that triggers a browser download for a generated `SportelloArtifact` (either inline content or remote URI).
 */
export const saveSportelloArtifact = (artifact: SportelloArtifact): void => {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const ext =
    artifact.language ||
    (artifact.mimeType?.includes("html")
      ? "html"
      : artifact.mimeType?.includes("csv")
        ? "csv"
        : artifact.mimeType?.includes("json")
          ? "json"
          : "txt");

  const safeFilename =
    (artifact.label || artifact.id).replace(/[^a-zA-Z0-9._-]/g, "_") +
    ((artifact.label || "").includes(".") ? "" : `.${ext}`);

  if (artifact.content !== undefined) {
    const blob = new Blob([artifact.content], {
      type: artifact.mimeType || "text/plain;charset=utf-8",
    });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = safeFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(blobUrl);
    return;
  }

  if (artifact.uri) {
    const a = document.createElement("a");
    a.href = artifact.uri;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.download = safeFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
};

/**
 * @function exportSportelloTranscript
 * @description Serializes a `SportelloMessageData[]` chronology into clean Markdown or JSON and optionally triggers a file download.
 */
export const exportSportelloTranscript = (
  messages: SportelloMessageData[],
  options: {
    title?: string;
    provider?: string;
    modelId?: string;
    format?: "markdown" | "json";
    download?: boolean;
    systemAuthTag?: string;
  } = {}
): string => {
  const {
    title = "AISportello Session",
    provider = "Enterprise AI",
    modelId = "default",
    format = "markdown",
    download = true,
    systemAuthTag = "vanguard_auth_request",
  } = options;

  let output = "";
  if (format === "json") {
    output = JSON.stringify({ title, provider, modelId, exportedAt: new Date().toISOString(), messages }, null, 2);
  } else {
    const safeAuthTag = escapeRegExp(systemAuthTag);
    const authStripRegex = new RegExp(`<${safeAuthTag}>[\\s\\S]*?<\\/${safeAuthTag}>`, "g");
    const totalTokens = messages.reduce((acc, m) => acc + (m.tokenUsage?.totalTokens || 0), 0);
    output += `# Transcript: ${title}\n\n`;
    output += `- **Export Date:** ${new Date().toLocaleString()}\n`;
    output += `- **Engine:** \`${provider} • ${modelId}\`\n`;
    if (totalTokens > 0) output += `- **Total Tokens:** ${totalTokens.toLocaleString()}\n`;
    output += `\n---\n\n`;

    messages.forEach((msg) => {
      const speaker =
        msg.senderName || (msg.role === "USER" ? "User" : msg.role === "SYSTEM" ? "System" : "Assistant");
      const ts = new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const cleanBody = (msg.content || "").replace(authStripRegex, "").trim();

      output += `### ${speaker} _(${ts})_\n\n${cleanBody}\n\n`;
      if (msg.contextSources && msg.contextSources.length > 0) {
        output += `> **Citations & Artifacts:**\n`;
        msg.contextSources.forEach((src) => {
          output += `> - [${src.label || src.id}](${src.uri}) _(${src.type})_\n`;
        });
        output += `\n`;
      }
      output += `---\n\n`;
    });
  }

  if (download && typeof window !== "undefined" && typeof document !== "undefined") {
    const mime = format === "json" ? "application/json;charset=utf-8" : "text/markdown;charset=utf-8";
    const ext = format === "json" ? "json" : "md";
    const blob = new Blob([output], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}_transcript.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return output;
};

/* -------------------------------------------------------------------------- */
/* UNIVERSAL MULTI-PROVIDER AI ADAPTER ENGINE (BEDROCK, VERCEL, DIRECT LLMs)  */
/* -------------------------------------------------------------------------- */

const defaultProviderEndpoint = (provider: SportelloAIProvider, modelId?: string): string => {
  switch (provider) {
    case "openai":
      return "https://api.openai.com/v1/chat/completions";
    case "anthropic":
      return "https://api.anthropic.com/v1/messages";
    case "grok":
      return "https://api.x.ai/v1/chat/completions";
    case "gemini":
      return `https://generativelanguage.googleapis.com/v1beta/models/${
        modelId || "gemini-2.5-flash"
      }:generateContent`;
    case "llama":
      return "http://localhost:11434/v1/chat/completions";
    case "huggingface":
      return `https://api-inference.huggingface.co/models/${
        modelId || "meta-llama/Llama-3.3-70B-Instruct"
      }/v1/chat/completions`;
    case "vercel-ai":
      return "/api/chat";
    case "aws-bedrock":
      return "/api/bedrock/chat";
    case "amplify-ai":
      return "/api/amplify/chat";
    case "n8n":
      return "/api/n8n/webhook";
    default:
      return "/api/chat";
  }
};

async function* parseUniversalStream(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  provider: SportelloAIProvider
): AsyncGenerator<string, void, unknown> {
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      // Vercel AI SDK Data Stream Protocol: 0:"chunk"
      if (provider === "vercel-ai" && line.startsWith("0:")) {
        try {
          const parsed = JSON.parse(line.slice(2));
          if (typeof parsed === "string") yield parsed;
          continue;
        } catch {
          // Fall through to generic parsing
        }
      }

      if (line.startsWith("data:")) {
        const dataStr = line.slice(5).trim();
        if (dataStr === "[DONE]") return;
        try {
          const json = JSON.parse(dataStr);
          // OpenAI / Grok / Llama / HuggingFace / Vercel SSE delta
          const openAiDelta = json.choices?.[0]?.delta?.content;
          if (typeof openAiDelta === "string") {
            yield openAiDelta;
            continue;
          }
          // Anthropic Claude content_block_delta
          if (json.type === "content_block_delta" && typeof json.delta?.text === "string") {
            yield json.delta.text;
            continue;
          }
          // Gemini streamGenerateContent
          const geminiPart = json.candidates?.[0]?.content?.parts?.[0]?.text;
          if (typeof geminiPart === "string") {
            yield geminiPart;
            continue;
          }
          // AWS Bedrock / Generic text chunk
          const genericChunk =
            json.contentBlockDelta?.delta?.text ?? json.delta ?? json.text ?? json.output;
          if (typeof genericChunk === "string") {
            yield genericChunk;
          }
        } catch {
          // Ignore non-JSON keepalive comments
        }
      } else if (!line.startsWith("event:") && !line.startsWith(":")) {
        // Plaintext chunked transfer (e.g., Vercel streamText toTextStreamResponse)
        if (provider === "vercel-ai") {
          yield rawLine;
        }
      }
    }
  }
}

async function executeNativeProviderRequest(
  payload: SportelloSendPayload,
  options: {
    endpoint?: string;
    apiKey?: string;
    headers?: Record<string, string>;
    sessionId?: string;
    stream?: boolean;
  }
): Promise<SportelloAdapterResponse | AsyncIterable<string>> {
  const { provider, enrichedPrompt, history, modelId, systemPrompt, signal, ephemeralSecrets } =
    payload;
  const useStream = options.stream ?? true;
  let url = options.endpoint || defaultProviderEndpoint(provider, modelId);

  const reqHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
    ...(ephemeralSecrets || {}),
  };

  if (options.apiKey) {
    if (provider === "anthropic") {
      reqHeaders["x-api-key"] = options.apiKey;
      reqHeaders["anthropic-version"] = "2023-06-01";
    } else if (provider === "gemini") {
      url += (url.includes("?") ? "&" : "?") + `key=${encodeURIComponent(options.apiKey)}`;
    } else {
      reqHeaders["Authorization"] = `Bearer ${options.apiKey}`;
    }
  }

  const normalizedHistory = history.map((m) => ({
    role: m.role.toLowerCase() as "user" | "assistant" | "system",
    content: m.content,
  }));

  let body: Record<string, unknown>;

  switch (provider) {
    case "anthropic":
      body = {
        model: modelId || "claude-sonnet-4-20250514",
        max_tokens: 4096,
        ...(systemPrompt ? { system: systemPrompt } : {}),
        stream: useStream,
        messages: [
          ...normalizedHistory.filter((m) => m.role !== "system"),
          { role: "user", content: enrichedPrompt },
        ],
      };
      break;

    case "gemini":
      body = {
        ...(systemPrompt ? { systemInstruction: { parts: [{ text: systemPrompt }] } } : {}),
        contents: [
          ...normalizedHistory
            .filter((m) => m.role !== "system")
            .map((m) => ({
              role: m.role === "assistant" ? "model" : "user",
              parts: [{ text: m.content }],
            })),
          { role: "user", parts: [{ text: enrichedPrompt }] },
        ],
      };
      break;

    case "aws-bedrock":
      body = {
        modelId: modelId || "us.amazon.nova-pro-v1:0",
        ...(systemPrompt ? { system: [{ text: systemPrompt }] } : {}),
        messages: [
          ...normalizedHistory
            .filter((m) => m.role !== "system")
            .map((m) => ({ role: m.role, content: [{ text: m.content }] })),
          { role: "user", content: [{ text: enrichedPrompt }] },
        ],
      };
      break;

    case "amplify-ai":
      body = {
        prompt: enrichedPrompt,
        systemPrompt: systemPrompt || "Act as an enterprise AI assistant.",
        modelId: modelId || "us.amazon.nova-pro-v1:0",
        chatHistory: JSON.stringify(normalizedHistory),
        ephemeralSecretsJson: JSON.stringify(ephemeralSecrets || {}),
      };
      break;

    case "n8n":
      body = {
        action: "sendMessage",
        sessionId: options.sessionId || "sportello-session",
        chatInput: enrichedPrompt,
        rawInput: payload.prompt,
        systemPrompt,
        hyperlinks: payload.hyperlinks,
        attachments: payload.attachments.map((a) => ({
          name: a.name,
          uri: a.uploadedUri,
          mimeType: a.mimeType,
        })),
      };
      break;

    case "vercel-ai":
      body = {
        id: options.sessionId || "sportello-session",
        model: modelId,
        messages: [
          ...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []),
          ...normalizedHistory,
          { role: "user", content: enrichedPrompt },
        ],
        data: {
          hyperlinks: payload.hyperlinks,
          attachments: payload.attachments.map((a) => a.uploadedUri || a.name),
          activeToolId: payload.activeToolId,
        },
      };
      break;

    default:
      // OpenAI (ChatGPT), Grok (xAI), Llama, HuggingFace TGI
      body = {
        model:
          modelId ||
          (provider === "grok"
            ? "grok-3"
            : provider === "llama"
              ? "llama3.3"
              : "gpt-4o"),
        stream: useStream,
        messages: [
          ...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []),
          ...normalizedHistory,
          { role: "user", content: enrichedPrompt },
        ],
      };
      break;
  }

  const res = await fetch(url, {
    method: "POST",
    headers: reqHeaders,
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`[${provider.toUpperCase()}] HTTP ${res.status}: ${errText || "Request failed"}`);
  }

  const contentType = res.headers.get("content-type") || "";
  const isStreamable =
    useStream &&
    res.body &&
    (contentType.includes("text/event-stream") ||
      contentType.includes("text/plain") ||
      contentType.includes("application/x-ndjson"));

  if (isStreamable && res.body) {
    return parseUniversalStream(res.body.getReader(), provider);
  }

  const json = await res.json();
  const extractedContent =
    json.choices?.[0]?.message?.content ??
    json.content?.[0]?.text ??
    json.candidates?.[0]?.content?.parts?.[0]?.text ??
    json.output?.message?.content?.[0]?.text ??
    json.output ??
    json.response ??
    json.text ??
    json.message ??
    (typeof json === "string" ? json : JSON.stringify(json));

  const usage = json.usage || json.usageMetadata;
  return {
    content: String(extractedContent),
    contextSources: Array.isArray(json.contextSources) ? json.contextSources : undefined,
    tokenUsage: usage
      ? {
          inputTokens: usage.prompt_tokens ?? usage.input_tokens ?? usage.promptTokenCount ?? 0,
          outputTokens:
            usage.completion_tokens ?? usage.output_tokens ?? usage.candidatesTokenCount ?? 0,
          totalTokens: usage.total_tokens ?? usage.totalTokenCount ?? 0,
        }
      : undefined,
  };
}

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

const ArtifactTypeIcon = ({ type }: { type: SportelloArtifactType }) => {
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

const renderInlineTokens = (text: string): ReactNode[] => {
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
  const segments = text.split(regex);
  return segments.map((seg, i) => {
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

        const paragraphs = blk.value.split(/\n{2,}/);
        return (
          <React.Fragment key={bIdx}>
            {paragraphs.map((para, pIdx) => {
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
/* INTERNAL SPORTELLO CONTEXT                                                 */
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

const SportelloContext = createContext<SportelloContextValue | undefined>(undefined);

/**
 * @function useSportelloContext
 * @description Hook providing child subcomponents access to the active `AISportello` state and dispatchers.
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
/* DEDICATED FULLSCREEN MODAL + WEB & DOCUMENT VIEWERS                        */
/* -------------------------------------------------------------------------- */

/**
 * @interface SportelloWebViewerProps
 * @description Props for the sandboxed live Web & HTML preview subcomponent.
 */
export interface SportelloWebViewerProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Target `SportelloArtifact` containing either inline HTML/SVG `content` or an external `uri`. */
  artifact: SportelloArtifact;
  /** Initial simulated viewport width (`'desktop'`, `'tablet'`, or `'mobile'`). @default 'desktop' */
  defaultViewport?: "desktop" | "tablet" | "mobile";
}

/**
 * @component SportelloWebViewer
 * @description Enterprise sandboxed Web/HTML artifact viewer supporting live `srcDoc` or URL rendering,
 * responsive viewport switching (Desktop/Tablet/Mobile), and source code inspection.
 */
export const SportelloWebViewer = forwardRef<HTMLDivElement, SportelloWebViewerProps>(
  ({ artifact, defaultViewport = "desktop", className = "", ...props }, ref) => {
    const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">(defaultViewport);
    const [viewSource, setViewSource] = useState<boolean>(false);

    const frameWidth =
      viewport === "mobile" ? "390px" : viewport === "tablet" ? "768px" : "100%";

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
              sandbox="allow-scripts allow-same-origin allow-forms"
              srcDoc={artifact.content}
              src={!artifact.content ? artifact.uri : undefined}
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
 * @interface SportelloDocumentViewerProps
 * @description Props for the multi-format Document, Code, CSV Table, PDF, and Media inspector subcomponent.
 */
export interface SportelloDocumentViewerProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Target `SportelloArtifact` to render as a formatted document, CSV table, PDF, or media asset. */
  artifact: SportelloArtifact;
}

/**
 * @component SportelloDocumentViewer
 * @description Multi-modality document inspector supporting Markdown/Text, syntax-formatted Code,
 * auto-parsed CSV data grids, PDF embeds, and generated Image/Video/Audio media previews.
 */
export const SportelloDocumentViewer = forwardRef<HTMLDivElement, SportelloDocumentViewerProps>(
  ({ artifact, className = "", ...props }, ref) => {
    const uriLower = (artifact.uri || "").toLowerCase();
    const mimeLower = (artifact.mimeType || "").toLowerCase();

    const isPdf = mimeLower.includes("pdf") || uriLower.endsWith(".pdf");
    const isImage =
      mimeLower.startsWith("image/") || /\.(png|jpe?g|webp|gif|svg)(\?|$)/.test(uriLower);
    const isVideo = mimeLower.startsWith("video/") || /\.(mp4|webm)(\?|$)/.test(uriLower);
    const isAudio = mimeLower.startsWith("audio/") || /\.(mp3|wav|ogg)(\?|$)/.test(uriLower);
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
          {isVideo && (
            <video controls src={artifact.uri} className="mito-sp-media-preview" />
          )}
          {isAudio && <audio controls src={artifact.uri} style={{ width: "min(520px, 90%)" }} />}
          {isPdf && (
            <iframe
              title={artifact.label || "PDF Document"}
              src={artifact.uri}
              className="mito-sp-web-iframe"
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
                  `Document URI: ${artifact.uri}\n\nUse "Open External" or "Save Artifact" in the top bar to inspect remote binary resources.`}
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
 * @interface SportelloFullScreenModalProps
 * @description Props configuring the dedicated Full-Screen Artifact & Citation Inspection Modal.
 */
export interface SportelloFullScreenModalProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Controls whether the modal overlay is mounted and visible. */
  isOpen: boolean;
  /** Callback fired when the user closes the modal via the close button, backdrop, or `Escape` key. */
  onClose: () => void;
  /** Active `SportelloArtifact` rendered inside either `SportelloWebViewer` or `SportelloDocumentViewer`. */
  artifact: SportelloArtifact | null;
  /** Optional handler invoked when the user clicks Save Artifact inside the modal toolbar. */
  onSaveArtifact?: (artifact: SportelloArtifact) => void;
  /** Forces dark mode styling when rendered standalone outside `AISportello`. @default false */
  darkMode?: boolean;
  /** Optional DOM element target for `createPortal` (pass `false` to disable portaling). @default document.body */
  portalContainer?: Element | DocumentFragment | null | false;
}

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
  ) => {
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
        /^https?:\/\//.test(artifact.uri) &&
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

              {/^https?:\/\//.test(artifact.uri) && (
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

/* -------------------------------------------------------------------------- */
/* COMPOSITE SUBCOMPONENT 1: SPORTELLO HEADER                                 */
/* -------------------------------------------------------------------------- */

/**
 * @interface SportelloHeaderProps
 * @description Strongly-typed props configuring the `SportelloHeader` composite subcomponent.
 */
export interface SportelloHeaderProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** Primary session or assistant title displayed in the header. @default 'Prometheus' */
  title?: ReactNode;
  /** Secondary subtitle or model identifier string (e.g., `'us.amazon.nova-pro-v1:0'`). */
  subtitle?: ReactNode;
  /** Optional provider or RAG status badge text (e.g., `'ACTIVE RAG'`). */
  statusBadge?: ReactNode;
  /** Optional ReactNode brand or foundation model logo injected into the header. */
  logo?: ReactNode;
  /** Explicit CSS width applied to the injected `logo` wrapper (e.g., `'38px'`, `38`). */
  logoWidth?: string | number;
  /** Explicit CSS height applied to the injected `logo` wrapper (e.g., `'38px'`, `38`). */
  logoHeight?: string | number;
  /** Placement of the `logo` relative to the header title block (`'left'`, `'right'`, `'top'`, `'bottom'`). @default 'left' */
  logoPosition?: SportelloLogoPosition;
  /** Shows the built-in Markdown transcript export button. @default true */
  showExportButton?: boolean;
  /** Shows cumulative session token telemetry when messages include `tokenUsage`. @default true */
  showTokenCounter?: boolean;
  /** Custom trailing action nodes (e.g., Code/Preview switch, Vector Drawer button, Settings). */
  headerActions?: ReactNode;
  /** Delegates rendering to the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
 * @component SportelloHeader
 * @description Executive header bar for `AISportello` featuring 4-way `logoPosition` placement,
 * engine metadata, cumulative token telemetry, 1-click Markdown transcript export, and custom action slots.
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
  ) => {
    const { messages, exportTranscript } = useSportelloContext();
    const Comp = asChild ? Slot : "div";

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
      <Comp ref={ref} className={`mito-sp-header ${className}`.trim()} {...props}>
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
      </Comp>
    );
  }
);
SportelloHeader.displayName = "SportelloHeader";

/* -------------------------------------------------------------------------- */
/* COMPOSITE SUBCOMPONENT 2: SPORTELLO WINDOW & MESSAGE                       */
/* -------------------------------------------------------------------------- */

/**
 * @interface SportelloMessageProps
 * @description Props for rendering an individual message bubble inside `SportelloWindow`.
 */
export interface SportelloMessageProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Message data object containing role, Markdown content, timestamps, and RAG citations. */
  message: SportelloMessageData;
  /** Optional per-message override of the active `bubbleStyle` (`'standard'`, `'comic'`, `'vanguard'`). */
  bubbleStyle?: SportelloBubbleStyle;
  /** Optional per-message custom avatar `ReactNode` overriding the role avatar. */
  avatar?: ReactNode;
  /** Indicates whether this message is the latest turn in the chronology. @default false */
  isLatest?: boolean;
}

/**
 * @component SportelloMessage
 * @description Renders a single fluidly animated conversational node supporting `'standard'`, `'comic'`,
 * and `'vanguard'` bubble geometries, custom role avatars, HITL tool approvals, and interactive RAG citation chips.
 */
export const SportelloMessage = forwardRef<HTMLDivElement, SportelloMessageProps>(
  ({ message, bubbleStyle: bubbleOverride, avatar, isLatest = false, className = "", ...props }, ref) => {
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

    // Parse optional HITL authorization tags (defaults to <vanguard_auth_request>)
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
        assistantAvatar ?? <TesseractAvatarIcon spinning={Boolean((isAiTyping && isLatest) || message.isStreaming)} />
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
        className={`mito-sp-msg-row ${isUser ? "is-user" : "is-ai"} mito-sp-bstyle-${activeStyle} ${className}`.trim()}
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

          {(message.attachedFileNames?.length || message.attachedLinks?.length) ? (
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
                  <span>Authorize execution of <strong>{hitlToolName}</strong>?</span>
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
                    className={`mito-sp-micro-btn ${feedbackGiven === "positive" ? "is-selected" : ""}`}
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
                    className={`mito-sp-micro-btn ${feedbackGiven === "negative" ? "is-selected" : ""}`}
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
 * @interface SportelloWindowProps
 * @description Props configuring the `SportelloWindow` glossy glass conversation viewport.
 */
export interface SportelloWindowProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Accessible `aria-label` applied to the live message chronology log. @default 'AI Conversation History' */
  ariaLabel?: string;
  /** Optional override for the active `bubbleStyle` (`'standard'`, `'comic'`, `'vanguard'`). */
  bubbleStyle?: SportelloBubbleStyle;
  /** Optional custom empty-state ReactNode displayed when `messages` is empty. */
  emptyState?: ReactNode;
  /** Optional override for the default pre-flight empty-state heading (`"Ready to Synthesize"`). */
  preFlightTitle?: ReactNode;
  /** Optional override for the default pre-flight empty-state helper description. */
  preFlightDescription?: ReactNode;
  /** Delegates rendering to the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
 * @component SportelloWindow
 * @description Glossy glassmorphic chat viewport featuring macOS-inspired variant scrollbars,
 * pagination for large RAG histories, starter prompt cards, live agentic tool telemetry, and fluid bubble animations.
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
  ) => {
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

    const Comp = asChild ? Slot : "div";

    return (
      <Comp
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
      </Comp>
    );
  }
);
SportelloWindow.displayName = "SportelloWindow";

/* -------------------------------------------------------------------------- */
/* COMPOSITE SUBCOMPONENT 3: TERMINAL CONSOLE & DOCK PRIMITIVES               */
/* -------------------------------------------------------------------------- */

/**
 * @interface TerminalActionButtonProps
 * @description Props for tactile glass/3D action buttons mounted inside `TerminalConsole`.
 */
export interface TerminalActionButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Optional numeric or string badge count displayed on the top-right corner of the action button. */
  badgeCount?: number;
  /** Highlights the button border and icon with the active primary accent color. @default false */
  isActive?: boolean;
  /** Optional text label displayed alongside the icon for pill-shaped triggers. */
  label?: ReactNode;
}

/**
 * @component TerminalActionButton
 * @description Reusable tactile action button primitive inside `TerminalConsole` for custom tools, drawers, or workflows.
 */
export const TerminalActionButton = forwardRef<HTMLButtonElement, TerminalActionButtonProps>(
  ({ badgeCount, isActive = false, label, className = "", children, ...props }, ref) => (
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
 * @interface PromptToolDropdownProps
 * @description Props configuring a Prompt Template or Agent Tool selector dropdown inside `TerminalConsole`.
 */
export interface PromptToolDropdownProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onSelect"> {
  /** Button trigger label displayed when no option is selected (or statically for prompt templates). @default 'Prompt Options' */
  label?: string;
  /** Array of `SportelloPromptOption` entries rendered inside the popover menu. */
  options: SportelloPromptOption[];
  /** Selection mode: `'prompt'` populates the console textarea, while `'tool'` selects an active tool ID. @default 'prompt' */
  mode?: "prompt" | "tool";
  /** Callback fired when an option is chosen from the dropdown. */
  onSelect?: (option: SportelloPromptOption) => void;
  /** Optional icon rendered inside the dropdown trigger pill. */
  icon?: ReactNode;
}

/**
 * @component PromptToolDropdown
 * @description Composable popover dropdown for `TerminalConsole` enabling 1-click prompt template insertion or active tool switching.
 */
export const PromptToolDropdown = forwardRef<HTMLDivElement, PromptToolDropdownProps>(
  ({ label = "Prompt Options", options, mode = "prompt", onSelect, icon, className = "", ...props }, ref) => {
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
                  {opt.description && <span className="mito-sp-popover-item-desc">{opt.description}</span>}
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
 * @interface FileAttachButtonProps
 * @description Props for the `FileAttachButton` subcomponent that stages files for hidden LLM context injection.
 */
export interface FileAttachButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Accepted file MIME types or extensions passed to the hidden `<input type="file">`. */
  accept?: string;
  /** Allows selecting multiple files simultaneously. @default true */
  multiple?: boolean;
}

/**
 * @component FileAttachButton
 * @description Tactile `ActionButton` triggering multi-file attachment validation and hidden system context injection.
 */
export const FileAttachButton = forwardRef<HTMLButtonElement, FileAttachButtonProps>(
  ({ accept, multiple = true, title = "Attach Files to Context", ...props }, ref) => {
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
 * @interface LinkAttachButtonProps
 * @description Props for the `LinkAttachButton` popover subcomponent managing session web hyperlinks for RAG context injection.
 */
export interface LinkAttachButtonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Tooltip title applied to the LinkAttach trigger button. @default 'Attach Web Links for Context' */
  buttonTitle?: string;
}

/**
 * @component LinkAttachButton
 * @description Tactile `ActionButton` + glassmorphic URL manager popover that validates and injects hyperlinks into the hidden system context.
 */
export const LinkAttachButton = forwardRef<HTMLDivElement, LinkAttachButtonProps>(
  ({ buttonTitle = "Attach Web Links for Context", className = "", ...props }, ref) => {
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
 * @interface TerminalConsoleProps
 * @description Props configuring the `TerminalConsole` prompt dock, attachment bar, and toolbar slots.
 */
export interface TerminalConsoleProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Input placeholder string displayed inside the auto-expanding prompt textarea. @default 'Ask AISportello a question or attach context...' */
  placeholder?: string;
  /** Shows the built-in `FileAttachButton` in the default dock toolbar. @default true */
  showFileAttach?: boolean;
  /** Shows the built-in `LinkAttachButton` in the default dock toolbar. @default true */
  showLinkAttach?: boolean;
  /** Custom toolbar ReactNode overriding or extending the default dock buttons. */
  toolbarSlot?: ReactNode;
  /** Label or icon rendered inside the primary Send submit button. @default 'Send' */
  sendButtonContent?: ReactNode;
  /** Delegates rendering to the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
 * @component TerminalConsole
 * @description Composable command console dock supporting `PromptToolDropdown`s, `FileAttachButton`,
 * `LinkAttachButton`, custom `TerminalActionButton`s, drag-and-drop file staging, and live stream cancellation.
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
      children,
      ...props
    },
    ref
  ) => {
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

    const Comp = asChild ? Slot : "div";

    return (
      <Comp
        ref={ref}
        className={`mito-sp-console ${isDragging ? "is-dragging" : ""} ${className}`.trim()}
        onDragOver={(e) => {
          if (readOnly) return;
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          if (readOnly) return;
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            void addFiles(Array.from(e.dataTransfer.files));
          }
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
      </Comp>
    );
  }
);
TerminalConsole.displayName = "TerminalConsole";

/* -------------------------------------------------------------------------- */
/* MASTER AISPORTELLO PROPS & ROOT ORCHESTRATOR                               */
/* -------------------------------------------------------------------------- */

/**
 * @interface AISportelloProps
 * @description Master prop contract for `AISportello` (and `AISportello.Root`).
 * Every prop is strictly typed and documented with rich JSDoc context for downstream MCP context-injection.
 */
export interface AISportelloProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  // --- CONVERSATION STATE (CONTROLLED OR UNCONTROLLED) ---
  /** Controlled chronological array of `SportelloMessageData` items. Omit to use internal state seeded by `defaultMessages`. */
  messages?: SportelloMessageData[];
  /** Initial chronological array of messages when operating in uncontrolled mode. @default [] */
  defaultMessages?: SportelloMessageData[];
  /** Callback invoked whenever the internal message chronology updates. */
  onMessagesChange?: (messages: SportelloMessageData[]) => void;
  /** Controlled prompt input string for external hook bindings (e.g., Vercel `useChat`). */
  inputValue?: string;
  /** Callback fired whenever the prompt textarea string changes. */
  onInputChange?: (value: string) => void;
  /** External boolean forcing the `'thinking'` / streaming indicator state. */
  isAiTyping?: boolean;
  /** Optional `localStorage` key used to automatically persist and rehydrate conversation history & hyperlinks. */
  persistKey?: string;

  // --- AGNOSTIC AI FRAMEWORK & DIRECT MODEL INTEGRATION ---
  /** Target AI platform or direct model API (`'custom'`, `'aws-bedrock'`, `'vercel-ai'`, `'amplify-ai'`, `'huggingface'`, `'n8n'`, `'openai'`, `'anthropic'`, `'gemini'`, `'grok'`, `'llama'`). @default 'custom' */
  provider?: SportelloAIProvider;
  /** Target API endpoint or webhook URL overriding the built-in default endpoint for `provider`. */
  endpoint?: string;
  /** Optional bearer / API key forwarded in memory when calling direct model APIs (`openai`, `anthropic`, `gemini`, `grok`, `huggingface`). */
  apiKey?: string;
  /** Foundation model identifier passed to the provider (e.g., `'us.amazon.nova-pro-v1:0'`, `'gpt-4o'`, `'claude-sonnet-4-20250514'`, `'gemini-2.5-flash'`). */
  modelId?: string;
  /** Base system instruction governing assistant persona and grounding behavior. */
  systemPrompt?: string;
  /** Enables real-time token streaming (`ReadableStream` / SSE / `AsyncIterable`) when supported by the provider. @default true */
  stream?: boolean;
  /** Custom HTTP headers attached to native provider fetch requests. */
  requestHeaders?: Record<string, string>;
  /** Ephemeral in-memory secrets dictionary forwarded to `onSendMessage` and `amplify-ai` payloads without disk persistence. */
  ephemeralSecrets?: Record<string, string>;
  /** Custom session identifier forwarded to `vercel-ai` and `n8n` webhook payloads. */
  sessionId?: string;
  /** Primary execution handler invoked on prompt submission. Supports returning strings, `SportelloAdapterResponse`, or `AsyncIterable<string>` streams. */
  onSendMessage?: SportelloSendHandler;
  /** Optional callback fired when the operator halts an active generation via the Stop button. */
  onStopGeneration?: () => void;

  // --- HIDDEN CONTEXT INJECTION & HITL PROTOCOL TAGS ---
  /** XML tag name wrapping attached file references and hyperlinks in `payload.enrichedPrompt`. @default 'vanguard_system_context' */
  systemContextTag?: string;
  /** XML tag name used to detect, parse, and strip human-in-the-loop (HITL) tool authorization prompts in assistant messages and transcript exports. @default 'vanguard_auth_request' */
  systemAuthTag?: string;
  /** Async hook for uploading selected files (e.g., AWS Amplify S3 `uploadData`) and returning remote URIs or extracted text. */
  onUploadFiles?: (
    files: File[]
  ) => Promise<Array<{ uri: string; extractedText?: string }>> | Array<{ uri: string; extractedText?: string }>;
  /** Controlled array of active web hyperlinks injected into the hidden system context. */
  hyperlinks?: string[];
  /** Initial web hyperlinks when operating in uncontrolled mode. @default [] */
  defaultHyperlinks?: string[];
  /** Callback fired whenever the attached session hyperlinks list is updated. */
  onHyperlinksChange?: (hyperlinks: string[]) => void;
  /** Maximum file size in megabytes permitted per attachment. @default 25 */
  maxFileSizeMB?: number;
  /** Maximum number of web hyperlinks permitted in the session context. @default 20 */
  maxUrlCount?: number;

  // --- HEADER & 4-WAY LOGO CONFIGURATION ---
  /** Hides the header region in turnkey mode when `false`. @default true */
  showHeader?: boolean;
  /** Custom ReactNode overriding the default `SportelloHeader` in turnkey mode while retaining full access to `useSportelloContext()`. */
  headerNode?: ReactNode;
  /** Session or agent title displayed inside `SportelloHeader`. @default 'Prometheus' */
  title?: ReactNode;
  /** Engine or persona subtitle displayed inside `SportelloHeader`. */
  subtitle?: ReactNode;
  /** Live status badge rendered beside the header title (e.g., `'ACTIVE RAG'`). */
  statusBadge?: ReactNode;
  /** ReactNode brand or model icon injected into `SportelloHeader`. */
  logo?: ReactNode;
  /** Explicit CSS width applied to the header `logo` container (e.g., `'38px'`, `38`). */
  logoWidth?: string | number;
  /** Explicit CSS height applied to the header `logo` container (e.g., `'38px'`, `38`). */
  logoHeight?: string | number;
  /** Placement of `logo` inside `SportelloHeader` (`'left'`, `'right'`, `'top'`, `'bottom'`). @default 'left' */
  logoPosition?: SportelloLogoPosition;
  /** Custom action buttons appended to the right side of `SportelloHeader`. */
  headerActions?: ReactNode;

  // --- WINDOW, PRE-FLIGHT EMPTY STATE, BUBBLE STYLES & ROLE AVATARS ---
  /** Chat bubble visual style (`'standard'`, `'comic'` speech-callout pointer, or `'vanguard'` fused orbital crest). @default 'standard' */
  bubbleStyle?: SportelloBubbleStyle;
  /** Heading rendered inside `SportelloWindow`'s default pre-flight empty state before any messages are sent. @default 'Ready to Synthesize' */
  preFlightTitle?: ReactNode;
  /** Helper description rendered beneath `preFlightTitle` in `SportelloWindow`'s default empty state. @default 'Ask a question, attach documents, or link live web sources to ground responses in context.' */
  preFlightDescription?: ReactNode;
  /** Custom `ReactNode` avatar rendered for `'ASSISTANT'` messages. */
  assistantAvatar?: ReactNode;
  /** Custom `ReactNode` avatar rendered for `'USER'` messages. */
  userAvatar?: ReactNode;
  /** Custom `ReactNode` avatar rendered for `'SYSTEM'` messages. */
  systemAvatar?: ReactNode;
  /** Custom `ReactNode` overriding the default `"Synthesizing multimodal context..."` thinking indicator. */
  thinkingIndicator?: ReactNode;
  /** Live multi-step agent tool or vector retrieval telemetry displayed while `isAiTyping` is active. */
  agentActivity?: SportelloAgentActivity | null;
  /** Clickable starter prompt cards displayed when the conversation window is empty. */
  starterPrompts?: SportelloPromptOption[];
  /** Custom Markdown renderer callback allowing consumers to plug in `react-markdown` or MDX if desired. */
  renderMarkdown?: (content: string, message: SportelloMessageData) => ReactNode;
  /** Number of messages rendered initially before showing the `"Load Previous Messages"` pagination button. @default 25 */
  initialPageSize?: number;

  // --- TERMINAL CONSOLE CONFIGURATION ---
  /** Hides the console region in turnkey mode when `false`. @default true */
  showConsole?: boolean;
  /** Custom ReactNode overriding the default `TerminalConsole` in turnkey mode while retaining full access to `useSportelloContext()`. */
  terminalNode?: ReactNode;
  /** Placeholder text displayed inside `TerminalConsole`. @default 'Ask AISportello a question or attach context...' */
  placeholder?: string;
  /** Prompt template options rendered inside a `PromptToolDropdown` in `TerminalConsole`. */
  promptOptions?: SportelloPromptOption[];
  /** Agent tool/mode selector options rendered inside a `PromptToolDropdown` in `TerminalConsole`. */
  toolOptions?: SportelloPromptOption[];
  /** Custom `ActionButton` nodes appended to the `TerminalConsole` dock toolbar. */
  consoleActions?: ReactNode;
  /** Locks the console into read-only mode (e.g., archived sessions or exhausted compute credits). @default false */
  readOnly?: boolean;

  // --- DOWNSTREAM ARTIFACT, FEEDBACK & HITL EXTENSIBILITY ---
  /** Callback fired when the user clicks Save on any citation chip, code block, or `FullScreenModal` artifact. */
  onArtifactSave?: (artifact: SportelloArtifact, message?: SportelloMessageData) => void | Promise<void>;
  /** Callback fired whenever an artifact is opened in `SportelloFullScreenModal`. */
  onArtifactOpen?: (artifact: SportelloArtifact) => void;
  /** Callback fired when the session transcript is exported. */
  onTranscriptExport?: (
    format: "markdown" | "json",
    serialized: string,
    messages: SportelloMessageData[]
  ) => void;
  /** Enables the 1-click Copy button on assistant messages. @default true */
  enableCopy?: boolean;
  /** Enables thumbs-up / thumbs-down RLHF feedback buttons on assistant messages. @default false */
  enableFeedback?: boolean;
  /** Callback fired when an assistant message is copied. */
  onMessageCopy?: (content: string, message: SportelloMessageData) => void;
  /** Callback fired when RLHF thumbs-up / thumbs-down feedback is submitted. */
  onMessageFeedback?: (
    messageId: string,
    feedback: "positive" | "negative",
    message: SportelloMessageData
  ) => void;
  /** Human-in-the-loop callback fired when an operator approves or denies a tool prompt matching `systemAuthTag` (defaults to `<vanguard_auth_request>`). */
  onToolApproval?: (toolName: string, approved: boolean, message: SportelloMessageData) => void;

  // --- MULTI-VARIANT DESIGN, THEME & GLASSMORPHISM ---
  /** Enterprise architectural design variant (`'material'`, `'outline'`, `'neumorphic'`, `'skeuomorphic'`). @default 'material' */
  design?: SportelloDesignVariant;
  /** Backwards-compatible alias for `design`. When `design` is provided, `design` takes precedence. */
  variant?: SportelloDesignVariant;
  /** Toggles hyper-realistic opaque-translucent Apotheosis frosted glassmorphism across the viewport and surfaces. @default false */
  trueGlass?: boolean;
  /** Explicit CSS `box-shadow` override applied to the outer `AISportello` container. */
  dropShadow?: string;
  /** Explicit CSS height applied to the `AISportello` container (e.g., `'680px'`, `'85vh'`). @default '680px' */
  height?: string | number;
  /** Custom primary CSS font-family string applied across typography. @default '"Bodoni Moda Variable", -apple-system, sans-serif' */
  fontFamily?: string;
  /** Custom monospace CSS font-family string applied to code blocks, telemetry, and metadata. @default '"Google Sans Code", ui-monospace, SFMono-Regular, Menlo, monospace' */
  monoFontFamily?: string;
  /** Forces dark mode rendering independent of global UI context. @default false */
  darkMode?: boolean;
  /** Backwards-compatible alias for `darkMode` from `RAGChat`. */
  isDarkMode?: boolean;
  /** Dynamic light/dark brand accent color mapping overriding global UI context tokens. */
  darkModeColors?: { light: string; dark: string };
  /** Primary brand accent color override (user bubbles, active badges, send button) in light mode. */
  primaryColor?: string;
  /** Primary brand accent color override specifically for dark mode contexts. */
  darkPrimaryColor?: string;
  /** Explicit container background color override for light mode contexts. */
  backgroundColor?: string;
  /** Explicit container background color override specifically for dark mode contexts. */
  darkBackgroundColor?: string;
  /** Explicit primary foreground text color override for light mode contexts. */
  textColor?: string;
  /** Explicit primary foreground text color override specifically for dark mode contexts. */
  darkTextColor?: string;
  /** Granular dual-mode (`light` / `dark`) role bubble and surface overrides. */
  theme?: SportelloThemeOverrides;
  /** Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic shadow spread and offset. @default 10 */
  elevation?: number;
  /** Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity. @default 1 */
  neuIntensity?: number;
  /** Global lighting angle dictating X/Y shadow trajectories for Neumorphic and Skeuomorphic surfaces. @default 'top-left' */
  lightSource?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  /** Delegates root wrapper element rendering to its immediate child via Radix Slot. @default false */
  asChild?: boolean;
}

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

    // Rehydrate persisted session if persistKey is configured
    useEffect(() => {
      if (!persistKey || typeof window === "undefined") return;
      try {
        const raw = window.localStorage.getItem(persistKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.messages) && controlledMessages === undefined) {
            setInternalMessages(parsed.messages);
          }
          if (Array.isArray(parsed.hyperlinks) && controlledLinks === undefined) {
            setInternalLinks(parsed.hyperlinks);
          }
        }
      } catch {
        // Ignore malformed storage entries
      }
    }, [persistKey, controlledMessages, controlledLinks]);

    const activeMessages = controlledMessages !== undefined ? controlledMessages : internalMessages;
    const activeInput = controlledInput !== undefined ? controlledInput : internalInput;
    const activeTyping = controlledTyping !== undefined ? controlledTyping : internalTyping;
    const activeLinks = controlledLinks !== undefined ? controlledLinks : internalLinks;

    const updateMessages = useCallback(
      (updater: (prev: SportelloMessageData[]) => SportelloMessageData[]) => {
        setInternalMessages((prev) => {
          const base = controlledMessages !== undefined ? controlledMessages : prev;
          const next = updater(base);
          onMessagesChange?.(next);
          if (persistKey && typeof window !== "undefined") {
            try {
              window.localStorage.setItem(
                persistKey,
                JSON.stringify({ messages: next, hyperlinks: activeLinks })
              );
            } catch {
              // Ignore storage quota limits
            }
          }
          return next;
        });
      },
      [controlledMessages, onMessagesChange, persistKey, activeLinks]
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
        if (controlledLinks === undefined) setInternalLinks(urls);
        onHyperlinksChange?.(urls);
        if (persistKey && typeof window !== "undefined") {
          try {
            window.localStorage.setItem(
              persistKey,
              JSON.stringify({ messages: activeMessages, hyperlinks: urls })
            );
          } catch {
            // Ignore quota errors
          }
        }
      },
      [controlledLinks, onHyperlinksChange, persistKey, activeMessages]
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
        const currentLinks = [...activeLinks];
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

        const historySnapshot = [...activeMessages];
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
          let result:
            | string
            | SportelloAdapterResponse
            | AsyncIterable<string>
            | void = undefined;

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
            // Turnkey interactive fallback when neither `onSendMessage` nor remote `provider` is wired
            result = {
              content:
                `Connected to **AISportello** (\`${resolvedDesign}\` variant • \`${bubbleStyle}\` bubble).` +
                (hiddenContext
                  ? `\n\nSuccessfully ingested hidden \`<${systemContextTag}>\` with **${currentAttachments.length}** file(s) and **${currentLinks.length}** web link(s).`
                  : `\n\nConfigure \`provider\` (e.g. \`"aws-bedrock"\`, \`"vercel-ai"\`, \`"openai"\`, \`"anthropic"\`, \`"gemini"\`, \`"n8n"\`) or pass \`onSendMessage\` to stream live model responses.`),
            };
          }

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

            updateMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, isStreaming: false } : m))
            );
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
          if ((err as { name?: string })?.name !== "AbortError") {
            const msg = err instanceof Error ? err.message : "Pipeline execution failed.";
            setErrorBanner(msg);
          }
        } finally {
          abortControllerRef.current = null;
          setInternalTyping(false);
        }
      },
      [
        activeInput,
        attachments,
        activeLinks,
        activeTyping,
        readOnly,
        systemContextTag,
        setInputValue,
        activeMessages,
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
        const serialized = exportSportelloTranscript(activeMessages, {
          title: typeof title === "string" ? title : "AISportello Session",
          provider,
          modelId: modelId || "foundation-model",
          format,
          download: true,
          systemAuthTag,
        });
        onTranscriptExport?.(format, serialized, activeMessages);
        return serialized;
      },
      [activeMessages, title, provider, modelId, systemAuthTag, onTranscriptExport]
    );

    // Expose imperative convenience handle for downstream agents & parent refs
    useImperativeHandle(
      ref,
      () => ({
        sendMessage: (text: string) => submitPrompt(text),
        stopGeneration,
        clearMessages: () => {
          setInternalMessages([]);
          onMessagesChange?.([]);
          if (persistKey && typeof window !== "undefined") {
            window.localStorage.removeItem(persistKey);
          }
        },
        exportTranscript: handleExportTranscript,
        openViewer: openArtifactViewer,
        closeViewer: () => setViewerArtifact(null),
        injectHyperlinks: (urls: string[]) =>
          setHyperlinks(Array.from(new Set([...activeLinks, ...urls])).slice(0, maxUrlCount)),
        getArtifacts: () => activeMessages.flatMap((m) => extractMessageArtifacts(m)),
      }),
      [
        submitPrompt,
        stopGeneration,
        onMessagesChange,
        persistKey,
        handleExportTranscript,
        openArtifactViewer,
        setHyperlinks,
        activeLinks,
        maxUrlCount,
        activeMessages,
      ]
    );

    // Global theme + parent-aware Neumorphic / Skeuomorphic calibration (-22/+22 Mito UI standard)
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

        const envBg =
          explicitBg ||
          (typeof document !== "undefined"
            ? getNearestParentBackground(rootDomRef.current.parentElement || document.body)
            : resolvedSurfaceBg) ||
          resolvedSurfaceBg;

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

    const Comp = asChild ? Slot : "div";

    return (
      <SportelloContext.Provider value={contextValue}>
        <Comp
          ref={rootDomRef}
          className={`mito-sp-root mito-sp-design-${resolvedDesign} ${
            resolvedDark ? "mito-sp-dark" : ""
          } ${trueGlass ? "mito-sp-glass" : ""} ${className}`.trim()}
          style={{ ...cssVars, height: resolvedHeight, ...style }}
          {...props}
        >
          <style
            dangerouslySetInnerHTML={{
              __html: `
            .mito-sp-root, .mito-sp-root *, .mito-sp-root *::before, .mito-sp-root *::after,
            .mito-sp-modal-backdrop, .mito-sp-modal-backdrop * {
              box-sizing: border-box;
            }
            .mito-sp-root {
              position: relative;
              width: 100%;
              max-width: 100%;
              display: flex;
              flex-direction: column;
              font-family: var(--mito-sp-font);
              color: var(--mito-sp-text);
              background-color: var(--mito-sp-bg);
              border-radius: 22px;
              overflow: hidden;
              isolation: isolate;
              transition: background-color 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease;
            }

            /* --------------------------------------------- */
            /* MULTI-VARIANT ARCHITECTURAL SURFACES          */
            /* --------------------------------------------- */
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
              border: 1px solid rgba(255, 255, 255, 0.2);
              border-radius: 26px;
              box-shadow: var(
                --mito-sp-custom-shadow,
                var(--mito-sp-x, 10px) var(--mito-sp-y, 10px) var(--mito-sp-blur, 20px) var(--mito-sp-shadow-dark, rgba(0,0,0,0.2)),
                calc(var(--mito-sp-x, 10px) * -1) calc(var(--mito-sp-y, 10px) * -1) var(--mito-sp-blur, 20px) var(--mito-sp-shadow-light, rgba(255,255,255,0.75))
              );
            }
            .mito-sp-dark.mito-sp-design-neumorphic {
              border: 1px solid rgba(255, 255, 255, 0.05);
            }
            .mito-sp-design-skeuomorphic {
              background-color: var(--mito-sp-env-bg);
              background-image: linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.1) 18%, rgba(0,0,0,0.02) 75%, rgba(0,0,0,0.12) 100%);
              border: 1px solid rgba(0,0,0,0.22);
              border-top: 1px solid rgba(255,255,255,0.82);
              box-shadow: var(
                --mito-sp-custom-shadow,
                inset 0 1px 1px rgba(255,255,255,0.85),
                0 20px 44px rgba(0,0,0,0.22)
              );
            }
            .mito-sp-dark.mito-sp-design-skeuomorphic {
              background-image: linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.02) 20%, rgba(0,0,0,0.22) 75%, rgba(0,0,0,0.46) 100%);
              border: 1px solid rgba(0,0,0,0.65);
              border-top: 1px solid rgba(255,255,255,0.16);
              box-shadow: var(
                --mito-sp-custom-shadow,
                inset 0 1px 1px rgba(255,255,255,0.16),
                0 24px 52px rgba(0,0,0,0.65)
              );
            }

            /* Apotheosis TrueGlass Optics */
            .mito-sp-glass {
              background: var(--mito-sp-glass-bg) !important;
              background-image: none !important;
              backdrop-filter: blur(24px) saturate(1.65);
              -webkit-backdrop-filter: blur(24px) saturate(1.65);
              border: 1px solid var(--mito-sp-glass-border) !important;
              box-shadow: var(
                --mito-sp-custom-shadow,
                0 24px 48px rgba(0, 0, 0, 0.2),
                inset 0 1px 1px rgba(255, 255, 255, 0.1)
              ) !important;
            }
            .mito-sp-noise {
              position: absolute;
              inset: 0;
              pointer-events: none;
              background: ${NOISE_SVG};
              mix-blend-mode: overlay;
              z-index: 0;
            }

            /* --------------------------------------------- */
            /* MACOS-INSPIRED VARIANT SCROLLBARS             */
            /* --------------------------------------------- */
            .mito-sp-scroll {
              scrollbar-width: thin;
              scrollbar-color: rgba(128, 128, 128, 0.35) transparent;
            }
            .mito-sp-scroll::-webkit-scrollbar {
              width: 8px;
              height: 8px;
            }
            .mito-sp-scroll::-webkit-scrollbar-track {
              background: transparent;
              margin: 6px;
            }
            .mito-sp-design-neumorphic .mito-sp-scroll::-webkit-scrollbar-track {
              background: rgba(0, 0, 0, 0.04);
              border-radius: 999px;
              box-shadow: inset 1px 1px 2px var(--mito-sp-shadow-dark, rgba(0,0,0,0.18));
            }
            .mito-sp-scroll::-webkit-scrollbar-thumb {
              background-color: rgba(120, 128, 142, 0.38);
              border-radius: 999px;
              border: 2px solid transparent;
              background-clip: padding-box;
              transition: background-color 0.2s ease;
            }
            .mito-sp-scroll::-webkit-scrollbar-thumb:hover {
              background-color: var(--mito-sp-accent);
            }
            .mito-sp-design-skeuomorphic .mito-sp-scroll::-webkit-scrollbar-thumb {
              background-color: rgba(110, 118, 132, 0.55);
              box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45);
            }
            .mito-sp-glass .mito-sp-scroll::-webkit-scrollbar-thumb {
              background-color: rgba(255, 255, 255, 0.28);
            }

            /* --------------------------------------------- */
            /* SPORTELLO HEADER                              */
            /* --------------------------------------------- */
            .mito-sp-header {
              position: relative;
              z-index: 3;
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 1rem;
              padding: 0.95rem 1.35rem;
              border-bottom: 1px solid var(--mito-sp-border);
              background: color-mix(in srgb, var(--mito-sp-bg) 80%, transparent);
              backdrop-filter: blur(14px);
              -webkit-backdrop-filter: blur(14px);
              flex-shrink: 0;
            }
            .mito-sp-design-neumorphic:not(.mito-sp-glass) .mito-sp-header {
              background: var(--mito-sp-env-bg);
            }
            .mito-sp-header-brand {
              display: flex;
              align-items: center;
              gap: 0.85rem;
              min-width: 0;
            }
            .mito-sp-logo-top, .mito-sp-logo-bottom {
              flex-direction: column;
              align-items: flex-start;
              gap: 0.45rem;
            }
            .mito-sp-header-logo {
              display: inline-flex;
              align-items: center;
              justify-content: center;
              flex-shrink: 0;
              border-radius: 10px;
              overflow: hidden;
            }
            .mito-sp-header-logo img, .mito-sp-header-logo svg {
              max-width: 100%;
              max-height: 100%;
              object-fit: contain;
            }
            .mito-sp-header-title-row {
              display: flex;
              align-items: center;
              gap: 0.55rem;
              flex-wrap: wrap;
            }
            .mito-sp-title {
              margin: 0;
              font-size: 1.05rem;
              font-weight: 700;
              letter-spacing: -0.01em;
            }
            .mito-sp-status-pill {
              font-family: var(--mito-sp-mono);
              font-size: 0.65rem;
              font-weight: 700;
              letter-spacing: 0.06em;
              text-transform: uppercase;
              padding: 0.16rem 0.48rem;
              border-radius: 999px;
              background: rgba(16, 185, 129, 0.14);
              color: #10b981;
              border: 1px solid rgba(16, 185, 129, 0.32);
            }
            .mito-sp-subtitle {
              font-size: 0.78rem;
              color: var(--mito-sp-muted);
              margin-top: 0.12rem;
            }
            .mito-sp-engine-code {
              font-family: var(--mito-sp-mono);
              font-size: 0.74rem;
              color: var(--mito-sp-accent);
              font-weight: 600;
            }
            .mito-sp-header-right {
              display: flex;
              align-items: center;
              gap: 0.5rem;
              flex-shrink: 0;
            }
            .mito-sp-token-pill {
              font-family: var(--mito-sp-mono);
              font-size: 0.72rem;
              padding: 0.25rem 0.55rem;
              border-radius: 8px;
              background: rgba(128, 128, 128, 0.09);
              border: 1px solid var(--mito-sp-border);
              color: var(--mito-sp-muted);
            }
            .mito-sp-toolbar-btn {
              display: inline-flex;
              align-items: center;
              justify-content: center;
              gap: 0.35rem;
              padding: 0.35rem 0.7rem;
              border-radius: 8px;
              border: 1px solid var(--mito-sp-border);
              background: rgba(128, 128, 128, 0.06);
              color: var(--mito-sp-text);
              font-family: var(--mito-sp-mono);
              font-size: 0.73rem;
              font-weight: 600;
              text-decoration: none;
              cursor: pointer;
              transition: border-color 0.2s ease, background-color 0.2s ease, transform 0.15s ease;
            }
            .mito-sp-toolbar-btn:hover:not(:disabled) {
              border-color: var(--mito-sp-accent);
              background: rgba(128, 128, 128, 0.12);
            }
            .mito-sp-toolbar-btn:disabled {
              opacity: 0.45;
              cursor: not-allowed;
            }

            /* --------------------------------------------- */
            /* SPORTELLO WINDOW (SUBTLE GLASS VIEWPORT)      */
            /* --------------------------------------------- */
            .mito-sp-window {
              position: relative;
              z-index: 1;
              flex: 1 1 auto;
              min-height: 0;
              overflow-y: auto;
              padding: 1.5rem;
              display: flex;
              flex-direction: column;
              gap: 1.35rem;
              background: radial-gradient(
                120% 80% at 50% 0%,
                color-mix(in srgb, var(--mito-sp-accent) 5%, transparent) 0%,
                transparent 70%
              );
            }
            .mito-sp-design-neumorphic:not(.mito-sp-glass) .mito-sp-window {
              margin: 0.85rem 1rem 0 1rem;
              border-radius: 18px;
              background: var(--mito-sp-env-bg);
              box-shadow: inset calc(var(--mito-sp-x, 10px) * 0.5) calc(var(--mito-sp-y, 10px) * 0.5) calc(var(--mito-sp-blur, 20px) * 0.6) var(--mito-sp-shadow-dark, rgba(0,0,0,0.18)),
                          inset calc(var(--mito-sp-x, 10px) * -0.5) calc(var(--mito-sp-y, 10px) * -0.5) calc(var(--mito-sp-blur, 20px) * 0.6) var(--mito-sp-shadow-light, rgba(255,255,255,0.75));
            }

            @keyframes mitoSpBubbleEnter {
              0% {
                opacity: 0;
                transform: translateY(12px) scale(0.985);
              }
              100% {
                opacity: 1;
                transform: translateY(0) scale(1);
              }
            }
            @keyframes mitoSpSpin {
              to { transform: rotate(360deg); }
            }
            .mito-sp-spin-slow {
              animation: mitoSpSpin 3.2s linear infinite;
            }

            .mito-sp-msg-row {
              position: relative;
              display: flex;
              gap: 0.85rem;
              max-width: min(86%, 780px);
              animation: mitoSpBubbleEnter 0.36s cubic-bezier(0.16, 1, 0.3, 1) forwards;
            }
            .mito-sp-msg-row.is-ai {
              align-self: flex-start;
              align-items: flex-end;
            }
            .mito-sp-msg-row.is-user {
              align-self: flex-end;
              align-items: flex-end;
            }

            /* Role Avatars */
            .mito-sp-avatar {
              width: 36px;
              height: 36px;
              border-radius: 12px;
              display: flex;
              align-items: center;
              justify-content: center;
              flex-shrink: 0;
              border: 1px solid var(--mito-sp-border);
              background: var(--mito-sp-ai-bg);
              backdrop-filter: blur(12px);
              -webkit-backdrop-filter: blur(12px);
              box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.25);
              overflow: hidden;
            }
            .mito-sp-avatar-user {
              background: var(--mito-sp-user-bg);
              color: var(--mito-sp-user-text);
              border-color: color-mix(in srgb, var(--mito-sp-user-bg) 70%, #ffffff);
            }
            .mito-sp-avatar img {
              width: 100%;
              height: 100%;
              object-fit: cover;
            }

            /* Glossy Enterprise Glass Chat Bubbles */
            .mito-sp-bubble {
              position: relative;
              padding: 0.95rem 1.2rem;
              border-radius: 18px;
              background: var(--mito-sp-ai-bg);
              color: var(--mito-sp-ai-text);
              border: 1px solid var(--mito-sp-border);
              backdrop-filter: blur(16px) saturate(1.4);
              -webkit-backdrop-filter: blur(16px) saturate(1.4);
              box-shadow: 0 8px 24px rgba(0, 0, 0, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.22);
              min-width: 120px;
            }
            .mito-sp-dark .mito-sp-bubble {
              box-shadow: 0 10px 28px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.08);
            }
            .mito-sp-msg-row.is-user .mito-sp-bubble {
              background: linear-gradient(
                145deg,
                color-mix(in srgb, var(--mito-sp-user-bg) 92%, #ffffff) 0%,
                var(--mito-sp-user-bg) 100%
              );
              color: var(--mito-sp-user-text);
              border-color: color-mix(in srgb, var(--mito-sp-user-bg) 75%, rgba(255,255,255,0.35));
              box-shadow: 0 10px 24px color-mix(in srgb, var(--mito-sp-user-bg) 28%, transparent),
                          inset 0 1px 0 rgba(255, 255, 255, 0.28);
            }

            .mito-sp-design-neumorphic:not(.mito-sp-glass) .mito-sp-msg-row.is-ai .mito-sp-bubble {
              background: var(--mito-sp-env-bg);
              border: none;
              box-shadow: 5px 5px 11px var(--mito-sp-shadow-dark, rgba(0,0,0,0.18)),
                          -5px -5px 11px var(--mito-sp-shadow-light, rgba(255,255,255,0.75));
            }

            /* 1) STANDARD BUBBLE GEOMETRY */
            .mito-sp-bstyle-standard.is-ai .mito-sp-bubble {
              border-bottom-left-radius: 5px;
            }
            .mito-sp-bstyle-standard.is-user .mito-sp-bubble {
              border-bottom-right-radius: 5px;
            }

            /* 2) COMIC ENTERPRISE CALLOUT POINTER GEOMETRY */
            .mito-sp-bstyle-comic {
              align-items: flex-start !important;
            }
            .mito-sp-bstyle-comic .mito-sp-avatar {
              margin-top: 6px;
              border-radius: 50%;
              border-width: 1.5px;
            }
            .mito-sp-bstyle-comic .mito-sp-bubble {
              border-width: 1.5px;
              border-radius: 16px;
            }
            .mito-sp-bstyle-comic.is-ai .mito-sp-bubble::before {
              content: "";
              position: absolute;
              top: 16px;
              left: -8px;
              width: 14px;
              height: 14px;
              background: inherit;
              border-left: 1.5px solid var(--mito-sp-border);
              border-bottom: 1.5px solid var(--mito-sp-border);
              transform: rotate(45deg);
              border-bottom-left-radius: 3px;
            }
            .mito-sp-bstyle-comic.is-user .mito-sp-bubble::before {
              content: "";
              position: absolute;
              top: 16px;
              right: -8px;
              width: 14px;
              height: 14px;
              background: var(--mito-sp-user-bg);
              border-right: 1.5px solid color-mix(in srgb, var(--mito-sp-user-bg) 75%, rgba(255,255,255,0.35));
              border-top: 1.5px solid color-mix(in srgb, var(--mito-sp-user-bg) 75%, rgba(255,255,255,0.35));
              transform: rotate(45deg);
              border-top-right-radius: 3px;
            }

            /* 3) VANGUARD FUSED ORBITAL CREST GEOMETRY */
            .mito-sp-bstyle-vanguard {
              align-items: flex-start !important;
              gap: 0 !important;
              padding-top: 8px;
            }
            .mito-sp-bstyle-vanguard .mito-sp-avatar {
              position: relative;
              z-index: 3;
              width: 38px;
              height: 38px;
              border-radius: 13px;
              margin-top: -10px;
              border: 2px solid var(--mito-sp-accent);
              box-shadow: 0 6px 16px rgba(0, 0, 0, 0.22),
                          0 0 0 3px color-mix(in srgb, var(--mito-sp-bg) 88%, transparent);
            }
            .mito-sp-bstyle-vanguard.is-ai .mito-sp-avatar {
              margin-right: -14px;
            }
            .mito-sp-bstyle-vanguard.is-user .mito-sp-avatar {
              margin-left: -14px;
            }
            .mito-sp-bstyle-vanguard.is-ai .mito-sp-bubble {
              padding-left: 1.65rem;
              border-top-left-radius: 6px;
              border-top: 2px solid var(--mito-sp-accent);
            }
            .mito-sp-bstyle-vanguard.is-user .mito-sp-bubble {
              padding-right: 1.65rem;
              border-top-right-radius: 6px;
              border-top: 2px solid rgba(255, 255, 255, 0.45);
            }

            /* Bubble Metadata & Markdown Body */
            .mito-sp-bubble-meta {
              display: flex;
              align-items: center;
              flex-wrap: wrap;
              gap: 0.4rem;
              margin-bottom: 0.45rem;
              font-family: var(--mito-sp-mono);
              font-size: 0.67rem;
              font-weight: 600;
              letter-spacing: 0.05em;
              text-transform: uppercase;
              opacity: 0.72;
            }
            .mito-sp-role-tag {
              padding: 0.08rem 0.4rem;
              border-radius: 5px;
              font-size: 0.6rem;
              background: color-mix(in srgb, var(--mito-sp-accent) 18%, transparent);
              border: 1px solid color-mix(in srgb, var(--mito-sp-accent) 42%, transparent);
            }
            .mito-sp-turn-context-pills {
              display: flex;
              flex-wrap: wrap;
              gap: 0.35rem;
              margin-bottom: 0.5rem;
            }
            .mito-sp-mini-pill {
              font-family: var(--mito-sp-mono);
              font-size: 0.68rem;
              padding: 0.15rem 0.45rem;
              border-radius: 6px;
              background: rgba(0, 0, 0, 0.14);
            }
            .mito-sp-bubble-body {
              font-size: 0.925rem;
              line-height: 1.62;
              word-break: break-word;
            }
            .mito-sp-md-p {
              margin: 0 0 0.65rem 0;
            }
            .mito-sp-md-p:last-child {
              margin-bottom: 0;
            }
            .mito-sp-md-h3, .mito-sp-md-h4 {
              margin: 0.5rem 0 0.35rem 0;
              line-height: 1.3;
            }
            .mito-sp-md-list {
              margin: 0.35rem 0 0.65rem 1.25rem;
              padding: 0;
            }
            .mito-sp-md-quote {
              margin: 0.5rem 0;
              padding-left: 0.75rem;
              border-left: 3px solid var(--mito-sp-accent);
              opacity: 0.88;
            }
            .mito-sp-md-link {
              color: inherit;
              text-decoration: underline;
              text-underline-offset: 2px;
              font-weight: 600;
            }
            .mito-sp-inline-code {
              font-family: var(--mito-sp-mono);
              font-size: 0.84em;
              padding: 0.12rem 0.38rem;
              border-radius: 5px;
              background: rgba(128, 128, 128, 0.16);
            }
            .mito-sp-code-card {
              margin: 0.65rem 0;
              border-radius: 11px;
              overflow: hidden;
              border: 1px solid var(--mito-sp-border);
              background: rgba(10, 12, 18, 0.84);
              color: #e2e8f0;
            }
            .mito-sp-code-header {
              display: flex;
              align-items: center;
              justify-content: space-between;
              padding: 0.4rem 0.75rem;
              background: rgba(255, 255, 255, 0.05);
              border-bottom: 1px solid rgba(255, 255, 255, 0.08);
              font-family: var(--mito-sp-mono);
              font-size: 0.7rem;
            }
            .mito-sp-code-lang {
              text-transform: uppercase;
              letter-spacing: 0.06em;
              opacity: 0.75;
            }
            .mito-sp-code-actions {
              display: flex;
              gap: 0.35rem;
            }
            .mito-sp-code-btn {
              background: rgba(255, 255, 255, 0.08);
              border: 1px solid rgba(255, 255, 255, 0.14);
              color: #f8fafc;
              border-radius: 5px;
              padding: 0.14rem 0.45rem;
              font-family: var(--mito-sp-mono);
              font-size: 0.68rem;
              cursor: pointer;
            }
            .mito-sp-code-btn:hover {
              background: var(--mito-sp-accent);
              border-color: var(--mito-sp-accent);
            }
            .mito-sp-pre {
              margin: 0;
              padding: 0.85rem;
              overflow-x: auto;
              font-family: var(--mito-sp-mono);
              font-size: 0.82rem;
              line-height: 1.5;
            }
            .mito-sp-stream-cursor {
              display: inline-block;
              width: 7px;
              height: 15px;
              margin-left: 4px;
              vertical-align: text-bottom;
              background: var(--mito-sp-accent);
              border-radius: 2px;
              animation: mitoSpBlink 0.9s steps(2, start) infinite;
            }
            @keyframes mitoSpBlink {
              to { visibility: hidden; }
            }

            /* Enterprise RAG Citation & Artifact Chips */
            .mito-sp-citations {
              margin-top: 0.85rem;
              padding-top: 0.7rem;
              border-top: 1px solid var(--mito-sp-border);
            }
            .mito-sp-msg-row.is-user .mito-sp-citations {
              border-top-color: rgba(255, 255, 255, 0.22);
            }
            .mito-sp-citations-label {
              display: block;
              font-family: var(--mito-sp-mono);
              font-size: 0.66rem;
              font-weight: 700;
              letter-spacing: 0.07em;
              text-transform: uppercase;
              opacity: 0.72;
              margin-bottom: 0.45rem;
            }
            .mito-sp-citations-grid {
              display: flex;
              flex-wrap: wrap;
              gap: 0.45rem;
            }
            .mito-sp-citation-chip {
              display: inline-flex;
              align-items: stretch;
              border-radius: 9px;
              border: 1px solid var(--mito-sp-border);
              background: rgba(128, 128, 128, 0.08);
              backdrop-filter: blur(8px);
              overflow: hidden;
              transition: border-color 0.2s ease, transform 0.15s ease;
            }
            .mito-sp-citation-chip:hover {
              border-color: var(--mito-sp-accent);
              transform: translateY(-1px);
            }
            .mito-sp-citation-open {
              display: inline-flex;
              align-items: center;
              gap: 0.4rem;
              padding: 0.3rem 0.55rem;
              background: none;
              border: none;
              color: inherit;
              font-family: var(--mito-sp-mono);
              font-size: 0.72rem;
              cursor: pointer;
              max-width: 220px;
            }
            .mito-sp-citation-idx {
              display: inline-flex;
              align-items: center;
              justify-content: center;
              min-width: 16px;
              height: 16px;
              padding: 0 4px;
              border-radius: 4px;
              font-size: 0.64rem;
              font-weight: 700;
              background: var(--mito-sp-accent);
              color: #ffffff;
            }
            .mito-sp-citation-name {
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
              font-weight: 500;
            }
            .mito-sp-citation-score {
              font-size: 0.64rem;
              opacity: 0.65;
            }
            .mito-sp-citation-save {
              border: none;
              border-left: 1px solid var(--mito-sp-border);
              background: rgba(128, 128, 128, 0.06);
              color: inherit;
              padding: 0 0.45rem;
              font-size: 0.74rem;
              cursor: pointer;
            }
            .mito-sp-citation-save:hover {
              background: var(--mito-sp-accent);
              color: #ffffff;
            }

            /* HITL Approval & Message Toolbar */
            .mito-sp-hitl-box {
              margin-top: 0.75rem;
              padding: 0.65rem 0.8rem;
              border-radius: 10px;
              border: 1px solid var(--mito-sp-border);
              background: rgba(128, 128, 128, 0.07);
              font-size: 0.8rem;
            }
            .mito-sp-hitl-prompt {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 0.75rem;
              flex-wrap: wrap;
            }
            .mito-sp-hitl-btns {
              display: flex;
              gap: 0.4rem;
            }
            .mito-sp-hitl-btn {
              border: none;
              border-radius: 6px;
              padding: 0.28rem 0.65rem;
              font-size: 0.74rem;
              font-weight: 600;
              cursor: pointer;
              color: #ffffff;
            }
            .mito-sp-hitl-btn.approve { background: #10b981; }
            .mito-sp-hitl-btn.deny { background: #ef4444; }
            .mito-sp-hitl-approved { color: #10b981; font-weight: 600; }
            .mito-sp-hitl-denied { color: #ef4444; font-weight: 600; }

            .mito-sp-msg-toolbar {
              display: flex;
              align-items: center;
              gap: 0.35rem;
              margin-top: 0.55rem;
              opacity: 0.7;
            }
            .mito-sp-micro-btn {
              background: none;
              border: 1px solid transparent;
              border-radius: 5px;
              padding: 0.12rem 0.4rem;
              font-family: var(--mito-sp-mono);
              font-size: 0.68rem;
              color: inherit;
              cursor: pointer;
            }
            .mito-sp-micro-btn:hover, .mito-sp-micro-btn.is-selected {
              border-color: var(--mito-sp-border);
              background: rgba(128, 128, 128, 0.1);
            }

            /* Empty State, Pagination & Thinking Stack */
            .mito-sp-empty-state {
              margin: auto;
              max-width: 520px;
              text-align: center;
              padding: 1.5rem 1rem;
              display: flex;
              flex-direction: column;
              align-items: center;
              gap: 0.65rem;
            }
            .mito-sp-empty-orb {
              width: 48px;
              height: 48px;
              border-radius: 16px;
              display: flex;
              align-items: center;
              justify-content: center;
              color: var(--mito-sp-accent);
              border: 1px solid var(--mito-sp-border);
              background: rgba(128, 128, 128, 0.06);
            }
            .mito-sp-empty-title {
              margin: 0;
              font-size: 1.15rem;
              font-weight: 700;
            }
            .mito-sp-empty-desc {
              margin: 0;
              font-size: 0.85rem;
              color: var(--mito-sp-muted);
            }
            .mito-sp-starter-grid {
              display: grid;
              grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
              gap: 0.6rem;
              width: 100%;
              margin-top: 0.75rem;
            }
            .mito-sp-starter-card {
              text-align: left;
              padding: 0.7rem 0.85rem;
              border-radius: 12px;
              border: 1px solid var(--mito-sp-border);
              background: rgba(128, 128, 128, 0.05);
              color: var(--mito-sp-text);
              font-family: inherit;
              cursor: pointer;
              display: flex;
              flex-direction: column;
              gap: 0.2rem;
              transition: border-color 0.2s ease, transform 0.15s ease;
            }
            .mito-sp-starter-card:hover {
              border-color: var(--mito-sp-accent);
              transform: translateY(-1px);
            }
            .mito-sp-starter-card strong { font-size: 0.82rem; }
            .mito-sp-starter-card span { font-size: 0.74rem; color: var(--mito-sp-muted); }

            .mito-sp-load-more-row {
              display: flex;
              justify-content: center;
            }
            .mito-sp-load-more-btn {
              background: rgba(128, 128, 128, 0.06);
              border: 1px solid var(--mito-sp-border);
              border-radius: 999px;
              padding: 0.35rem 0.9rem;
              font-family: var(--mito-sp-mono);
              font-size: 0.72rem;
              color: var(--mito-sp-muted);
              cursor: pointer;
            }

            .mito-sp-thinking-stack {
              align-self: flex-start;
              display: flex;
              flex-direction: column;
              gap: 0.5rem;
              margin-left: 2.75rem;
            }
            .mito-sp-thinking-pill {
              display: inline-flex;
              align-items: center;
              gap: 0.6rem;
              padding: 0.65rem 1rem;
              border-radius: 14px;
              border: 1px solid var(--mito-sp-border);
              background: var(--mito-sp-ai-bg);
              font-family: var(--mito-sp-mono);
              font-size: 0.78rem;
              color: var(--mito-sp-muted);
            }
            .mito-sp-dot-pulse {
              display: inline-flex;
              gap: 3px;
            }
            .mito-sp-dot-pulse i {
              width: 5px;
              height: 5px;
              border-radius: 50%;
              background: var(--mito-sp-accent);
              animation: mitoSpPulse 1.2s infinite ease-in-out;
            }
            .mito-sp-dot-pulse i:nth-child(2) { animation-delay: 0.18s; }
            .mito-sp-dot-pulse i:nth-child(3) { animation-delay: 0.36s; }
            @keyframes mitoSpPulse {
              0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
              40% { transform: scale(1); opacity: 1; }
            }

            .mito-sp-activity-card {
              display: flex;
              align-items: center;
              gap: 0.6rem;
              padding: 0.55rem 0.85rem;
              border-radius: 10px;
              border: 1px solid var(--mito-sp-border);
              background: rgba(128, 128, 128, 0.06);
              font-family: var(--mito-sp-mono);
              font-size: 0.72rem;
            }
            .mito-sp-activity-indicator {
              width: 8px;
              height: 8px;
              border-radius: 50%;
              background: #10b981;
              box-shadow: 0 0 8px #10b981;
            }
            .mito-sp-activity-meta {
              display: flex;
              flex-direction: column;
            }
            .mito-sp-activity-meta strong { color: var(--mito-sp-accent); }
            .mito-sp-activity-meta span { color: var(--mito-sp-muted); }

            /* --------------------------------------------- */
            /* TERMINAL CONSOLE & POPUP DOCKS                */
            /* --------------------------------------------- */
            .mito-sp-console {
              position: relative;
              z-index: 4;
              padding: 0.85rem 1.25rem 1rem 1.25rem;
              border-top: 1px solid var(--mito-sp-border);
              background: color-mix(in srgb, var(--mito-sp-bg) 86%, transparent);
              backdrop-filter: blur(18px);
              -webkit-backdrop-filter: blur(18px);
              display: flex;
              flex-direction: column;
              gap: 0.55rem;
              flex-shrink: 0;
            }
            .mito-sp-console.is-dragging {
              outline: 2px dashed var(--mito-sp-accent);
              outline-offset: -4px;
            }
            .mito-sp-design-neumorphic:not(.mito-sp-glass) .mito-sp-console {
              background: var(--mito-sp-env-bg);
              border-top: none;
            }
            .mito-sp-console-error {
              display: flex;
              align-items: center;
              justify-content: space-between;
              padding: 0.45rem 0.75rem;
              border-radius: 8px;
              background: rgba(239, 68, 68, 0.12);
              border: 1px solid rgba(239, 68, 68, 0.35);
              color: #ef4444;
              font-family: var(--mito-sp-mono);
              font-size: 0.74rem;
            }
            .mito-sp-console-error button {
              background: none;
              border: none;
              color: inherit;
              cursor: pointer;
            }
            .mito-sp-staged-files {
              display: flex;
              flex-wrap: wrap;
              gap: 0.4rem;
            }
            .mito-sp-file-chip {
              display: inline-flex;
              align-items: center;
              gap: 0.4rem;
              padding: 0.22rem 0.55rem;
              border-radius: 7px;
              border: 1px solid var(--mito-sp-border);
              background: rgba(128, 128, 128, 0.1);
              font-family: var(--mito-sp-mono);
              font-size: 0.72rem;
            }
            .mito-sp-file-chip button {
              background: none;
              border: none;
              color: var(--mito-sp-accent);
              cursor: pointer;
              padding: 0;
              font-size: 0.74rem;
            }
            .mito-sp-dock-toolbar {
              display: flex;
              align-items: center;
              flex-wrap: wrap;
              gap: 0.45rem;
            }
            .mito-sp-dock-btn {
              position: relative;
              height: 32px;
              min-width: 32px;
              padding: 0 0.55rem;
              border-radius: 9px;
              border: 1px solid var(--mito-sp-border);
              background: rgba(128, 128, 128, 0.06);
              color: var(--mito-sp-text);
              font-family: var(--mito-sp-mono);
              font-size: 0.73rem;
              font-weight: 600;
              display: inline-flex;
              align-items: center;
              justify-content: center;
              gap: 0.4rem;
              cursor: pointer;
              transition: border-color 0.2s ease, background-color 0.2s ease, transform 0.15s ease;
            }
            .mito-sp-dock-btn.is-pill {
              padding: 0 0.75rem;
            }
            .mito-sp-dock-btn:hover:not(:disabled),
            .mito-sp-dock-btn.is-active {
              border-color: var(--mito-sp-accent);
              color: var(--mito-sp-accent);
            }
            .mito-sp-design-neumorphic:not(.mito-sp-glass) .mito-sp-dock-btn {
              background: var(--mito-sp-env-bg);
              border: none;
              box-shadow: 3px 3px 6px var(--mito-sp-shadow-dark, rgba(0,0,0,0.18)),
                          -3px -3px 6px var(--mito-sp-shadow-light, rgba(255,255,255,0.75));
            }
            .mito-sp-dock-badge {
              position: absolute;
              top: -5px;
              right: -5px;
              min-width: 16px;
              height: 16px;
              padding: 0 4px;
              border-radius: 999px;
              background: var(--mito-sp-accent);
              color: #ffffff;
              font-size: 0.62rem;
              font-weight: 700;
              display: flex;
              align-items: center;
              justify-content: center;
            }
            .mito-sp-context-active-hint {
              margin-left: auto;
              font-family: var(--mito-sp-mono);
              font-size: 0.68rem;
              color: var(--mito-sp-accent);
              opacity: 0.88;
            }

            /* Popovers (PromptDropdown & LinkAttach) */
            .mito-sp-popover-anchor {
              position: relative;
            }
            .mito-sp-clickaway {
              position: fixed;
              inset: 0;
              z-index: 90;
            }
            .mito-sp-popover {
              position: absolute;
              bottom: calc(100% + 8px);
              left: 0;
              min-width: 260px;
              max-width: 320px;
              max-height: 280px;
              overflow-y: auto;
              padding: 0.45rem;
              border-radius: 14px;
              border: 1px solid var(--mito-sp-border);
              background: var(--mito-sp-bg);
              backdrop-filter: blur(20px);
              -webkit-backdrop-filter: blur(20px);
              box-shadow: 0 14px 36px rgba(0, 0, 0, 0.22);
              z-index: 95;
              display: flex;
              flex-direction: column;
              gap: 0.25rem;
            }
            .mito-sp-popover-item {
              text-align: left;
              padding: 0.5rem 0.65rem;
              border-radius: 9px;
              border: none;
              background: transparent;
              color: var(--mito-sp-text);
              font-family: inherit;
              cursor: pointer;
              display: flex;
              flex-direction: column;
              gap: 0.15rem;
            }
            .mito-sp-popover-item:hover, .mito-sp-popover-item.is-selected {
              background: rgba(128, 128, 128, 0.12);
            }
            .mito-sp-popover-item-title {
              display: flex;
              align-items: center;
              gap: 0.4rem;
              font-size: 0.82rem;
              font-weight: 600;
            }
            .mito-sp-popover-item-desc {
              font-size: 0.72rem;
              color: var(--mito-sp-muted);
            }

            .mito-sp-links-popover {
              width: 290px;
              padding: 0.75rem;
              gap: 0.55rem;
            }
            .mito-sp-links-header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              font-family: var(--mito-sp-mono);
              font-size: 0.72rem;
              font-weight: 700;
            }
            .mito-sp-links-clear {
              background: none;
              border: none;
              color: #ef4444;
              font-family: var(--mito-sp-mono);
              font-size: 0.7rem;
              cursor: pointer;
            }
            .mito-sp-links-input-row {
              display: flex;
              gap: 0.35rem;
            }
            .mito-sp-links-input-row input {
              flex: 1;
              padding: 0.4rem 0.55rem;
              border-radius: 7px;
              border: 1px solid var(--mito-sp-border);
              background: rgba(128, 128, 128, 0.06);
              color: var(--mito-sp-text);
              font-family: var(--mito-sp-mono);
              font-size: 0.74rem;
              outline: none;
            }
            .mito-sp-links-input-row button {
              padding: 0 0.65rem;
              border-radius: 7px;
              border: none;
              background: var(--mito-sp-accent);
              color: #ffffff;
              font-weight: 700;
              cursor: pointer;
            }
            .mito-sp-links-err {
              color: #ef4444;
              font-size: 0.7rem;
            }
            .mito-sp-links-list {
              display: flex;
              flex-direction: column;
              gap: 0.3rem;
              max-height: 150px;
              overflow-y: auto;
            }
            .mito-sp-links-empty {
              font-size: 0.72rem;
              color: var(--mito-sp-muted);
              text-align: center;
              padding: 0.35rem 0;
            }
            .mito-sp-link-row {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 0.4rem;
              padding: 0.3rem 0.5rem;
              border-radius: 6px;
              background: rgba(128, 128, 128, 0.07);
              font-family: var(--mito-sp-mono);
              font-size: 0.7rem;
            }
            .mito-sp-link-row span {
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
              flex: 1;
            }
            .mito-sp-link-row button {
              background: none;
              border: none;
              color: #ef4444;
              cursor: pointer;
            }

            /* Prompt Input Row */
            .mito-sp-input-row {
              display: flex;
              align-items: flex-end;
              gap: 0.65rem;
            }
            .mito-sp-textarea {
              flex: 1;
              padding: 0.78rem 1rem;
              border-radius: 13px;
              border: 1.5px solid var(--mito-sp-border);
              background: rgba(128, 128, 128, 0.04);
              color: var(--mito-sp-text);
              font-family: var(--mito-sp-mono);
              font-size: 0.88rem;
              line-height: 1.48;
              resize: none;
              max-height: 130px;
              outline: none;
              transition: border-color 0.2s ease, box-shadow 0.2s ease;
            }
            .mito-sp-design-neumorphic:not(.mito-sp-glass) .mito-sp-textarea {
              background: var(--mito-sp-env-bg);
              border: none;
              box-shadow: inset 3px 3px 7px var(--mito-sp-shadow-dark, rgba(0,0,0,0.18)),
                          inset -3px -3px 7px var(--mito-sp-shadow-light, rgba(255,255,255,0.75));
            }
            .mito-sp-design-skeuomorphic:not(.mito-sp-glass) .mito-sp-textarea {
              background: rgba(0, 0, 0, 0.05);
              box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.14), 0 1px 0 rgba(255, 255, 255, 0.65);
            }
            .mito-sp-dark.mito-sp-design-skeuomorphic:not(.mito-sp-glass) .mito-sp-textarea {
              background: rgba(0, 0, 0, 0.35);
              box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.6), 0 1px 0 rgba(255, 255, 255, 0.1);
            }
            .mito-sp-textarea:focus {
              border-color: var(--mito-sp-accent);
              box-shadow: 0 0 0 3px color-mix(in srgb, var(--mito-sp-accent) 20%, transparent);
            }
            .mito-sp-send-btn {
              height: 44px;
              min-width: 48px;
              padding: 0 1rem;
              border-radius: 13px;
              border: none;
              background: var(--mito-sp-accent);
              color: #ffffff;
              font-family: var(--mito-sp-mono);
              font-weight: 700;
              display: inline-flex;
              align-items: center;
              justify-content: center;
              cursor: pointer;
              flex-shrink: 0;
              transition: transform 0.15s ease, opacity 0.2s ease, box-shadow 0.2s ease;
            }
            .mito-sp-send-btn:hover:not(:disabled) {
              transform: translateY(-1px);
              box-shadow: 0 8px 18px color-mix(in srgb, var(--mito-sp-accent) 34%, transparent);
            }
            .mito-sp-send-btn:disabled {
              opacity: 0.45;
              cursor: not-allowed;
            }
            .mito-sp-send-btn.is-stop {
              background: #ef4444;
            }

            /* --------------------------------------------- */
            /* DEDICATED FULLSCREEN VIEWER MODAL             */
            /* --------------------------------------------- */
            .mito-sp-modal-backdrop {
              position: fixed;
              inset: 0;
              z-index: 100000;
              background: rgba(8, 10, 15, 0.76);
              backdrop-filter: blur(18px);
              -webkit-backdrop-filter: blur(18px);
              padding: clamp(0.5rem, 2vw, 1.5rem);
              display: flex;
              align-items: center;
              justify-content: center;
            }
            .mito-sp-modal-frame {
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
            .mito-sp-modal-topbar {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 1rem;
              padding: 0.75rem 1.15rem;
              border-bottom: 1px solid rgba(128, 128, 128, 0.2);
              flex-wrap: wrap;
            }
            .mito-sp-modal-title-group {
              display: flex;
              align-items: center;
              gap: 0.6rem;
              min-width: 0;
            }
            .mito-sp-traffic-dots {
              display: inline-flex;
              gap: 6px;
              margin-right: 0.35rem;
            }
            .mito-sp-traffic-dots span {
              width: 11px;
              height: 11px;
              border-radius: 50%;
              display: inline-block;
            }
            .mito-sp-traffic-dots .dot-close { background: #ff5f56; cursor: pointer; }
            .mito-sp-traffic-dots .dot-min { background: #ffbd2e; }
            .mito-sp-traffic-dots .dot-max { background: #27c93f; }
            .mito-sp-modal-title {
              font-size: 0.9rem;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
              max-width: 420px;
            }
            .mito-sp-modal-badge {
              font-family: monospace;
              font-size: 0.65rem;
              padding: 0.12rem 0.42rem;
              border-radius: 5px;
              background: rgba(128, 128, 128, 0.15);
            }
            .mito-sp-modal-controls {
              display: flex;
              align-items: center;
              gap: 0.5rem;
              flex-wrap: wrap;
            }
            .mito-sp-segmented {
              display: inline-flex;
              padding: 2px;
              border-radius: 8px;
              background: rgba(128, 128, 128, 0.12);
            }
            .mito-sp-segmented button {
              border: none;
              background: transparent;
              color: inherit;
              padding: 0.28rem 0.65rem;
              border-radius: 6px;
              font-size: 0.73rem;
              font-weight: 600;
              cursor: pointer;
            }
            .mito-sp-segmented button.is-active {
              background: #800020;
              color: #ffffff;
            }
            .mito-sp-modal-body {
              flex: 1;
              min-height: 0;
              display: flex;
            }
            .mito-sp-viewer-shell {
              flex: 1;
              display: flex;
              flex-direction: column;
              min-height: 0;
              width: 100%;
            }
            .mito-sp-viewer-subbar {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 1rem;
              padding: 0.5rem 1.15rem;
              border-bottom: 1px solid rgba(128, 128, 128, 0.16);
              font-family: monospace;
              font-size: 0.74rem;
            }
            .mito-sp-viewer-uri {
              opacity: 0.65;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            }
            .mito-sp-viewer-stage {
              flex: 1;
              min-height: 0;
              overflow: auto;
              display: flex;
              justify-content: center;
              background: rgba(128, 128, 128, 0.06);
              padding: 1rem;
            }
            .mito-sp-web-iframe {
              height: 100%;
              min-height: 480px;
              border: 1px solid rgba(128, 128, 128, 0.22);
              border-radius: 10px;
              background: #ffffff;
              transition: width 0.25s ease;
            }
            .mito-sp-viewer-code {
              width: 100%;
              margin: 0;
              padding: 1.25rem;
              border-radius: 12px;
              background: #0b0d13;
              color: #e2e8f0;
              font-family: monospace;
              font-size: 0.84rem;
              line-height: 1.55;
              overflow: auto;
            }
            .mito-sp-media-preview {
              max-width: 100%;
              max-height: 100%;
              object-fit: contain;
              border-radius: 12px;
              margin: auto;
            }
            .mito-sp-csv-wrap {
              width: 100%;
              overflow: auto;
            }
            .mito-sp-csv-table {
              width: 100%;
              border-collapse: collapse;
              font-family: monospace;
              font-size: 0.8rem;
            }
            .mito-sp-csv-table th, .mito-sp-csv-table td {
              padding: 0.6rem 0.85rem;
              border: 1px solid rgba(128, 128, 128, 0.22);
              text-align: left;
            }
            .mito-sp-csv-table th {
              background: rgba(128, 128, 128, 0.14);
              font-weight: 700;
            }

            /* --------------------------------------------- */
            /* RESPONSIVE BREAKPOINTS                        */
            /* --------------------------------------------- */
            @media (max-width: 768px) {
              .mito-sp-header {
                padding: 0.75rem 1rem;
                flex-wrap: wrap;
              }
              .mito-sp-window {
                padding: 1rem;
                gap: 1rem;
              }
              .mito-sp-msg-row {
                max-width: 95%;
              }
              .mito-sp-console {
                padding: 0.7rem 0.9rem;
              }
              .mito-sp-context-active-hint {
                width: 100%;
                margin-left: 0;
              }
            }
          `,
            }}
          />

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
        </Comp>
      </SportelloContext.Provider>
    );
  }
);
AISportelloBase.displayName = "AISportello";

/**
 * @component SportelloRoot
 * @description Explicit compound-component root alias for `AISportello` when building custom composite layouts.
 */
export const SportelloRoot = AISportelloBase;

/**
 * @component AISportello
 * @description Enterprise-grade AI, RAG, and Multi-Agent Conversational Terminal supporting turnkey declarative props
 * and full compound-component extensibility (`AISportello.Header`, `AISportello.Window`, `AISportello.TerminalConsole`, etc.).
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