import React, { useEffect, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import {
  Loader,
  LoaderRoot,
  LoaderStage,
  LoaderIndicator,
  LoaderLabel,
  LoaderActions,
  useLoaderContext,
  type LoaderProps,
  type LoaderHandle,
} from './Loader';
import { Button } from '../Buttons/Button';
import '../../styles/fonts.scss';

// ---------------------------------------------------------------------------
// PRESET CATALOGS FOR COMPLEX / CALLBACK PROPS IN STORYBOOK CONTROLS
// ---------------------------------------------------------------------------
const SAMPLE_STATUS_MESSAGES = [
  'Connecting to vector cluster...',
  'Indexing semantic embeddings...',
  'Verifying shard checksums...',
  'Hydrating inference cache...',
];

type ProgressOverridePreset = 'defaultPct' | 'filesRatio' | 'shardTelemetry' | 'staticBadge';

const resolveProgressOverridePreset = (
  preset: ProgressOverridePreset
): LoaderProps['progressOverride'] => {
  switch (preset) {
    case 'filesRatio':
      return (pct: number) => `${Math.round(pct)}% • ${Math.round((pct / 100) * 25)}/25 Files`;
    case 'shardTelemetry':
      return (pct: number) => `SHARD ${Math.max(1, Math.ceil((pct / 100) * 8))}/8 (${Math.round(pct)}%)`;
    case 'staticBadge':
      return 'SYNCING';
    default:
      return undefined;
  }
};

// ---------------------------------------------------------------------------
// SHARED TELEMETRY BAR & COMPOSITE CONTEXT SUB-WIDGET
// ---------------------------------------------------------------------------
const LoaderTelemetryBar: React.FC<{
  status: string;
  darkMode?: boolean;
  actions?: React.ReactNode;
}> = ({ status, darkMode = true, actions }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '12px',
      padding: '10px 18px',
      marginBottom: '22px',
      borderRadius: '12px',
      fontSize: '0.78rem',
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      backgroundColor: darkMode ? '#090d16' : '#f1f5f9',
      color: darkMode ? '#cbd5e1' : '#334155',
      border: darkMode ? '1px solid rgba(255,255,255,0.12)' : '1px solid #cbd5e1',
    }}
  >
    <div style={{ minWidth: 0, flex: '1 1 300px' }}>
      <strong style={{ color: darkMode ? '#f59e0b' : '#2563eb' }}>[Loader Telemetry]:</strong>{' '}
      {status}
    </div>
    {actions && <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>{actions}</div>}
  </div>
);

/** Custom child reading `useLoaderContext()` inside `<Loader.Root>` */
const WasmCompilerDiagnosticsChip: React.FC = () => {
  const { effectiveProgress, twistyDepth, speed, isPaused } = useLoaderContext();
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
        padding: '4px 12px',
        borderRadius: '999px',
        border: '1px solid rgba(56, 189, 248, 0.35)',
        background: 'rgba(15, 23, 42, 0.72)',
        color: '#e0f2fe',
        fontSize: '0.7rem',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      }}
    >
      <span>DEPTH: {twistyDepth}</span>
      <span>•</span>
      <span>SPEED: {speed}x</span>
      <span>•</span>
      <span>{isPaused ? 'PAUSED' : `OPT PASS ${Math.round(effectiveProgress)}%`}</span>
    </div>
  );
};

// ---------------------------------------------------------------------------
// STORYBOOK META (ALL 50 PROPS — CONCRETE DEFAULTS, ZERO UNION SUMMARIES)
// ---------------------------------------------------------------------------
export interface LoaderStoryProps extends LoaderProps {
  useControlledProgress?: boolean;
  controlledProgressSlider?: number;
  progressOverridePreset?: ProgressOverridePreset;
  enableStatusMessagesPreset?: boolean;
  enableCancelAction?: boolean;
  brandLightColor?: string;
  brandDarkColor?: string;
}

