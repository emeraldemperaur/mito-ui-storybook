import type React from "react";
import type { ReactNode } from "react";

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
  /** `AbortSignal` wired to the `TerminalConsole` Stop button and component unmount cleanup. */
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
/* SUBCOMPONENT PROP CONTRACTS                                                */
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
 * @interface SportelloDocumentViewerProps
 * @description Props for the multi-format Document, Code, CSV Table, PDF, and Media inspector subcomponent.
 */
export interface SportelloDocumentViewerProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Target `SportelloArtifact` to render as a formatted document, CSV table, PDF, or media asset. */
  artifact: SportelloArtifact;
}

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
 * @interface TerminalActionButtonProps
 * @description Props for tactile glass/3D action buttons mounted inside `TerminalConsole`.
 */
export interface TerminalActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Optional numeric badge count displayed on the top-right corner of the action button. */
  badgeCount?: number;
  /** Highlights the button border and icon with the active primary accent color. @default false */
  isActive?: boolean;
  /** Optional text label displayed alongside the icon for pill-shaped triggers. */
  label?: ReactNode;
}

/**
 * @interface PromptToolDropdownProps
 * @description Props configuring a Prompt Template or Agent Tool selector dropdown inside `TerminalConsole`.
 */
export interface PromptToolDropdownProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onSelect"> {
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
 * @interface LinkAttachButtonProps
 * @description Props for the `LinkAttachButton` popover subcomponent managing session web hyperlinks for RAG context injection.
 */
export interface LinkAttachButtonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Tooltip title applied to the LinkAttach trigger button. @default 'Attach Web Links for Context' */
  buttonTitle?: string;
}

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

/* -------------------------------------------------------------------------- */
/* MASTER AISPORTELLO PROP CONTRACT                                           */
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
  /** Callback invoked whenever the message chronology updates. */
  onMessagesChange?: (messages: SportelloMessageData[]) => void;
  /** Controlled prompt input string for external hook bindings (e.g., Vercel `useChat`). */
  inputValue?: string;
  /** Callback fired whenever the prompt textarea string changes. */
  onInputChange?: (value: string) => void;
  /** External boolean forcing the `'thinking'` / streaming indicator state. */
  isAiTyping?: boolean;
  /** Optional `localStorage` key used to automatically persist and rehydrate uncontrolled conversation history & hyperlinks. */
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
  ) =>
    | Promise<Array<{ uri: string; extractedText?: string }>>
    | Array<{ uri: string; extractedText?: string }>;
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
  /** Explicit CSS width applied to the header `logo` container (e.g., `'38px'`, `38`). @default 38 */
  logoWidth?: string | number;
  /** Explicit CSS height applied to the header `logo` container (e.g., `'38px'`, `38`). @default 38 */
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
  onArtifactSave?: (
    artifact: SportelloArtifact,
    message?: SportelloMessageData
  ) => void | Promise<void>;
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