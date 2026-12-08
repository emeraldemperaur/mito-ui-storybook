import React, { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import {
  AISportello,
  SportelloHeader,
  SportelloWindow,
  SportelloMessage,
  TerminalConsole,
  PromptToolDropdown,
  FileAttachButton,
  LinkAttachButton,
  TerminalActionButton,
  SportelloFullScreenModal,
  SportelloWebViewer,
  SportelloDocumentViewer,
  useSportelloContext,
  type AISportelloProps,
  type AISportelloHandle,
  type SportelloArtifact,
  type SportelloMessageData,
  type SportelloPromptOption,
  type SportelloAgentActivity,
  type SportelloThemeOverrides,
  type SportelloSendPayload,
} from './AISportello';
import { Button } from '../Buttons/Button';
import { Icon } from '../../components/icons/Icons';
import '../../styles/fonts.scss';
import BlobLogo from '../Navigation/DripLogo';
import devLogo from '../../assets/me-devlogo-black.png';
import claudeLogo from '../../assets/claude-icon.png';

const AvatarBadge: React.FC<{
  bg: string;
  fg?: string;
  children: React.ReactNode;
  title?: string;
}> = ({ bg, fg = '#ffffff', children, title }) => (
  <div
    title={title}
    style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: bg,
      color: fg,
      fontWeight: 800,
      fontSize: '0.72rem',
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      letterSpacing: '-0.02em',
      userSelect: 'none',
    }}
  >
    {children}
  </div>
);

const SystemShieldSvg: React.FC<{ color?: string }> = ({ color = '#10b981' }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const NeuralSparkSvg: React.FC<{ color?: string }> = ({ color = '#38bdf8' }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3v3m0 12v3M3 12h3m12 0h3m-2.6-6.4-2.1 2.1M8.7 15.3l-2.1 2.1m0-10.8 2.1 2.1m6.6 6.6 2.1 2.1" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const OperatorTerminalSvg: React.FC<{ color?: string }> = ({ color = '#ffffff' }) => (
  <svg
    width="17"
    height="17"
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="2.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="4 17 10 11 4 5" />
    <line x1="12" y1="19" x2="20" y2="19" />
  </svg>
);

type AssistantAvatarPresetKey = 'neuralSpark' | 'mitoRocketIcon' | 'aiMonogram' | 'defaultCube';
const ASSISTANT_AVATAR_PRESETS: Record<AssistantAvatarPresetKey, React.ReactNode | undefined> = {
  neuralSpark: (
    <AvatarBadge bg="linear-gradient(135deg, #0f172a, #1e293b)" fg="#38bdf8">
      <NeuralSparkSvg color="#38bdf8" />
    </AvatarBadge>
  ),
  mitoRocketIcon: <Icon name="rocket" width="18" height="18" color="#38bdf8" />,
  aiMonogram: <AvatarBadge bg="linear-gradient(135deg, #800020, #be123c)">AI</AvatarBadge>,
  defaultCube: undefined,
};

type UserAvatarPresetKey = 'operatorCli' | 'architectInitials' | 'mitoDashboardIcon' | 'defaultUser';
const USER_AVATAR_PRESETS: Record<UserAvatarPresetKey, React.ReactNode | undefined> = {
  operatorCli: <OperatorTerminalSvg color="#ffffff" />,
  architectInitials: <AvatarBadge bg="linear-gradient(135deg, #1d4ed8, #0284c7)">LA</AvatarBadge>,
  mitoDashboardIcon: <Icon name="dashboard" width="17" height="17" color="#ffffff" />,
  defaultUser: undefined,
};

type SystemAvatarPresetKey = 'shieldGuardrail' | 'mitoLayersIcon' | 'sysBadge' | 'defaultCube';
const SYSTEM_AVATAR_PRESETS: Record<SystemAvatarPresetKey, React.ReactNode | undefined> = {
  shieldGuardrail: (
    <AvatarBadge bg="rgba(16, 185, 129, 0.16)" fg="#10b981" title="System Event">
      <SystemShieldSvg color="#10b981" />
    </AvatarBadge>
  ),
  mitoLayersIcon: <Icon name="layers" width="18" height="18" color="#f59e0b" />,
  sysBadge: <AvatarBadge bg="linear-gradient(135deg, #0f172a, #334155)">SYS</AvatarBadge>,
  defaultCube: undefined,
};


const LIVE_HTML_ARTIFACT: SportelloArtifact = {
  id: 'art-exec-telemetry-html',
  type: 'web',
  uri: 'artifact://prometheus/zero-trust-posture.html',
  label: 'Zero-Trust Posture Dashboard.html',
  language: 'html',
  mimeType: 'text/html',
  score: 0.98,
  content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    body { margin: 0; padding: 28px; font-family: system-ui, sans-serif; background: #090d16; color: #f8fafc; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; margin-top: 20px; }
    .card { padding: 18px; border-radius: 14px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12); }
    .kpi { font-size: 28px; font-weight: 700; color: #38bdf8; margin-top: 6px; }
    .ok { color: #10b981; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; }
  </style>
</head>
<body>
  <span class="ok">Live Sandboxed Artifact Preview</span>
  <h2 style="margin: 6px 0 4px;">Zero-Trust Cluster Telemetry</h2>
  <p style="margin: 0; color: #94a3b8; font-size: 14px;">Switch Desktop / Tablet / Mobile tabs in the subbar above to test responsive layout.</p>
  <div class="grid">
    <div class="card"><div>IAM Least-Privilege Score</div><div class="kpi">99.4%</div></div>
    <div class="card"><div>mTLS Mesh Coverage</div><div class="kpi">100%</div></div>
    <div class="card"><div>Drifted S3 Policies</div><div class="kpi" style="color:#f59e0b;">2</div></div>
  </div>
</body>
</html>`,
};

const CSV_BENCHMARK_ARTIFACT: SportelloArtifact = {
  id: 'art-rag-latency-csv',
  type: 'document',
  uri: 's3://mito-rag-vault/benchmarks/q4-latency-audit.csv',
  label: 'Q4-RAG-Latency-Audit.csv',
  language: 'csv',
  mimeType: 'text/csv',
  score: 0.94,
  content: `Region,Vector Index,P50 Latency (ms),P99 Latency (ms),Recall@10
us-west-2,bedrock-kb-prod,42,118,0.972
us-east-1,pgvector-aurora,38,104,0.968
eu-central-1,opensearch-serverless,51,139,0.965
ap-northeast-1,bedrock-kb-tokyo,47,126,0.971`,
};

const IAC_CODE_ARTIFACT: SportelloArtifact = {
  id: 'art-terraform-guardrail',
  type: 'code',
  uri: 's3://mito-iac-repo/modules/bedrock-guardrail.tf',
  label: 'bedrock-guardrail.tf',
  language: 'hcl',
  mimeType: 'text/plain',
  score: 0.91,
  content: `resource "aws_bedrock_guardrail" "vanguard_zero_trust" {
  name                      = "mito-vanguard-pii-shield"
  blocked_input_messaging   = "Prompt blocked by Zero-Trust Guardrail."
  blocked_outputs_messaging = "Output redacted due to sensitive key material."

  sensitive_information_policy_config {
    pii_entities_config {
      action = "ANONYMIZE"
      type   = "AWS_SECRET_KEY"
    }
  }
}`,
};

// ---------------------------------------------------------------------------
// CURATED PRESET CATALOGS FOR ERGONOMIC VIRTUAL CONTROLS
// ---------------------------------------------------------------------------
type PromptPresetKey = 'audit' | 'ragSummary' | 'htmlDashboard' | 'sqlOptimize';
const PROMPT_OPTIONS_CATALOG: Record<PromptPresetKey, SportelloPromptOption> = {
  audit: {
    id: 'audit',
    label: 'Zero-Trust Architecture Audit',
    description: 'Inspect attached IaC & web docs for IAM drift',
    prompt: 'Audit the attached infrastructure files and reference links for zero-trust compliance.',
  },
  ragSummary: {
    id: 'ragSummary',
    label: 'Executive RAG Synthesis',
    description: 'Summarize vector citations with confidence scores',
    prompt: 'Synthesize key findings across active context links with ranked citations.',
  },
  htmlDashboard: {
    id: 'htmlDashboard',
    label: 'Generate Live HTML Artifact',
    description: 'Emit an interactive KPI preview card',
    prompt: 'Generate a self-contained HTML executive telemetry dashboard.',
  },
  sqlOptimize: {
    id: 'sqlOptimize',
    label: 'Optimize Vector Query Plan',
    description: 'Analyze HNSW index recall vs latency',
    prompt: 'Propose HNSW index tuning parameters for sub-50ms P95 retrieval.',
  },
};

type ToolPresetKey = 'vectorRag' | 'codeSynth' | 'webCrawler' | 'secScanner';
const TOOL_OPTIONS_CATALOG: Record<ToolPresetKey, SportelloPromptOption> = {
  vectorRag: {
    id: 'vectorRag',
    label: 'Vector RAG',
    description: 'Ground responses against S3 / pgvector index',
  },
  codeSynth: {
    id: 'codeSynth',
    label: 'Code Synthesizer',
    description: 'Emit runnable HTML, TypeScript & IaC artifacts',
  },
  webCrawler: {
    id: 'webCrawler',
    label: 'Live Web Grounding',
    description: 'Fetch and parse attached session URLs',
  },
  secScanner: {
    id: 'secScanner',
    label: 'IAM Drift Scanner',
    description: 'Validate policies against NIST 800-207',
  },
};

const DEFAULT_STARTER_PROMPTS: SportelloPromptOption[] = [
  PROMPT_OPTIONS_CATALOG.audit,
  PROMPT_OPTIONS_CATALOG.htmlDashboard,
  PROMPT_OPTIONS_CATALOG.ragSummary,
];

type ConversationPresetKey =
  | 'executiveRag'
  | 'hitlApproval'
  | 'emptyStarters'
  | 'paginatedHistory'
  | 'multiAgentSystemLog';

const EXECUTIVE_SEED_MESSAGES: SportelloMessageData[] = [
  {
    id: 'msg-1',
    role: 'USER',
    content: 'Audit our `us-west-2` Bedrock RAG cluster for IAM policy drift and latency bottlenecks.',
    createdAt: '2026-11-28T17:12:00.000Z',
    attachedFileNames: ['bedrock-guardrail.tf'],
    attachedLinks: ['https://docs.aws.amazon.com/bedrock/'],
  },
  {
    id: 'msg-2',
    role: 'ASSISTANT',
    senderName: 'PROMETHEUS',
    createdAt: '2026-11-28T17:12:04.000Z',
    tokenUsage: { inputTokens: 840, outputTokens: 580, totalTokens: 1420 },
    contextSources: [LIVE_HTML_ARTIFACT, CSV_BENCHMARK_ARTIFACT, IAC_CODE_ARTIFACT],
    content: `### Zero-Trust & Retrieval Audit Complete

Cross-referenced your attached Terraform guardrail against live cluster metrics:

- **IAM Least-Privilege:** **99.4%** compliant; detected **2 non-production S3 buckets** missing KMS condition keys.
- **Vector Retrieval P50:** Holding steady at **42ms** in \`us-west-2\` with **97.2% Recall@10**.

Click any citation chip below—or **Live Preview** / **Expand** on a code block—to open the full-page viewer:

\`\`\`ts
export const enforceBedrockKmsCondition = (bucketArn: string) => ({
  Effect: 'Deny',
  Action: 's3:PutObject',
  Resource: \`\${bucketArn}/*\`,
  Condition: { StringNotEquals: { 's3:x-amz-server-side-encryption': 'aws:kms' } },
});
\`\`\``,
  },
];

// Clean 2-party HITL conversation (USER ↔ ASSISTANT only)
const HITL_SEED_MESSAGES: SportelloMessageData[] = [
  {
    id: 'hitl-1',
    role: 'USER',
    content: 'Quarantine drifted S3 bucket `mito-staging-raw-logs` and rotate KMS alias.',
    createdAt: '2026-11-28T17:20:00.000Z',
  },
  {
    id: 'hitl-2',
    role: 'ASSISTANT',
    senderName: 'VANGUARD OPS',
    createdAt: '2026-11-28T17:20:03.000Z',
    tokenUsage: { inputTokens: 410, outputTokens: 195, totalTokens: 605 },
    content: `Prepared remediation plan for \`mito-staging-raw-logs\`. Because this mutates production IAM bucket policies, operator authorization is required before execution.\n\n<vanguard_auth_request>aws_s3_apply_quarantine_policy</vanguard_auth_request>`,
  },
];

// Clean 2-party paginated history (USER ↔ ASSISTANT only)
const PAGINATED_SEED_MESSAGES: SportelloMessageData[] = Array.from({ length: 12 }, (_, idx) => {
  const turn = idx + 1;
  const isUser = idx % 2 === 0;
  return {
    id: `hist-${turn}`,
    role: isUser ? 'USER' : 'ASSISTANT',
    senderName: isUser ? undefined : 'LLAMA-3.3',
    content: isUser
      ? `Historical telemetry checkpoint #${Math.ceil(turn / 2)}: verify shard replication status.`
      : `Checkpoint #${Math.ceil(turn / 2)} verified — all **3 availability zones** nominal with zero packet loss.`,
    createdAt: new Date(Date.now() - (12 - idx) * 60_000).toISOString(),
    tokenUsage: isUser ? undefined : { inputTokens: 120, outputTokens: 85, totalTokens: 205 },
  };
});

// Optional Multi-Agent + SYSTEM preset (used ONLY when explicitly selected or in the single Multi-Agent story)
const MULTI_AGENT_SYSTEM_MESSAGES: SportelloMessageData[] = [
  {
    id: 'sys-a1',
    role: 'SYSTEM',
    senderName: 'SYSTEM RUNTIME',
    content: 'Mounted ephemeral session credentials and verified S3 vector index `bedrock-kb-prod`.',
    createdAt: '2026-11-28T17:00:00.000Z',
  },
  {
    id: 'sys-a2',
    role: 'USER',
    content: 'Run pre-deployment compliance check on `eu-central-1` shard.',
    createdAt: '2026-11-28T17:00:15.000Z',
  },
  {
    id: 'sys-a3',
    role: 'ASSISTANT',
    senderName: 'VANGUARD SUPERVISOR',
    agentRole: 'SUPERVISOR',
    content: 'All `eu-central-1` checks are green (**0 wildcard principals** across 18 IAM roles). Ready for cutover.',
    createdAt: '2026-11-28T17:00:20.000Z',
    tokenUsage: { inputTokens: 210, outputTokens: 95, totalTokens: 305 },
  },
];

const CONVERSATION_PRESETS: Record<ConversationPresetKey, SportelloMessageData[]> = {
  executiveRag: EXECUTIVE_SEED_MESSAGES,
  hitlApproval: HITL_SEED_MESSAGES,
  emptyStarters: [],
  paginatedHistory: PAGINATED_SEED_MESSAGES,
  multiAgentSystemLog: MULTI_AGENT_SYSTEM_MESSAGES,
};

type AgentActivityPresetKey = 'none' | 's3VectorRag' | 'iamTerraformScan' | 'sqlSandbox';
const AGENT_ACTIVITY_PRESETS: Record<AgentActivityPresetKey, SportelloAgentActivity | null> = {
  none: null,
  s3VectorRag: {
    id: 'act-s3-rag',
    state: 'RUNNING',
    toolName: 's3_vector_knowledge_base',
    thoughtLog: 'Querying 1,536-dim embeddings across s3://mito-rag-vault (topK=8)...',
  },
  iamTerraformScan: {
    id: 'act-iam-scan',
    state: 'RUNNING',
    toolName: 'aws_iam_policy_simulator',
    thoughtLog: 'Evaluating 44 resource policies against NIST 800-207 zero-trust rules...',
  },
  sqlSandbox: {
    id: 'act-sql',
    state: 'RUNNING',
    toolName: 'pgvector_hybrid_rerank',
    thoughtLog: 'Executing reciprocal rank fusion + Cohere Rerank v3.5...',
  },
};

const DEFAULT_LINK_CATALOG: Record<string, string> = {
  awsDocs: 'https://docs.aws.amazon.com/bedrock/',
  vercelDocs: 'https://sdk.vercel.ai/docs',
  nistZeroTrust: 'https://csrc.nist.gov/pubs/sp/800/207/final',
};

// ---------------------------------------------------------------------------
// SIMULATED TOKEN STREAMER, CONTEXT HOOK HELPERS & TELEMETRY BAR
// ---------------------------------------------------------------------------
async function* createSimulatedTokenStream(
  fullMarkdown: string,
  signal: AbortSignal,
  chunkDelayMs = 28
): AsyncGenerator<string, void, unknown> {
  const tokens = fullMarkdown.match(/\S+\s*|\n+/g) || [fullMarkdown];
  for (const tok of tokens) {
    if (signal.aborted) return;
    await new Promise((resolve) => setTimeout(resolve, chunkDelayMs));
    if (signal.aborted) return;
    yield tok;
  }
}

const ProviderBadgeIcon: React.FC<{ bg: string; fg?: string; label: string }> = ({
  bg,
  fg = '#ffffff',
  label,
}) => (
  <div
    style={{
      width: '100%',
      height: '100%',
      borderRadius: '10px',
      background: bg,
      color: fg,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 800,
      fontSize: '0.78rem',
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      letterSpacing: '-0.02em',
    }}
  >
    {label}
  </div>
);

const CustomSessionJsonExportButton: React.FC<{ onExported?: () => void }> = ({ onExported }) => {
  const { messages, exportTranscript } = useSportelloContext();
  return (
    <button
      type="button"
      className="mito-sp-toolbar-btn"
      disabled={messages.length === 0}
      onClick={() => {
        exportTranscript('json');
        onExported?.();
      }}
      title="Export JSON via useSportelloContext()"
    >
      JSON ({messages.length})
    </button>
  );
};

const QuickFillSqlChip: React.FC<{ onFilled?: () => void }> = ({ onFilled }) => {
  const { setInputValue } = useSportelloContext();
  return (
    <AISportello.ActionButton
      label="Insert SQL Template"
      onClick={() => {
        setInputValue("SELECT * FROM telemetry_logs WHERE severity = 'CRITICAL' LIMIT 50;");
        onFilled?.();
      }}
    >
      ⚡
    </AISportello.ActionButton>
  );
};

const openStoryInStandaloneTab = (storySlug: string) => {
  if (typeof window === 'undefined') return;
  const fullStoryId = `intelligence-aisportello--${storySlug}`;
  const basePath = window.location.pathname.endsWith('iframe.html')
    ? window.location.pathname
    : '/iframe.html';
  const url = `${window.location.origin}${basePath}?id=${encodeURIComponent(fullStoryId)}&viewMode=story`;
  window.open(url, '_blank', 'noopener,noreferrer');
};

const SportelloTelemetryBar: React.FC<{
  status: string;
  darkMode?: boolean;
  storySlug?: string;
  actions?: React.ReactNode;
}> = ({ status, darkMode = false, storySlug, actions }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '12px',
      padding: '10px 18px',
      marginBottom: '16px',
      borderRadius: '12px',
      fontSize: '0.78rem',
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      backgroundColor: darkMode ? '#090d16' : '#f1f5f9',
      color: darkMode ? '#cbd5e1' : '#334155',
      border: darkMode ? '1px solid rgba(255,255,255,0.12)' : '1px solid #cbd5e1',
    }}
  >
    <div style={{ minWidth: 0, flex: '1 1 320px' }}>
      <strong style={{ color: darkMode ? '#38bdf8' : '#800020' }}>[Sportello Telemetry]:</strong>{' '}
      {status}
    </div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
      {actions}
      {storySlug && (
        <Button
          variant="material"
          darkMode={darkMode}
          backgroundColor={darkMode ? '#000000' : '#0f172a'}
          darkBackgroundColor="#000000"
          textColor={darkMode ? '#ffffff' : '#ffffff'}
          darkTextColor="#ffffff"
          onClick={() => openStoryInStandaloneTab(storySlug)}
        >
          Open Standalone Tab ↗
        </Button>
      )}
    </div>
  </div>
);

