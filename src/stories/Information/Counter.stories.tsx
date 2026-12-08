import React, { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import {
  Counter,
  CounterGroup,
  CounterLabel,
  type CounterProps,
  type CounterHandle,
} from './Counter';
import { Button } from '../Buttons/Button';
import '../../styles/fonts.scss';


const CounterTelemetryBar: React.FC<{
  status: string;
  darkMode?: boolean;
  actions?: React.ReactNode;
}> = ({ status, darkMode = false, actions }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '12px',
      padding: '10px 18px',
      marginBottom: '20px',
      borderRadius: '12px',
      fontSize: '0.78rem',
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      backgroundColor: darkMode ? '#090d16' : '#f1f5f9',
      color: darkMode ? '#cbd5e1' : '#334155',
      border: darkMode ? '1px solid rgba(255,255,255,0.12)' : '1px solid #cbd5e1',
    }}
  >
    <div style={{ minWidth: 0, flex: '1 1 280px' }}>
      <strong style={{ color: darkMode ? '#38bdf8' : '#8b0000' }}>[Counter Telemetry]:</strong>{' '}
      {status}
    </div>
    {actions && <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>{actions}</div>}
  </div>
);


export interface CounterStoryProps extends CounterProps {
  brandLightColor?: string;
  brandDarkColor?: string;
  zeroPadDigits?: boolean;
}

