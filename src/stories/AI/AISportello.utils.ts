import type {
  SportelloAdapterResponse,
  SportelloAIProvider,
  SportelloArtifact,
  SportelloAttachment,
  SportelloMessageData,
  SportelloSendPayload,
} from "./AISportello.types";

/* -------------------------------------------------------------------------- */
/* SECURITY, URI SANITIZATION & LUMINANCE GUARDS                              */
/* -------------------------------------------------------------------------- */

export const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * @function isSafeArtifactUri
 * @description Validates an artifact URI against XSS/script-protocol injection (`javascript:`, `vbscript:`, `data:text/html`),
 * permitting only `https:`, `http:`, `blob:`, safe media/PDF `data:` URIs, or relative paths.
 */
export const isSafeArtifactUri = (uri?: string): boolean => {
  if (!uri) return false;
  const trimmed = uri.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();

  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("vbscript:") ||
    lower.startsWith("data:text/html") ||
    lower.startsWith("data:application/xhtml")
  ) {
    return false;
  }

  if (
    lower.startsWith("https://") ||
    lower.startsWith("http://") ||
    lower.startsWith("blob:") ||
    lower.startsWith("/") ||
    lower.startsWith("./") ||
    lower.startsWith("../") ||
    /^data:(image|audio|video)\//i.test(lower) ||
    lower.startsWith("data:application/pdf")
  ) {
    return true;
  }

  return false;
};





/* -------------------------------------------------------------------------- */
/* DOWNSTREAM CONVENIENCE & CONTEXT-INJECTION HELPERS                         */
/* -------------------------------------------------------------------------- */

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
      return `- ${ref} (${att.mimeType || "application/octet-stream"}, ${(
        att.size / 1024
      ).toFixed(1)} KB)${snippet}`;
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
 * @description Convenience helper that triggers a safe browser download for a generated `SportelloArtifact`.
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

  if (isSafeArtifactUri(artifact.uri)) {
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
    output = JSON.stringify(
      { title, provider, modelId, exportedAt: new Date().toISOString(), messages },
      null,
      2
    );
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
        msg.senderName ||
        (msg.role === "USER" ? "User" : msg.role === "SYSTEM" ? "System" : "Assistant");
      const ts = new Date(msg.createdAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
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
    const mime =
      format === "json" ? "application/json;charset=utf-8" : "text/markdown;charset=utf-8";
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

const extractLineToken = (
  rawLine: string,
  provider: SportelloAIProvider
): { token?: string; done?: boolean } => {
  const line = rawLine.trim();
  if (!line) return {};

  if (provider === "vercel-ai" && line.startsWith("0:")) {
    try {
      const parsed = JSON.parse(line.slice(2));
      if (typeof parsed === "string") return { token: parsed };
    } catch {
      // Fall through
    }
  }

  if (line.startsWith("data:")) {
    const dataStr = line.slice(5).trim();
    if (dataStr === "[DONE]") return { done: true };
    try {
      const json = JSON.parse(dataStr);
      const openAiDelta = json.choices?.[0]?.delta?.content;
      if (typeof openAiDelta === "string") return { token: openAiDelta };

      if (json.type === "content_block_delta" && typeof json.delta?.text === "string") {
        return { token: json.delta.text };
      }

      const geminiPart = json.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof geminiPart === "string") return { token: geminiPart };

      const genericChunk =
        json.contentBlockDelta?.delta?.text ?? json.delta ?? json.text ?? json.output;
      if (typeof genericChunk === "string") return { token: genericChunk };
    } catch {
      // Ignore keepalive comments
    }
  } else if (!line.startsWith("event:") && !line.startsWith(":") && provider === "vercel-ai") {
    return { token: rawLine };
  }

  return {};
};

async function* parseUniversalStream(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  provider: SportelloAIProvider
): AsyncGenerator<string, void, unknown> {
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        buffer += decoder.decode();
        if (buffer.trim()) {
          const parsed = extractLineToken(buffer, provider);
          if (parsed.token) yield parsed.token;
        }
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const rawLine of lines) {
        const parsed = extractLineToken(rawLine, provider);
        if (parsed.done) return;
        if (parsed.token !== undefined) yield parsed.token;
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export async function executeNativeProviderRequest(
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
      body = {
        model:
          modelId ||
          (provider === "grok" ? "grok-3" : provider === "llama" ? "llama3.3" : "gpt-4o"),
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
    throw new Error(
      `[${provider.toUpperCase()}] HTTP ${res.status}: ${errText || "Request failed"}`
    );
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