const FALLBACK_CANVAS_ESCAPE_CSS = `
  .docs-story:has(.mito-sp-modal-backdrop),
  .docs-story *:has(.mito-sp-modal-backdrop),
  .sbdocs-preview:has(.mito-sp-modal-backdrop),
  .mito-sp-root:has(.mito-sp-modal-backdrop) {
    transform: none !important;
    -webkit-transform: none !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
    filter: none !important;
    contain: none !important;
    overflow: visible !important;
    z-index: 99999 !important;
  }
`;


export interface AISportelloStoryProps extends AISportelloProps {
  conversationPreset?: ConversationPresetKey;
  assistantAvatarPreset?: AssistantAvatarPresetKey;
  userAvatarPreset?: UserAvatarPresetKey;
  systemAvatarPreset?: SystemAvatarPresetKey;
  forceThinkingPreview?: boolean;
  activeAgentActivityPreset?: AgentActivityPresetKey;
  enabledPromptOptions?: PromptPresetKey[];
  enabledToolOptions?: ToolPresetKey[];
  enabledStarterPrompts?: PromptPresetKey[];
  enabledDefaultLinks?: Array<keyof typeof DEFAULT_LINK_CATALOG>;
  brandLightColor?: string;
  brandDarkColor?: string;
  userBubbleBg?: string;
  userBubbleText?: string;
  aiBubbleBg?: string;
  aiBubbleText?: string;
}