const meta: Meta<LoaderStoryProps> = {
  title: 'Information/Loader',
  component: Loader as React.ComponentType<any>,
  subcomponents: {
    LoaderRoot: LoaderRoot as React.ComponentType<any>,
    LoaderStage: LoaderStage as React.ComponentType<any>,
    LoaderIndicator: LoaderIndicator as React.ComponentType<any>,
    LoaderLabel: LoaderLabel as React.ComponentType<any>,
    LoaderActions: LoaderActions as React.ComponentType<any>,
  },
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      story: { inline: true },
      description: {
        component:
          'Enterprise-grade kinetic progress & activity `Loader` uniting **4 pure-CSS / 3D engines** (`flower` exclusion iris, `twisty` recursive Moiré vortex, `prism` 3D hexagonal split-prism, `flip` 3D mechanical split-flap counter), **5 presentations** (`card`, `minimal`, `inline`, `overlay`, `fullscreen`), **5 indicator placements** (`bottom`, `top`, `left`, `right`, `overlay`), **4 Vinci-calibrated design variants** (`material`, `outline`, `neumorphic`, `skeuomorphic`) + `trueGlass`, asymptotic `simulateProgress`, imperative `LoaderHandle` controls, and `<Loader.Root>` compound composition.',
      },
    },
  },
  argTypes: {
    // 1. KINETIC LAYOUT, PRESENTATION & DIMENSIONS
    layout: {
      control: 'select',
      options: ['flower', 'twisty', 'prism', 'flip'],
      description:
        "Kinetic visual engine (`'flower'` 8-petal exclusion iris, `'twisty'` recursive Moiré squares, `'prism'` 6-wedge 3D hexagonal split-prism, or `'flip'` 4-layer 3D mechanical split-flap counter).",
      table: {
        category: 'Layout, Presentation & Geometry',
        defaultValue: { summary: "'flower'" },
        type: { summary: "'flower' | 'twisty' | 'prism' | 'flip'" },
      },
    },
    presentation: {
      control: 'select',
      options: ['card', 'minimal', 'inline', 'overlay', 'fullscreen'],
      description:
        "Structural container framing (`'card'`, `'minimal'`, `'inline'`, `'overlay'` covering nearest positioned parent, or `'fullscreen'` viewport modal).",
      table: {
        category: 'Layout, Presentation & Geometry',
        defaultValue: { summary: "'card'" },
        type: { summary: "'card' | 'minimal' | 'inline' | 'overlay' | 'fullscreen'" },
      },
    },
    loading: {
      control: 'boolean',
      description:
        'Controls active visibility; unmounts cleanly when `false` unless `keepMounted` is enabled.',
      table: {
        category: 'Layout, Presentation & Geometry',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    keepMounted: {
      control: 'boolean',
      description:
        'Keeps the DOM mounted with `opacity: 0; pointer-events: none` when `loading` is `false` for smooth CSS fade transitions.',
      table: {
        category: 'Layout, Presentation & Geometry',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    graphicSize: {
      control: { type: 'range', min: 48, max: 240, step: 4 },
      description:
        "Diameter/height of the inner animated graphic stage in pixels or CSS units (e.g., `160`, `'9rem'`).",
      table: {
        category: 'Layout, Presentation & Geometry',
        defaultValue: { summary: '136' },
        type: { summary: 'string | number' },
      },
    },
    width: {
      control: 'text',
      description: "Explicit CSS width override for the `Loader` container (e.g., `'340px'`, `'100%'`).",
      table: {
        category: 'Layout, Presentation & Geometry',
        defaultValue: { summary: "'auto'" },
        type: { summary: 'string | number' },
      },
    },
    height: {
      control: 'text',
      description: "Explicit CSS height or min-height override for the `Loader` container (e.g., `'360px'`).",
      table: {
        category: 'Layout, Presentation & Geometry',
        defaultValue: { summary: "'auto'" },
        type: { summary: 'string | number' },
      },
    },
    borderRadius: {
      control: 'text',
      description: "Explicit CSS `border-radius` applied to the card or overlay frame (e.g., `'24px'`, `16`).",
      table: {
        category: 'Layout, Presentation & Geometry',
        defaultValue: { summary: "'24px'" },
        type: { summary: 'string | number' },
      },
    },

    // 2. PROGRESS TELEMETRY & INDICATOR PLACEMENT
    progress: {
      control: false,
      description:
        'Controlled numeric completion value normalized between `minProgress` and `maxProgress`. Toggle **`progress (enable controlled)`** below to drive via slider.',
      table: {
        category: 'Progress & Telemetry',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'number' },
      },
    },
    useControlledProgress: {
      name: 'progress (enable controlled)',
      control: 'boolean',
      description:
        'Virtual toggle switching between uncontrolled/simulated progress (editable via `LoaderHandle` ref buttons) and the controlled `progress` slider below.',
      table: {
        category: 'Progress & Telemetry',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    controlledProgressSlider: {
      name: 'progress (slider value)',
      control: { type: 'range', min: 0, max: 100, step: 1 },
      if: { arg: 'useControlledProgress', truthy: true },
      description: 'Virtual slider feeding the controlled `progress` prop when enabled.',
      table: {
        category: 'Progress & Telemetry',
        defaultValue: { summary: '68' },
        type: { summary: 'number' },
      },
    },
    minProgress: {
      control: { type: 'number', min: 0, max: 500, step: 1 },
      description: 'Minimum raw progress value corresponding to `0%` completion.',
      table: {
        category: 'Progress & Telemetry',
        defaultValue: { summary: '0' },
        type: { summary: 'number' },
      },
    },
    maxProgress: {
      control: { type: 'number', min: 1, max: 1000, step: 1 },
      description: 'Maximum raw progress value corresponding to `100%` completion.',
      table: {
        category: 'Progress & Telemetry',
        defaultValue: { summary: '100' },
        type: { summary: 'number' },
      },
    },
    showProgress: {
      control: 'boolean',
      description: 'Displays the numeric percentage readout (or `progressOverride`).',
      table: {
        category: 'Progress & Telemetry',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    showProgressBar: {
      control: 'boolean',
      description:
        "Renders a companion linear progress track beneath the percentage text (auto-hidden when `indicatorPosition === 'overlay'`).",
      table: {
        category: 'Progress & Telemetry',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    indicatorPosition: {
      control: 'select',
      options: ['bottom', 'top', 'left', 'right', 'overlay'],
      description: 'Placement of the progress indicator relative to the animated graphic stage.',
      table: {
        category: 'Progress & Telemetry',
        defaultValue: { summary: "'bottom'" },
        type: { summary: "'bottom' | 'top' | 'left' | 'right' | 'overlay'" },
      },
    },
    progressOverride: {
      control: false,
      description:
        'Custom ReactNode or `(progressPercent: number) => ReactNode` callback overriding the default `XX%` readout. Preview via **`progressOverride (preset)`** below.',
      table: {
        category: 'Progress & Telemetry',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode | ((progress: number) => ReactNode)' },
      },
    },
    progressOverridePreset: {
      name: 'progressOverride (preset)',
      control: 'select',
      options: ['defaultPct', 'filesRatio', 'shardTelemetry', 'staticBadge'],
      description: 'Virtual preset switcher testing function and ReactNode `progressOverride` formatters.',
      table: {
        category: 'Progress & Telemetry',
        defaultValue: { summary: "'defaultPct'" },
        type: { summary: "'defaultPct' | 'filesRatio' | 'shardTelemetry' | 'staticBadge'" },
      },
    },
    simulateProgress: {
      control: 'boolean',
      description:
        'Enables asymptotic optimistic progress simulation (gliding smoothly up to `92%`) while awaiting an indeterminate async job.',
      table: {
        category: 'Progress & Telemetry',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },

    // 3. KINETIC TUNING, LABELS & ENGINE PARAMETERS
    label: {
      control: 'text',
      description: "Primary status heading rendered inside `Loader.Label` (e.g., `'Synthesizing Knowledge Graph'`).",
      table: {
        category: 'Kinetic Tuning & Labels',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    sublabel: {
      control: 'text',
      description: 'Static secondary caption rendered beneath `label` when `statusMessages` is omitted.',
      table: {
        category: 'Kinetic Tuning & Labels',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    statusMessages: {
      control: false,
      description:
        'Array of rotating status strings cycled every `statusIntervalMs`. Toggle **`statusMessages (preset)`** below.',
      table: {
        category: 'Kinetic Tuning & Labels',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string[]' },
      },
    },
    enableStatusMessagesPreset: {
      name: 'statusMessages (preset)',
      control: 'boolean',
      description: 'Virtual toggle cycling 4 vector-indexing status steps every `statusIntervalMs`.',
      table: {
        category: 'Kinetic Tuning & Labels',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    statusIntervalMs: {
      control: { type: 'number', min: 600, max: 10000, step: 200 },
      description: 'Rotation interval in milliseconds for `statusMessages`.',
      table: {
        category: 'Kinetic Tuning & Labels',
        defaultValue: { summary: '2600' },
        type: { summary: 'number' },
      },
    },
    speed: {
      control: { type: 'range', min: 0.25, max: 3, step: 0.25 },
      description: 'Animation playback speed multiplier (`1` = standard cadence, `2` = 2x faster).',
      table: {
        category: 'Kinetic Tuning & Labels',
        defaultValue: { summary: '1' },
        type: { summary: 'number' },
      },
    },
    paused: {
      control: 'boolean',
      description: 'Freezes CSS keyframe animations and internal progress/flip timers when `true`.',
      table: {
        category: 'Kinetic Tuning & Labels',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    twistyDepth: {
      control: { type: 'range', min: 6, max: 30, step: 1 },
      description: "Number of recursive nested squares rendered when `layout === 'twisty'` (`6`–`30`).",
      table: {
        category: 'Kinetic Tuning & Labels',
        defaultValue: { summary: '20' },
        type: { summary: 'number' },
      },
    },
    flipStartValue: {
      control: { type: 'number', min: 1, max: 999, step: 1 },
      description: "Starting integer value for `layout === 'flip'` autonomous tickers.",
      table: {
        category: 'Kinetic Tuning & Labels',
        defaultValue: { summary: '12' },
        type: { summary: 'number' },
      },
    },
    flipBehavior: {
      control: 'inline-radio',
      options: ['ping-pong', 'countdown', 'countup'],
      description:
        "Autonomous counting mode for `layout === 'flip'` when not synced to `progress` (`'ping-pong'`, `'countdown'`, `'countup'`).",
      table: {
        category: 'Kinetic Tuning & Labels',
        defaultValue: { summary: "'ping-pong'" },
        type: { summary: "'ping-pong' | 'countdown' | 'countup'" },
      },
    },
    flipIntervalMs: {
      control: { type: 'number', min: 320, max: 4000, step: 100 },
      description: "Tick interval in milliseconds for `layout === 'flip'` autonomous counting.",
      table: {
        category: 'Kinetic Tuning & Labels',
        defaultValue: { summary: '1000' },
        type: { summary: 'number' },
      },
    },
    flipSyncWithProgress: {
      control: 'boolean',
      description:
        "Synchronizes `layout === 'flip'` flap digits directly with `progress` (`0–100`) whenever `progress` or `simulateProgress` is active.",
      table: {
        category: 'Kinetic Tuning & Labels',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },

    // 4. DESIGN VARIANTS, TRUEGLASS, THEME & 3D LIGHTING
    design: {
      control: 'select',
      options: ['material', 'outline', 'neumorphic', 'skeuomorphic'],
      description: 'Enterprise architectural design variant governing surface depth, bevels, and borders.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'material'" },
        type: { summary: "'material' | 'outline' | 'neumorphic' | 'skeuomorphic'" },
      },
    },
    variant: {
      control: 'select',
      options: ['material', 'outline', 'neumorphic', 'skeuomorphic'],
      description: 'Backwards-compatible alias for `design`. When both are supplied, `design` takes precedence.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'material'" },
        type: { summary: "'material' | 'outline' | 'neumorphic' | 'skeuomorphic'" },
      },
    },
    trueGlass: {
      control: 'boolean',
      description: 'Enables frosted glassmorphism (`backdrop-filter: blur(24px) saturate(1.75)`) + subtle noise grain.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    dropShadow: {
      control: 'text',
      description: 'Explicit CSS `box-shadow` override replacing the default variant resting shadow.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    fontFamily: {
      control: 'text',
      description: 'Custom CSS `font-family` string applied across labels, split-flap digits, and telemetry.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: '"Bodoni Moda Variable", "Inter", -apple-system, BlinkMacSystemFont, sans-serif' },
        type: { summary: 'string' },
      },
    },
    darkMode: {
      control: 'boolean',
      description: 'Forces dark mode rendering (`true` by default for high-contrast optical stages).',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    darkModeColors: {
      control: false,
      description: 'Dynamic light/dark brand accent color mapping overriding global UI context tokens.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "{ light: '#2563eb', dark: '#f59e0b' }" },
        type: { summary: '{ light: string; dark: string }' },
      },
    },
    brandLightColor: {
      name: 'darkModeColors.light',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.light`.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#2563eb'" },
        type: { summary: 'string' },
      },
    },
    brandDarkColor: {
      name: 'darkModeColors.dark',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.dark`.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#f59e0b'" },
        type: { summary: 'string' },
      },
    },
    accentColor: {
      control: 'color',
      description: 'Primary accent color override (prism wedges, twisty layers, progress bar, flower tint) in light mode.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#2563eb'" },
        type: { summary: 'string' },
      },
    },
    darkAccentColor: {
      control: 'color',
      description: 'Primary accent color override specifically for dark mode contexts.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#f59e0b'" },
        type: { summary: 'string' },
      },
    },
    backgroundColor: {
      control: 'color',
      description: 'Explicit surface background color override in light mode.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#ffffff'" },
        type: { summary: 'string' },
      },
    },
    darkBackgroundColor: {
      control: 'color',
      description: 'Explicit surface background color override in dark mode.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#0d111a'" },
        type: { summary: 'string' },
      },
    },
    textColor: {
      control: 'color',
      description: 'Explicit primary text color override in light mode.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#0f172a'" },
        type: { summary: 'string' },
      },
    },
    darkTextColor: {
      control: 'color',
      description: 'Explicit primary text color override in dark mode.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#f8fafc'" },
        type: { summary: 'string' },
      },
    },
    elevation: {
      control: { type: 'range', min: 2, max: 20, step: 1 },
      description: 'Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic surfaces.',
      table: {
        category: '3D Extrusion (Neu/Skeuo)',
        defaultValue: { summary: '8' },
        type: { summary: 'number' },
      },
    },
    neuIntensity: {
      control: { type: 'range', min: 0.1, max: 2, step: 0.1 },
      description: 'Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity.',
      table: {
        category: '3D Extrusion (Neu/Skeuo)',
        defaultValue: { summary: '1' },
        type: { summary: 'number' },
      },
    },
    lightSource: {
      control: 'select',
      options: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
      description: 'Global lighting angle dictating X/Y shadow trajectories for Neumorphic and Skeuomorphic variants.',
      table: {
        category: '3D Extrusion (Neu/Skeuo)',
        defaultValue: { summary: "'top-left'" },
        type: { summary: "'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'" },
      },
    },

    // 5. LIFECYCLE & ABORT ACTIONS
    onComplete: {
      control: false,
      description:
        "Fired once when normalized progress reaches `100%` or when `flipBehavior === 'countdown'` reaches `0`.",
      table: {
        category: 'Lifecycle & Actions',
        defaultValue: { summary: 'undefined' },
        type: { summary: '() => void' },
      },
    },
    onCancel: {
      control: false,
      description:
        'Optional abort callback; supplying it renders an accessible Cancel button inside `Loader.Actions`. Toggle **`onCancel (enable button)`** below.',
      table: {
        category: 'Lifecycle & Actions',
        defaultValue: { summary: 'undefined' },
        type: { summary: '() => void' },
      },
    },
    enableCancelAction: {
      name: 'onCancel (enable button)',
      control: 'boolean',
      description: 'Virtual toggle attaching an `onCancel` handler to preview the Cancel action button.',
      table: {
        category: 'Lifecycle & Actions',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    cancelLabel: {
      control: 'text',
      description: 'Custom label for the Cancel trigger when `onCancel` is supplied.',
      table: {
        category: 'Lifecycle & Actions',
        defaultValue: { summary: "'Cancel'" },
        type: { summary: 'ReactNode' },
      },
    },

    // 6. UNIVERSAL ATTRIBUTES
    asChild: {
      control: 'boolean',
      description: 'Merges root wrapper DOM and attributes onto its immediate child via Radix Slot.',
      table: {
        category: 'Universal Attributes',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    children: {
      control: false,
      description: 'Composite subcomponents (`Stage`, `Indicator`, `Label`, `Actions`) when using `<Loader.Root>`.',
      table: {
        category: 'Universal Attributes',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    id: {
      control: 'text',
      description: 'Unique DOM identifier for deterministic querying and WCAG ARIA linking.',
      table: {
        category: 'Universal Attributes',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    className: {
      control: 'text',
      description: 'Standard CSS class name appended directly to the root element.',
      table: {
        category: 'Universal Attributes',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    style: {
      control: false,
      description: 'Inline React `CSSProperties` applied to the root element.',
      table: {
        category: 'Universal Attributes',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'React.CSSProperties' },
      },
    },
  },
  args: {
    layout: 'flower',
    presentation: 'card',
    design: 'skeuomorphic',
    variant: 'skeuomorphic',
    trueGlass: true,
    darkMode: true,
    loading: true,
    keepMounted: false,
    graphicSize: 160,
    width: '',
    height: '',
    borderRadius: '24px',
    useControlledProgress: false,
    controlledProgressSlider: 68,
    minProgress: 0,
    maxProgress: 100,
    showProgress: true,
    showProgressBar: false,
    indicatorPosition: 'overlay',
    progressOverridePreset: 'defaultPct',
    simulateProgress: true,
    label: 'Synthesizing Knowledge Graph',
    sublabel: 'Allocating vector shards...',
    enableStatusMessagesPreset: true,
    statusIntervalMs: 2600,
    speed: 1,
    paused: false,
    twistyDepth: 20,
    flipStartValue: 12,
    flipBehavior: 'ping-pong',
    flipIntervalMs: 1000,
    flipSyncWithProgress: true,
    dropShadow: '',
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    brandLightColor: '#2563eb',
    brandDarkColor: '#f59e0b',
    accentColor: '',
    darkAccentColor: '',
    backgroundColor: '',
    darkBackgroundColor: '',
    textColor: '',
    darkTextColor: '',
    elevation: 8,
    neuIntensity: 1,
    lightSource: 'top-left',
    enableCancelAction: true,
    cancelLabel: 'Cancel',
    asChild: false,
    id: '',
    className: '',
  },
};

export default meta;
type Story = StoryObj<LoaderStoryProps>;

// ---------------------------------------------------------------------------
// 1. INTERACTIVE PLAYGROUND (ALL 50 PROPS + IMPERATIVE LoaderHandle CONTROLS)
// ---------------------------------------------------------------------------
export const Playground: Story = {
  render: ({
    useControlledProgress = false,
    controlledProgressSlider = 68,
    progressOverridePreset = 'defaultPct',
    enableStatusMessagesPreset = true,
    enableCancelAction = true,
    brandLightColor,
    brandDarkColor,
    width,
    height,
    dropShadow,
    accentColor,
    darkAccentColor,
    backgroundColor,
    darkBackgroundColor,
    textColor,
    darkTextColor,
    id,
    className,
    ...args
  }) => {
    const loaderRef = useRef<LoaderHandle>(null);
    const [fullscreenDismissed, setFullscreenDismissed] = useState(false);
    const [telemetry, setTelemetry] = useState(
      'Switch `layout` (`flower`, `twisty`, `prism`, `flip`), `design`, or use the imperative `LoaderHandle` buttons!'
    );

    // Reset fullscreen escape hatch whenever user switches presentation in Controls
    useEffect(() => {
      setFullscreenDismissed(false);
    }, [args.presentation, args.loading]);

    const isDark = Boolean(args.darkMode);
    const effectiveLoading =
      args.presentation === 'fullscreen' ? Boolean(args.loading && !fullscreenDismissed) : args.loading;

    return (
      <div
        style={{
          padding: '32px 24px',
          borderRadius: '24px',
          background: args.trueGlass
            ? isDark
              ? 'radial-gradient(circle at 22% 24%, rgba(245, 158, 11, 0.32) 0%, transparent 48%), radial-gradient(circle at 78% 76%, rgba(56, 189, 248, 0.28) 0%, transparent 48%), #070a12'
              : 'linear-gradient(135deg, #fef3c7 0%, #f1f5f9 50%, #dbeafe 100%)'
            : isDark
              ? darkBackgroundColor || '#090d16'
              : backgroundColor || '#e6ecf5',
        }}
      >
        <LoaderTelemetryBar
          darkMode={isDark}
          status={telemetry}
          actions={
            <>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#2563eb"
                darkBackgroundColor="#f59e0b"
                textColor="#ffffff"
                darkTextColor="#090d16"
                onClick={() => {
                  const cur = loaderRef.current?.getProgress() ?? 0;
                  const next = Math.min(100, Math.round(cur + 15));
                  loaderRef.current?.setProgress(next);
                  setTelemetry(`ref.setProgress(${next}) → getProgress() = ${next}%`);
                }}
              >
                Ref: +15%
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#059669"
                darkBackgroundColor="#10b981"
                textColor="#ffffff"
                darkTextColor="#052e16"
                onClick={() => {
                  loaderRef.current?.complete();
                  setTelemetry('ref.complete() → snapped to 100% and fired onComplete()');
                }}
              >
                Ref: Complete
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#334155"
                darkBackgroundColor="#475569"
                textColor="#ffffff"
                darkTextColor="#f8fafc"
                onClick={() => {
                  loaderRef.current?.pause();
                  setTelemetry('ref.pause() → paused keyframes & internal intervals');
                }}
              >
                Ref: Pause
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#334155"
                darkBackgroundColor="#475569"
                textColor="#ffffff"
                darkTextColor="#f8fafc"
                onClick={() => {
                  loaderRef.current?.resume();
                  setTelemetry('ref.resume() → resumed keyframes & timers');
                }}
              >
                Ref: Resume
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#0f172a"
                darkBackgroundColor="#1e293b"
                textColor="#ffffff"
                darkTextColor="#f8fafc"
                onClick={() => {
                  setFullscreenDismissed(false);
                  loaderRef.current?.reset();
                  setTelemetry('ref.reset() → reset progress & split-flap counter');
                }}
              >
                Ref: Reset
              </Button>
            </>
          }
        />

        <div
          style={{
            position: 'relative',
            minHeight: args.presentation === 'overlay' ? '340px' : '260px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '18px',
            padding: '20px',
            ...(args.presentation === 'overlay'
              ? {
                  border: isDark ? '1px dashed rgba(255,255,255,0.2)' : '1px dashed #94a3b8',
                }
              : {}),
          }}
        >
          {args.presentation === 'overlay' && (
            <div style={{ opacity: 0.55, textAlign: 'center', maxWidth: '360px', fontSize: '0.85rem' }}>
              <strong>Underlying Dashboard Panel</strong>
              <p style={{ margin: '6px 0 0' }}>
                `presentation=&quot;overlay&quot;` blurs and covers this positioned parent container.
              </p>
            </div>
          )}

          <Loader
            ref={loaderRef}
            {...args}
            id={id || undefined}
            className={className || undefined}
            loading={effectiveLoading}
            progress={useControlledProgress ? controlledProgressSlider : undefined}
            progressOverride={resolveProgressOverridePreset(progressOverridePreset)}
            statusMessages={enableStatusMessagesPreset ? SAMPLE_STATUS_MESSAGES : undefined}
            width={width || undefined}
            height={height || undefined}
            dropShadow={dropShadow || undefined}
            accentColor={accentColor || undefined}
            darkAccentColor={darkAccentColor || undefined}
            backgroundColor={backgroundColor || undefined}
            darkBackgroundColor={darkBackgroundColor || undefined}
            textColor={textColor || undefined}
            darkTextColor={darkTextColor || undefined}
            darkModeColors={
              brandLightColor || brandDarkColor
                ? { light: brandLightColor || '#2563eb', dark: brandDarkColor || '#f59e0b' }
                : undefined
            }
            onComplete={() => setTelemetry('onComplete() fired at 100% / countdown 0!')}
            onCancel={
              enableCancelAction || args.presentation === 'fullscreen'
                ? () => {
                    if (args.presentation === 'fullscreen') setFullscreenDismissed(true);
                    setTelemetry('onCancel() triggered by operator');
                  }
                : undefined
            }
            cancelLabel={
              args.presentation === 'fullscreen' ? 'Exit Fullscreen Preview' : args.cancelLabel
            }
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Interactive workbench exposing all 50 `Loader` props alongside imperative `LoaderHandle` methods (`setProgress`, `getProgress`, `complete`, `pause`, `resume`, `reset`).',
      },
      source: {
        code: `import React, { useRef } from 'react';
import { Loader, type LoaderHandle } from '@emeraldemperaur/mito-ui';

export const KnowledgeGraphLoader = () => {
  const loaderRef = useRef<LoaderHandle>(null);

  return (
    <Loader
      ref={loaderRef}
      layout="flower"
      design="skeuomorphic"
      trueGlass
      darkMode
      graphicSize={160}
      showProgress
      simulateProgress
      indicatorPosition="overlay"
      label="Synthesizing Knowledge Graph"
      statusMessages={[
        'Connecting to vector cluster...',
        'Indexing semantic embeddings...',
        'Verifying shard checksums...',
      ]}
      onComplete={() => console.log('Synthesis complete')}
      onCancel={() => console.log('Job aborted')}
    />
  );
};`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 2. VARIANT: SKEUOMORPHIC + TRUEGLASS EXCLUSION FLOWER IRIS (`layout="flower"`)
// ---------------------------------------------------------------------------
export const SkeuomorphicFlowerIris: Story = {
  name: 'Skeuomorphic TrueGlass + Exclusion Flower Iris',
  render: () => {
    const loaderRef = useRef<LoaderHandle>(null);
    const [status, setStatus] = useState(
      '8-petal 3D `mix-blend-mode: exclusion` interference iris (`layout="flower"`) with `simulateProgress` and center `indicatorPosition="overlay"`.'
    );

    return (
      <div
        style={{
          padding: '36px 24px',
          borderRadius: '24px',
          background:
            'radial-gradient(circle at 20% 25%, rgba(245, 158, 11, 0.34) 0%, transparent 46%), radial-gradient(circle at 80% 75%, rgba(16, 185, 129, 0.28) 0%, transparent 48%), #070a12',
        }}
      >
        <LoaderTelemetryBar
          darkMode
          status={status}
          actions={
            <>
              <Button
                variant="material"
                darkMode
                darkBackgroundColor="#10b981"
                darkTextColor="#052e16"
                onClick={() => loaderRef.current?.complete()}
              >
                Finish Job (100%)
              </Button>
              <Button
                variant="material"
                darkMode
                darkBackgroundColor="#334155"
                darkTextColor="#f8fafc"
                onClick={() => {
                  loaderRef.current?.reset();
                  setStatus('Restarted asymptotic progress simulation');
                }}
              >
                Restart
              </Button>
            </>
          }
        />

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Loader
            ref={loaderRef}
            layout="flower"
            design="skeuomorphic"
            trueGlass
            darkMode
            graphicSize={160}
            showProgress
            simulateProgress
            indicatorPosition="overlay"
            label="Synthesizing Knowledge Graph"
            statusMessages={[
              'Connecting to vector cluster...',
              'Indexing semantic embeddings...',
              'Verifying shard checksums...',
            ]}
            fontFamily="Inter, system-ui, sans-serif"
            onComplete={() => setStatus('Knowledge Graph synthesis completed (100%)!')}
            onCancel={() => {
              loaderRef.current?.pause();
              setStatus('Job aborted via onCancel()');
            }}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Showcases `layout="flower"` on a `design="skeuomorphic"` + `trueGlass` dark stage—combining 8 rotating exclusion-blended petals with asymptotic `simulateProgress`, an overlaid frosted progress pill, rotating `statusMessages`, and an `onCancel` trigger.',
      },
      source: {
        code: `import React from 'react';
import { Loader } from '@emeraldemperaur/mito-ui';

export const ExclusionFlowerLoader = () => (
  <Loader
    layout="flower"
    design="skeuomorphic"
    trueGlass
    darkMode
    graphicSize={160}
    showProgress
    simulateProgress
    indicatorPosition="overlay"
    label="Synthesizing Knowledge Graph"
    statusMessages={[
      'Connecting to vector cluster...',
      'Indexing semantic embeddings...',
      'Verifying shard checksums...',
    ]}
    onCancel={() => console.log('Job aborted')}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 3. VARIANT: NEUMORPHIC + 3D HEXAGONAL SPLIT-PRISM (`layout="prism"`)
// ---------------------------------------------------------------------------
export const NeumorphicHexagonalPrism: Story = {
  name: 'Neumorphic + 3D Hexagonal Split-Prism',
  render: () => {
    const [pct, setPct] = useState(68);
    const [isDark, setIsDark] = useState(false);
    const [status, setStatus] = useState(
      '6-wedge 3D hexagonal split-prism (`layout="prism"`) on `design="neumorphic"` with custom `progressOverride` and `indicatorPosition="right"`.'
    );

    return (
      <div
        style={{
          padding: '36px 24px',
          borderRadius: '24px',
          backgroundColor: isDark ? '#161a23' : '#e6ecf5',
          transition: 'background-color 0.3s ease',
        }}
      >
        <LoaderTelemetryBar
          darkMode={isDark}
          status={status}
          actions={
            <>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#d97706"
                darkBackgroundColor="#f59e0b"
                textColor="#ffffff"
                darkTextColor="#090d16"
                onClick={() => setPct((p) => (p >= 100 ? 12 : Math.min(100, p + 16)))}
              >
                Advance Upload (+16%)
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#334155"
                darkBackgroundColor="#38bdf8"
                textColor="#ffffff"
                darkTextColor="#090d16"
                onClick={() => setIsDark((d) => !d)}
              >
                {isDark ? 'Porcelain Light' : 'Obsidian Dark'}
              </Button>
            </>
          }
        />

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Loader
            layout="prism"
            design="neumorphic"
            darkMode={isDark}
            backgroundColor="#e6ecf5"
            darkBackgroundColor="#161a23"
            accentColor="#d97706"
            darkAccentColor="#f59e0b"
            progress={pct}
            showProgress
            showProgressBar
            indicatorPosition="right"
            progressOverride={(val) =>
              `${Math.round(val)}% • ${Math.round((val / 100) * 25)}/25 Files`
            }
            label="Uploading Media Assets"
            sublabel="S3 Multi-Part Transfer • us-west-2"
            fontFamily="Inter, system-ui, sans-serif"
            onComplete={() => setStatus('All 25/25 media assets uploaded (onComplete fired)!')}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Showcases `layout="prism"` with `design="neumorphic"`, automatically stepping 6 luminance-calibrated prism wedges from `accentColor="#d97706"` alongside `indicatorPosition="right"`, `showProgressBar`, and a function `progressOverride`.',
      },
      source: {
        code: `import React from 'react';
import { Loader } from '@emeraldemperaur/mito-ui';

export const PrismAssetUploader = () => (
  <Loader
    layout="prism"
    design="neumorphic"
    darkMode={false}
    accentColor="#d97706"
    progress={68}
    showProgress
    showProgressBar
    indicatorPosition="right"
    progressOverride={(pct) => \`\${Math.round(pct)}% • \${Math.round((pct / 100) * 25)}/25 Files\`}
    label="Uploading Media Assets"
    sublabel="S3 Multi-Part Transfer • us-west-2"
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 4. VARIANT: MATERIAL + MECHANICAL 3D SPLIT-FLAP (`layout="flip"`)
// ---------------------------------------------------------------------------
export const MaterialMechanicalSplitFlap: Story = {
  name: 'Material + Mechanical 3D Split-Flap Counter',
  render: () => {
    const countdownRef = useRef<LoaderHandle>(null);
    const [syncedPct, setSyncedPct] = useState(42);
    const [status, setStatus] = useState(
      'Comparing autonomous `flipBehavior="countdown"` (left) against determinate `flipSyncWithProgress` (`0–100` flap digits, right).'
    );

    return (
      <div style={{ padding: '32px 24px', backgroundColor: '#090d16', borderRadius: '24px' }}>
        <LoaderTelemetryBar
          darkMode
          status={status}
          actions={
            <>
              <Button
                variant="material"
                darkMode
                darkBackgroundColor="#38bdf8"
                darkTextColor="#090d16"
                onClick={() => {
                  countdownRef.current?.reset();
                  setStatus('Reset T-Minus Split-Flap Countdown back to 12');
                }}
              >
                Reset Countdown
              </Button>
              <Button
                variant="material"
                darkMode
                darkBackgroundColor="#10b981"
                darkTextColor="#052e16"
                onClick={() => setSyncedPct((p) => (p >= 100 ? 0 : Math.min(100, p + 19)))}
              >
                Step Synced Flap (+19%)
              </Button>
            </>
          }
        />

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '28px',
          }}
        >
          {/* 1. Autonomous Countdown Split-Flap */}
          <Loader
            ref={countdownRef}
            layout="flip"
            design="material"
            darkMode
            darkAccentColor="#38bdf8"
            flipStartValue={12}
            flipBehavior="countdown"
            flipIntervalMs={900}
            label="Deployment Window T-Minus"
            sublabel=" Canary Rollout • prod-eu-central"
            fontFamily="Inter, system-ui, sans-serif"
            onComplete={() => setStatus('T-Minus reached 0 → Deployment sequence launched!')}
          />

          {/* 2. Progress-Synchronized Split-Flap (`flipSyncWithProgress`) */}
          <Loader
            layout="flip"
            design="material"
            darkMode
            darkAccentColor="#10b981"
            progress={syncedPct}
            flipSyncWithProgress
            showProgress
            showProgressBar
            indicatorPosition="bottom"
            label="Database Migration"
            sublabel="Applying WAL schema checkpoints"
            fontFamily="Inter, system-ui, sans-serif"
            onComplete={() => setStatus('Synced Split-Flap reached 100%!')}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates `layout="flip"` on `design="material"` cards in both **autonomous countdown mode** (`flipStartValue={12}`, `flipBehavior="countdown"`) and **progress-synced mode** (`flipSyncWithProgress`, where flap leaves mechanically flip to match `progress`).',
      },
      source: {
        code: `import React from 'react';
import { Loader } from '@emeraldemperaur/mito-ui';

export const DeploymentCountdownFlap = () => (
  <Loader
    layout="flip"
    design="material"
    darkMode
    darkAccentColor="#38bdf8"
    flipStartValue={12}
    flipBehavior="countdown"
    label="Deployment Window T-Minus"
    onComplete={() => console.log('Sequence launched')}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 5. VARIANT: OUTLINE + COMPOUND TWISTY VORTEX (<Loader.Root>)
// ---------------------------------------------------------------------------
export const OutlineCompoundTwistyVortex: Story = {
  name: 'Outline + Compound Twisty Vortex (<Loader.Root>)',
  render: () => {
    const [depth, setDepth] = useState(22);
    const [pct, setPct] = useState(84);
    const [status, setStatus] = useState(
      'Composed via `<Loader.Root layout="twisty" design="outline">` with `<Loader.Label>`, `<Loader.Stage>`, `<Loader.Indicator>`, and `useLoaderContext()`!'
    );

    return (
      <div style={{ padding: '32px 24px', backgroundColor: '#090d16', borderRadius: '24px' }}>
        <LoaderTelemetryBar
          darkMode
          status={status}
          actions={
            <>
              <Button
                variant="material"
                darkMode
                darkBackgroundColor="#38bdf8"
                darkTextColor="#090d16"
                onClick={() => {
                  const next = depth >= 28 ? 10 : depth + 6;
                  setDepth(next);
                  setStatus(`Updated recursive twistyDepth to ${next} nested squares`);
                }}
              >
                Cycle Depth ({depth})
              </Button>
              <Button
                variant="material"
                darkMode
                darkBackgroundColor="#a855f7"
                darkTextColor="#ffffff"
                onClick={() => setPct((p) => (p >= 100 ? 25 : Math.min(100, p + 8)))}
              >
                Advance Pass (+8%)
              </Button>
            </>
          }
        />

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Loader.Root
            layout="twisty"
            design="outline"
            darkMode
            darkAccentColor="#38bdf8"
            twistyDepth={depth}
            progress={pct}
            showProgress
            fontFamily="Inter, system-ui, sans-serif"
            onComplete={() => setStatus('WASM Kernel compilation finished at 100%!')}
          >
            <Loader.Label
              heading="Compiling WASM Kernel"
              caption="Target: wasm32-unknown-unknown • LLVM O3"
            />
            <Loader.Stage />
            <WasmCompilerDiagnosticsChip />
            <Loader.Indicator showProgressBar />
          </Loader.Root>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates compound composition (`<Loader.Root>`, `<Loader.Label />`, `<Loader.Stage />`, `<Loader.Indicator showProgressBar />`) with `design="outline"` and `layout="twisty"` (`twistyDepth={22}` recursive Moiré squares) plus a custom `useLoaderContext()` diagnostics pill.',
      },
      source: {
        code: `import React from 'react';
import { Loader } from '@emeraldemperaur/mito-ui';

export const CompositeWasmLoader = () => (
  <Loader.Root
    layout="twisty"
    design="outline"
    darkMode
    darkAccentColor="#38bdf8"
    twistyDepth={22}
    progress={84}
    showProgress
  >
    <Loader.Label
      heading="Compiling WASM Kernel"
      caption="Target: wasm32-unknown-unknown"
    />
    <Loader.Stage />
    <Loader.Indicator showProgressBar />
  </Loader.Root>
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 6. PRESENTATIONS MATRIX: INLINE, MINIMAL, CONTAINER OVERLAY & FULLSCREEN
// ---------------------------------------------------------------------------
export const PresentationsAndOverlayShowcase: Story = {
  name: 'Presentations: Inline, Minimal, Overlay & Fullscreen',
  render: () => {
    const [panelBusy, setPanelBusy] = useState(true);
    const [fullscreenOpen, setFullscreenOpen] = useState(false);
    const [status, setStatus] = useState(
      'Comparing `presentation="inline"`, `presentation="minimal"`, `presentation="overlay"` (with `keepMounted`), and dismissible `presentation="fullscreen"`.'
    );

    return (
      <div style={{ padding: '28px 24px', backgroundColor: '#090d16', borderRadius: '24px' }}>
        <LoaderTelemetryBar
          darkMode
          status={status}
          actions={
            <>
              <Button
                variant="material"
                darkMode
                darkBackgroundColor="#38bdf8"
                darkTextColor="#090d16"
                onClick={() => {
                  setPanelBusy((b) => !b);
                  setStatus(`Toggled container overlay loading=${!panelBusy} (keepMounted=true)`);
                }}
              >
                {panelBusy ? 'Hide Panel Overlay' : 'Show Panel Overlay'}
              </Button>
              <Button
                variant="material"
                darkMode
                darkBackgroundColor="#f59e0b"
                darkTextColor="#090d16"
                onClick={() => {
                  setFullscreenOpen(true);
                  setStatus('Opened presentation="fullscreen" modal (click Cancel to dismiss)');
                }}
              >
                Preview Fullscreen Boot
              </Button>
            </>
          }
        />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
            gap: '24px',
            alignItems: 'center',
          }}
        >
          {/* 1. Inline Pill Presentation & Minimal Unframed Presentation */}
          <div
            style={{
              padding: '22px',
              borderRadius: '18px',
              border: '1px solid rgba(255,255,255,0.1)',
              backgroundColor: '#0f1523',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: '20px',
            }}
          >
            <Loader
              layout="prism"
              presentation="inline"
              design="outline"
              darkMode
              darkAccentColor="#38bdf8"
              showProgress
              progress={74}
              indicatorPosition="right"
              label="Syncing Ledger"
              sublabel="Block #19,482,110"
              fontFamily="Inter, system-ui, sans-serif"
            />

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <Loader
                layout="flower"
                presentation="minimal"
                darkMode
                graphicSize={64}
                darkAccentColor="#10b981"
              />
              <span style={{ color: '#cbd5e1', fontSize: '0.8rem' }}>
                `presentation=&quot;minimal&quot;` (zero card chrome)
              </span>
            </div>
          </div>

          {/* 2. Container Overlay Presentation (`presentation="overlay"` + `keepMounted`) */}
          <div
            style={{
              position: 'relative',
              minHeight: '230px',
              padding: '22px',
              borderRadius: '18px',
              border: '1px solid rgba(255,255,255,0.12)',
              backgroundColor: '#0f1523',
              color: '#cbd5e1',
              overflow: 'hidden',
            }}
          >
            <h4 style={{ margin: '0 0 8px', color: '#f8fafc' }}>Quarterly Revenue Matrix</h4>
            <p style={{ margin: 0, fontSize: '0.82rem', opacity: 0.72, lineHeight: 1.5 }}>
              Toggle &quot;Hide Panel Overlay&quot; above to see `keepMounted` smoothly fade the
              frosted `presentation=&quot;overlay&quot;` backdrop in and out over this widget.
            </p>

            <Loader
              layout="twisty"
              presentation="overlay"
              design="material"
              darkMode
              loading={panelBusy}
              keepMounted
              graphicSize={84}
              twistyDepth={16}
              darkAccentColor="#38bdf8"
              label="Recomputing Forecast..."
              fontFamily="Inter, system-ui, sans-serif"
            />
          </div>
        </div>

        {/* 3. Fullscreen Modal Presentation (Opt-In Trigger w/ Dismiss Button) */}
        <Loader
          layout="flower"
          presentation="fullscreen"
          design="skeuomorphic"
          trueGlass
          darkMode
          loading={fullscreenOpen}
          graphicSize={164}
          showProgress
          simulateProgress
          indicatorPosition="overlay"
          label="Initializing Mito Workspace"
          sublabel="Mounting encrypted volumes..."
          cancelLabel="Dismiss Fullscreen Overlay"
          fontFamily="Inter, system-ui, sans-serif"
          onCancel={() => {
            setFullscreenOpen(false);
            setStatus('Dismissed presentation="fullscreen" overlay');
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates compact toolbar pills (`presentation="inline"`), unframed graphics (`presentation="minimal"`), parent-scoped blurred backdrops (`presentation="overlay"` with `keepMounted`), and viewport-wide boot screens (`presentation="fullscreen"`).',
      },
      source: {
        code: `import React from 'react';
import { Loader } from '@emeraldemperaur/mito-ui';

export const InlineAndOverlayLoaders = ({ isRefreshing }: { isRefreshing: boolean }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
    {/* Toolbar Inline Pill */}
    <Loader
      layout="prism"
      presentation="inline"
      design="outline"
      darkMode
      showProgress
      progress={74}
      indicatorPosition="right"
      label="Syncing Ledger"
    />

    {/* Scoped Parent Overlay */}
    <div style={{ position: 'relative', minHeight: 220, borderRadius: 18 }}>
      <div>Underlying widget content...</div>
      <Loader
        layout="twisty"
        presentation="overlay"
        loading={isRefreshing}
        keepMounted
        graphicSize={84}
        label="Recomputing Forecast..."
      />
    </div>
  </div>
);`,
      },
    },
  },
};