const meta: Meta<CounterStoryProps> = {
  title: 'Information/Counter',
  component: Counter as React.ComponentType<any>,
  subcomponents: {
    CounterGroup: CounterGroup as React.ComponentType<any>,
    CounterLabel: CounterLabel as React.ComponentType<any>,
  },
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      story: { inline: true },
      description: {
        component:
          'Enterprise-grade 3D Flipping `Counter` & Countdown Badge supporting **5 operational modes** (`increment`, `decrement`, `countdown`, `stopwatch`, `static`), **3 rotational flip axes** (`diagonal`, `horizontal`, `vertical`), **6 geometric silhouettes** (`circle`, `pill`, `rounded`, `squircle`, `square`, `hexagon`), **4 architectural surfaces** (`material`, `outline`, `neumorphic`, `skeuomorphic`) + glossy `trueGlass`, overflow caps (`25+`), and an imperative `CounterHandle` ref API.',
      },
    },
  },
  argTypes: {
    // 1. VALUE, MODE & FORMATTING
    value: {
      control: false,
      description:
        'Controlled numeric value. Whenever this prop changes, the counter smoothly flips to reveal the updated value. Omit to run in uncontrolled mode via `defaultValue`.',
      table: { category: 'Value & Mode', type: { summary: 'number' } },
    },
    defaultValue: {
      control: { type: 'number', min: -100, max: 1000, step: 1 },
      description:
        'Initial numeric starting value when operating in uncontrolled mode (defaults to `10` when `mode="countdown"`, otherwise `0`).',
      table: { category: 'Value & Mode', defaultValue: { summary: '0' }, type: { summary: 'number' } },
    },
    mode: {
      control: 'select',
      options: ['increment', 'decrement', 'countdown', 'stopwatch', 'static'],
      description:
        "Operational behavior mode dictating how the counter mutates on click or over time (`'increment'`, `'decrement'`, `'countdown'`, `'stopwatch'`, or `'static'`).",
      table: {
        category: 'Value & Mode',
        defaultValue: { summary: "'increment'" },
        type: { summary: "'increment' | 'decrement' | 'countdown' | 'stopwatch' | 'static'" },
      },
    },
    step: {
      control: { type: 'number', min: 1, max: 50, step: 1 },
      description: 'Numeric delta applied per click, timer tick, or imperative `increment()` / `decrement()` call.',
      table: { category: 'Value & Mode', defaultValue: { summary: '1' }, type: { summary: 'number' } },
    },
    min: {
      control: { type: 'number', min: -100, max: 100, step: 1 },
      description: 'Minimum allowable numeric floor. Clamps decrements and countdowns when specified.',
      table: { category: 'Value & Mode', type: { summary: 'number' } },
    },
    max: {
      control: { type: 'number', min: 1, max: 1000, step: 1 },
      description:
        'Maximum allowable numeric ceiling. Clamps increments when specified (distinct from `overflowThreshold` which only caps display text).',
      table: { category: 'Value & Mode', type: { summary: 'number' } },
    },
    overflowThreshold: {
      control: { type: 'number', min: 1, max: 999, step: 1 },
      description:
        'Display threshold above which the badge renders `${overflowThreshold}${overflowSuffix}` (e.g., `25+` while continuing to track the true count internally).',
      table: { category: 'Value & Mode', type: { summary: 'number' } },
    },
    overflowSuffix: {
      control: 'text',
      description: 'Suffix appended when the numeric value exceeds `overflowThreshold`.',
      table: { category: 'Value & Mode', defaultValue: { summary: "'+'" }, type: { summary: 'string' } },
    },
    prefix: {
      control: 'text',
      description: "Optional string or ReactNode prepended directly before the formatted count (e.g., `'$'`, `'#'`).",
      table: { category: 'Value & Mode', type: { summary: 'ReactNode' } },
    },
    suffix: {
      control: 'text',
      description: "Optional string or ReactNode appended directly after the formatted count (e.g., `'s'`, `'%'`, `'ms'`).",
      table: { category: 'Value & Mode', type: { summary: 'ReactNode' } },
    },
    initialPlaceholder: {
      control: 'text',
      description: "Optional placeholder character/node displayed prior to the first interaction (e.g., `'?'`).",
      table: { category: 'Value & Mode', type: { summary: 'ReactNode' } },
    },
    zeroPadDigits: {
      name: 'formatValue (2-digit pad)',
      control: 'boolean',
      description: 'Virtual toggle demonstrating `formatValue={(n) => String(n).padStart(2, "0")}`.',
      table: { category: 'Value & Mode', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    formatValue: {
      control: false,
      description:
        "Custom formatter converting the numeric count into a display string or ReactNode (e.g., zero-padding `'09'` or `'01:30'`).",
      table: { category: 'Value & Mode', type: { summary: '(value: number) => ReactNode' } },
    },

    // 2. COUNTDOWN & STOPWATCH TIMER ENGINE
    autoStart: {
      control: 'boolean',
      description: "Automatically starts ticking on mount when `mode` is `'countdown'` or `'stopwatch'`.",
      table: { category: 'Timer Engine', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    intervalMs: {
      control: { type: 'range', min: 200, max: 3000, step: 100 },
      description: "Tick interval duration in milliseconds for `'countdown'` and `'stopwatch'` modes (clamped to `>= 100ms`).",
      table: { category: 'Timer Engine', defaultValue: { summary: '1000' }, type: { summary: 'number' } },
    },
    targetValue: {
      control: { type: 'number', min: 0, max: 500, step: 1 },
      description: "Target terminal value at which `'countdown'` (default `0`) or `'stopwatch'` stops and fires `onComplete`.",
      table: { category: 'Timer Engine', defaultValue: { summary: '0' }, type: { summary: 'number' } },
    },
    loop: {
      control: 'boolean',
      description: 'Automatically loops back to `defaultValue` and continues ticking after reaching `targetValue`.',
      table: { category: 'Timer Engine', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    timerClickAction: {
      control: 'inline-radio',
      options: ['toggle', 'reset', 'step', 'none'],
      description: "Action performed when clicking the counter in `'countdown'` or `'stopwatch'` mode.",
      table: {
        category: 'Timer Engine',
        defaultValue: { summary: "'toggle'" },
        type: { summary: "'toggle' | 'reset' | 'step' | 'none'" },
      },
    },

    // 3. INTERACTION & LIFECYCLE CALLBACKS
    interactive: {
      control: 'boolean',
      description: 'Enables pointer click and keyboard (`Enter`/`Space`) activation on the counter surface.',
      table: { category: 'Interaction & Callbacks', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    disabled: {
      control: 'boolean',
      description: 'Disables user interaction, pauses timers, and dims the counter with `aria-disabled` semantics.',
      table: { category: 'Interaction & Callbacks', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    onChange: {
      control: false,
      description: 'Callback fired whenever the counter value changes via click, timer tick, or imperative call.',
      table: {
        category: 'Interaction & Callbacks',
        type: { summary: '(nextValue: number, previousValue: number) => void' },
      },
    },
    onTick: {
      control: false,
      description: "Callback fired on each automatic interval tick in `'countdown'` or `'stopwatch'` mode.",
      table: { category: 'Interaction & Callbacks', type: { summary: '(currentValue: number) => void' } },
    },
    onComplete: {
      control: false,
      description: "Callback fired when `'countdown'` or `'stopwatch'` reaches `targetValue` (or when `min`/`max` boundary is hit).",
      table: { category: 'Interaction & Callbacks', type: { summary: '(finalValue: number) => void' } },
    },
    tooltipFormatter: {
      control: false,
      description: 'Custom formatter generating the native `title` tooltip string.',
      table: {
        category: 'Interaction & Callbacks',
        type: { summary: '(value: number, isRunning: boolean) => string' },
      },
    },

    // 4. 3D FLIP KINETICS & ANIMATION
    flipAnimation: {
      control: 'boolean',
      description: 'Enables the 2-phase 3D rotational flip animation when the count updates. Set to `false` for instant updates.',
      table: { category: '3D Flip Kinetics', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    flipSpeed: {
      control: { type: 'range', min: 80, max: 600, step: 20 },
      description: 'Duration in milliseconds of each half-rotation (`spin-off` and `spin-on`). Total flip duration is `flipSpeed * 2`.',
      table: { category: '3D Flip Kinetics', defaultValue: { summary: '250' }, type: { summary: 'number' } },
    },
    flipAxis: {
      control: 'inline-radio',
      options: ['diagonal', 'horizontal', 'vertical'],
      description:
        "3D rotation vector (`'diagonal'` coin-tumble, `'horizontal'` Y-axis card spin, or `'vertical'` split-flap X-axis spin).",
      table: {
        category: '3D Flip Kinetics',
        defaultValue: { summary: "'diagonal'" },
        type: { summary: "'diagonal' | 'horizontal' | 'vertical'" },
      },
    },
    animateOnMount: {
      control: 'boolean',
      description: 'Animates the initial value entrance when the component first mounts.',
      table: { category: '3D Flip Kinetics', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    flipPeakColor: {
      control: 'color',
      description: 'Optional peak accent color flashed at the `180deg` apex of `spin-off`.',
      table: { category: '3D Flip Kinetics', type: { summary: 'string' } },
    },
    flipMidColor: {
      control: 'color',
      description: 'Optional shadow/inversion color flashed at the start of `spin-on`.',
      table: { category: '3D Flip Kinetics', type: { summary: 'string' } },
    },

    // 5. SHAPE, DIMENSIONS & TYPOGRAPHY
    shape: {
      control: 'select',
      options: ['circle', 'pill', 'rounded', 'squircle', 'square', 'hexagon'],
      description: 'Geometric silhouette of the counter badge.',
      table: {
        category: 'Shape & Dimensions',
        defaultValue: { summary: "'circle'" },
        type: { summary: "'circle' | 'pill' | 'rounded' | 'squircle' | 'square' | 'hexagon'" },
      },
    },
    width: {
      control: { type: 'range', min: 56, max: 220, step: 4 },
      description: "Explicit width of the counter (accepts `number` in px or CSS string like `'6.5rem'` in code).",
      table: {
        category: 'Shape & Dimensions',
        defaultValue: { summary: "'clamp(4.5rem, 10vw, 6.5rem)'" },
        type: { summary: 'string | number' },
      },
    },
    height: {
      control: { type: 'range', min: 48, max: 220, step: 4 },
      description: 'Explicit height of the counter (defaults to matching `width` for non-pill shapes).',
      table: {
        category: 'Shape & Dimensions',
        defaultValue: { summary: "'clamp(4.5rem, 10vw, 6.5rem)'" },
        type: { summary: 'string | number' },
      },
    },
    fontSize: {
      control: 'text',
      description: 'Optional explicit CSS `font-size` override for the digits (auto-scales to `38%` of `height` when omitted).',
      table: { category: 'Shape & Dimensions', type: { summary: 'string | number' } },
    },
    fontFamily: {
      control: 'text',
      description: 'Custom CSS `font-family` string applied to the counter digits and label.',
      table: {
        category: 'Shape & Dimensions',
        defaultValue: { summary: '"Bodoni Moda Variable", -apple-system, BlinkMacSystemFont, sans-serif' },
        type: { summary: 'string' },
      },
    },
    label: {
      control: 'text',
      description: 'Optional caption or status label rendered neatly beneath the counter.',
      table: { category: 'Shape & Dimensions', type: { summary: 'ReactNode' } },
    },

    // 6. MULTI-VARIANT DESIGN, THEME & TRUEGLASS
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
    trueGlass: {
      control: 'boolean',
      description: 'Enables a realistic glossy translucent frosted glass aesthetic with specular rim highlights and subtle grain.',
      table: { category: 'Design & Theming', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    dropShadow: {
      control: 'text',
      description: 'Explicit CSS `box-shadow` string overriding the default variant drop shadow.',
      table: { category: 'Design & Theming', type: { summary: 'string' } },
    },
    darkMode: {
      control: 'boolean',
      description: 'Forces dark mode rendering independent of global UI context.',
      table: { category: 'Design & Theming', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    darkModeColors: {
      control: false,
      description: 'Dynamic light/dark brand accent colors overriding global UI context tokens.',
      table: { category: 'Design & Theming', type: { summary: '{ light: string; dark: string }' } },
    },
    brandLightColor: {
      name: 'darkModeColors.light',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.light`.',
      table: { category: 'Design & Theming', type: { summary: 'string' } },
    },
    brandDarkColor: {
      name: 'darkModeColors.dark',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.dark`.',
      table: { category: 'Design & Theming', type: { summary: 'string' } },
    },
    backgroundColor: {
      control: 'color',
      description: 'Explicit counter surface background color override for light mode contexts.',
      table: { category: 'Design & Theming', type: { summary: 'string' } },
    },
    darkBackgroundColor: {
      control: 'color',
      description: 'Explicit counter surface background color override specifically for dark mode contexts.',
      table: { category: 'Design & Theming', type: { summary: 'string' } },
    },
    textColor: {
      control: 'color',
      description: 'Explicit digit and foreground text color override for light mode contexts.',
      table: { category: 'Design & Theming', type: { summary: 'string' } },
    },
    darkTextColor: {
      control: 'color',
      description: 'Explicit digit and foreground text color override specifically for dark mode contexts.',
      table: { category: 'Design & Theming', type: { summary: 'string' } },
    },
    elevation: {
      control: { type: 'range', min: 2, max: 20, step: 1 },
      description: 'Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic shadow spread and offset.',
      table: { category: '3D Extrusion (Neu/Skeuo)', defaultValue: { summary: '8' }, type: { summary: 'number' } },
    },
    neuIntensity: {
      control: { type: 'range', min: 0.1, max: 2, step: 0.1 },
      description: 'Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity.',
      table: { category: '3D Extrusion (Neu/Skeuo)', defaultValue: { summary: '1' }, type: { summary: 'number' } },
    },
    lightSource: {
      control: 'select',
      options: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
      description: 'Global lighting direction dictating X/Y shadow trajectories for Neumorphic and Skeuomorphic variants.',
      table: {
        category: '3D Extrusion (Neu/Skeuo)',
        defaultValue: { summary: "'top-left'" },
        type: { summary: "'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'" },
      },
    },

    // 7. UNIVERSAL ATTRIBUTES
    asChild: {
      control: 'boolean',
      description: 'Delegates rendering of the interactive counter element to its immediate child via Radix Slot.',
      table: { category: 'Universal Attributes', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    id: {
      control: 'text',
      description: 'Standard HTML `id` attribute applied to the counter element.',
      table: { category: 'Universal Attributes', type: { summary: 'string' } },
    },
    className: {
      control: 'text',
      description: 'Standard CSS class name appended directly to the counter badge.',
      table: { category: 'Universal Attributes', type: { summary: 'string' } },
    },
    style: {
      control: false,
      description: 'Inline React `CSSProperties` applied to the counter badge.',
      table: { category: 'Universal Attributes', type: { summary: 'React.CSSProperties' } },
    },
    title: {
      control: 'text',
      description: 'Native HTML `title` tooltip override (takes precedence over `tooltipFormatter`).',
      table: { category: 'Universal Attributes', type: { summary: 'string' } },
    },
  },
  args: {
    defaultValue: 0,
    mode: 'increment',
    step: 1,
    overflowThreshold: 25,
    overflowSuffix: '+',
    autoStart: true,
    intervalMs: 1000,
    targetValue: 0,
    loop: false,
    timerClickAction: 'toggle',
    interactive: true,
    disabled: false,
    flipAnimation: true,
    flipSpeed: 250,
    flipAxis: 'diagonal',
    animateOnMount: false,
    shape: 'circle',
    width: 108,
    height: 108,
    label: 'Interactive Counter',
    design: 'skeuomorphic',
    trueGlass: false,
    darkMode: false,
    elevation: 8,
    neuIntensity: 1,
    lightSource: 'top-left',
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    asChild: false,
    zeroPadDigits: false,
  },
};

export default meta;
type Story = StoryObj<CounterStoryProps>;

// ---------------------------------------------------------------------------
// 1. INTERACTIVE PLAYGROUND (ALL PROPS + IMPERATIVE CounterHandle CONTROLS)
// ---------------------------------------------------------------------------
export const Playground: Story = {
  render: ({ brandLightColor, brandDarkColor, zeroPadDigits, ...args }) => {
    const counterRef = useRef<CounterHandle>(null);
    const [telemetry, setTelemetry] = useState(
      'Click the counter badge or use the imperative CounterHandle buttons to test 3D flip kinetics.'
    );

    const isDark = Boolean(args.darkMode);

    return (
      <div
        style={{
          padding: '28px',
          borderRadius: '20px',
          background: args.trueGlass
            ? isDark
              ? 'radial-gradient(circle at 20% 25%, rgba(139, 0, 0, 0.5) 0%, transparent 45%), radial-gradient(circle at 80% 75%, rgba(56, 189, 248, 0.35) 0%, transparent 48%), #090d16'
              : 'linear-gradient(135deg, #e0f2fe 0%, #f1f5f9 50%, #fce7f3 100%)'
            : isDark
              ? '#14171f'
              : '#e6ebf2',
        }}
      >
        <CounterTelemetryBar
          darkMode={isDark}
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
                onClick={() => counterRef.current?.increment()}
              >
                + Increment
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#334155"
                textColor="#ffffff"
                darkBackgroundColor="#475569"
                darkTextColor="#f8fafc"
                onClick={() => counterRef.current?.decrement()}
              >
                - Decrement
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#8b0000"
                textColor="#ffffff"
                darkBackgroundColor="#8b0000"
                darkTextColor="#ffffff"
                onClick={() => {
                  counterRef.current?.reset();
                  setTelemetry('counterRef.current.reset() invoked.');
                }}
              >
                Reset
              </Button>
            </>
          }
        />

        <div style={{ display: 'flex', justifyContent: 'center', padding: '24px 0' }}>
          <Counter
            ref={counterRef}
            key={`${args.mode}-${args.defaultValue}-${args.initialPlaceholder ?? 'none'}`}
            {...args}
            darkModeColors={
              brandLightColor || brandDarkColor
                ? { light: brandLightColor || '#8b0000', dark: brandDarkColor || '#38bdf8' }
                : undefined
            }
            formatValue={
              zeroPadDigits ? (n) => String(n).padStart(2, '0') : undefined
            }
            onChange={(next, prev) =>
              setTelemetry(`onChange(next=${next}, prev=${prev}) • mode="${args.mode}"`)
            }
            onTick={(cur) => setTelemetry(`onTick(currentValue=${cur})`)}
            onComplete={(finalVal) =>
              setTelemetry(`onComplete(finalValue=${finalVal}) — Terminal boundary reached!`)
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
          'Interactive workbench exposing every `Counter` prop via Storybook controls alongside imperative `CounterHandle` actions (`increment`, `decrement`, `reset`).',
      },
      source: {
        code: `import React, { useRef } from 'react';
import { Counter, type CounterHandle } from '@emeraldemperaur/mito-ui';

export const InteractiveCounter = () => {
  const counterRef = useRef<CounterHandle>(null);

  return (
    <Counter
      ref={counterRef}
      design="skeuomorphic"
      shape="circle"
      mode="increment"
      defaultValue={0}
      overflowThreshold={25}
      width={108}
      height={108}
      label="Interactive Counter"
      onChange={(next, prev) => console.log(\`Count changed: \${prev} -> \${next}\`)}
    />
  );
};`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 2. CLASSIC CLICK COUNTER (CODEPEN ADAPTATION: 25+ CAP & '?' INITIAL STATE)
// ---------------------------------------------------------------------------
export const ClassicClickCounter: Story = {
  render: () => {
    const [status, setStatus] = useState(
      'Click the crimson badge to flip from "?" to 1, 2, ... up to the 25+ overflow cap.'
    );

    return (
      <div style={{ padding: '28px', backgroundColor: '#f8fafc', borderRadius: '20px' }}>
        <CounterTelemetryBar status={status} />
        <div style={{ display: 'flex', justifyContent: 'center', padding: '20px 0' }}>
          <Counter
            design="skeuomorphic"
            shape="circle"
            defaultValue={0}
            initialPlaceholder="?"
            overflowThreshold={25}
            backgroundColor="#8b0000"
            textColor="#ffffff"
            flipPeakColor="#ef4444"
            flipMidColor="#09090b"
            width={116}
            height={116}
            label="Unread Messages"
            tooltipFormatter={(n) => `You have ${n} new messages`}
            onChange={(next) =>
              setStatus(
                next > 25
                  ? `True count is ${next} (displayed as "25+" due to overflowThreshold={25})`
                  : `Updated count: ${next}`
              )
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
          'Signature CodePen-inspired 3D diagonal coin-tumble click counter starting at `initialPlaceholder="?"`, flashing `flipPeakColor="#ef4444"` and `flipMidColor="#09090b"` mid-rotation, and capping display text at `25+`.',
      },
      source: {
        code: `import React from 'react';
import { Counter } from '@emeraldemperaur/mito-ui';

export const MessageClickCounter = () => (
  <Counter
    design="skeuomorphic"
    shape="circle"
    defaultValue={0}
    initialPlaceholder="?"
    overflowThreshold={25}
    backgroundColor="#8b0000"
    textColor="#ffffff"
    flipPeakColor="#ef4444"
    flipMidColor="#09090b"
    width={116}
    height={116}
    label="Unread Messages"
    tooltipFormatter={(n) => \`You have \${n} new messages\`}
    onChange={(next) => console.log('Updated count:', next)}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 3. UAV / AEROSPACE: AUTONOMOUS LAUNCH COUNTDOWN (TRUEGLASS + IMPERATIVE)
// ---------------------------------------------------------------------------
export const UAVLaunchCountdown: Story = {
  render: () => {
    const countdownRef = useRef<CounterHandle>(null);
    const [status, setStatus] = useState(
      'Autonomous UAV VTOL Launch Sequence — click the counter to pause/resume, or use Flight Deck controls.'
    );

    return (
      <div
        style={{
          padding: '32px',
          borderRadius: '24px',
          background:
            'radial-gradient(circle at 20% 25%, rgba(14, 165, 233, 0.35) 0%, transparent 48%), radial-gradient(circle at 80% 75%, rgba(16, 185, 129, 0.25) 0%, transparent 45%), linear-gradient(135deg, #070b14 0%, #0f172a 100%)',
        }}
      >
        <CounterTelemetryBar
          darkMode
          status={status}
          actions={
            <>
              <Button
                variant="material"
                darkMode
                backgroundColor="#10b981"
                darkBackgroundColor="#10b981"
                textColor="#090d16"
                darkTextColor="#090d16"
                onClick={() => {
                  countdownRef.current?.start();
                  setStatus('Flight Deck: Launch sequence resumed.');
                }}
              >
                Resume
              </Button>
              <Button
                variant="material"
                darkMode
                backgroundColor="#f59e0b"
                darkBackgroundColor="#f59e0b"
                textColor="#090d16"
                darkTextColor="#090d16"
                onClick={() => {
                  countdownRef.current?.pause();
                  setStatus('Flight Deck: Launch hold engaged.');
                }}
              >
                Hold
              </Button>
              <Button
                variant="material"
                darkMode
                backgroundColor="#38bdf8"
                darkBackgroundColor="#38bdf8"
                textColor="#090d16"
                darkTextColor="#090d16"
                onClick={() => {
                  countdownRef.current?.reset();
                  setStatus('Flight Deck: Countdown reset to T-10s.');
                }}
              >
                Reset T-10s
              </Button>
            </>
          }
        />

        <div style={{ display: 'flex', justifyContent: 'center', padding: '24px 0' }}>
          <Counter
            ref={countdownRef}
            mode="countdown"
            defaultValue={10}
            targetValue={0}
            intervalMs={1000}
            autoStart
            timerClickAction="toggle"
            design="neumorphic"
            trueGlass
            darkMode
            shape="squircle"
            width={128}
            height={128}
            prefix="T-"
            suffix="s"
            flipAxis="vertical"
            flipPeakColor="#0284c7"
            flipMidColor="#090d16"
            label="UAV VTOL Launch"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            formatValue={(n) => String(n).padStart(2, '0')}
            onTick={(n) => setStatus(`Telemetry: T-${String(n).padStart(2, '0')}s — Rotors armed.`)}
            onComplete={() => setStatus('LIFTOFF! Autonomous UAV cleared launch pad.')}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'UAV flight-deck countdown (`mode="countdown"`, `10` down to `0`) rendered with glossy `trueGlass`, `shape="squircle"`, mechanical `flipAxis="vertical"`, zero-padded `formatValue`, and imperative `start()` / `pause()` / `reset()` controls.',
      },
      source: {
        code: `import React, { useRef } from 'react';
import { Counter, type CounterHandle } from '@emeraldemperaur/mito-ui';

export const UAVLaunchCountdown = () => {
  const counterRef = useRef<CounterHandle>(null);

  return (
    <Counter
      ref={counterRef}
      mode="countdown"
      defaultValue={10}
      targetValue={0}
      intervalMs={1000}
      autoStart
      timerClickAction="toggle"
      design="neumorphic"
      trueGlass
      darkMode
      shape="squircle"
      width={128}
      height={128}
      prefix="T-"
      suffix="s"
      flipAxis="vertical"
      label="UAV VTOL Launch"
      formatValue={(n) => String(n).padStart(2, '0')}
      onComplete={() => console.log('Liftoff!')}
    />
  );
};`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 4. AI & LLM OPS: LIVE INFERENCE TELEMETRY CLUSTER (CONTROLLED + STOPWATCH)
// ---------------------------------------------------------------------------
export const AIInferenceTelemetry: Story = {
  render: () => {
    const [tokensPerSec, setTokensPerSec] = useState(148);
    const [activeShards, setActiveShards] = useState(12);
    const [status, setStatus] = useState(
      'Click "Simulate Inference Burst" to trigger synchronized controlled 3D flips across AI telemetry nodes.'
    );

    const simulateBurst = () => {
      const nextTps = Math.floor(110 + Math.random() * 140);
      const nextShards = Math.floor(8 + Math.random() * 16);
      setTokensPerSec(nextTps);
      setActiveShards(nextShards);
      setStatus(`Cluster burst: ${nextTps} tok/s across ${nextShards} active vector shards.`);
    };

    return (
      <div style={{ padding: '28px', backgroundColor: '#090d16', borderRadius: '20px' }}>
        <CounterTelemetryBar
          darkMode
          status={status}
          actions={
            <Button
              variant="material"
              darkMode
              backgroundColor="#38bdf8"
              darkBackgroundColor="#38bdf8"
              textColor="#090d16"
              darkTextColor="#090d16"
              onClick={simulateBurst}
            >
              Simulate Inference Burst
            </Button>
          }
        />

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '32px',
            padding: '20px 0',
          }}
        >
          <Counter
            value={tokensPerSec}
            mode="static"
            interactive={false}
            design="outline"
            shape="pill"
            darkMode
            darkModeColors={{ light: '#38bdf8', dark: '#38bdf8' }}
            width="9rem"
            height="4rem"
            suffix="t/s"
            flipAxis="horizontal"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            label="Throughput"
          />

          <Counter
            value={activeShards}
            mode="static"
            interactive={false}
            design="skeuomorphic"
            shape="hexagon"
            darkMode
            darkBackgroundColor="#1e1b4b"
            darkTextColor="#c4b5fd"
            flipPeakColor="#7c3aed"
            width={112}
            height={112}
            flipAxis="diagonal"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            label="Vector Shards"
          />

          <Counter
            mode="stopwatch"
            defaultValue={1}
            targetValue={99}
            intervalMs={1200}
            autoStart
            loop
            design="material"
            shape="rounded"
            darkMode
            darkBackgroundColor="#0f172a"
            darkTextColor="#10b981"
            width={104}
            height={104}
            prefix="#"
            flipAxis="vertical"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            label="Agent Epoch"
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'AI observability strip combining controlled `mode="static"` telemetry badges (`pill` Throughput & `hexagon` Vector Shards) with a looping `mode="stopwatch"` Agent Epoch counter.',
      },
      source: {
        code: `import React from 'react';
import { Counter } from '@emeraldemperaur/mito-ui';

export const AITelemetryStrip = ({ tokensPerSec, activeShards }: { tokensPerSec: number; activeShards: number }) => (
  <div style={{ display: 'flex', gap: '24px' }}>
    <Counter value={tokensPerSec} mode="static" interactive={false} design="outline" shape="pill" darkMode suffix="t/s" label="Throughput" />
    <Counter value={activeShards} mode="static" interactive={false} design="skeuomorphic" shape="hexagon" darkMode label="Vector Shards" />
    <Counter mode="stopwatch" defaultValue={1} targetValue={99} loop design="material" shape="rounded" darkMode prefix="#" label="Agent Epoch" />
  </div>
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 5. QUANT FINANCE: HFT EXECUTION DESK & RISK ALERTS (PILL + SPLIT-FLAP)
// ---------------------------------------------------------------------------
export const FinanceHFTDesk: Story = {
  render: () => {
    const [unreadAlerts, setUnreadAlerts] = useState(96);
    const [basisPoints, setBasisPoints] = useState(14);
    const [status, setStatus] = useState(
      'Click "Inject Risk Alert" to watch the controlled pill badge cross overflowThreshold={99} into "99+".'
    );

    return (
      <div style={{ padding: '28px', backgroundColor: '#0b0f19', borderRadius: '20px' }}>
        <CounterTelemetryBar
          darkMode
          status={status}
          actions={
            <>
              <Button
                variant="material"
                darkMode
                backgroundColor="#ef4444"
                darkBackgroundColor="#ef4444"
                textColor="#ffffff"
                darkTextColor="#ffffff"
                onClick={() => {
                  setUnreadAlerts((n) => n + 2);
                  setStatus(`Risk Desk: ${unreadAlerts + 2} active margin alerts.`);
                }}
              >
                +2 Risk Alerts
              </Button>
              <Button
                variant="material"
                darkMode
                backgroundColor="#10b981"
                darkBackgroundColor="#10b981"
                textColor="#090d16"
                darkTextColor="#090d16"
                onClick={() => {
                  const next = Math.max(2, basisPoints + (Math.random() > 0.5 ? 3 : -2));
                  setBasisPoints(next);
                  setStatus(`Spread updated to ${next} bps.`);
                }}
              >
                Tick Spread
              </Button>
            </>
          }
        />

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '36px',
            padding: '20px 0',
          }}
        >
          <Counter
            value={unreadAlerts}
            mode="static"
            interactive={false}
            design="outline"
            shape="pill"
            width="6.5rem"
            height="3.25rem"
            overflowThreshold={99}
            darkMode
            darkModeColors={{ light: '#ef4444', dark: '#ef4444' }}
            label="Risk Alerts"
          />

          <Counter
            value={basisPoints}
            mode="static"
            interactive={false}
            design="material"
            shape="square"
            darkMode
            darkBackgroundColor="#111827"
            darkTextColor="#10b981"
            width={116}
            height={88}
            suffix="bp"
            flipAxis="vertical"
            flipSpeed={180}
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            label="Bid/Ask Spread"
          />

          <Counter
            mode="countdown"
            defaultValue={30}
            targetValue={0}
            intervalMs={1000}
            loop
            autoStart
            design="skeuomorphic"
            shape="rounded"
            darkMode
            darkBackgroundColor="#171c28"
            darkTextColor="#fbbf24"
            width={104}
            height={88}
            suffix="s"
            flipAxis="vertical"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            label="Auction Window"
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Quantitative trading desk pairing a controlled `outline` `pill` Risk Alert badge (`overflowThreshold={99}`), a fast `180ms` split-flap Bid/Ask Spread display, and a looping 30-second Auction Window countdown.',
      },
      source: {
        code: `import React from 'react';
import { Counter } from '@emeraldemperaur/mito-ui';

export const RiskAlertPill = ({ unreadAlerts }: { unreadAlerts: number }) => (
  <Counter
    value={unreadAlerts}
    mode="static"
    interactive={false}
    design="outline"
    shape="pill"
    width="6.5rem"
    height="3.25rem"
    overflowThreshold={99}
    darkMode
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 6. ROBOTICS: 6-DOF ACTUATOR CALIBRATION (NEUMORPHIC + MIN/MAX + DISABLED)
// ---------------------------------------------------------------------------
export const RoboticsActuatorCalibration: Story = {
  render: () => {
    const torqueRef = useRef<CounterHandle>(null);
    const [eStop, setEStop] = useState(false);
    const [status, setStatus] = useState(
      'Click the porcelain Neumorphic counter to step servo torque by +5% (clamped 0%–100%), or engage E-Stop.'
    );

    return (
      <div style={{ padding: '32px', backgroundColor: '#e6ebf2', borderRadius: '22px' }}>
        <CounterTelemetryBar
          status={status}
          actions={
            <>
              <Button
                variant="material"
                backgroundColor={eStop ? '#10b981' : '#dc2626'}
                textColor="#ffffff"
                onClick={() => {
                  setEStop((prev) => !prev);
                  setStatus(!eStop ? 'E-STOP ENGAGED — Actuator counter locked.' : 'E-Stop cleared.');
                }}
              >
                {eStop ? 'Clear E-Stop' : 'Engage E-Stop'}
              </Button>
              <Button
                variant="material"
                backgroundColor="#0f172a"
                textColor="#ffffff"
                onClick={() => {
                  torqueRef.current?.setValue(50);
                  setStatus('Imperative setValue(50) → Calibrated to nominal 50% torque.');
                }}
              >
                Nominal 50%
              </Button>
            </>
          }
        />

        <div style={{ display: 'flex', justifyContent: 'center', padding: '20px 0' }}>
          <CounterGroup>
            <Counter
              ref={torqueRef}
              design="neumorphic"
              shape="squircle"
              mode="increment"
              defaultValue={25}
              step={5}
              min={0}
              max={100}
              disabled={eStop}
              backgroundColor="#e6ebf2"
              textColor="#0f172a"
              elevation={10}
              neuIntensity={1.1}
              lightSource="top-left"
              width={120}
              height={120}
              suffix="%"
              flipAxis="horizontal"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              onChange={(next) => setStatus(`Joint-4 Servo Torque stepped to ${next}%.`)}
              onComplete={(val) => setStatus(`Torque ceiling reached (${val}%).`)}
            />
            <CounterLabel>Joint-4 Servo Torque</CounterLabel>
          </CounterGroup>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Robotics actuator calibration control using `design="neumorphic"` on `#e6ebf2` porcelain, `step={5}`, `min={0}`, `max={100}`, `disabled` E-Stop locking, and composite `CounterGroup` + `CounterLabel`.',
      },
      source: {
        code: `import React, { useRef, useState } from 'react';
import { Counter, CounterGroup, CounterLabel, type CounterHandle } from '@emeraldemperaur/mito-ui';

export const ServoTorqueControl = () => {
  const torqueRef = useRef<CounterHandle>(null);
  const [eStop, setEStop] = useState(false);

  return (
    <CounterGroup>
      <Counter
        ref={torqueRef}
        design="neumorphic"
        shape="squircle"
        defaultValue={25}
        step={5}
        min={0}
        max={100}
        disabled={eStop}
        backgroundColor="#e6ebf2"
        suffix="%"
        flipAxis="horizontal"
      />
      <CounterLabel>Joint-4 Servo Torque</CounterLabel>
    </CounterGroup>
  );
};`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 7. DESIGN VARIANTS & 6 GEOMETRIC SHAPES MATRIX
// ---------------------------------------------------------------------------
export const DesignAndShapeMatrix: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <div
        style={{
          padding: '28px',
          borderRadius: '20px',
          backgroundColor: '#e6ebf2',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '28px',
        }}
      >
        <Counter design="material" shape="circle" defaultValue={12} label="Material • Circle" />
        <Counter design="outline" shape="pill" defaultValue={48} label="Outline • Pill" />
        <Counter
          design="neumorphic"
          shape="squircle"
          backgroundColor="#e6ebf2"
          defaultValue={7}
          label="Neumorphic • Squircle"
        />
        <Counter
          design="skeuomorphic"
          shape="rounded"
          backgroundColor="#e6ebf2"
          defaultValue={99}
          label="Skeuomorphic • Rounded"
        />
        <Counter
          design="material"
          shape="square"
          backgroundColor="#0f172a"
          defaultValue={3}
          flipAxis="vertical"
          label="Square • Vertical"
        />
        <Counter
          design="skeuomorphic"
          shape="hexagon"
          backgroundColor="#1e3a8a"
          textColor="#ffffff"
          defaultValue={64}
          flipAxis="horizontal"
          label="Hexagon • Horizontal"
        />
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Side-by-side matrix of all 4 `design` variants (`material`, `outline`, `neumorphic`, `skeuomorphic`), all 6 `shape` silhouettes (`circle`, `pill`, `rounded`, `squircle`, `square`, `hexagon`), and all 3 `flipAxis` vectors.',
      },
      source: {
        code: `import React from 'react';
import { Counter } from '@emeraldemperaur/mito-ui';

export const CounterMatrix = () => (
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px' }}>
    <Counter design="material" shape="circle" defaultValue={12} label="Material" />
    <Counter design="outline" shape="pill" defaultValue={48} label="Outline" />
    <Counter design="neumorphic" shape="squircle" defaultValue={7} label="Neumorphic" />
    <Counter design="skeuomorphic" shape="rounded" defaultValue={99} label="Skeuomorphic" />
    <Counter design="material" shape="square" defaultValue={3} flipAxis="vertical" label="Square" />
    <Counter design="skeuomorphic" shape="hexagon" defaultValue={64} flipAxis="horizontal" label="Hexagon" />
  </div>
);`,
      },
    },
  },
};