const meta: Meta<AISportelloStoryProps> = {
  title: 'AI/AISportello',
  component: AISportello as React.ComponentType<any>,
  subcomponents: {
    SportelloHeader: SportelloHeader as React.ComponentType<any>,
    SportelloWindow: SportelloWindow as React.ComponentType<any>,
    SportelloMessage: SportelloMessage as React.ComponentType<any>,
    TerminalConsole: TerminalConsole as React.ComponentType<any>,
    PromptToolDropdown: PromptToolDropdown as React.ComponentType<any>,
    FileAttachButton: FileAttachButton as React.ComponentType<any>,
    LinkAttachButton: LinkAttachButton as React.ComponentType<any>,
    TerminalActionButton: TerminalActionButton as React.ComponentType<any>,
    SportelloFullScreenModal: SportelloFullScreenModal as React.ComponentType<any>,
    SportelloWebViewer: SportelloWebViewer as React.ComponentType<any>,
    SportelloDocumentViewer: SportelloDocumentViewer as React.ComponentType<any>,
  },
  decorators: [
    (Story) => (
      <div className="mito-sp-story-stage">
        <style>{FALLBACK_CANVAS_ESCAPE_CSS}</style>
        <Story />
      </div>
    ),
  ],
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      story: { inline: true },
      description: {
        component:
          'Enterprise-grade AI, RAG, and Multi-Agent Conversational Terminal supporting **turnkey declarative props** (`<AISportello />`), **customizable protocol tags** (`systemContextTag`, `systemAuthTag`), **customizable avatars** (`assistantAvatar`, `userAvatar`, `systemAvatar`, plus per-message `<SportelloMessage avatar={...} />`), **turnkey slot overrides** (`headerNode`, `terminalNode`, `preFlightTitle`, `preFlightDescription`), **3-tier prompt input injection**, and **compound-component composition** (`<AISportello.Root>`).',
      },
    },
  },
  argTypes: {
    // 1. DESIGN ARCHITECTURE, BUBBLE GEOMETRY & DIMENSIONS
    design: {
      control: 'select',
      options: ['material', 'outline', 'neumorphic', 'skeuomorphic'],
      description: 'Enterprise architectural design variant governing surface depth, borders, and scrollbars.',
      table: {
        category: 'Design & Bubble Geometry',
        defaultValue: { summary: "'material'" },
        type: { summary: "'material' | 'outline' | 'neumorphic' | 'skeuomorphic'" },
      },
    },
    variant: {
      control: 'select',
      options: ['material', 'outline', 'neumorphic', 'skeuomorphic'],
      description: 'Backwards-compatible alias for `design`. When `design` is provided, `design` takes precedence.',
      table: {
        category: 'Design & Bubble Geometry',
        type: { summary: "'material' | 'outline' | 'neumorphic' | 'skeuomorphic'" },
      },
    },
    bubbleStyle: {
      control: 'inline-radio',
      options: ['standard', 'comic', 'vanguard'],
      description:
        "Chat bubble visual geometry (`'standard'` asymmetric glass, `'comic'` speech-callout pointer, or `'vanguard'` fused orbital crest).",
      table: {
        category: 'Design & Bubble Geometry',
        defaultValue: { summary: "'standard'" },
        type: { summary: "'standard' | 'comic' | 'vanguard'" },
      },
    },
    trueGlass: {
      control: 'boolean',
      description: 'Toggles Apotheosis frosted glassmorphism (`backdrop-filter: blur(24px) saturate(1.65)` + fractal noise grain).',
      table: {
        category: 'Design & Bubble Geometry',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    height: {
      control: { type: 'range', min: 440, max: 920, step: 20 },
      description: "Explicit height applied to the `AISportello` container (accepts `number` in px or CSS string like `'85vh'` in code).",
      table: {
        category: 'Design & Bubble Geometry',
        defaultValue: { summary: "'680px'" },
        type: { summary: 'string | number' },
      },
    },
    dropShadow: {
      control: 'text',
      description: 'Explicit CSS `box-shadow` override applied to the outer `AISportello` container.',
      table: { category: 'Design & Bubble Geometry', type: { summary: 'string' } },
    },
    fontFamily: {
      control: 'text',
      description: 'Custom primary CSS font-family string applied across conversational typography.',
      table: {
        category: 'Typography',
        defaultValue: { summary: '"Bodoni Moda Variable", -apple-system, BlinkMacSystemFont, sans-serif' },
        type: { summary: 'string' },
      },
    },
    monoFontFamily: {
      control: 'text',
      description: 'Custom monospace CSS font-family string applied to code blocks, token pills, and metadata.',
      table: {
        category: 'Typography',
        defaultValue: { summary: '"Google Sans Code", ui-monospace, SFMono-Regular, Menlo, monospace' },
        type: { summary: 'string' },
      },
    },

    // 2. AI FRAMEWORK & DIRECT MODEL ADAPTERS
    provider: {
      control: 'select',
      options: [
        'custom',
        'aws-bedrock',
        'vercel-ai',
        'amplify-ai',
        'huggingface',
        'n8n',
        'openai',
        'anthropic',
        'gemini',
        'grok',
        'llama',
      ],
      description: 'Target AI orchestration platform, webhook, or direct foundation model API.',
      table: {
        category: 'AI Provider & Engine',
        defaultValue: { summary: "'custom'" },
        type: {
          summary:
            "'custom' | 'aws-bedrock' | 'vercel-ai' | 'amplify-ai' | 'huggingface' | 'n8n' | 'openai' | 'anthropic' | 'gemini' | 'grok' | 'llama'",
        },
      },
    },
    endpoint: {
      control: 'text',
      description: 'Target API endpoint or webhook URL overriding the built-in default endpoint for `provider`.',
      table: { category: 'AI Provider & Engine', type: { summary: 'string' } },
    },
    modelId: {
      control: 'text',
      description: "Foundation model identifier passed to the provider (e.g., `'us.amazon.nova-pro-v1:0'`, `'gpt-4o'`, `'claude-sonnet-4-20250514'`).",
      table: { category: 'AI Provider & Engine', type: { summary: 'string' } },
    },
    apiKey: {
      control: 'text',
      description: 'Optional bearer / API key forwarded in memory when calling direct model APIs (`openai`, `anthropic`, `gemini`, `grok`, `huggingface`).',
      table: { category: 'AI Provider & Engine', type: { summary: 'string' } },
    },
    systemPrompt: {
      control: 'text',
      description: 'Base system instruction governing assistant persona and grounding behavior.',
      table: { category: 'AI Provider & Engine', type: { summary: 'string' } },
    },
    stream: {
      control: 'boolean',
      description: 'Enables real-time token streaming (`ReadableStream` / SSE / `AsyncIterable`) when supported by the provider.',
      table: { category: 'AI Provider & Engine', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    sessionId: {
      control: 'text',
      description: 'Custom session identifier forwarded to `vercel-ai` and `n8n` webhook payloads.',
      table: { category: 'AI Provider & Engine', type: { summary: 'string' } },
    },
    requestHeaders: {
      control: false,
      description: 'Custom HTTP headers dictionary attached to native provider fetch requests.',
      table: { category: 'AI Provider & Engine', type: { summary: 'Record<string, string>' } },
    },
    ephemeralSecrets: {
      control: false,
      description: 'Ephemeral in-memory secrets dictionary forwarded to `onSendMessage` and `amplify-ai` payloads without disk persistence.',
      table: { category: 'AI Provider & Engine', type: { summary: 'Record<string, string>' } },
    },
    onSendMessage: {
      control: false,
      description: 'Primary execution handler invoked on prompt submission. Supports strings, `SportelloAdapterResponse`, or `AsyncIterable<string>` streams.',
      table: { category: 'AI Provider & Engine', type: { summary: 'SportelloSendHandler' } },
    },
    onStopGeneration: {
      control: false,
      description: 'Optional callback fired when the operator halts an active generation via the Stop button.',
      table: { category: 'AI Provider & Engine', type: { summary: '() => void' } },
    },

    // 3. CONVERSATION STATE & VIRTUAL SEED PRESETS
    messages: {
      control: false,
      description: 'Controlled chronological array of `SportelloMessageData` items. Omit to use internal state seeded by `defaultMessages`.',
      table: { category: 'Conversation State', type: { summary: 'SportelloMessageData[]' } },
    },
    defaultMessages: {
      control: false,
      description: 'Initial chronological array of messages when operating in uncontrolled mode. Use **`defaultMessages (preset)`** below to switch seed logs.',
      table: { category: 'Conversation State', defaultValue: { summary: '[]' }, type: { summary: 'SportelloMessageData[]' } },
    },
    conversationPreset: {
      name: 'defaultMessages (preset)',
      control: 'select',
      options: ['executiveRag', 'hitlApproval', 'emptyStarters', 'paginatedHistory', 'multiAgentSystemLog'],
      description:
        'Virtual preset switcher seeding `defaultMessages` (`executiveRag` is a standard 2-party `USER` ↔ `ASSISTANT` chat; choose `multiAgentSystemLog` to preview optional `SYSTEM` role messages).',
      table: {
        category: 'Conversation State',
        defaultValue: { summary: "'executiveRag'" },
        type: {
          summary: "'executiveRag' | 'hitlApproval' | 'emptyStarters' | 'paginatedHistory' | 'multiAgentSystemLog'",
        },
      },
    },
    onMessagesChange: {
      control: false,
      description: 'Callback invoked whenever the internal message chronology updates.',
      table: { category: 'Conversation State', type: { summary: '(messages: SportelloMessageData[]) => void' } },
    },
    inputValue: {
      control: false,
      description: 'Controlled prompt input string for external UI triggers or hook bindings.',
      table: { category: 'Conversation State', type: { summary: 'string' } },
    },
    onInputChange: {
      control: false,
      description: 'Callback fired whenever the prompt textarea string changes.',
      table: { category: 'Conversation State', type: { summary: '(value: string) => void' } },
    },
    isAiTyping: {
      control: false,
      description: 'Controlled boolean forcing the thinking/streaming indicator. Use **`isAiTyping (preview)`** below in the Playground.',
      table: { category: 'Conversation State', type: { summary: 'boolean' } },
    },
    forceThinkingPreview: {
      name: 'isAiTyping (preview)',
      control: 'boolean',
      description: 'Virtual toggle previewing the live thinking pill and `agentActivity` card without locking uncontrolled chat turns when `false`.',
      table: { category: 'Conversation State', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    persistKey: {
      control: 'text',
      description: 'Optional `localStorage` key used to automatically persist and rehydrate conversation history & hyperlinks.',
      table: { category: 'Conversation State', type: { summary: 'string' } },
    },

    // 4. HEADER, SLOT OVERRIDE & 4-WAY LOGO CONFIGURATION
    showHeader: {
      control: 'boolean',
      description: 'Shows or hides the header region in turnkey mode.',
      table: { category: 'Header & Logo', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    headerNode: {
      control: false,
      description:
        'Custom `ReactNode` overriding the default `SportelloHeader` in turnkey mode while retaining full access to `useSportelloContext()`.',
      table: { category: 'Header & Logo', type: { summary: 'ReactNode' } },
    },
    title: {
      control: 'text',
      description: 'Session or assistant title displayed inside `SportelloHeader`.',
      table: { category: 'Header & Logo', defaultValue: { summary: "'Prometheus'" }, type: { summary: 'ReactNode' } },
    },
    subtitle: {
      control: 'text',
      description: 'Engine or persona subtitle displayed inside `SportelloHeader` (auto-formats `provider • modelId` when omitted).',
      table: { category: 'Header & Logo', type: { summary: 'ReactNode' } },
    },
    statusBadge: {
      control: 'text',
      description: "Live status pill rendered beside the header title (e.g., `'ACTIVE RAG'`).",
      table: { category: 'Header & Logo', type: { summary: 'ReactNode' } },
    },
    logo: {
      control: false,
      description: 'ReactNode brand or foundation model icon injected into `SportelloHeader`.',
      table: { category: 'Header & Logo', type: { summary: 'ReactNode' } },
    },
    logoWidth: {
      control: { type: 'range', min: 20, max: 72, step: 2 },
      description: 'Explicit width applied to the header `logo` container.',
      table: { category: 'Header & Logo', defaultValue: { summary: '38' }, type: { summary: 'string | number' } },
    },
    logoHeight: {
      control: { type: 'range', min: 20, max: 72, step: 2 },
      description: 'Explicit height applied to the header `logo` container.',
      table: { category: 'Header & Logo', defaultValue: { summary: '38' }, type: { summary: 'string | number' } },
    },
    logoPosition: {
      control: 'inline-radio',
      options: ['left', 'right', 'top', 'bottom'],
      description: "Placement of `logo` inside `SportelloHeader` (`'left'`, `'right'`, `'top'`, `'bottom'`).",
      table: {
        category: 'Header & Logo',
        defaultValue: { summary: "'left'" },
        type: { summary: "'left' | 'right' | 'top' | 'bottom'" },
      },
    },
    headerActions: {
      control: false,
      description: 'Custom trailing action nodes appended to the right side of `SportelloHeader`.',
      table: { category: 'Header & Logo', type: { summary: 'ReactNode' } },
    },

    // 5. ROLE AVATARS, PRE-FLIGHT EMPTY STATE & WINDOW TELEMETRY
    assistantAvatar: {
      control: false,
      description:
        "Custom `ReactNode` avatar rendered for AI (`'ASSISTANT'`) responses (replaces the default `TesseractAvatarIcon` cube). Use **`assistantAvatar (preset)`** below to swap live!",
      table: { category: 'Role Avatars & Window', type: { summary: 'ReactNode' } },
    },
    assistantAvatarPreset: {
      name: 'assistantAvatar (preset)',
      control: 'select',
      options: ['neuralSpark', 'mitoRocketIcon', 'aiMonogram', 'defaultCube'],
      description: "Interactive selector overriding `assistantAvatar` on AI (`'ASSISTANT'`) responses.",
      table: {
        category: 'Role Avatars & Window',
        defaultValue: { summary: "'neuralSpark'" },
        type: { summary: "'neuralSpark' | 'mitoRocketIcon' | 'aiMonogram' | 'defaultCube'" },
      },
    },
    userAvatar: {
      control: false,
      description:
        "Custom `ReactNode` avatar rendered for `'USER'` messages (replaces `UserDefaultAvatarIcon`). Use **`userAvatar (preset)`** below to swap live!",
      table: { category: 'Role Avatars & Window', type: { summary: 'ReactNode' } },
    },
    userAvatarPreset: {
      name: 'userAvatar (preset)',
      control: 'select',
      options: ['operatorCli', 'architectInitials', 'mitoDashboardIcon', 'defaultUser'],
      description: "Interactive selector overriding `userAvatar` on `'USER'` messages.",
      table: {
        category: 'Role Avatars & Window',
        defaultValue: { summary: "'operatorCli'" },
        type: { summary: "'operatorCli' | 'architectInitials' | 'mitoDashboardIcon' | 'defaultUser'" },
      },
    },
    systemAvatar: {
      control: false,
      description:
        "Custom `ReactNode` avatar rendered when optional `'SYSTEM'` role messages are present (see the **Multi-Agent & System Avatars** story).",
      table: { category: 'Role Avatars & Window', type: { summary: 'ReactNode' } },
    },
    systemAvatarPreset: {
      name: 'systemAvatar (preset)',
      control: 'select',
      options: ['shieldGuardrail', 'mitoLayersIcon', 'sysBadge', 'defaultCube'],
      description:
        "Interactive selector overriding `systemAvatar` (switch `defaultMessages (preset)` to `multiAgentSystemLog` to preview).",
      table: {
        category: 'Role Avatars & Window',
        defaultValue: { summary: "'shieldGuardrail'" },
        type: { summary: "'shieldGuardrail' | 'mitoLayersIcon' | 'sysBadge' | 'defaultCube'" },
      },
    },
    preFlightTitle: {
      control: 'text',
      description: "Heading rendered inside `SportelloWindow`'s default pre-flight empty state before any messages are sent.",
      table: {
        category: 'Role Avatars & Window',
        defaultValue: { summary: "'Ready to Synthesize'" },
        type: { summary: 'ReactNode' },
      },
    },
    preFlightDescription: {
      control: 'text',
      description: "Helper description rendered beneath `preFlightTitle` in `SportelloWindow`'s default pre-flight empty state.",
      table: {
        category: 'Role Avatars & Window',
        defaultValue: {
          summary:
            "'Ask a question, attach documents, or link live web sources to ground responses in context.'",
        },
        type: { summary: 'ReactNode' },
      },
    },
    starterPrompts: {
      control: false,
      description: 'Clickable starter prompt cards displayed beneath `preFlightDescription` when the conversation window is empty.',
      table: { category: 'Role Avatars & Window', type: { summary: 'SportelloPromptOption[]' } },
    },
    enabledStarterPrompts: {
      name: 'starterPrompts (toggle)',
      control: 'inline-check',
      options: ['audit', 'ragSummary', 'htmlDashboard', 'sqlOptimize'],
      description: 'Virtual multi-select populating `starterPrompts`.',
      table: { category: 'Role Avatars & Window', type: { summary: 'string[]' } },
    },
    thinkingIndicator: {
      control: 'text',
      description: 'Custom copy or ReactNode overriding the default `"Synthesizing multimodal context..."` thinking pill.',
      table: {
        category: 'Role Avatars & Window',
        defaultValue: { summary: "'Synthesizing multimodal context...'" },
        type: { summary: 'ReactNode' },
      },
    },
    agentActivity: {
      control: false,
      description: 'Live multi-step agent tool or vector retrieval telemetry displayed while `isAiTyping` is active.',
      table: {
        category: 'Role Avatars & Window',
        defaultValue: { summary: 'null' },
        type: { summary: 'SportelloAgentActivity | null' },
      },
    },
    activeAgentActivityPreset: {
      name: 'agentActivity (preset)',
      control: 'select',
      options: ['none', 's3VectorRag', 'iamTerraformScan', 'sqlSandbox'],
      description: 'Virtual selector mapping to `agentActivity` (enable **`isAiTyping (preview)`** or send a message to view live).',
      table: {
        category: 'Role Avatars & Window',
        defaultValue: { summary: "'s3VectorRag'" },
        type: { summary: "'none' | 's3VectorRag' | 'iamTerraformScan' | 'sqlSandbox'" },
      },
    },
    renderMarkdown: {
      control: false,
      description: 'Custom Markdown renderer callback allowing consumers to plug in `react-markdown` or MDX.',
      table: {
        category: 'Role Avatars & Window',
        type: { summary: '(content: string, message: SportelloMessageData) => ReactNode' },
      },
    },
    initialPageSize: {
      control: { type: 'range', min: 2, max: 50, step: 1 },
      description: 'Number of messages rendered initially before showing the `"Load Previous Messages"` pagination button.',
      table: {
        category: 'Role Avatars & Window',
        defaultValue: { summary: '25' },
        type: { summary: 'number' },
      },
    },

    // 6. TERMINAL CONSOLE, SLOT OVERRIDE & HIDDEN CONTEXT INJECTION
    showConsole: {
      control: 'boolean',
      description: 'Shows or hides the console region in turnkey mode.',
      table: { category: 'Terminal Console & Context', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    terminalNode: {
      control: false,
      description:
        'Custom `ReactNode` overriding the default `TerminalConsole` in turnkey mode while retaining full access to `useSportelloContext()`.',
      table: { category: 'Terminal Console & Context', type: { summary: 'ReactNode' } },
    },
    placeholder: {
      control: 'text',
      description: 'Input placeholder text displayed inside `TerminalConsole`.',
      table: {
        category: 'Terminal Console & Context',
        defaultValue: { summary: "'Ask AISportello a question or attach context...'" },
        type: { summary: 'string' },
      },
    },
    readOnly: {
      control: 'boolean',
      description: 'Locks the console into read-only mode (e.g., archived sessions or exhausted compute credits).',
      table: { category: 'Terminal Console & Context', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    promptOptions: {
      control: false,
      description: 'Prompt template options rendered inside a `PromptToolDropdown` (`mode="prompt"`).',
      table: { category: 'Terminal Console & Context', type: { summary: 'SportelloPromptOption[]' } },
    },
    enabledPromptOptions: {
      name: 'promptOptions (toggle)',
      control: 'inline-check',
      options: ['audit', 'ragSummary', 'htmlDashboard', 'sqlOptimize'],
      description: 'Interactive multi-select mapping to `promptOptions` in `TerminalConsole`.',
      table: { category: 'Terminal Console & Context', type: { summary: 'string[]' } },
    },
    toolOptions: {
      control: false,
      description: 'Agent tool/mode selector options rendered inside a `PromptToolDropdown` in `TerminalConsole`.',
      table: { category: 'Terminal Console & Context', type: { summary: 'SportelloPromptOption[]' } },
    },
    enabledToolOptions: {
      name: 'toolOptions (toggle)',
      control: 'inline-check',
      options: ['vectorRag', 'codeSynth', 'webCrawler', 'secScanner'],
      description: 'Interactive multi-select mapping to `toolOptions` in `TerminalConsole`.',
      table: { category: 'Terminal Console & Context', type: { summary: 'string[]' } },
    },
    consoleActions: {
      control: false,
      description: 'Custom `TerminalActionButton` nodes appended to the `TerminalConsole` dock toolbar.',
      table: { category: 'Terminal Console & Context', type: { summary: 'ReactNode' } },
    },
    systemContextTag: {
      control: 'text',
      description: 'XML tag name wrapping attached file references and hyperlinks in `payload.enrichedPrompt`.',
      table: {
        category: 'Terminal Console & Context',
        defaultValue: { summary: "'vanguard_system_context'" },
        type: { summary: 'string' },
      },
    },
    onUploadFiles: {
      control: false,
      description: 'Async hook for uploading selected files (e.g., S3 `uploadData`) and returning remote URIs or extracted text.',
      table: {
        category: 'Terminal Console & Context',
        type: { summary: '(files: File[]) => Promise<Array<{ uri: string; extractedText?: string }>>' },
      },
    },
    hyperlinks: {
      control: false,
      description: 'Controlled array of active web hyperlinks injected into the hidden system context.',
      table: { category: 'Terminal Console & Context', type: { summary: 'string[]' } },
    },
    defaultHyperlinks: {
      control: false,
      description: 'Initial web hyperlinks when operating in uncontrolled mode.',
      table: { category: 'Terminal Console & Context', defaultValue: { summary: '[]' }, type: { summary: 'string[]' } },
    },
    enabledDefaultLinks: {
      name: 'defaultHyperlinks (toggle)',
      control: 'inline-check',
      options: ['awsDocs', 'vercelDocs', 'nistZeroTrust'],
      description: 'Virtual multi-select seeding `defaultHyperlinks` in the `LinkAttachButton` popover.',
      table: { category: 'Terminal Console & Context', type: { summary: 'string[]' } },
    },
    onHyperlinksChange: {
      control: false,
      description: 'Callback fired whenever the attached session hyperlinks list is updated.',
      table: { category: 'Terminal Console & Context', type: { summary: '(hyperlinks: string[]) => void' } },
    },
    maxFileSizeMB: {
      control: { type: 'range', min: 1, max: 100, step: 1 },
      description: 'Maximum file size in megabytes permitted per attachment.',
      table: { category: 'Terminal Console & Context', defaultValue: { summary: '25' }, type: { summary: 'number' } },
    },
    maxUrlCount: {
      control: { type: 'range', min: 1, max: 50, step: 1 },
      description: 'Maximum number of web hyperlinks permitted in the session context.',
      table: { category: 'Terminal Console & Context', defaultValue: { summary: '20' }, type: { summary: 'number' } },
    },

    // 7. ARTIFACTS, RLHF FEEDBACK & HITL PROTOCOL CALLBACKS
    systemAuthTag: {
      control: 'text',
      description:
        'XML tag name used to detect, parse, and strip Human-in-the-Loop (HITL) tool authorization prompts in assistant messages and transcript exports.',
      table: {
        category: 'Artifacts, Feedback & HITL',
        defaultValue: { summary: "'vanguard_auth_request'" },
        type: { summary: 'string' },
      },
    },
    enableCopy: {
      control: 'boolean',
      description: 'Enables the 1-click Copy button on assistant messages.',
      table: { category: 'Artifacts, Feedback & HITL', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    enableFeedback: {
      control: 'boolean',
      description: 'Enables thumbs-up / thumbs-down RLHF feedback buttons on assistant messages.',
      table: { category: 'Artifacts, Feedback & HITL', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    onArtifactSave: {
      control: false,
      description: 'Callback fired when the user clicks Save on any citation chip, code block, or `FullScreenModal` artifact.',
      table: {
        category: 'Artifacts, Feedback & HITL',
        type: { summary: '(artifact: SportelloArtifact, message?: SportelloMessageData) => void | Promise<void>' },
      },
    },
    onArtifactOpen: {
      control: false,
      description: 'Callback fired whenever an artifact is opened in `SportelloFullScreenModal`.',
      table: { category: 'Artifacts, Feedback & HITL', type: { summary: '(artifact: SportelloArtifact) => void' } },
    },
    onTranscriptExport: {
      control: false,
      description: 'Callback fired when the session transcript is exported.',
      table: {
        category: 'Artifacts, Feedback & HITL',
        type: { summary: "(format: 'markdown' | 'json', serialized: string, messages: SportelloMessageData[]) => void" },
      },
    },
    onMessageCopy: {
      control: false,
      description: 'Callback fired when an assistant message is copied.',
      table: { category: 'Artifacts, Feedback & HITL', type: { summary: '(content: string, message: SportelloMessageData) => void' } },
    },
    onMessageFeedback: {
      control: false,
      description: 'Callback fired when RLHF thumbs-up / thumbs-down feedback is submitted.',
      table: {
        category: 'Artifacts, Feedback & HITL',
        type: { summary: "(messageId: string, feedback: 'positive' | 'negative', message: SportelloMessageData) => void" },
      },
    },
    onToolApproval: {
      control: false,
      description:
        'Human-in-the-loop callback fired when an operator approves or denies a tool prompt matching `systemAuthTag` (defaults to `<vanguard_auth_request>`).',
      table: {
        category: 'Artifacts, Feedback & HITL',
        type: { summary: '(toolName: string, approved: boolean, message: SportelloMessageData) => void' },
      },
    },

    // 8. THEMING, ROLE BUBBLE PALETTES & 3D EXTRUSION
    darkMode: {
      control: 'boolean',
      description: 'Forces dark mode rendering independent of global UI context.',
      table: { category: 'Theming & Role Palettes', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    isDarkMode: {
      control: 'boolean',
      description: 'Backwards-compatible alias for `darkMode` from `RAGChat`.',
      table: { category: 'Theming & Role Palettes', type: { summary: 'boolean' } },
    },
    darkModeColors: {
      control: false,
      description: 'Dynamic light/dark brand accent color mapping overriding global UI context tokens.',
      table: { category: 'Theming & Role Palettes', type: { summary: '{ light: string; dark: string }' } },
    },
    brandLightColor: {
      name: 'darkModeColors.light',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.light`.',
      table: { category: 'Theming & Role Palettes', type: { summary: 'string' } },
    },
    brandDarkColor: {
      name: 'darkModeColors.dark',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.dark`.',
      table: { category: 'Theming & Role Palettes', type: { summary: 'string' } },
    },
    primaryColor: {
      control: 'color',
      description: 'Primary brand accent color override (user bubbles, active badges, send button) in light mode.',
      table: { category: 'Theming & Role Palettes', type: { summary: 'string' } },
    },
    darkPrimaryColor: {
      control: 'color',
      description: 'Primary brand accent color override specifically for dark mode contexts.',
      table: { category: 'Theming & Role Palettes', type: { summary: 'string' } },
    },
    backgroundColor: {
      control: 'color',
      description: 'Explicit container background color override for light mode contexts.',
      table: { category: 'Theming & Role Palettes', type: { summary: 'string' } },
    },
    darkBackgroundColor: {
      control: 'color',
      description: 'Explicit container background color override specifically for dark mode contexts.',
      table: { category: 'Theming & Role Palettes', type: { summary: 'string' } },
    },
    textColor: {
      control: 'color',
      description: 'Explicit primary foreground text color override for light mode contexts.',
      table: { category: 'Theming & Role Palettes', type: { summary: 'string' } },
    },
    darkTextColor: {
      control: 'color',
      description: 'Explicit primary foreground text color override specifically for dark mode contexts.',
      table: { category: 'Theming & Role Palettes', type: { summary: 'string' } },
    },
    theme: {
      control: false,
      description: 'Granular dual-mode (`light` / `dark`) role bubble and surface overrides. Use the **`theme.*`** pickers below to test.',
      table: { category: 'Theming & Role Palettes', type: { summary: 'SportelloThemeOverrides' } },
    },
    userBubbleBg: {
      name: 'theme.userBubble.backgroundColor',
      control: 'color',
      description: 'Virtual color override for USER message bubble surface.',
      table: { category: 'Theming & Role Palettes', type: { summary: 'string' } },
    },
    userBubbleText: {
      name: 'theme.userBubble.textColor',
      control: 'color',
      description: 'Virtual color override for USER message bubble text.',
      table: { category: 'Theming & Role Palettes', type: { summary: 'string' } },
    },
    aiBubbleBg: {
      name: 'theme.aiBubble.backgroundColor',
      control: 'color',
      description: 'Virtual color override for ASSISTANT/SYSTEM message bubble surface.',
      table: { category: 'Theming & Role Palettes', type: { summary: 'string' } },
    },
    aiBubbleText: {
      name: 'theme.aiBubble.textColor',
      control: 'color',
      description: 'Virtual color override for ASSISTANT/SYSTEM message bubble text.',
      table: { category: 'Theming & Role Palettes', type: { summary: 'string' } },
    },
    elevation: {
      control: { type: 'range', min: 2, max: 24, step: 1 },
      description: 'Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic shadow spread and offset.',
      table: { category: '3D Extrusion (Neu/Skeuo)', defaultValue: { summary: '10' }, type: { summary: 'number' } },
    },
    neuIntensity: {
      control: { type: 'range', min: 0.1, max: 2, step: 0.1 },
      description: 'Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity.',
      table: { category: '3D Extrusion (Neu/Skeuo)', defaultValue: { summary: '1' }, type: { summary: 'number' } },
    },
    lightSource: {
      control: 'select',
      options: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
      description: 'Global lighting angle dictating X/Y shadow trajectories for Neumorphic and Skeuomorphic surfaces.',
      table: {
        category: '3D Extrusion (Neu/Skeuo)',
        defaultValue: { summary: "'top-left'" },
        type: { summary: "'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'" },
      },
    },

    // 9. UNIVERSAL ATTRIBUTES
    asChild: {
      control: 'boolean',
      description: 'Delegates root wrapper element rendering to its immediate child via Radix Slot.',
      table: { category: 'Universal Attributes', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    children: {
      control: false,
      description: 'Composite child elements (`SportelloHeader`, `SportelloWindow`, `TerminalConsole`) when using `<AISportello.Root>`.',
      table: { category: 'Universal Attributes', type: { summary: 'ReactNode' } },
    },
    id: {
      control: 'text',
      description: 'Standard HTML `id` attribute applied to the root wrapper element.',
      table: { category: 'Universal Attributes', type: { summary: 'string' } },
    },
    className: {
      control: 'text',
      description: 'Standard CSS class name appended directly to the root wrapper element.',
      table: { category: 'Universal Attributes', type: { summary: 'string' } },
    },
    style: {
      control: false,
      description: 'Inline React `CSSProperties` applied to the root wrapper element.',
      table: { category: 'Universal Attributes', type: { summary: 'React.CSSProperties' } },
    },
  },
  args: {
    design: 'material',
    bubbleStyle: 'vanguard',
    trueGlass: false,
    darkMode: false,
    height: 680,
    provider: 'aws-bedrock',
    modelId: 'us.amazon.nova-pro-v1:0',
    stream: true,
    showHeader: true,
    title: 'Prometheus',
    statusBadge: 'ACTIVE RAG',
    logoPosition: 'left',
    logoWidth: 36,
    logoHeight: 36,
    assistantAvatarPreset: 'neuralSpark',
    userAvatarPreset: 'operatorCli',
    systemAvatarPreset: 'shieldGuardrail',
    preFlightTitle: 'Ready to Synthesize',
    preFlightDescription:
      'Ask a question, attach documents, or link live web sources to ground responses in context.',
    thinkingIndicator: 'Synthesizing multimodal context...',
    initialPageSize: 25,
    showConsole: true,
    placeholder: 'Ask AISportello a question, drop files, or attach context URLs...',
    readOnly: false,
    systemContextTag: 'vanguard_system_context',
    systemAuthTag: 'vanguard_auth_request',
    maxFileSizeMB: 25,
    maxUrlCount: 20,
    enableCopy: true,
    enableFeedback: true,
    elevation: 10,
    neuIntensity: 1,
    lightSource: 'top-left',
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    monoFontFamily: '"Google Sans Code", ui-monospace, SFMono-Regular, Menlo, monospace',
    asChild: false,
    conversationPreset: 'executiveRag',
    forceThinkingPreview: false,
    activeAgentActivityPreset: 's3VectorRag',
    enabledPromptOptions: ['audit', 'ragSummary', 'htmlDashboard'],
    enabledToolOptions: ['vectorRag', 'codeSynth', 'webCrawler'],
    enabledStarterPrompts: ['audit', 'htmlDashboard', 'ragSummary'],
    enabledDefaultLinks: ['awsDocs'],
  },
};

export default meta;
type Story = StoryObj<AISportelloStoryProps>;

// ---------------------------------------------------------------------------
// 1. INTERACTIVE PLAYGROUND (CLEAN 2-PARTY USER ↔ ASSISTANT + CUSTOM AVATARS)
// ---------------------------------------------------------------------------
export const Playground: Story = {
  render: ({
    conversationPreset = 'executiveRag',
    assistantAvatarPreset = 'neuralSpark',
    userAvatarPreset = 'operatorCli',
    systemAvatarPreset = 'shieldGuardrail',
    forceThinkingPreview = false,
    activeAgentActivityPreset = 's3VectorRag',
    enabledPromptOptions = ['audit', 'ragSummary', 'htmlDashboard'],
    enabledToolOptions = ['vectorRag', 'codeSynth', 'webCrawler'],
    enabledStarterPrompts = ['audit', 'htmlDashboard', 'ragSummary'],
    enabledDefaultLinks = ['awsDocs'],
    brandLightColor,
    brandDarkColor,
    userBubbleBg,
    userBubbleText,
    aiBubbleBg,
    aiBubbleText,
    ...args
  }) => {
    const sportelloRef = useRef<AISportelloHandle>(null);
    const [runKey, setRunKey] = useState(0);
    const [telemetry, setTelemetry] = useState(
      'Swap `assistantAvatar (preset)` & `userAvatar (preset)` in Controls, or click any citation chip to launch the full-page modal.'
    );

    const isDark = Boolean(args.darkMode ?? args.isDarkMode);
    const resolvedPrompts = enabledPromptOptions.map((k) => PROMPT_OPTIONS_CATALOG[k]).filter(Boolean);
    const resolvedTools = enabledToolOptions.map((k) => TOOL_OPTIONS_CATALOG[k]).filter(Boolean);
    const resolvedStarters = enabledStarterPrompts.map((k) => PROMPT_OPTIONS_CATALOG[k]).filter(Boolean);
    const resolvedLinks = enabledDefaultLinks.map((k) => DEFAULT_LINK_CATALOG[k]).filter(Boolean);

    const activeAuthTag = args.systemAuthTag || 'vanguard_auth_request';
    const resolvedDefaultMessages =
      conversationPreset === 'hitlApproval'
        ? HITL_SEED_MESSAGES.map((m) => ({
            ...m,
            content: m.content.replace(/vanguard_auth_request/g, activeAuthTag),
          }))
        : CONVERSATION_PRESETS[conversationPreset];

    const hasCustomRoleTheme = Boolean(userBubbleBg || userBubbleText || aiBubbleBg || aiBubbleText);
    const resolvedTheme: SportelloThemeOverrides | undefined = hasCustomRoleTheme
      ? {
          light: {
            userBubble: { backgroundColor: userBubbleBg, textColor: userBubbleText },
            aiBubble: { backgroundColor: aiBubbleBg, textColor: aiBubbleText },
          },
          dark: {
            userBubble: { backgroundColor: userBubbleBg, textColor: userBubbleText },
            aiBubble: { backgroundColor: aiBubbleBg, textColor: aiBubbleText },
          },
        }
      : undefined;

    const handleSimulatedSend = async (payload: SportelloSendPayload) => {
      const ctxSummary = payload.hiddenSystemContext
        ? `hiddenContext=<${args.systemContextTag}>(${payload.attachments.length} files, ${payload.hyperlinks.length} links)`
        : 'hiddenContext=none';
      setTelemetry(
        `onSendMessage → provider=${payload.provider} • tool=${payload.activeToolId || 'default'} • ${ctxSummary}`
      );

      if (!args.stream) {
        await new Promise((r) => setTimeout(r, 700));
        return {
          content: `Processed via **${payload.provider.toUpperCase()}** (\`${payload.modelId || 'default'}\`) in non-streaming mode.\n\n- **Active Tool:** \`${payload.activeToolId || 'auto'}\`\n- **Context Links:** ${payload.hyperlinks.length}`,
          contextSources: [LIVE_HTML_ARTIFACT, CSV_BENCHMARK_ARTIFACT],
          tokenUsage: { inputTokens: 312, outputTokens: 148, totalTokens: 460 },
        };
      }

      const streamMarkdown = `Streaming live from **${payload.provider.toUpperCase()}** (\`${payload.modelId || 'default'}\`):\n\n- **Active Tool:** \`${payload.activeToolId || 'auto-router'}\`\n- **Ingested Context:** **${payload.attachments.length}** file(s) and **${payload.hyperlinks.length}** hyperlink(s) wrapped inside \`<${args.systemContextTag}>\`.\n\n\`\`\`html\n<div style="padding:24px;font-family:sans-serif;background:#0f172a;color:#38bdf8;border-radius:12px;">\n  <h3>Generated Live Artifact</h3>\n  <p>Click "Live Preview" above to inspect inside SportelloWebViewer.</p>\n</div>\n\`\`\``;
      return createSimulatedTokenStream(streamMarkdown, payload.signal, 32);
    };

    return (
      <div
        style={{
          padding: '24px',
          borderRadius: '20px',
          backgroundColor: isDark ? '#090d16' : '#f1f5f9',
        }}
      >
        <SportelloTelemetryBar
          darkMode={isDark}
          storySlug="playground"
          status={telemetry}
          actions={
            <>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#0f172a"
                textColor="#ffffff"
                darkBackgroundColor="#38bdf8"
                darkTextColor="#090d16"
                onClick={() => sportelloRef.current?.openViewer(LIVE_HTML_ARTIFACT)}
              >
                Open Web Viewer
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#334155"
                textColor="#ffffff"
                darkBackgroundColor="#475569"
                darkTextColor="#f8fafc"
                onClick={() => {
                  sportelloRef.current?.clearMessages();
                  setTelemetry(
                    'Messages cleared via clearMessages() — inspecting preFlightTitle, preFlightDescription & starterPrompts.'
                  );
                }}
              >
                Clear to Pre-Flight
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#800020"
                textColor="#ffffff"
                darkBackgroundColor="#800020"
                darkTextColor="#ffffff"
                onClick={() => {
                  setRunKey((k) => k + 1);
                  setTelemetry('Session reset to seed preset.');
                }}
              >
                Reset Session
              </Button>
            </>
          }
        />

        <AISportello
          ref={sportelloRef}
          key={`${runKey}-${conversationPreset}-${activeAuthTag}-${enabledDefaultLinks.join(',')}`}
          {...args}
          defaultMessages={resolvedDefaultMessages}
          defaultHyperlinks={resolvedLinks}
          assistantAvatar={<BlobLogo width="33px" height="33px" color={isDark ? '#38bdf8' : '#800020'} />}
          userAvatar={<img src={devLogo} width="69px" height="69px"/>}
          systemAvatar={SYSTEM_AVATAR_PRESETS[systemAvatarPreset]}
          isAiTyping={forceThinkingPreview ? true : undefined}
          agentActivity={AGENT_ACTIVITY_PRESETS[activeAgentActivityPreset]}
          placeholder="Ask Prometheus a question, drop files, or attach context URLs..."
          promptOptions={resolvedPrompts}
          toolOptions={resolvedTools}
          starterPrompts={resolvedStarters}
          darkBackgroundColor={args.darkBackgroundColor || '#14171f'}
          darkModeColors={
            brandLightColor || brandDarkColor
              ? { light: brandLightColor || '#800020', dark: brandDarkColor || '#38bdf8' }
              : undefined
          }
          theme={resolvedTheme}
          headerActions={
            <CustomSessionJsonExportButton
              onExported={() => setTelemetry('Exported JSON transcript via useSportelloContext().')}
            />
          }
          logo={<BlobLogo width="100%" height="100%" color={isDark ? '#38bdf8' : '#800020'} />}
          onSendMessage={handleSimulatedSend}
          onStopGeneration={() => setTelemetry('onStopGeneration() → AbortSignal triggered; stream halted.')}
          onArtifactOpen={(art) => setTelemetry(`onArtifactOpen("${art.label || art.id}") [${art.type}]`)}
          onArtifactSave={(art) => setTelemetry(`onArtifactSave("${art.label || art.id}") → Saved downstream`)}
          onMessageFeedback={(id, fb) => setTelemetry(`onMessageFeedback("${id}", "${fb}") recorded`)}
          onToolApproval={(tool, ok) =>
            setTelemetry(
              `onToolApproval("${tool}", approved=${ok}) parsed via <${activeAuthTag}>`
            )
          }
          onTranscriptExport={(fmt) => setTelemetry(`onTranscriptExport("${fmt}") downloaded`)}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Interactive 2-party (`USER` ↔ `ASSISTANT`) workbench showcasing custom `assistantAvatar` and `userAvatar` overrides, configurable `systemContextTag` / `systemAuthTag` protocol tags, portaled full-page `SportelloFullScreenModal` previews, and a 1-click **Open Standalone Tab ↗** launcher.',
      },
      source: {
        code: `import React, { useRef } from 'react';
import { AISportello, Icon, type AISportelloHandle } from '@emeraldemperaur/mito-ui';

export const ExecutiveAIConsole = () => {
  const sportelloRef = useRef<AISportelloHandle>(null);

  return (
    <AISportello
      ref={sportelloRef}
      design="material"
      bubbleStyle="vanguard"
      provider="aws-bedrock"
      endpoint="/api/bedrock/converse"
      modelId="us.amazon.nova-pro-v1:0"
      systemContextTag="vanguard_system_context"
      systemAuthTag="vanguard_auth_request"
      title="Prometheus"
      statusBadge="ACTIVE RAG"
      logo={<Icon name="rocket" width="36" height="36" color="#800020" />}
      assistantAvatar={<Icon name="rocket" width="18" height="18" color="#38bdf8" />}
      userAvatar={<Icon name="dashboard" width="17" height="17" color="#ffffff" />}
      enableCopy
      enableFeedback
      placeholder="Ask Prometheus a question, drop files, or attach context URLs..."
    />
  );
};`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 2. DESIGN VARIANT: MATERIAL + STANDARD BUBBLES
// ---------------------------------------------------------------------------
export const MaterialStandardVariant: Story = {
  render: () => {
    const [status, setStatus] = useState('Material surface (`design="material"`) + `bubbleStyle="standard"`.');
    return (
      <div style={{ padding: '24px', backgroundColor: '#f8fafc', borderRadius: '18px' }}>
        <SportelloTelemetryBar status={status} storySlug="material-standard-variant" />
        <AISportello
          design="material"
          bubbleStyle="standard"
          primaryColor="#2563eb"
          backgroundColor="#ffffff"
          title="Mito Cloud Assistant"
          subtitle="Production Agent • Standard Deployment Provisioner"
          placeholder="Ask Mito Cloud Assistant a question or attach context URLs..."
          statusBadge="ONLINE"
          height={600}
          fontFamily="Inter, system-ui, sans-serif"
          logo={<BlobLogo width="28" height="28" color="#2563eb" />}
          assistantAvatar={<BlobLogo width="18" height="18" color="#2563eb" />}
          userAvatar={<AvatarBadge bg="#2563eb">EE</AvatarBadge>}
          defaultMessages={EXECUTIVE_SEED_MESSAGES}
          promptOptions={[PROMPT_OPTIONS_CATALOG.ragSummary, PROMPT_OPTIONS_CATALOG.htmlDashboard]}
          enableCopy
          enableFeedback
          onSendMessage={async (p) =>
            createSimulatedTokenStream(
              `Material response synthesized for: **"${p.prompt}"**.`,
              p.signal
            )
          }
          onArtifactOpen={(a) => setStatus(`Inspecting artifact: ${a.label}`)}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story: 'Clean elevated `design="material"` container paired with `bubbleStyle="standard"` and custom `assistantAvatar` / `userAvatar` icons.',
      },
      source: {
        code: `import React from 'react';
import { AISportello, Icon } from '@emeraldemperaur/mito-ui';

export const MaterialSportello = () => (
  <AISportello
    design="material"
    bubbleStyle="standard"
    primaryColor="#2563eb"
    backgroundColor="#ffffff"
    title="Mito Cloud Assistant"
    statusBadge="ONLINE"
    logo={<Icon name="dashboard" width="28" height="28" color="#2563eb" />}
    assistantAvatar={<Icon name="dashboard" width="18" height="18" color="#2563eb" />}
    placeholder="Ask Mito Cloud Assistant a question or attach context URLs..."
    userAvatar={<span style={{ fontWeight: 700, fontSize: 11 }}>LA</span>}
    enableCopy
    enableFeedback
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 3. DESIGN VARIANT: OUTLINE + COMIC CALLOUT BUBBLES
// ---------------------------------------------------------------------------
export const OutlineComicVariant: Story = {
  render: () => {
    const [status, setStatus] = useState('Zero-shadow `design="outline"` + `bubbleStyle="comic"` circular avatars.');
    return (
      <div style={{ padding: '24px', backgroundColor: '#ffffff', borderRadius: '18px' }}>
        <SportelloTelemetryBar status={status} storySlug="outline-comic-variant" />
        <AISportello
          design="outline"
          bubbleStyle="comic"
          primaryColor="#0f172a"
          backgroundColor="#ffffff"
          title="Architecture Reviewer"
          subtitle="Prometheus • Edge Computing Server"
          height={580}
          fontFamily="Inter, system-ui, sans-serif"
          logo={<img src={claudeLogo} width="28" height="28" />}
          assistantAvatar={<img src={claudeLogo} width="18" height="18" />}
          placeholder="Ask Architecture Reviewer a question or attach context URLs..."
          userAvatar={<OperatorTerminalSvg color="#ffffff" />}
          defaultMessages={EXECUTIVE_SEED_MESSAGES}
          onSendMessage={async (p) => {
            setStatus(`Submitted prompt: "${p.prompt}"`);
            return createSimulatedTokenStream(
              `Reviewed **"${p.prompt}"** inside crisp \`outline\` + \`comic\` callout geometry.`,
              p.signal
            );
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story: 'Crisp `1.5px` bordered `design="outline"` chassis paired with `bubbleStyle="comic"` circular avatars and speech-callout pointers.',
      },
      source: {
        code: `import React from 'react';
import { AISportello, Icon } from '@emeraldemperaur/mito-ui';

export const OutlineComicSportello = () => (
  <AISportello
    design="outline"
    bubbleStyle="comic"
    primaryColor="#0f172a"
    backgroundColor="#ffffff"
    title="Architecture Reviewer"
    logo=logo={<img src={claudeLogo} width="28" height="28" />}
    assistantAvatar=logo={<img src={claudeLogo} width="18" height="18" />}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 4. DESIGN VARIANT: NEUMORPHIC + VANGUARD ORBITAL CREST BUBBLES
// ---------------------------------------------------------------------------
export const NeumorphicVanguardVariant: Story = {
  render: () => {
    const [status, setStatus] = useState(
      'Extruded `design="neumorphic"` (`#f8fafc`) with carved inset window & custom `vanguard` socket avatars.'
    );
    return (
      <div style={{ padding: '32px', backgroundColor: '#f8fafc', borderRadius: '22px' }}>
        <SportelloTelemetryBar status={status} storySlug="neumorphic-vanguard-variant" />
        <AISportello
          design="neumorphic"
          bubbleStyle="vanguard"
          backgroundColor="#f8fafc"
          primaryColor="#0f172a"
          elevation={10}
          neuIntensity={1}
          lightSource="top-left"
          title="Vanguard Tactile Console"
          subtitle="Porcelain Neumorphic Extrusion • Fused Crest Bubbles"
          statusBadge="3D CALIBRATED"
          height={640}
          fontFamily="Inter, system-ui, sans-serif"
          logo={<BlobLogo width="28" height="28" color="#2563eb" />}
          assistantAvatar={<BlobLogo width="18" height="18" color="#2563eb" />}
          userAvatar={<OperatorTerminalSvg color="#ffffff" />}
          defaultMessages={EXECUTIVE_SEED_MESSAGES}
          promptOptions={[PROMPT_OPTIONS_CATALOG.audit, PROMPT_OPTIONS_CATALOG.sqlOptimize]}
          toolOptions={[TOOL_OPTIONS_CATALOG.vectorRag, TOOL_OPTIONS_CATALOG.codeSynth]}
          onSendMessage={async (p) => {
            setStatus(`Neumorphic dispatch: "${p.prompt}"`);
            return createSimulatedTokenStream(
              `Synthesized on calibrated **porcelain neumorphic** surface with **Vanguard** fused orbital crest bubbles.`,
              p.signal
            );
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Showcases `design="neumorphic"` calibrated to `#f8fafc` porcelain with an inset-carved `SportelloWindow`, custom `assistantAvatar` / `userAvatar` sockets, and `bubbleStyle="vanguard"`.',
      },
      source: {
        code: `import React from 'react';
import { AISportello, Icon } from '@emeraldemperaur/mito-ui';

export const NeumorphicSportello = () => (
  <div style={{ padding: '32px', backgroundColor: '#f8fafc' }}>
    <AISportello
      design="neumorphic"
      bubbleStyle="vanguard"
      backgroundColor="#f8fafc"
      primaryColor="#0f172a"
      elevation={10}
      title="Vanguard Tactile Console"
      logo={<Icon name="rocket" width="28" height="28" color="#2563eb" />}
      assistantAvatar={<Icon name="rocket" width="18" height="18" color="#2563eb" />}
    />
  </div>
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 5. DESIGN VARIANT: SKEUOMORPHIC + APOTHEOSIS TRUEGLASS (DARK SHOWCASE)
// ---------------------------------------------------------------------------
export const SkeuomorphicTrueGlassShowcase: Story = {
  render: () => {
    const sportelloRef = useRef<AISportelloHandle>(null);
    const [status, setStatus] = useState(
      'Apotheosis `trueGlass` + `design="skeuomorphic"` + custom `assistantAvatar` & `userAvatar`!'
    );

    return (
      <div
        style={{
          padding: '32px',
          borderRadius: '24px',
          background:
            'radial-gradient(circle at 16% 24%, rgba(128, 0, 32, 0.55) 0%, transparent 45%), radial-gradient(circle at 84% 78%, rgba(56, 189, 248, 0.35) 0%, transparent 48%), linear-gradient(135deg, #070a12 0%, #111827 52%, #1e1b4b 100%)',
        }}
      >
        <SportelloTelemetryBar
          darkMode
          storySlug="skeuomorphic-true-glass-showcase"
          status={status}
          actions={
            <Button
              variant="material"
              darkMode
              backgroundColor="#38bdf8"
              darkBackgroundColor="#38bdf8"
              textColor="#090d16"
              darkTextColor="#090d16"
              onClick={() => sportelloRef.current?.openViewer(LIVE_HTML_ARTIFACT)}
            >
              Launch Live HTML Modal
            </Button>
          }
        />

        <AISportello
          ref={sportelloRef}
          design="skeuomorphic"
          trueGlass
          darkMode
          darkBackgroundColor="#12151e"
          darkPrimaryColor="#800020"
          bubbleStyle="vanguard"
          provider="aws-bedrock"
          endpoint="/api/bedrock/converse"
          modelId="us.amazon.nova-pro-v1:0"
          title="Prometheus"
          statusBadge="ACTIVE RAG"
          height={640}
          fontFamily="Inter, system-ui, sans-serif"
          logo={<ProviderBadgeIcon bg="linear-gradient(135deg, #800020, #be123c)" label="PR" />}
          assistantAvatar={<ProviderBadgeIcon bg="linear-gradient(135deg, #800020, #be123c)" label="PR" />}
          userAvatar={USER_AVATAR_PRESETS.operatorCli}
          logoWidth={36}
          logoHeight={36}
          logoPosition="left"
          enableCopy
          enableFeedback
          defaultMessages={EXECUTIVE_SEED_MESSAGES}
          promptOptions={[PROMPT_OPTIONS_CATALOG.audit, PROMPT_OPTIONS_CATALOG.htmlDashboard]}
          onSendMessage={async (p) =>
            createSimulatedTokenStream(
              `Executed via **AWS Bedrock Converse** (\`us.amazon.nova-pro-v1:0\`) over **TrueGlass** optics.`,
              p.signal
            )
          }
          onArtifactSave={async (artifact) => {
            setStatus(`Saved "${artifact.label}" downstream to S3 Workspace Vault.`);
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Turnkey executive RAG setup pairing `design="skeuomorphic"`, `trueGlass`, `darkMode`, `bubbleStyle="vanguard"`, and custom `assistantAvatar` / `userAvatar` badges.',
      },
      source: {
        code: `import React, { useRef } from 'react';
import { AISportello, Icon, type AISportelloHandle } from '@emeraldemperaur/mito-ui';

export const TrueGlassExecutiveConsole = () => {
  const sportelloRef = useRef<AISportelloHandle>(null);

  return (
    <AISportello
      ref={sportelloRef}
      design="skeuomorphic"
      trueGlass
      darkMode
      darkBackgroundColor="#12151e"
      darkPrimaryColor="#800020"
      bubbleStyle="vanguard"
      provider="aws-bedrock"
      endpoint="/api/bedrock/converse"
      modelId="us.amazon.nova-pro-v1:0"
      title="Prometheus"
      statusBadge="ACTIVE RAG"
      logo={<Icon name="rocket" width="28" height="28" color="#ffffff" />}
      assistantAvatar={<Icon name="rocket" width="18" height="18" color="#38bdf8" />}
      enableCopy
      enableFeedback
    />
  );
};`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 6. DEDICATED MULTI-AGENT & SYSTEM ROLE AVATARS SHOWCASE (ONLY STORY WITH >2 ROLES)
// Isolates `role: 'SYSTEM'` (`systemAvatar`), `agentRole` hierarchy badges,
// and per-message `<SportelloMessage avatar={...} />` overrides in one clear story.
// ---------------------------------------------------------------------------
export const CustomRoleAvatarsShowcase: Story = {
  name: 'Multi-Agent & System Avatars',
  render: () => {
    const [status, setStatus] = useState(
      'Dedicated multi-agent showcase demonstrating `assistantAvatar`, `userAvatar`, `systemAvatar` (`SYSTEM` role), and per-agent `<SportelloMessage avatar={...} />`!'
    );

    const multiAgentChronology: Array<{ msg: SportelloMessageData; customAvatar?: React.ReactNode }> = [
      {
        msg: {
          id: 'av-sys-1',
          role: 'SYSTEM',
          senderName: 'SYSTEM RUNTIME',
          content:
            'Optional `SYSTEM` role notice — rendered using the `systemAvatar` prop instead of the default cube.',
          createdAt: '2026-11-28T18:00:00.000Z',
        },
      },
      {
        msg: {
          id: 'av-usr-1',
          role: 'USER',
          senderName: 'PRINCIPAL ENGINEER',
          content: 'Coordinate the Supervisor and FinOps sub-agents on our `us-west-2` cluster.',
          createdAt: '2026-11-28T18:00:08.000Z',
        },
      },
      {
        msg: {
          id: 'av-ai-1',
          role: 'ASSISTANT',
          senderName: 'PROMETHEUS',
          agentRole: 'SUPERVISOR',
          content:
            'Rendered using the root `assistantAvatar` prop (`<Icon name="rocket" />`). Delegating cost analysis to the FinOps sub-agent:',
          createdAt: '2026-11-28T18:00:12.000Z',
        },
      },
      {
        msg: {
          id: 'av-ai-2',
          role: 'ASSISTANT',
          senderName: 'FINOPS ANALYST',
          agentRole: 'COLLABORATOR',
          content:
            'Rendered with a **per-message** `<SportelloMessage avatar={...} />` override (`FIN` badge) to distinguish specialist sub-agents.',
          createdAt: '2026-11-28T18:00:16.000Z',
          tokenUsage: { inputTokens: 190, outputTokens: 88, totalTokens: 278 },
        },
        customAvatar: <AvatarBadge bg="linear-gradient(135deg, #d97706, #b45309)">FIN</AvatarBadge>,
      },
    ];

    return (
      <div style={{ padding: '24px', backgroundColor: '#090d16', borderRadius: '18px' }}>
        <SportelloTelemetryBar darkMode status={status} storySlug="custom-role-avatars-showcase" />

        <AISportello.Root
          design="skeuomorphic"
          darkMode
          darkBackgroundColor="#141824"
          darkPrimaryColor="#38bdf8"
          bubbleStyle="vanguard"
          height={620}
          fontFamily="Inter, system-ui, sans-serif"
          systemAvatar={SYSTEM_AVATAR_PRESETS.shieldGuardrail}
          assistantAvatar={<BlobLogo width="18" height="18" color="#38bdf8" />}
          userAvatar={<AvatarBadge bg="linear-gradient(135deg, #0284c7, #1d4ed8)">PE</AvatarBadge>}
          onSendMessage={async (p) => {
            setStatus(`Sent prompt with custom avatars active: "${p.prompt}"`);
            return createSimulatedTokenStream(
              `Custom \`assistantAvatar\` responded to **"${p.prompt}"**.`,
              p.signal
            );
          }}
        >
          <SportelloHeader
            title="Multi-Agent & System Avatar Matrix"
            subtitle="assistantAvatar • userAvatar • systemAvatar • Per-Message Avatar"
            statusBadge="MULTI-AGENT"
            logo={<BlobLogo width="28" height="28" color="#10b981" />}
          />

          <SportelloWindow ariaLabel="Multi-Agent Avatar Log">
            {multiAgentChronology.map(({ msg, customAvatar }, idx) => (
              <SportelloMessage
                key={msg.id}
                message={msg}
                avatar={customAvatar}
                isLatest={idx === multiAgentChronology.length - 1}
              />
            ))}
          </SportelloWindow>

          <TerminalConsole placeholder="Inspect USER, ASSISTANT, SYSTEM, and per-agent avatars above..." />
        </AISportello.Root>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Dedicated multi-agent story showcasing how to customize `assistantAvatar`, `userAvatar`, optional `SYSTEM` role notices (`systemAvatar`), and per-turn specialist badges (`<SportelloMessage avatar={...} />`). All other stories remain clean 2-party (`USER` ↔ `ASSISTANT`) conversations.',
      },
      source: {
        code: `import React from 'react';
import { AISportello, Icon, type SportelloMessageData } from '@emeraldemperaur/mito-ui';

const messages: SportelloMessageData[] = [
  {
    id: 'sys-1',
    role: 'SYSTEM',
    senderName: 'SYSTEM RUNTIME',
    content: 'Session initialized (uses systemAvatar).',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'usr-1',
    role: 'USER',
    content: 'Run multi-agent audit.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'ai-1',
    role: 'ASSISTANT',
    senderName: 'PROMETHEUS',
    agentRole: 'SUPERVISOR',
    content: 'Supervisor online (uses assistantAvatar).',
    createdAt: new Date().toISOString(),
  },
];

export const MultiAgentAvatarsConsole = () => (
  <AISportello
    design="skeuomorphic"
    darkMode
    bubbleStyle="vanguard"
    defaultMessages={messages}
    systemAvatar={<Icon name="layers" width="18" height="18" color="#10b981" />}
    assistantAvatar={<Icon name="rocket" width="18" height="18" color="#38bdf8" />}
    userAvatar={<span style={{ fontWeight: 700, fontSize: 11 }}>PE</span>}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 7. PRE-FLIGHT EMPTY STATE & TURNKEY SLOTS (preFlightTitle, headerNode, terminalNode)
// ---------------------------------------------------------------------------
export const TurnkeySlotsAndPreFlightState: Story = {
  render: () => {
    const sportelloRef = useRef<AISportelloHandle>(null);
    const [status, setStatus] = useState(
      'Showcasing `preFlightTitle`, `preFlightDescription`, `starterPrompts`, `headerNode`, and `terminalNode` in turnkey mode.'
    );

    return (
      <div style={{ padding: '28px', backgroundColor: '#090d16', borderRadius: '20px' }}>
        <SportelloTelemetryBar
          darkMode
          storySlug="turnkey-slots-and-pre-flight-state"
          status={status}
          actions={
            <Button
              variant="material"
              darkMode
              backgroundColor="#38bdf8"
              darkBackgroundColor="#38bdf8"
              textColor="#090d16"
              darkTextColor="#090d16"
              onClick={() => {
                sportelloRef.current?.clearMessages();
                setStatus('Returned to custom Pre-Flight empty state.');
              }}
            >
              Reset to Pre-Flight
            </Button>
          }
        />

        <AISportello
          ref={sportelloRef}
          design="skeuomorphic"
          trueGlass
          darkMode
          darkBackgroundColor="#111622"
          darkPrimaryColor="#38bdf8"
          bubbleStyle="vanguard"
          provider="aws-bedrock"
          modelId="us.amazon.nova-pro-v1:0"
          height={600}
          fontFamily="Inter, system-ui, sans-serif"
          assistantAvatar={ASSISTANT_AVATAR_PRESETS.neuralSpark}
          userAvatar={USER_AVATAR_PRESETS.operatorCli}
          preFlightTitle="Vanguard Zero-Trust Briefing Room"
          preFlightDescription="Drop Terraform plans, attach compliance PDFs, or select an automated security playbook below to begin."
          starterPrompts={DEFAULT_STARTER_PROMPTS}
          headerNode={
            <SportelloHeader
              title="Custom Vanguard Command"
              subtitle="Injected via turnkey headerNode prop"
              statusBadge="ZERO-TRUST"
              logo={<ProviderBadgeIcon bg="#0284c7" label="🛡️" />}
              logoWidth={36}
              logoHeight={36}
              showTokenCounter={false}
            />
          }
          terminalNode={
            <TerminalConsole
              placeholder="Dispatch an encrypted directive..."
              toolbarSlot={
                <>
                  <PromptToolDropdown
                    label="Playbooks"
                    mode="prompt"
                    options={[PROMPT_OPTIONS_CATALOG.audit, PROMPT_OPTIONS_CATALOG.ragSummary]}
                  />
                  <FileAttachButton accept=".pdf,.csv,.json,.tf" />
                  <LinkAttachButton />
                  <TerminalActionButton
                    label="Vault"
                    onClick={() => setStatus('Custom Vault action triggered from terminalNode!')}
                  >
                    🔐
                  </TerminalActionButton>
                </>
              }
            />
          }
          onSendMessage={async (p) => {
            setStatus(`Dispatched from custom pre-flight & terminalNode: "${p.prompt}"`);
            return createSimulatedTokenStream(
              `Transitioned cleanly from custom **Pre-Flight Empty State** into active \`vanguard\` chronology for **"${p.prompt}"**.`,
              p.signal
            );
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates customizing the pre-flight empty state (`preFlightTitle`, `preFlightDescription`, and `starterPrompts`) alongside turnkey `headerNode` and `terminalNode` slot overrides.',
      },
      source: {
        code: `import React from 'react';
import {
  AISportello,
  SportelloHeader,
  TerminalConsole,
  FileAttachButton,
  LinkAttachButton,
  TerminalActionButton,
  Icon,
} from '@emeraldemperaur/mito-ui';

export const CustomPreFlightAndSlots = () => (
  <AISportello
    design="skeuomorphic"
    trueGlass
    darkMode
    bubbleStyle="vanguard"
    provider="aws-bedrock"
    preFlightTitle="Vanguard Zero-Trust Briefing Room"
    preFlightDescription="Drop Terraform plans, attach compliance PDFs, or select an automated security playbook below."
    assistantAvatar={<Icon name="rocket" width="18" height="18" color="#38bdf8" />}
    headerNode={
      <SportelloHeader
        title="Custom Vanguard Command"
        statusBadge="ZERO-TRUST"
        logo={<Icon name="layers" width="28" height="28" color="#38bdf8" />}
        showTokenCounter={false}
      />
    }
    terminalNode={
      <TerminalConsole
        placeholder="Dispatch an encrypted directive..."
        toolbarSlot={
          <>
            <FileAttachButton accept=".pdf,.csv,.json,.tf" />
            <LinkAttachButton />
            <TerminalActionButton label="Vault" onClick={() => console.log('Open Vault')}>
              🔐
            </TerminalActionButton>
          </>
        }
      />
    }
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 8. DEEP COMPOSITE CUSTOMIZATION (<AISportello.Root> + SUBCOMPONENTS)
// ---------------------------------------------------------------------------
export const CompositeRootCustomization: Story = {
  render: () => {
    const sportelloRef = useRef<AISportelloHandle>(null);
    const [vectorDrawerCount, setVectorDrawerCount] = useState(3);
    const [status, setStatus] = useState(
      'Composed via `<AISportello.Root>`, `<SportelloHeader>`, `<SportelloWindow>`, and `<TerminalConsole>`.'
    );

    return (
      <div style={{ padding: '28px', backgroundColor: '#090d16', borderRadius: '20px' }}>
        <SportelloTelemetryBar
          darkMode
          storySlug="composite-root-customization"
          status={status}
          actions={
            <Button
              variant="material"
              darkMode
              backgroundColor="#334155"
              darkBackgroundColor="#334155"
              textColor="#f8fafc"
              darkTextColor="#f8fafc"
              onClick={() => {
                sportelloRef.current?.clearMessages();
                setStatus('Previewing per-window preFlightTitle & preFlightDescription on <SportelloWindow />.');
              }}
            >
              Preview Window Pre-Flight
            </Button>
          }
        />

        <AISportello.Root
          ref={sportelloRef}
          design="neumorphic"
          darkMode
          darkBackgroundColor="#151922"
          darkPrimaryColor="#38bdf8"
          bubbleStyle="comic"
          provider="vercel-ai"
          endpoint="/api/chat"
          height={620}
          fontFamily="Inter, system-ui, sans-serif"
          assistantAvatar={<ProviderBadgeIcon bg="#0284c7" label="⚡" />}
          userAvatar={USER_AVATAR_PRESETS.architectInitials}
          defaultMessages={EXECUTIVE_SEED_MESSAGES}
          starterPrompts={DEFAULT_STARTER_PROMPTS}
          onSendMessage={async (p) => {
            setStatus(`Composite dispatch (activeToolId="${p.activeToolId || 'none'}"): "${p.prompt}"`);
            return createSimulatedTokenStream(
              `Dispatched from custom **<AISportello.Root>** composite tree with active tool \`${p.activeToolId || 'default'}\`.`,
              p.signal
            );
          }}
        >
          <SportelloHeader
            title="Mito Vanguard"
            subtitle="Compound Layout • Custom Dock Actions"
            statusBadge="COMPOSITE"
            logo={<ProviderBadgeIcon bg="#0284c7" label="⚡" />}
            logoWidth={36}
            logoHeight={36}
            logoPosition="left"
          />

          <SportelloWindow
            ariaLabel="Vanguard Telemetry Log"
            preFlightTitle="Compound Console Ready"
            preFlightDescription="Select a tool mode below or click a starter workflow to begin."
          />

          <TerminalConsole
            placeholder="Synthesize a prompt via custom toolbarSlot..."
            toolbarSlot={
              <>
                <PromptToolDropdown
                  label="Agent Mode"
                  mode="tool"
                  options={[
                    { id: 'rag-search', label: 'Vector RAG', description: 'Ground answers on S3 index' },
                    { id: 'code-synth', label: 'Code Synthesizer', description: 'Emit runnable artifacts' },
                  ]}
                />
                <PromptToolDropdown
                  label="Templates"
                  mode="prompt"
                  options={[PROMPT_OPTIONS_CATALOG.audit, PROMPT_OPTIONS_CATALOG.htmlDashboard]}
                />
                <FileAttachButton accept=".pdf,.md,.csv,.ts,.tsx,.png" />
                <LinkAttachButton />
                <TerminalActionButton
                  title="Inspect Vector Collection Shards"
                  badgeCount={vectorDrawerCount}
                  label="Vector Vault"
                  onClick={() => {
                    setVectorDrawerCount((c) => c + 1);
                    setStatus('Custom <TerminalActionButton> clicked → Vector Collection Inspector triggered.');
                  }}
                >
                  🧊
                </TerminalActionButton>
              </>
            }
          />
        </AISportello.Root>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates full compound-component composition using `<AISportello.Root>` with custom `assistantAvatar` and `userAvatar` props.',
      },
      source: {
        code: `import React from 'react';
import {
  AISportello,
  SportelloHeader,
  SportelloWindow,
  TerminalConsole,
  PromptToolDropdown,
  FileAttachButton,
  LinkAttachButton,
} from '@emeraldemperaur/mito-ui';

export const CustomCompositeConsole = () => (
  <AISportello.Root
    design="neumorphic"
    darkMode
    darkBackgroundColor="#151922"
    darkPrimaryColor="#38bdf8"
    bubbleStyle="comic"
    provider="vercel-ai"
    endpoint="/api/chat"
    assistantAvatar={<span>⚡</span>}
  >
    <SportelloHeader title="Mito Vanguard" subtitle="Compound Layout" logo={<span>⚡</span>} />
    <SportelloWindow ariaLabel="Vanguard Telemetry Log" />
    <TerminalConsole
      toolbarSlot={
        <>
          <PromptToolDropdown
            label="Agent Mode"
            mode="tool"
            options={[{ id: 'rag-search', label: 'Vector RAG' }]}
          />
          <FileAttachButton />
          <LinkAttachButton />
        </>
      }
    />
  </AISportello.Root>
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 9. PROMPT INPUT EXTENSIBILITY (promptOptions + Controlled inputValue + Context Hook)
// ---------------------------------------------------------------------------
export const PromptInputExtensibility: Story = {
  render: () => {
    const [draftPrompt, setDraftPrompt] = useState('');
    const [status, setStatus] = useState(
      'Test all 3 input pre-fill patterns: (1) External button above, (2) "Prompt Options" dropdown, or (3) "Insert SQL Template" chip!'
    );

    return (
      <div style={{ padding: '24px', backgroundColor: '#f8fafc', borderRadius: '18px' }}>
        <SportelloTelemetryBar
          status={status}
          storySlug="prompt-input-extensibility"
          actions={
            <Button
              variant="material"
              backgroundColor="#2563eb"
              textColor="#ffffff"
              onClick={() => {
                setDraftPrompt('Summarize the key risk vectors in the attached Q4 report.');
                setStatus('Pattern #2: External UI button updated controlled `inputValue` prop!');
              }}
            >
              Pre-fill Risk Prompt (External)
            </Button>
          }
        />

        <AISportello
          design="material"
          bubbleStyle="standard"
          primaryColor="#2563eb"
          backgroundColor="#ffffff"
          provider="aws-bedrock"
          modelId="us.amazon.nova-pro-v1:0"
          title="Prompt Extensibility Workbench"
          subtitle="3-Way Input Pre-Fill: promptOptions • Controlled inputValue • useSportelloContext()"
          statusBadge="EXTENSIBLE"
          height={580}
          fontFamily="Inter, system-ui, sans-serif"
          logo={<Icon name="layers" width="28" height="28" color="#2563eb" />}
          assistantAvatar={<Icon name="rocket" width="18" height="18" color="#2563eb" />}
          userAvatar={<AvatarBadge bg="#2563eb">OP</AvatarBadge>}
          inputValue={draftPrompt}
          onInputChange={setDraftPrompt}
          preFlightTitle="3 Ways to Pre-Fill Prompts"
          preFlightDescription="Use the external button above, the built-in Prompt Options menu, or the custom Insert SQL Template dock chip below—then edit before sending."
          promptOptions={[
            {
              id: 'iam-audit',
              label: 'IAM Drift Audit',
              description: 'Pattern #1: Zero-state promptOptions item',
              prompt:
                'Analyze the attached Terraform plan for least-privilege IAM drift and list remediation steps:',
            },
          ]}
          consoleActions={
            <QuickFillSqlChip
              onFilled={() =>
                setStatus('Pattern #3: Custom child called `useSportelloContext().setInputValue(...)`!')
              }
            />
          }
          onSendMessage={async (p) => {
            setStatus(`Dispatched reviewed prompt: "${p.prompt}"`);
            return createSimulatedTokenStream(
              `Executed reviewed prompt:\n\n> ${p.prompt}`,
              p.signal
            );
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates all 3 ways developers can pre-fill `TerminalConsole` so users can review or edit prompts before submitting: **(1)** Built-in `promptOptions`, **(2)** Controlled `inputValue` & `onInputChange`, and **(3)** `useSportelloContext().setInputValue(...)`.',
      },
      source: {
        code: `import React, { useState } from 'react';
import { AISportello, useSportelloContext } from '@emeraldemperaur/mito-ui';

const QuickFillChip = () => {
  const { setInputValue } = useSportelloContext();
  return (
    <AISportello.ActionButton
      label="Insert SQL Template"
      onClick={() =>
        setInputValue("SELECT * FROM telemetry_logs WHERE severity = 'CRITICAL' LIMIT 50;")
      }
    >
      ⚡
    </AISportello.ActionButton>
  );
};

export const ExtensiblePromptConsole = () => {
  const [draftPrompt, setDraftPrompt] = useState('');

  return (
    <>
      <button
        type="button"
        onClick={() => setDraftPrompt('Summarize the key risk vectors in the attached Q4 report.')}
      >
        Pre-fill Risk Prompt
      </button>

      <AISportello
        provider="aws-bedrock"
        inputValue={draftPrompt}
        onInputChange={setDraftPrompt}
        promptOptions={[
          {
            id: 'iam-audit',
            label: 'IAM Drift Audit',
            prompt: 'Analyze the attached Terraform plan for least-privilege IAM drift:',
          },
        ]}
        consoleActions={<QuickFillChip />}
      />
    </>
  );
};`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 10. PLATFORM: AWS BEDROCK (CONVERSE + KNOWLEDGE BASES RAG)
// ---------------------------------------------------------------------------
export const PlatformAWSBedrock: Story = {
  render: () => {
    const [status, setStatus] = useState(
      'Configured for `provider="aws-bedrock"` (`us.amazon.nova-pro-v1:0`) with custom Nova (`NV`) assistant avatar.'
    );
    return (
      <div style={{ padding: '24px', backgroundColor: '#090d16', borderRadius: '18px' }}>
        <SportelloTelemetryBar darkMode status={status} storySlug="platform-aws-bedrock" />
        <AISportello
          design="skeuomorphic"
          darkMode
          darkBackgroundColor="#161b26"
          darkPrimaryColor="#ff9900"
          bubbleStyle="vanguard"
          provider="aws-bedrock"
          endpoint="/api/bedrock/converse"
          modelId="us.amazon.nova-pro-v1:0"
          title="AWS Bedrock Converse"
          statusBadge="BEDROCK KB"
          height={600}
          fontFamily="Inter, system-ui, sans-serif"
          logo={<ProviderBadgeIcon bg="#ff9900" fg="#090d16" label="AWS" />}
          assistantAvatar={<AvatarBadge bg="#ff9900" fg="#090d16">NV</AvatarBadge>}
          userAvatar={USER_AVATAR_PRESETS.operatorCli}
          defaultMessages={EXECUTIVE_SEED_MESSAGES}
          enableCopy
          enableFeedback
          onSendMessage={async (p) => {
            setStatus(`POST /api/bedrock/converse • modelId="${p.modelId}"`);
            return {
              content: `**Amazon Nova Pro** retrieved **2 S3 Knowledge Base chunks** for \`"${p.prompt}"\` with guardrails verified.`,
              contextSources: [CSV_BENCHMARK_ARTIFACT, IAC_CODE_ARTIFACT],
              tokenUsage: { inputTokens: 520, outputTokens: 210, totalTokens: 730 },
            };
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story: 'Configured for **AWS Bedrock** (`provider="aws-bedrock"`) with custom Nova (`NV`) assistant avatar.',
      },
      source: {
        code: `import React from 'react';
import { AISportello } from '@emeraldemperaur/mito-ui';

export const BedrockConverseConsole = () => (
  <AISportello
    design="skeuomorphic"
    darkMode
    darkBackgroundColor="#161b26"
    darkPrimaryColor="#ff9900"
    bubbleStyle="vanguard"
    provider="aws-bedrock"
    endpoint="/api/bedrock/converse"
    modelId="us.amazon.nova-pro-v1:0"
    title="AWS Bedrock Converse"
    statusBadge="BEDROCK KB"
    assistantAvatar={<span style={{ fontWeight: 800, fontSize: 11 }}>NV</span>}
    enableCopy
    enableFeedback
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 11. PLATFORM: VERCEL AI SDK (DATA STREAM PROTOCOL + PRE-FLIGHT + STOP)
// ---------------------------------------------------------------------------
export const PlatformVercelAISDK: Story = {
  render: () => {
    const [status, setStatus] = useState(
      'Configured for `provider="vercel-ai"` (`/api/chat`) — click a starter card and hit the red Stop (■) button mid-stream!'
    );
    return (
      <div style={{ padding: '24px', backgroundColor: '#000000', borderRadius: '18px' }}>
        <SportelloTelemetryBar darkMode status={status} storySlug="platform-vercel-ai-sdk" />
        <AISportello
          design="outline"
          darkMode
          darkBackgroundColor="#0a0a0a"
          darkPrimaryColor="#2563eb"
          bubbleStyle="standard"
          provider="vercel-ai"
          endpoint="/api/chat"
          modelId="gpt-4o"
          sessionId="vercel-stream-demo"
          title="Vercel AI SDK"
          statusBadge="STREAMING"
          preFlightTitle="Vercel AI Stream Ready"
          preFlightDescription="Connected to /api/chat via streamText. Pick a starter prompt or attach files to begin."
          height={580}
          fontFamily="Inter, system-ui, sans-serif"
          logo={<ProviderBadgeIcon bg="#ffffff" fg="#000000" label="▲" />}
          assistantAvatar={<AvatarBadge bg="#ffffff" fg="#000000">▲</AvatarBadge>}
          userAvatar={USER_AVATAR_PRESETS.operatorCli}
          starterPrompts={DEFAULT_STARTER_PROMPTS}
          onStopGeneration={() => setStatus('Stream aborted cleanly via AbortController!')}
          onSendMessage={async (p) => {
            setStatus('Streaming via Vercel AI Data Stream protocol (sessionId="vercel-stream-demo")...');
            return createSimulatedTokenStream(
              `### Vercel \`streamText\` Response\n\nStreaming real-time chunks for **"${p.prompt}"**. Notice how \`AISportello\` parses both \`0:"chunk"\` Data Stream lines and standard SSE \`data:\` deltas out of the box.`,
              p.signal,
              45
            );
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story: 'Configured for **Vercel AI SDK** (`provider="vercel-ai"`) with custom `▲` assistant avatar.',
      },
      source: {
        code: `import React from 'react';
import { AISportello } from '@emeraldemperaur/mito-ui';

export const VercelAIChat = () => (
  <AISportello
    design="outline"
    darkMode
    darkBackgroundColor="#0a0a0a"
    darkPrimaryColor="#2563eb"
    provider="vercel-ai"
    endpoint="/api/chat"
    modelId="gpt-4o"
    title="Vercel AI SDK"
    assistantAvatar={<span>▲</span>}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 12. PLATFORM: AWS AMPLIFY GEN 2 AI (S3 UPLOAD HOOK + EPHEMERAL SECRETS)
// ---------------------------------------------------------------------------
export const PlatformAWSAmplifyAI: Story = {
  render: () => {
    const [status, setStatus] = useState(
      'Configured for `provider="amplify-ai"` — attach any file via the paperclip icon to test `onUploadFiles` S3 staging!'
    );
    return (
      <div style={{ padding: '24px', backgroundColor: '#f8fafc', borderRadius: '18px' }}>
        <SportelloTelemetryBar status={status} storySlug="platform-aws-amplify-ai" />
        <AISportello
          design="material"
          bubbleStyle="vanguard"
          primaryColor="#7c3aed"
          backgroundColor="#ffffff"
          provider="amplify-ai"
          endpoint="/api/amplify/chat"
          modelId="us.anthropic.claude-3-7-sonnet-20250219-v1:0"
          ephemeralSecrets={{ 'x-amplify-tenant': 'enterprise-west' }}
          title="AWS Amplify Gen 2 AI"
          statusBadge="S3 STORAGE"
          preFlightTitle="Amplify Gen 2 S3 Sandbox"
          preFlightDescription="Attach documents with the paperclip icon to stage files into Amplify Storage (S3) automatically."
          height={580}
          fontFamily="Inter, system-ui, sans-serif"
          logo={<ProviderBadgeIcon bg="#7c3aed" label="AMP" />}
          assistantAvatar={<AvatarBadge bg="#7c3aed">AMP</AvatarBadge>}
          userAvatar={<AvatarBadge bg="#4c1d95">DEV</AvatarBadge>}
          starterPrompts={[PROMPT_OPTIONS_CATALOG.audit, PROMPT_OPTIONS_CATALOG.ragSummary]}
          onUploadFiles={async (files) => {
            setStatus(`onUploadFiles() → Staged ${files.length} file(s) to s3://amplify-vault/...`);
            return files.map((f) => ({
              uri: `s3://amplify-vault/uploads/${encodeURIComponent(f.name)}`,
              extractedText: `Simulated extracted text from ${f.name} (${f.size} bytes)`,
            }));
          }}
          onSendMessage={async (p) => {
            setStatus(
              `Amplify AI payload sent • attachments=${p.attachments.length} • hiddenSystemContext=${p.hiddenSystemContext.length} chars`
            );
            return createSimulatedTokenStream(
              `Ingested **${p.attachments.length}** S3-staged file(s) and **${p.hyperlinks.length}** URL(s) via \`amplify-ai\` conversation route.`,
              p.signal
            );
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story: 'Configured for **AWS Amplify Gen 2 AI** (`provider="amplify-ai"`) with custom `AMP` / `DEV` avatars.',
      },
      source: {
        code: `import React from 'react';
import { uploadData } from 'aws-amplify/storage';
import { AISportello } from '@emeraldemperaur/mito-ui';

export const AmplifyAIConsole = () => (
  <AISportello
    design="material"
    bubbleStyle="vanguard"
    primaryColor="#7c3aed"
    provider="amplify-ai"
    endpoint="/api/amplify/chat"
    assistantAvatar={<span style={{ fontWeight: 800, fontSize: 10 }}>AMP</span>}
    onUploadFiles={async (files) =>
      Promise.all(
        files.map(async (file) => {
          const path = \`uploads/\${Date.now()}-\${file.name}\`;
          await uploadData({ path, data: file }).result;
          return { uri: \`s3://amplify-vault/\${path}\` };
        })
      )
    }
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 13. PLATFORM: N8N AGENTIC WORKFLOW (CUSTOM systemAuthTag + HITL APPROVAL)
// ---------------------------------------------------------------------------
export const PlatformN8nWorkflowHITL: Story = {
  render: () => {
    const customAuthTag = 'n8n_secops_approval';
    const [status, setStatus] = useState(
      `Configured for \`provider="n8n"\` with custom \`systemAuthTag="${customAuthTag}"\` — click Approve or Deny below!`
    );
    const n8nHitlSeedMessages: SportelloMessageData[] = HITL_SEED_MESSAGES.map((m) => ({
      ...m,
      content: m.content.replace(/vanguard_auth_request/g, customAuthTag),
    }));

    return (
      <div style={{ padding: '24px', backgroundColor: '#090d16', borderRadius: '18px' }}>
        <SportelloTelemetryBar darkMode status={status} storySlug="platform-n8n-workflow-hitl" />
        <AISportello
          design="material"
          darkMode
          darkBackgroundColor="#131722"
          darkPrimaryColor="#ea4b71"
          bubbleStyle="vanguard"
          provider="n8n"
          endpoint="https://n8n.internal.mito.dev/webhook/secops-agent"
          sessionId="n8n-secops-session-99"
          systemAuthTag={customAuthTag}
          title="n8n SecOps Workflow"
          subtitle="Webhook Orchestrator • Custom systemAuthTag HITL Gating"
          statusBadge="HITL ARMED"
          height={600}
          fontFamily="Inter, system-ui, sans-serif"
          logo={<ProviderBadgeIcon bg="#ea4b71" label="n8n" />}
          assistantAvatar={<AvatarBadge bg="#ea4b71">n8n</AvatarBadge>}
          userAvatar={USER_AVATAR_PRESETS.operatorCli}
          defaultMessages={n8nHitlSeedMessages}
          agentActivity={AGENT_ACTIVITY_PRESETS.iamTerraformScan}
          onToolApproval={(toolName, approved) =>
            setStatus(
              `HITL Decision (<${customAuthTag}>) → tool="${toolName}" ${
                approved ? 'APPROVED ✓' : 'DENIED ✕'
              } (forwarded to n8n resume webhook)`
            )
          }
          onSendMessage={async (p) => {
            setStatus('Dispatched n8n webhook action="sendMessage" (sessionId="n8n-secops-session-99")');
            await new Promise((r) => setTimeout(r, 900));
            return {
              content: `Workflow **secops-remediation-v4** staged execution for \`"${p.prompt}"\`.\n\n<${customAuthTag}>n8n_pagerduty_incident_trigger</${customAuthTag}>`,
            };
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Configured for **n8n AI Agent Webhooks** (`provider="n8n"`), showcasing a clean 2-party (`USER` ↔ `ASSISTANT`) conversation with a custom `systemAuthTag="n8n_secops_approval"` HITL approval gate.',
      },
      source: {
        code: `import React from 'react';
import { AISportello } from '@emeraldemperaur/mito-ui';

export const N8nAgentConsole = () => (
  <AISportello
    design="material"
    darkMode
    darkPrimaryColor="#ea4b71"
    bubbleStyle="vanguard"
    provider="n8n"
    endpoint="https://n8n.internal.mito.dev/webhook/secops-agent"
    systemAuthTag="n8n_secops_approval"
    assistantAvatar={<span style={{ fontWeight: 800, fontSize: 10 }}>n8n</span>}
    onToolApproval={async (toolName, approved) => {
      console.log('HITL Decision:', toolName, approved);
    }}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 14. PLATFORM: HUGGING FACE INFERENCE ROUTER (OPEN-WEIGHTS + CSV VIEWER)
// ---------------------------------------------------------------------------
export const PlatformHuggingFaceInference: Story = {
  render: () => {
    const [status, setStatus] = useState(
      'Configured for `provider="huggingface"` (`meta-llama/Llama-3.3-70B-Instruct`) — click the CSV chip to open the portaled table viewer!'
    );
    return (
      <div style={{ padding: '24px', backgroundColor: '#fffbeb', borderRadius: '18px' }}>
        <SportelloTelemetryBar status={status} storySlug="platform-hugging-face-inference" />
        <AISportello
          design="outline"
          bubbleStyle="standard"
          primaryColor="#d97706"
          backgroundColor="#ffffff"
          provider="huggingface"
          endpoint="/api/hf/chat"
          modelId="meta-llama/Llama-3.3-70B-Instruct"
          title="Hugging Face Inference Router"
          statusBadge="OPEN WEIGHTS"
          height={580}
          fontFamily="Inter, system-ui, sans-serif"
          logo={<ProviderBadgeIcon bg="#f59e0b" fg="#0f172a" label="HF" />}
          assistantAvatar={<AvatarBadge bg="#f59e0b" fg="#0f172a">HF</AvatarBadge>}
          userAvatar={<AvatarBadge bg="#d97706">ML</AvatarBadge>}
          defaultMessages={[
            {
              id: 'hf-u1',
              role: 'USER',
              content: 'Run latency and recall benchmarks across our 4 regional vector indices.',
              createdAt: '2026-11-28T17:29:50.000Z',
            },
            {
              id: 'hf-1',
              role: 'ASSISTANT',
              senderName: 'LLAMA-3.3-70B',
              createdAt: '2026-11-28T17:30:00.000Z',
              content:
                'Benchmark sweep complete across 4 global regions. Click **Q4-RAG-Latency-Audit.csv** below to inspect the parsed data grid inside `SportelloDocumentViewer`.',
              contextSources: [CSV_BENCHMARK_ARTIFACT],
            },
          ]}
          onSendMessage={async (p) =>
            createSimulatedTokenStream(
              `Hugging Face Router (\`meta-llama/Llama-3.3-70B-Instruct\`) processed: **"${p.prompt}"**.`,
              p.signal
            )
          }
          onArtifactOpen={(a) => setStatus(`Opened CSV table in SportelloDocumentViewer: ${a.label}`)}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story: 'Configured for **Hugging Face Inference Providers** (`provider="huggingface"`) with custom `HF` and `ML` avatars.',
      },
      source: {
        code: `import React from 'react';
import { AISportello } from '@emeraldemperaur/mito-ui';

export const HuggingFaceConsole = () => (
  <AISportello
    design="outline"
    primaryColor="#d97706"
    provider="huggingface"
    endpoint="/api/hf/chat"
    modelId="meta-llama/Llama-3.3-70B-Instruct"
    title="Hugging Face Inference Router"
    assistantAvatar={<span style={{ fontWeight: 800, fontSize: 11 }}>HF</span>}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 15. PLATFORM: OPENAI (GPT-4o DIRECT / PROXY STREAMING)
// ---------------------------------------------------------------------------
export const PlatformOpenAIChatGPT: Story = {
  render: () => (
    <div style={{ padding: '24px', backgroundColor: '#f8fafc', borderRadius: '18px' }}>
      <AISportello
        design="material"
        bubbleStyle="standard"
        primaryColor="#10a37f"
        backgroundColor="#ffffff"
        provider="openai"
        modelId="gpt-4o"
        title="OpenAI Reasoning Console"
        statusBadge="GPT-4O"
        preFlightTitle="How can GPT-4o assist today?"
        preFlightDescription="Attach architecture specs, link live documentation, or select a starter workflow below."
        height={560}
        fontFamily="Inter, system-ui, sans-serif"
        logo={<ProviderBadgeIcon bg="#10a37f" label="AI" />}
        assistantAvatar={<AvatarBadge bg="#10a37f">4o</AvatarBadge>}
        userAvatar={<OperatorTerminalSvg color="#ffffff" />}
        starterPrompts={DEFAULT_STARTER_PROMPTS}
        onSendMessage={async (p) =>
          createSimulatedTokenStream(
            `OpenAI \`gpt-4o\` completion streamed for **"${p.prompt}"**.`,
            p.signal
          )
        }
      />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Configured for **OpenAI** (`provider="openai"`, `modelId="gpt-4o"`) with custom `4o` assistant badge.',
      },
      source: {
        code: `import React from 'react';
import { AISportello } from '@emeraldemperaur/mito-ui';

export const OpenAIConsole = () => (
  <AISportello
    design="material"
    primaryColor="#10a37f"
    provider="openai"
    endpoint="/api/openai/chat"
    modelId="gpt-4o"
    title="OpenAI Reasoning Console"
    assistantAvatar={<span style={{ fontWeight: 800, fontSize: 11 }}>4o</span>}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 16. PLATFORM: ANTHROPIC CLAUDE (WARM ARTIFACT WORKBENCH)
// ---------------------------------------------------------------------------
export const PlatformAnthropicClaude: Story = {
  render: () => (
    <div style={{ padding: '24px', backgroundColor: '#faf7f2', borderRadius: '18px' }}>
      <AISportello
        design="material"
        bubbleStyle="standard"
        primaryColor="#c96442"
        backgroundColor="#fcfaf7"
        textColor="#1f1e1b"
        provider="anthropic"
        modelId="claude-sonnet-4-20250514"
        title="Anthropic Artifacts Workbench"
        statusBadge="CLAUDE SONNET 4"
        height={580}
        fontFamily="Georgia, serif"
        logo={<ProviderBadgeIcon bg="#c96442" label="CL" />}
        assistantAvatar={<AvatarBadge bg="#c96442">CL</AvatarBadge>}
        userAvatar={<AvatarBadge bg="#1f1e1b">ED</AvatarBadge>}
        defaultMessages={EXECUTIVE_SEED_MESSAGES}
        onSendMessage={async (p) =>
          createSimulatedTokenStream(
            `Claude \`claude-sonnet-4-20250514\` synthesized response for **"${p.prompt}"**.`,
            p.signal
          )
        }
      />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Configured for **Anthropic Messages API** (`provider="anthropic"`) with warm editorial `CL` and `ED` monogram avatars.',
      },
      source: {
        code: `import React from 'react';
import { AISportello } from '@emeraldemperaur/mito-ui';

export const AnthropicConsole = () => (
  <AISportello
    design="material"
    primaryColor="#c96442"
    backgroundColor="#fcfaf7"
    textColor="#1f1e1b"
    provider="anthropic"
    endpoint="/api/anthropic/messages"
    modelId="claude-sonnet-4-20250514"
    title="Anthropic Artifacts Workbench"
    assistantAvatar={<span style={{ fontWeight: 700, fontSize: 11 }}>CL</span>}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 17. PLATFORM: GOOGLE GEMINI (MULTIMODAL CONTEXT & HYPERLINK GROUNDING)
// ---------------------------------------------------------------------------
export const PlatformGoogleGemini: Story = {
  render: () => (
    <div style={{ padding: '24px', backgroundColor: '#090d16', borderRadius: '18px' }}>
      <AISportello
        design="material"
        trueGlass
        darkMode
        darkBackgroundColor="#101624"
        darkPrimaryColor="#4285f4"
        bubbleStyle="vanguard"
        provider="gemini"
        modelId="gemini-2.5-flash"
        title="Google Gemini Multimodal"
        statusBadge="1M CONTEXT"
        preFlightTitle="Gemini 1M-Token Context Window"
        preFlightDescription="2 reference URLs are pre-armed in the link dock. Add codebases or documents to synthesize across sources."
        height={580}
        fontFamily="Inter, system-ui, sans-serif"
        logo={
          <ProviderBadgeIcon
            bg="linear-gradient(135deg, #4285f4 0%, #9b72cb 55%, #d96570 100%)"
            label="GM"
          />
        }
        assistantAvatar={
          <AvatarBadge bg="linear-gradient(135deg, #4285f4 0%, #9b72cb 55%, #d96570 100%)">
            ✦
          </AvatarBadge>
        }
        userAvatar={USER_AVATAR_PRESETS.operatorCli}
        defaultHyperlinks={[DEFAULT_LINK_CATALOG.awsDocs, DEFAULT_LINK_CATALOG.nistZeroTrust]}
        starterPrompts={DEFAULT_STARTER_PROMPTS}
        onSendMessage={async (p) =>
          createSimulatedTokenStream(
            `Gemini \`gemini-2.5-flash\` grounded response across **${p.hyperlinks.length}** active session URLs for **"${p.prompt}"**.`,
            p.signal
          )
        }
      />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Configured for **Google Gemini** (`provider="gemini"`) with gradient `✦` spark avatar.',
      },
      source: {
        code: `import React from 'react';
import { AISportello } from '@emeraldemperaur/mito-ui';

export const GeminiConsole = () => (
  <AISportello
    design="material"
    trueGlass
    darkMode
    darkBackgroundColor="#101624"
    darkPrimaryColor="#4285f4"
    bubbleStyle="vanguard"
    provider="gemini"
    endpoint="/api/gemini/chat"
    modelId="gemini-2.5-flash"
    title="Google Gemini Multimodal"
    assistantAvatar={<span>✦</span>}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 18. PLATFORM: XAI GROK (HIGH-CONTRAST REAL-TIME TELEMETRY)
// ---------------------------------------------------------------------------
export const PlatformXAIGrok: Story = {
  render: () => (
    <div style={{ padding: '24px', backgroundColor: '#050507', borderRadius: '18px' }}>
      <AISportello
        design="outline"
        darkMode
        darkBackgroundColor="#0b0c10"
        darkPrimaryColor="#e11d48"
        bubbleStyle="comic"
        provider="grok"
        modelId="grok-3"
        title="xAI Grok Telemetry"
        statusBadge="GROK-3"
        preFlightTitle="Grok-3 Real-Time Reasoning"
        preFlightDescription="Dispatch an engineering query or attach live telemetry logs for first-principles analysis."
        height={560}
        fontFamily="Inter, system-ui, sans-serif"
        logo={<ProviderBadgeIcon bg="#ffffff" fg="#090d16" label="X" />}
        assistantAvatar={<AvatarBadge bg="#ffffff" fg="#090d16">X</AvatarBadge>}
        userAvatar={USER_AVATAR_PRESETS.operatorCli}
        starterPrompts={DEFAULT_STARTER_PROMPTS}
        onSendMessage={async (p) =>
          createSimulatedTokenStream(
            `xAI \`grok-3\` real-time synthesis complete for **"${p.prompt}"**.`,
            p.signal
          )
        }
      />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Configured for **xAI Grok** (`provider="grok"`, `modelId="grok-3"`) with monochrome `X` avatar.',
      },
      source: {
        code: `import React from 'react';
import { AISportello } from '@emeraldemperaur/mito-ui';

export const GrokConsole = () => (
  <AISportello
    design="outline"
    darkMode
    darkBackgroundColor="#0b0c10"
    darkPrimaryColor="#e11d48"
    bubbleStyle="comic"
    provider="grok"
    endpoint="/api/xai/chat"
    modelId="grok-3"
    title="xAI Grok Telemetry"
    assistantAvatar={<span style={{ fontWeight: 800 }}>X</span>}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 19. PLATFORM: LOCAL LLAMA / OLLAMA (AIR-GAPPED + PAGINATION + READ-ONLY)
// ---------------------------------------------------------------------------
export const PlatformLocalLlamaOllama: Story = {
  render: () => {
    const [archived, setArchived] = useState(false);
    return (
      <div style={{ padding: '24px', backgroundColor: '#090d16', borderRadius: '18px' }}>
        <SportelloTelemetryBar
          darkMode
          storySlug="platform-local-llama-ollama"
          status={`Air-gapped Ollama endpoint (http://localhost:11434/v1/chat/completions) • readOnly=${archived}`}
          actions={
            <Button
              variant="material"
              darkMode
              backgroundColor="#0284c7"
              darkBackgroundColor="#0284c7"
              textColor="#ffffff"
              darkTextColor="#ffffff"
              onClick={() => setArchived((prev) => !prev)}
            >
              {archived ? 'Unlock Console' : 'Lock Read-Only'}
            </Button>
          }
        />
        <AISportello
          design="skeuomorphic"
          darkMode
          darkBackgroundColor="#141821"
          darkPrimaryColor="#0284c7"
          bubbleStyle="standard"
          provider="llama"
          endpoint="http://localhost:11434/v1/chat/completions"
          modelId="llama3.3"
          readOnly={archived}
          initialPageSize={4}
          title="Local Llama 3.3 (Ollama)"
          statusBadge={archived ? 'ARCHIVED' : 'LOCALHOST'}
          height={580}
          fontFamily="Inter, system-ui, sans-serif"
          logo={<ProviderBadgeIcon bg="#0284c7" label="🦙" />}
          assistantAvatar={<AvatarBadge bg="#0284c7">🦙</AvatarBadge>}
          userAvatar={USER_AVATAR_PRESETS.operatorCli}
          defaultMessages={PAGINATED_SEED_MESSAGES}
          onSendMessage={async (p) =>
            createSimulatedTokenStream(
              `Local \`llama3.3\` inference executed on-device for **"${p.prompt}"** with zero external egress.`,
              p.signal
            )
          }
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Configured for **Local Llama / Ollama** (`provider="llama"`), demonstrating clean 2-party (`USER` ↔ `ASSISTANT`) pagination (`initialPageSize={4}`) and `readOnly` session locking.',
      },
      source: {
        code: `import React, { useState } from 'react';
import { AISportello } from '@emeraldemperaur/mito-ui';

export const LocalOllamaConsole = () => {
  const [archived, setArchived] = useState(false);

  return (
    <AISportello
      design="skeuomorphic"
      darkMode
      darkBackgroundColor="#141821"
      darkPrimaryColor="#0284c7"
      provider="llama"
      endpoint="http://localhost:11434/v1/chat/completions"
      modelId="llama3.3"
      readOnly={archived}
      initialPageSize={4}
      title="Local Llama 3.3 (Ollama)"
      assistantAvatar={<span>🦙</span>}
    />
  );
};`,
      },
    },
  },
};