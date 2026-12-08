import React, { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import {
  PillCard,
  PillCardRoot,
  PillCardGrid,
  PillCardMedia,
  PillCardContent,
  PillCardHeader,
  PillCardFooter,
  PillCardTitle,
  PillCardSubtitle,
  PillCardText,
  PillCardBadge,
  type PillCardProps,
} from './PillCard';
import { Button } from '../Buttons/Button';
import { Icon } from '../../components/icons/Icons';
import '../../styles/fonts.scss';

const makeHardwareFallbackSvg = (
  label: string,
  sub: string,
  c1: string,
  c2: string,
  accent: string
): string => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="45%" r="52%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="${c2}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="640" height="640" fill="url(#bg)"/>
    <rect width="640" height="640" fill="url(#glow)"/>
    <g stroke="rgba(255,255,255,0.14)" stroke-width="2" fill="none">
      <circle cx="320" cy="290" r="130"/>
      <circle cx="320" cy="290" r="88" stroke="${accent}" stroke-opacity="0.6" stroke-dasharray="10 8"/>
      <line x1="140" y1="290" x2="500" y2="290"/>
      <line x1="320" y1="110" x2="320" y2="470"/>
    </g>
    <circle cx="320" cy="290" r="16" fill="${accent}"/>
    <text x="320" y="486" fill="#ffffff" font-family="ui-monospace, monospace" font-weight="800" font-size="26" text-anchor="middle" letter-spacing="3">${label}</text>
    <text x="320" y="518" fill="rgba(255,255,255,0.7)" font-family="ui-monospace, monospace" font-weight="600" font-size="15" text-anchor="middle" letter-spacing="2">${sub}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

interface DomainImageAsset {
  url: string;
  alt: string;
  fallback: string;
}

type DomainAssetKey =
  | 'edgePatchCables'
  | 'kmsServerBlades'
  | 'glacierDataAisle'
  | 'opticalLightMatrix'
  | 'siliconComputeDie'
  | 'switchFabricBay'
  | 'cinemaStreamArt';

const DOMAIN_MEDIA_ASSETS: Record<DomainAssetKey, DomainImageAsset> = {
  edgePatchCables: {
    // Ethernet & patch-bay network cabling close-up
    url: 'https://images.pexels.com/photos/159304/network-cable-ethernet-computer-159304.jpeg?auto=compress&cs=tinysrgb&w=800',
    alt: 'Ethernet and fiber-optic patch cables connected to an edge network switch',
    fallback: makeHardwareFallbackSvg('EDGE MESH', '400GBE PATCH FABRIC', '#0c4a6e', '#090d16', '#38bdf8'),
  },
  kmsServerBlades: {
    // Illuminated rack-mount server blades & status LEDs
    url: 'https://images.pexels.com/photos/1148820/pexels-photo-1148820.jpeg?auto=compress&cs=tinysrgb&w=800',
    alt: 'Illuminated enterprise server rack blades inside a hardware security enclave',
    fallback: makeHardwareFallbackSvg('KMS VAULT', 'HSM ENCLAVE RACK', '#1e1b4b', '#090d16', '#f59e0b'),
  },
  glacierDataAisle: {
    // Symmetrical cold-aisle data center server racks
    url: 'https://images.pexels.com/photos/325229/pexels-photo-325229.jpeg?auto=compress&cs=tinysrgb&w=800',
    alt: 'Cold-aisle enterprise data center server cabinets for archival storage',
    fallback: makeHardwareFallbackSvg('COLD ARCHIVE', 'GLACIER VAULT AISLE', '#0f172a', '#020617', '#60a5fa'),
  },
  opticalLightMatrix: {
    // High-speed blue optical light-stream network nodes
    url: 'https://images.pexels.com/photos/373543/pexels-photo-373543.jpeg?auto=compress&cs=tinysrgb&w=800',
    alt: 'High-speed optical telemetry light streams and photonics matrix',
    fallback: makeHardwareFallbackSvg('PHOTONICS', 'SPECTRAL TELEMETRY', '#172554', '#3b0764', '#c084fc'),
  },
  siliconComputeDie: {
    // Macro PCB motherboard traces & silicon processor socket
    url: 'https://images.pexels.com/photos/2582937/pexels-photo-2582937.jpeg?auto=compress&cs=tinysrgb&w=800',
    alt: 'Silicon processor die and high-density printed circuit board traces',
    fallback: makeHardwareFallbackSvg('TENSOR NODE', 'H100 PCB MATRIX', '#064e3b', '#090d16', '#10b981'),
  },
  switchFabricBay: {
    // Data center top-of-rack network switch & structured cabling
    url: 'https://images.pexels.com/photos/2881229/pexels-photo-2881229.jpeg?auto=compress&cs=tinysrgb&w=800',
    alt: 'Structured top-of-rack switch ports and data center patch bay',
    fallback: makeHardwareFallbackSvg('TOR SWITCH', 'RDMA INFINIBAND', '#1e293b', '#090d16', '#38bdf8'),
  },
  cinemaStreamArt: {
    // Wakanda 4K widescreen cinema key art for home media server capsules
    url: 'https://image.tmdb.org/t/p/w780/b6ZJZHUdMEFECvGiDpJjlfUWela.jpg',
    alt: '4K HDR home media server cinema stream preview',
    fallback: makeHardwareFallbackSvg('4K DIRECT', 'HEVC DOLBY VISION', '#3b0764', '#090d16', '#a855f7'),
  },
};

const IMAGE_PRESET_CATALOG = {
  'Edge Network Patch Cables': DOMAIN_MEDIA_ASSETS.edgePatchCables.url,
  'HSM Server Rack Blades': DOMAIN_MEDIA_ASSETS.kmsServerBlades.url,
  'Data Center Cold-Aisle Racks': DOMAIN_MEDIA_ASSETS.glacierDataAisle.url,
  'Optical Telemetry Light Matrix': DOMAIN_MEDIA_ASSETS.opticalLightMatrix.url,
  'Silicon Processor & PCB Die': DOMAIN_MEDIA_ASSETS.siliconComputeDie.url,
  'Top-of-Rack Switch Fabric': DOMAIN_MEDIA_ASSETS.switchFabricBay.url,
  '4K Media Server Cinema Art': DOMAIN_MEDIA_ASSETS.cinemaStreamArt.url,
  'None (Two-Tone Cap Only)': '',
} as const;

const probeImage = (url: string): Promise<boolean> =>
  new Promise((resolve) => {
    if (typeof window === 'undefined' || !url || url.startsWith('data:')) {
      resolve(Boolean(url));
      return;
    }
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });

/** Resolves verified domain photography with a matching vector hardware diagram fallback if offline */
const useDomainAssetMap = () => {
  const [resolved, setResolved] = useState<Record<DomainAssetKey, string>>(() => ({
    edgePatchCables: DOMAIN_MEDIA_ASSETS.edgePatchCables.url,
    kmsServerBlades: DOMAIN_MEDIA_ASSETS.kmsServerBlades.url,
    glacierDataAisle: DOMAIN_MEDIA_ASSETS.glacierDataAisle.url,
    opticalLightMatrix: DOMAIN_MEDIA_ASSETS.opticalLightMatrix.url,
    siliconComputeDie: DOMAIN_MEDIA_ASSETS.siliconComputeDie.url,
    switchFabricBay: DOMAIN_MEDIA_ASSETS.switchFabricBay.url,
    cinemaStreamArt: DOMAIN_MEDIA_ASSETS.cinemaStreamArt.url,
  }));

  useEffect(() => {
    let cancelled = false;
    const keys = Object.keys(DOMAIN_MEDIA_ASSETS) as DomainAssetKey[];

    void Promise.all(
      keys.map(async (key) => {
        const asset = DOMAIN_MEDIA_ASSETS[key];
        const ok = await probeImage(asset.url);
        return [key, ok ? asset.url : asset.fallback] as const;
      })
    ).then((entries) => {
      if (!cancelled) {
        setResolved(Object.fromEntries(entries) as Record<DomainAssetKey, string>);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return resolved;
};

type MediaContentPresetKey = 'none' | 'uptimeMetric' | 'latencyMetric' | 'rocketIcon' | 'nodeTag';

const MEDIA_CONTENT_PRESETS: Record<MediaContentPresetKey, React.ReactNode | undefined> = {
  none: undefined,
  uptimeMetric: (
    <div style={{ lineHeight: 1.1 }}>
      <strong style={{ fontSize: '1.45rem', letterSpacing: '-0.03em', display: 'block' }}>
        99.98%
      </strong>
      <span style={{ fontSize: '0.66rem', opacity: 0.82, letterSpacing: '0.08em' }}>SLA</span>
    </div>
  ),
  latencyMetric: (
    <div style={{ lineHeight: 1.1 }}>
      <strong style={{ fontSize: '1.4rem', fontFamily: 'ui-monospace, monospace', display: 'block' }}>
        14ms
      </strong>
      <span style={{ fontSize: '0.66rem', opacity: 0.82, letterSpacing: '0.08em' }}>P95 RTT</span>
    </div>
  ),
  rocketIcon: <Icon name="rocket" width="32" height="32" color="currentColor" />,
  nodeTag: (
    <span
      style={{
        padding: '0.24rem 0.6rem',
        borderRadius: '999px',
        background: 'rgba(9, 13, 22, 0.76)',
        border: '1px solid rgba(255,255,255,0.3)',
        color: '#ffffff',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: '0.7rem',
        fontWeight: 700,
        letterSpacing: '0.06em',
      }}
    >
      NODE-04
    </span>
  ),
};


const PillTelemetryBar: React.FC<{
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
      <strong style={{ color: darkMode ? '#38bdf8' : '#2563eb' }}>[PillCard Telemetry]:</strong>{' '}
      {status}
    </div>
    {actions && <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>{actions}</div>}
  </div>
);


export interface PillCardStoryProps extends PillCardProps {
  customImageSrc?: string;
  mediaContentPreset?: MediaContentPresetKey;
  footerText?: string;
  brandLightColor?: string;
  brandDarkColor?: string;
}

const meta: Meta<PillCardStoryProps> = {
  title: 'Information/PillCard',
  component: PillCard as React.ComponentType<any>,
  subcomponents: {
    PillCardRoot: PillCardRoot as React.ComponentType<any>,
    PillCardGrid: PillCardGrid as React.ComponentType<any>,
    PillCardMedia: PillCardMedia as React.ComponentType<any>,
    PillCardContent: PillCardContent as React.ComponentType<any>,
    PillCardHeader: PillCardHeader as React.ComponentType<any>,
    PillCardFooter: PillCardFooter as React.ComponentType<any>,
    PillCardTitle: PillCardTitle as React.ComponentType<any>,
    PillCardSubtitle: PillCardSubtitle as React.ComponentType<any>,
    PillCardText: PillCardText as React.ComponentType<any>,
    PillCardBadge: PillCardBadge as React.ComponentType<any>,
  },
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      story: { inline: true },
      description: {
        component:
          'Enterprise-grade directional two-half capsule card supporting **6 directional layouts** (`left`, `right`, `top`, `bottom`, `banner`, `compact`), interlocking **`row dense` mosaic grids** (`<PillCard.Grid>`), **4 architectural variants** (`material`, `outline`, `neumorphic`, `skeuomorphic`) + `trueGlass`, tactile hover physics (`subtle`, `medium`, `pronounced`), keyboard-accessible `interactive` selection, and compound subcomponent composition (`<PillCard.Root>`).',
      },
    },
  },
  argTypes: {
    // 1. LAYOUT, GEOMETRY & DIMENSIONS
    layout: {
      control: 'select',
      options: ['left', 'right', 'top', 'bottom', 'banner', 'compact'],
      description:
        "Directional two-half capsule orientation (`'left'` / `'right'` 2x1 horizontal, `'top'` / `'bottom'` 1x2 vertical, `'banner'` full-span widescreen, or `'compact'` KPI telemetry pill).",
      table: {
        category: 'Layout & Capsule Geometry',
        defaultValue: { summary: "'left'" },
        type: { summary: "'left' | 'right' | 'top' | 'bottom' | 'banner' | 'compact'" },
      },
    },
    splitRatio: {
      control: { type: 'range', min: 20, max: 70, step: 2 },
      description:
        "Percentage or CSS length allocated to the media/accent half of the capsule (e.g., `50` for `50%`, `'36%'`, `'140px'`).",
      table: {
        category: 'Layout & Capsule Geometry',
        defaultValue: { summary: '50' },
        type: { summary: 'number | string' },
      },
    },
    width: {
      control: 'text',
      description:
        "Explicit CSS width override for standalone rendering (e.g., `'460px'`, `'100%'`). Leave empty for layout defaults.",
      table: {
        category: 'Layout & Capsule Geometry',
        defaultValue: { summary: "'100%'" },
        type: { summary: 'string | number' },
      },
    },
    height: {
      control: 'text',
      description: "Explicit CSS height or min-height override for the capsule container (e.g., `'200px'`).",
      table: {
        category: 'Layout & Capsule Geometry',
        defaultValue: { summary: "'auto'" },
        type: { summary: 'string | number' },
      },
    },
    borderRadius: {
      control: 'text',
      description:
        "Explicit CSS `border-radius` override (defaults to `'9999px'` for stadium end-caps across horizontal and vertical pills).",
      table: {
        category: 'Layout & Capsule Geometry',
        defaultValue: { summary: "'9999px'" },
        type: { summary: 'string | number' },
      },
    },
    capsuleSeam: {
      control: 'boolean',
      description: 'Renders a crisp architectural capsule join seam between the media half and content half.',
      table: {
        category: 'Layout & Capsule Geometry',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    collapseVerticalOnMobile: {
      control: 'boolean',
      description:
        "Automatically rotates vertical `'top'` and `'bottom'` pills into horizontal `'left'` and `'right'` pills below `520px` viewports.",
      table: {
        category: 'Layout & Capsule Geometry',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },

    // 2. TURNKEY CONTENT & MEDIA CONVENIENCE PROPS
    imageSrc: {
      control: 'select',
      options: Object.keys(IMAGE_PRESET_CATALOG),
      mapping: IMAGE_PRESET_CATALOG,
      description:
        'Domain-matched hardware & media presets rendered inside `PillCardMedia`. Choose `"None (Two-Tone Cap Only)"` for pure color/metric capsules, or paste a URL in **`imageSrc (custom URL)`** below.',
      table: {
        category: 'Turnkey Media & Content',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    customImageSrc: {
      name: 'imageSrc (custom URL)',
      control: 'text',
      description: 'Optional external `https://...` image URL overriding the `imageSrc` preset.',
      table: {
        category: 'Turnkey Media & Content',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    imageAlt: {
      control: 'text',
      description: 'Accessible `alt` description for `imageSrc`. Pass `""` when the image is purely decorative.',
      table: {
        category: 'Turnkey Media & Content',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    mediaContent: {
      control: false,
      description:
        'Custom icon, stat metric, or `ReactNode` rendered inside `PillCardMedia` (overlays `imageSrc` with an automatic scrim when both are supplied). Use **`mediaContent (preset)`** below to preview.',
      table: {
        category: 'Turnkey Media & Content',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    mediaContentPreset: {
      name: 'mediaContent (preset)',
      control: 'select',
      options: ['none', 'uptimeMetric', 'latencyMetric', 'rocketIcon', 'nodeTag'],
      description: 'Virtual preset switcher injecting sample KPI metrics, badges, or icons into `mediaContent`.',
      table: {
        category: 'Turnkey Media & Content',
        defaultValue: { summary: "'none'" },
        type: { summary: "'none' | 'uptimeMetric' | 'latencyMetric' | 'rocketIcon' | 'nodeTag'" },
      },
    },
    badge: {
      control: 'text',
      description: 'Optional eyebrow pill or status badge rendered above `title` in turnkey mode.',
      table: {
        category: 'Turnkey Media & Content',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    title: {
      control: 'text',
      description: 'Primary heading rendered inside the content half in turnkey mode.',
      table: {
        category: 'Turnkey Media & Content',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    subtitle: {
      control: 'text',
      description: 'Secondary subtitle or metadata line rendered beneath `title` in turnkey mode.',
      table: {
        category: 'Turnkey Media & Content',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    description: {
      control: 'text',
      description: 'Primary body copy rendered inside the content half in turnkey mode.',
      table: {
        category: 'Turnkey Media & Content',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    footer: {
      control: false,
      description:
        'Optional trailing action or metadata node rendered at the bottom of the content half in turnkey mode. Edit **`footer (text)`** below to test.',
      table: {
        category: 'Turnkey Media & Content',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    footerText: {
      name: 'footer (text)',
      control: 'text',
      description: 'Virtual text input populating the `footer` slot in the Playground.',
      table: {
        category: 'Turnkey Media & Content',
        defaultValue: { summary: "'us-west-2 • 400GbE Healthy'" },
        type: { summary: 'string' },
      },
    },

    // 3. TACTILE HOVER & INTERACTION
    tactile: {
      control: 'boolean',
      description: 'Enables physical hover lift and variant-aware kinetic drop-shadow expansion.',
      table: {
        category: 'Tactile & Interaction',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    hoverEffect: {
      control: 'inline-radio',
      options: ['subtle', 'medium', 'pronounced'],
      description: 'Controls vertical lift and shadow expansion magnitude when `tactile` is `true`.',
      table: {
        category: 'Tactile & Interaction',
        defaultValue: { summary: "'medium'" },
        type: { summary: "'subtle' | 'medium' | 'pronounced'" },
      },
    },
    imageZoomOnHover: {
      control: 'boolean',
      description: 'Smoothly zooms the media image inside its clipped half-capsule on card hover.',
      table: {
        category: 'Tactile & Interaction',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    interactive: {
      control: 'boolean',
      description:
        'Makes the entire `PillCard` keyboard-focusable (`role="button"`, `tabIndex={0}`) and triggers `onSelect` on click, `Enter`, or `Space`.',
      table: {
        category: 'Tactile & Interaction',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    onSelect: {
      control: false,
      description: 'Callback fired when an `interactive` `PillCard` is activated via pointer click or keyboard (`Enter` / `Space`).',
      table: {
        category: 'Tactile & Interaction',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(event: React.MouseEvent<HTMLDivElement> | React.KeyboardEvent<HTMLDivElement>) => void' },
      },
    },

    // 4. DESIGN VARIANTS, TRUEGLASS, BORDERS & TWO-TONE COLORS
    design: {
      control: 'select',
      options: ['material', 'outline', 'neumorphic', 'skeuomorphic'],
      description: 'Enterprise architectural design variant governing surface elevation, borders, and 3D lighting.',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: "'material'" },
        type: { summary: "'material' | 'outline' | 'neumorphic' | 'skeuomorphic'" },
      },
    },
    variant: {
      control: 'select',
      options: ['material', 'outline', 'neumorphic', 'skeuomorphic'],
      description: 'Backwards-compatible alias for `design`. When both are supplied, `design` takes precedence.',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: "'material'" },
        type: { summary: "'material' | 'outline' | 'neumorphic' | 'skeuomorphic'" },
      },
    },
    trueGlass: {
      control: 'boolean',
      description: 'Toggles opaque-translucent frosted glassmorphism with backdrop saturation, specular sheen, and subtle noise grain.',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    dropShadow: {
      control: 'text',
      description: 'Explicit CSS `box-shadow` override replacing the default variant resting and hover drop shadows.',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    materialBorder: {
      control: 'boolean',
      description: "Toggles the outer structural border specifically on the `'material'` design variant.",
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    borderWidth: {
      control: 'text',
      description: "Explicit CSS border width for `'material'`, `'outline'`, and `'skeuomorphic'` variants (e.g., `'1px'`, `2`).",
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: "'1px'" },
        type: { summary: 'string | number' },
      },
    },
    borderColor: {
      control: 'color',
      description: 'Explicit container border color override in light mode.',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: "'rgba(15, 23, 42, 0.1)'" },
        type: { summary: 'string' },
      },
    },
    darkBorderColor: {
      control: 'color',
      description: 'Explicit container border color override specifically in dark mode.',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: "'rgba(255, 255, 255, 0.12)'" },
        type: { summary: 'string' },
      },
    },
    fontFamily: {
      control: 'text',
      description: 'Custom CSS `font-family` string applied across all `PillCard` typography.',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: '"Bodoni Moda Variable", -apple-system, BlinkMacSystemFont, sans-serif' },
        type: { summary: 'string' },
      },
    },
    darkMode: {
      control: 'boolean',
      description: 'Forces dark mode rendering independent of global UI context or OS preference.',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    darkModeColors: {
      control: false,
      description: 'Dynamic light/dark mode brand accent color mapping overriding global UI context tokens.',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: "{ light: '#2563eb', dark: '#3b82f6' }" },
        type: { summary: '{ light: string; dark: string }' },
      },
    },
    brandLightColor: {
      name: 'darkModeColors.light',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.light` (tints badges and focus/outline hover rings).',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: "'#2563eb'" },
        type: { summary: 'string' },
      },
    },
    brandDarkColor: {
      name: 'darkModeColors.dark',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.dark`.',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: "'#38bdf8'" },
        type: { summary: 'string' },
      },
    },
    backgroundColor: {
      control: 'color',
      description: 'Explicit card surface background color override in light mode.',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: "'#ffffff'" },
        type: { summary: 'string' },
      },
    },
    darkBackgroundColor: {
      control: 'color',
      description: 'Explicit card surface background color override in dark mode.',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: "'#1f2937'" },
        type: { summary: 'string' },
      },
    },
    textColor: {
      control: 'color',
      description: 'Explicit primary text color override in light mode.',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: "'#334455'" },
        type: { summary: 'string' },
      },
    },
    darkTextColor: {
      control: 'color',
      description: 'Explicit primary text color override in dark mode.',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: "'#f8fafc'" },
        type: { summary: 'string' },
      },
    },
    mediaBackgroundColor: {
      control: 'color',
      description: 'Accent fill color for the media half-capsule in light mode (creates two-tone Dr. Mario capsules).',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    darkMediaBackgroundColor: {
      control: 'color',
      description: 'Accent fill color for the media half-capsule specifically in dark mode.',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    mediaTextColor: {
      control: 'color',
      description: 'Foreground icon/text color for the media half-capsule in light mode.',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    darkMediaTextColor: {
      control: 'color',
      description: 'Foreground icon/text color for the media half-capsule specifically in dark mode.',
      table: {
        category: 'Design & Two-Tone Colors',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },

    // 5. 3D EXTRUSION (NEUMORPHIC & SKEUOMORPHIC)
    elevation: {
      control: { type: 'range', min: 2, max: 20, step: 1 },
      description: 'Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic shadow spread and offset.',
      table: {
        category: '3D Extrusion (Neu/Skeuo)',
        defaultValue: { summary: '7' },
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

    // 6. UNIVERSAL ATTRIBUTES
    asChild: {
      control: 'boolean',
      description: 'Merges root wrapper DOM and attributes onto the immediate child via Radix Slot.',
      table: {
        category: 'Universal Attributes',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    children: {
      control: false,
      description: 'Composite child elements (`PillCard.Media`, `PillCard.Content`, etc.) when using `<PillCard.Root>`.',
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
    layout: 'left',
    splitRatio: 46,
    width: '',
    height: '',
    borderRadius: '9999px',
    capsuleSeam: true,
    collapseVerticalOnMobile: true,
    imageSrc: 'Edge Network Patch Cables' as unknown as string,
    customImageSrc: '',
    imageAlt: DOMAIN_MEDIA_ASSETS.edgePatchCables.alt,
    mediaContentPreset: 'none',
    badge: 'Telemetry',
    title: 'Edge Mesh',
    subtitle: 'Multi-Region Ingress',
    description: 'Zero-trust packet routing across regional clusters.',
    footerText: 'us-west-2 • 400GbE Healthy',
    tactile: true,
    hoverEffect: 'medium',
    imageZoomOnHover: true,
    interactive: true,
    design: 'material',
    variant: 'material',
    trueGlass: false,
    dropShadow: '',
    materialBorder: true,
    borderWidth: '1px',
    borderColor: '',
    darkBorderColor: '',
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    darkMode: false,
    brandLightColor: '#2563eb',
    brandDarkColor: '#38bdf8',
    backgroundColor: '',
    darkBackgroundColor: '',
    textColor: '',
    darkTextColor: '',
    mediaBackgroundColor: '#2563eb',
    darkMediaBackgroundColor: '#1d4ed8',
    mediaTextColor: '#ffffff',
    darkMediaTextColor: '#ffffff',
    elevation: 7,
    neuIntensity: 1,
    lightSource: 'top-left',
    asChild: false,
    id: '',
    className: '',
  },
};

export default meta;
type Story = StoryObj<PillCardStoryProps>;

// ---------------------------------------------------------------------------
// 1. INTERACTIVE PLAYGROUND (DOMAIN HARDWARE PRESETS + TWO-TONE SWITCHING)
// ---------------------------------------------------------------------------
export const Playground: Story = {
  render: ({
    customImageSrc,
    mediaContentPreset = 'none',
    footerText,
    brandLightColor,
    brandDarkColor,
    width,
    height,
    dropShadow,
    borderColor,
    darkBorderColor,
    backgroundColor,
    darkBackgroundColor,
    textColor,
    darkTextColor,
    id,
    className,
    ...args
  }) => {
    const assets = useDomainAssetMap();
    const [telemetry, setTelemetry] = useState(
      'Hover or click the capsule! Swap `imageSrc` presets in Controls to preview hardware/media photography or two-tone KPI caps.'
    );

    const isDark = Boolean(args.darkMode);

    // Map selected preset URL to its offline-safe verified equivalent if needed
    const mappedPresetImg =
      args.imageSrc === DOMAIN_MEDIA_ASSETS.edgePatchCables.url
        ? assets.edgePatchCables
        : args.imageSrc === DOMAIN_MEDIA_ASSETS.kmsServerBlades.url
          ? assets.kmsServerBlades
          : args.imageSrc === DOMAIN_MEDIA_ASSETS.glacierDataAisle.url
            ? assets.glacierDataAisle
            : args.imageSrc === DOMAIN_MEDIA_ASSETS.opticalLightMatrix.url
              ? assets.opticalLightMatrix
              : args.imageSrc === DOMAIN_MEDIA_ASSETS.siliconComputeDie.url
                ? assets.siliconComputeDie
                : args.imageSrc === DOMAIN_MEDIA_ASSETS.switchFabricBay.url
                  ? assets.switchFabricBay
                  : args.imageSrc === DOMAIN_MEDIA_ASSETS.cinemaStreamArt.url
                    ? assets.cinemaStreamArt
                    : args.imageSrc || undefined;

    const resolvedImg =
      customImageSrc && customImageSrc.trim().length > 0
        ? customImageSrc.trim()
        : mappedPresetImg;

    return (
      <div
        style={{
          padding: '36px 28px',
          borderRadius: '24px',
          background: args.trueGlass
            ? isDark
              ? 'radial-gradient(circle at 20% 25%, rgba(56, 189, 248, 0.35) 0%, transparent 48%), radial-gradient(circle at 80% 75%, rgba(225, 29, 72, 0.32) 0%, transparent 48%), #090d16'
              : 'linear-gradient(135deg, #dbeafe 0%, #f1f5f9 50%, #fce7f3 100%)'
            : isDark
              ? darkBackgroundColor || '#141822'
              : backgroundColor || '#e6ecf5',
        }}
      >
        <PillTelemetryBar darkMode={isDark || Boolean(args.trueGlass && isDark)} status={telemetry} />

        <div style={{ display: 'flex', justifyContent: 'center', padding: '16px 0' }}>
          <PillCard
            {...args}
            id={id || undefined}
            className={className || undefined}
            width={width || undefined}
            height={height || undefined}
            dropShadow={dropShadow || undefined}
            borderColor={borderColor || undefined}
            darkBorderColor={darkBorderColor || undefined}
            backgroundColor={backgroundColor || undefined}
            darkBackgroundColor={darkBackgroundColor || undefined}
            textColor={textColor || undefined}
            darkTextColor={darkTextColor || undefined}
            imageSrc={resolvedImg}
            mediaContent={MEDIA_CONTENT_PRESETS[mediaContentPreset]}
            footer={
              footerText ? (
                <small style={{ opacity: 0.72, fontFamily: 'ui-monospace, monospace' }}>
                  {footerText}
                </small>
              ) : undefined
            }
            darkModeColors={
              brandLightColor || brandDarkColor
                ? { light: brandLightColor || '#2563eb', dark: brandDarkColor || '#38bdf8' }
                : undefined
            }
            onSelect={(e) =>
              setTelemetry(
                `onSelect() triggered via ${e.type === 'keydown' ? 'keyboard' : 'pointer'} on layout="${args.layout}" (${args.design})`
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
          'Interactive workbench exposing all 47 `PillCard` props—test all 6 `layout` orientations, adjust `splitRatio`, toggle `trueGlass`, or switch between domain-matched infrastructure photography and two-tone Dr. Mario metric caps.',
      },
      source: {
        code: `import React from 'react';
import { PillCard } from '@emeraldemperaur/mito-ui';

export const TelemetryCapsule = () => (
  <PillCard
    layout="left"
    design="material"
    splitRatio={46}
    tactile
    hoverEffect="medium"
    interactive
    imageSrc="https://images.pexels.com/photos/159304/network-cable-ethernet-computer-159304.jpeg?auto=compress&cs=tinysrgb&w=800"
    imageAlt="Ethernet and fiber-optic patch cables connected to an edge network switch"
    badge="Telemetry"
    title="Edge Mesh"
    subtitle="Multi-Region Ingress"
    description="Zero-trust packet routing across regional clusters."
    footer={<small style={{ opacity: 0.72 }}>us-west-2 • 400GbE Healthy</small>}
    onSelect={() => console.log('Capsule selected')}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 2. DESIGN VARIANT: MATERIAL + INTERLOCKING DR. MARIO MOSAIC (<PillCard.Grid>)
// Uses subject-accurate network cabling, HSM server blades, cold-aisle racks, and optical telemetry!
// ---------------------------------------------------------------------------
export const MaterialInterlockingMosaic: Story = {
  name: 'Material + Dr. Mario Interlocking Grid',
  render: () => {
    const assets = useDomainAssetMap();
    const [selected, setSelected] = useState(
      'Click any horizontal (2x1) or vertical (1x2) infrastructure capsule in the `row dense` Dr. Mario mosaic!'
    );

    return (
      <div style={{ padding: '28px', backgroundColor: '#f8fafc', borderRadius: '22px' }}>
        <PillTelemetryBar status={selected} />

        <PillCard.Grid cellSize={205} gap={22}>
          <PillCard
            layout="left"
            design="material"
            tactile
            interactive
            hoverEffect="medium"
            imageSrc={assets.edgePatchCables}
            imageAlt={DOMAIN_MEDIA_ASSETS.edgePatchCables.alt}
            badge="Telemetry"
            title="Edge Mesh"
            description="Zero-trust packet routing across regional clusters."
            fontFamily="Inter, system-ui, sans-serif"
            onSelect={() => setSelected('Selected 2x1 Horizontal Capsule: "Edge Mesh" (Patch Bay Fabric)')}
          />

          <PillCard
            layout="top"
            design="material"
            tactile
            interactive
            hoverEffect="medium"
            imageSrc={assets.kmsServerBlades}
            imageAlt={DOMAIN_MEDIA_ASSETS.kmsServerBlades.alt}
            badge="Security"
            title="Core Vault"
            description="Automated HSM & KMS key rotation every 24 hours."
            fontFamily="Inter, system-ui, sans-serif"
            onSelect={() => setSelected('Selected 1x2 Vertical Capsule: "Core Vault" (HSM Server Blades)')}
          />

          <PillCard
            layout="bottom"
            design="material"
            tactile
            interactive
            hoverEffect="medium"
            imageSrc={assets.glacierDataAisle}
            imageAlt={DOMAIN_MEDIA_ASSETS.glacierDataAisle.alt}
            badge="Archive"
            title="Deep Storage"
            description="Immutable cold-aisle glacier snapshots with instant restore."
            fontFamily="Inter, system-ui, sans-serif"
            onSelect={() => setSelected('Selected 1x2 Vertical Capsule: "Deep Storage" (Cold-Aisle Racks)')}
          />

          <PillCard
            layout="right"
            design="material"
            tactile
            interactive
            hoverEffect="medium"
            imageSrc={assets.opticalLightMatrix}
            imageAlt={DOMAIN_MEDIA_ASSETS.opticalLightMatrix.alt}
            badge="Photonics"
            title="Optics Engine"
            description="Real-time DWDM spectral telemetry synthesis."
            fontFamily="Inter, system-ui, sans-serif"
            onSelect={() => setSelected('Selected 2x1 Horizontal Capsule: "Optics Engine" (Optical Light Matrix)')}
          />
        </PillCard.Grid>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates `<PillCard.Grid cellSize={205} gap={22}>` using `grid-auto-flow: row dense` so horizontal `2x1` (`left`, `right`) and vertical `1x2` (`top`, `bottom`) `design="material"` infrastructure capsules interlock cleanly—paired with matching patch-bay, HSM server blade, cold-aisle data center, and optical network photography.',
      },
      source: {
        code: `import React from 'react';
import { PillCard } from '@emeraldemperaur/mito-ui';

export const InterlockingCapsuleMosaic = () => (
  <PillCard.Grid cellSize={205} gap={22}>
    <PillCard
      layout="left"
      design="material"
      tactile
      hoverEffect="medium"
      imageSrc="https://images.pexels.com/photos/159304/network-cable-ethernet-computer-159304.jpeg?auto=compress&cs=tinysrgb&w=800"
      imageAlt="Ethernet and fiber-optic patch cables connected to an edge network switch"
      badge="Telemetry"
      title="Edge Mesh"
      description="Zero-trust packet routing across regional clusters."
    />

    <PillCard
      layout="top"
      design="material"
      tactile
      hoverEffect="medium"
      imageSrc="https://images.pexels.com/photos/1148820/pexels-photo-1148820.jpeg?auto=compress&cs=tinysrgb&w=800"
      imageAlt="Illuminated enterprise server rack blades inside a hardware security enclave"
      badge="Security"
      title="Core Vault"
      description="Automated HSM & KMS key rotation every 24 hours."
    />

    <PillCard
      layout="bottom"
      design="material"
      tactile
      hoverEffect="medium"
      imageSrc="https://images.pexels.com/photos/325229/pexels-photo-325229.jpeg?auto=compress&cs=tinysrgb&w=800"
      imageAlt="Cold-aisle enterprise data center server cabinets for archival storage"
      badge="Archive"
      title="Deep Storage"
      description="Immutable cold-aisle glacier snapshots with instant restore."
    />

    <PillCard
      layout="right"
      design="material"
      tactile
      hoverEffect="medium"
      imageSrc="https://images.pexels.com/photos/373543/pexels-photo-373543.jpeg?auto=compress&cs=tinysrgb&w=800"
      imageAlt="High-speed optical telemetry light streams and photonics matrix"
      badge="Photonics"
      title="Optics Engine"
      description="Real-time DWDM spectral telemetry synthesis."
    />
  </PillCard.Grid>
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 3. DESIGN VARIANT: SKEUOMORPHIC + TRUEGLASS TWO-TONE KPI CAPSULES
// ---------------------------------------------------------------------------
export const SkeuomorphicTrueGlassKPICapsules: Story = {
  render: () => {
    const [status, setStatus] = useState(
      'Two-tone `design="skeuomorphic"` + `trueGlass` KPI capsules (`layout="compact"`) with specular rim highlights.'
    );

    return (
      <div
        style={{
          padding: '32px',
          borderRadius: '24px',
          background:
            'radial-gradient(circle at 18% 24%, rgba(225, 29, 72, 0.42) 0%, transparent 45%), radial-gradient(circle at 82% 76%, rgba(56, 189, 248, 0.35) 0%, transparent 48%), linear-gradient(135deg, #070a12 0%, #111827 100%)',
        }}
      >
        <PillTelemetryBar darkMode status={status} />

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '22px',
          }}
        >
          <PillCard
            layout="compact"
            design="skeuomorphic"
            trueGlass
            darkMode
            tactile
            interactive
            hoverEffect="subtle"
            splitRatio={36}
            mediaBackgroundColor="#e11d48"
            darkMediaBackgroundColor="rgba(190, 18, 60, 0.85)"
            mediaTextColor="#ffffff"
            darkMediaTextColor="#ffffff"
            mediaContent={<strong style={{ fontSize: '1.35rem' }}>99.98%</strong>}
            title="Cluster Uptime"
            subtitle="Last 90 days • Multi-Region"
            fontFamily="Inter, system-ui, sans-serif"
            onSelect={() => setStatus('Inspecting SLA report: 99.98% Cluster Uptime')}
          />

          <PillCard
            layout="compact"
            design="skeuomorphic"
            trueGlass
            darkMode
            tactile
            interactive
            hoverEffect="subtle"
            splitRatio={36}
            mediaBackgroundColor="#0284c7"
            darkMediaBackgroundColor="rgba(2, 132, 199, 0.85)"
            mediaTextColor="#ffffff"
            darkMediaTextColor="#ffffff"
            mediaContent={<strong style={{ fontSize: '1.35rem' }}>18.4k</strong>}
            title="Token Throughput"
            subtitle="Sustained tok/s • Nova Pro"
            fontFamily="Inter, system-ui, sans-serif"
            onSelect={() => setStatus('Inspecting AI throughput: 18.4k tok/sec')}
          />

          <PillCard
            layout="compact"
            design="skeuomorphic"
            trueGlass
            darkMode
            tactile
            interactive
            hoverEffect="subtle"
            splitRatio={36}
            mediaBackgroundColor="#059669"
            darkMediaBackgroundColor="rgba(5, 150, 105, 0.85)"
            mediaTextColor="#ffffff"
            darkMediaTextColor="#ffffff"
            mediaContent={<strong style={{ fontSize: '1.35rem' }}>$0.04</strong>}
            title="Cost / 1k Req"
            subtitle="Spot GPU Pool • Autoscale"
            fontFamily="Inter, system-ui, sans-serif"
            onSelect={() => setStatus('Inspecting FinOps efficiency: $0.04 per 1k requests')}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Showcases two-tone `layout="compact"` KPI telemetry capsules using `design="skeuomorphic"`, `trueGlass`, `darkMode`, and `splitRatio={36}`—delivering Dr. Mario color-capped stat badges without requiring photographic art.',
      },
      source: {
        code: `import React from 'react';
import { PillCard } from '@emeraldemperaur/mito-ui';

export const UptimeKPICapsule = () => (
  <PillCard
    layout="compact"
    design="skeuomorphic"
    trueGlass
    darkMode
    tactile
    hoverEffect="subtle"
    splitRatio={36}
    mediaBackgroundColor="#e11d48"
    darkMediaBackgroundColor="#be123c"
    mediaTextColor="#ffffff"
    mediaContent={<strong style={{ fontSize: '1.35rem' }}>99.98%</strong>}
    title="Cluster Uptime"
    subtitle="Last 90 days • Multi-Region"
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 4. DESIGN VARIANT: NEUMORPHIC + COMPOUND ARCHITECTURE (<PillCard.Root>)
// ---------------------------------------------------------------------------
export const NeumorphicCompoundArchitecture: Story = {
  render: () => {
    const assets = useDomainAssetMap();
    const [isDark, setIsDark] = useState(true);
    const [status, setStatus] = useState(
      'Composed via `<PillCard.Root>`, `<PillCard.Media overlayScrim>`, `<PillCard.Header>`, and `<PillCard.Footer withBorder>`!'
    );

    const ScrimChip: React.FC<{ label: string }> = ({ label }) => (
      <span
        style={{
          color: '#ffffff',
          fontWeight: 700,
          fontSize: '0.72rem',
          fontFamily: 'ui-monospace, monospace',
          padding: '0.24rem 0.6rem',
          borderRadius: '999px',
          background: 'rgba(9, 13, 22, 0.72)',
          border: '1px solid rgba(255,255,255,0.28)',
          backdropFilter: 'blur(6px)',
        }}
      >
        {label}
      </span>
    );

    return (
      <div
        style={{
          padding: '36px 28px',
          borderRadius: '24px',
          backgroundColor: isDark ? '#1e2430' : '#e6ecf5',
          transition: 'background-color 0.3s ease',
        }}
      >
        <PillTelemetryBar
          darkMode={isDark}
          status={status}
          actions={
            <Button
              variant="material"
              darkMode={isDark}
              backgroundColor="#2563eb"
              darkBackgroundColor="#38bdf8"
              textColor="#ffffff"
              darkTextColor="#090d16"
              onClick={() => setIsDark((d) => !d)}
            >
              {isDark ? 'Switch to Porcelain Light' : 'Switch to Obsidian Dark'}
            </Button>
          }
        />

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '28px',
            padding: '12px 0',
          }}
        >
          {/* Left-oriented AI Silicon Compute Capsule */}
          <PillCard.Root
            layout="left"
            design="neumorphic"
            darkMode={isDark}
            backgroundColor="#e6ecf5"
            darkBackgroundColor="#1e2430"
            splitRatio={42}
            width={468}
            height={224}
            tactile
            hoverEffect="pronounced"
            interactive
            fontFamily="Inter, system-ui, sans-serif"
            onSelect={() => setStatus('Selected NODE-04 Silicon Inference Pipeline!')}
          >
            <PillCard.Media
              src={assets.siliconComputeDie}
              alt={DOMAIN_MEDIA_ASSETS.siliconComputeDie.alt}
              overlayScrim
            >
              <ScrimChip label="NODE-04" />
            </PillCard.Media>

            <PillCard.Content>
              <PillCard.Header justify="space-between">
                <PillCard.Badge>Active</PillCard.Badge>
              </PillCard.Header>
              <PillCard.Title>Inference Pipeline</PillCard.Title>
              <PillCard.Text>14.2k req/sec sustained across 8 H100 replicas.</PillCard.Text>
              <PillCard.Footer withBorder justify="space-between">
                <small style={{ opacity: 0.72, fontFamily: 'ui-monospace, monospace' }}>
                  NVLink • 12s ago
                </small>
              </PillCard.Footer>
            </PillCard.Content>
          </PillCard.Root>

          {/* Right-oriented Top-of-Rack RDMA Switch Capsule */}
          <PillCard.Root
            layout="right"
            design="neumorphic"
            darkMode={isDark}
            backgroundColor="#e6ecf5"
            darkBackgroundColor="#1e2430"
            darkModeColors={{ light: '#059669', dark: '#10b981' }}
            splitRatio={42}
            width={468}
            height={224}
            tactile
            hoverEffect="pronounced"
            interactive
            fontFamily="Inter, system-ui, sans-serif"
            onSelect={() => setStatus('Selected TOR-12 RDMA InfiniBand Switch Fabric!')}
          >
            <PillCard.Media
              src={assets.switchFabricBay}
              alt={DOMAIN_MEDIA_ASSETS.switchFabricBay.alt}
              overlayScrim
            >
              <ScrimChip label="TOR-12" />
            </PillCard.Media>

            <PillCard.Content style={{ paddingLeft: '3.6rem' }}>
              <PillCard.Header justify="space-between">
                <PillCard.Badge>RDMA Mesh</PillCard.Badge>
              </PillCard.Header>
              <PillCard.Title>InfiniBand Fabric</PillCard.Title>
              <PillCard.Text>Sub-2µs tensor sync across 64 switch ports.</PillCard.Text>
              <PillCard.Footer withBorder justify="space-between">
                <small style={{ opacity: 0.72, fontFamily: 'ui-monospace, monospace' }}>
                  400GbE • 0% Loss
                </small>
              </PillCard.Footer>
            </PillCard.Content>
          </PillCard.Root>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates full compound composition (`<PillCard.Root>`, `<PillCard.Media overlayScrim>`, `<PillCard.Content>`, `<PillCard.Header>`, `<PillCard.Badge>`, `<PillCard.Title>`, `<PillCard.Text>`, `<PillCard.Footer withBorder>`) pairing silicon processor and top-of-rack switch photography on `design="neumorphic"` surfaces.',
      },
      source: {
        code: `import React from 'react';
import { PillCard } from '@emeraldemperaur/mito-ui';

export const InferencePipelineCapsule = () => (
  <PillCard.Root
    layout="right"
    design="neumorphic"
    darkMode
    splitRatio={42}
    width={468}
    height={224}
    tactile
    hoverEffect="pronounced"
    interactive
    onSelect={() => console.log('Capsule selected')}
  >
    <PillCard.Media
      src="https://images.pexels.com/photos/2881229/pexels-photo-2881229.jpeg?auto=compress&cs=tinysrgb&w=800"
      alt="Structured top-of-rack switch ports and data center patch bay"
      overlayScrim
    >
      <span style={{ color: '#fff', fontWeight: 700, fontSize: '0.75rem' }}>TOR-12</span>
    </PillCard.Media>

    <PillCard.Content>
      <PillCard.Header justify="space-between">
        <PillCard.Badge>RDMA Mesh</PillCard.Badge>
      </PillCard.Header>
      <PillCard.Title>InfiniBand Fabric</PillCard.Title>
      <PillCard.Text>Sub-2µs tensor sync across 64 switch ports.</PillCard.Text>
      <PillCard.Footer withBorder>
        <small style={{ opacity: 0.72 }}>400GbE • 0% Loss</small>
      </PillCard.Footer>
    </PillCard.Content>
  </PillCard.Root>
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 5. DESIGN VARIANT: OUTLINE + WIDESCREEN BANNER CALLOUT
// Combines Data Center Cold-Aisle photography + overlaid Icon scrim inside `layout="banner"`
// ---------------------------------------------------------------------------
export const OutlineWidescreenBanner: Story = {
  render: () => {
    const assets = useDomainAssetMap();
    const [status, setStatus] = useState(
      'Zero-shadow `design="outline"` (`borderWidth={1.5}`) paired with `layout="banner"` and server-enclave artwork.'
    );

    return (
      <div style={{ padding: '28px', backgroundColor: '#ffffff', borderRadius: '20px' }}>
        <PillTelemetryBar status={status} />

        <div style={{ maxWidth: '840px', margin: '0 auto' }}>
          <PillCard
            layout="banner"
            design="outline"
            borderWidth={1.5}
            splitRatio={34}
            tactile
            interactive
            hoverEffect="subtle"
            darkModeColors={{ light: '#2563eb', dark: '#38bdf8' }}
            imageSrc={assets.glacierDataAisle}
            imageAlt={DOMAIN_MEDIA_ASSETS.glacierDataAisle.alt}
            mediaContent={
              <div
                style={{
                  padding: '0.55rem 0.9rem',
                  borderRadius: '999px',
                  background: 'rgba(15, 23, 42, 0.78)',
                  border: '1px solid rgba(255,255,255,0.28)',
                  color: '#ffffff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  fontFamily: 'ui-monospace, monospace',
                }}
              >
                <Icon name="layers" width="18" height="18" color="#38bdf8" />
                <span>SOC2 ENCLAVE</span>
              </div>
            }
            badge="Release v2.8"
            title="Zero-Trust Multi-Agent Mesh Now Generally Available"
            subtitle="End-to-End mTLS • Hardware KMS Attestation"
            description="Deploy isolated RAG worker pools across AWS Bedrock, Vercel Edge, and dedicated bare-metal server aisles."
            fontFamily="Inter, system-ui, sans-serif"
            onSelect={() => setStatus('Opened v2.8 Bare-Metal Enclave Architecture Changelog!')}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Showcases `design="outline"` in widescreen `layout="banner"` mode (`splitRatio={34}`)—combining `imageSrc` (data center server corridor) with `mediaContent` (which automatically adds a dark readability scrim over the photo).',
      },
      source: {
        code: `import React from 'react';
import { PillCard, Icon } from '@emeraldemperaur/mito-ui';

export const ReleaseBannerPill = () => (
  <PillCard
    layout="banner"
    design="outline"
    borderWidth={1.5}
    splitRatio={34}
    tactile
    interactive
    hoverEffect="subtle"
    darkModeColors={{ light: '#2563eb', dark: '#38bdf8' }}
    imageSrc="https://images.pexels.com/photos/325229/pexels-photo-325229.jpeg?auto=compress&cs=tinysrgb&w=800"
    imageAlt="Cold-aisle enterprise data center server cabinets"
    mediaContent={
      <span style={{ color: '#fff', fontWeight: 700, fontSize: '0.75rem', display: 'inline-flex', gap: 6 }}>
        <Icon name="layers" width="18" height="18" color="#38bdf8" />
        SOC2 ENCLAVE
      </span>
    }
    badge="Release v2.8"
    title="Zero-Trust Multi-Agent Mesh Now Generally Available"
    subtitle="End-to-End mTLS • Hardware KMS Attestation"
    description="Deploy isolated RAG worker pools across AWS Bedrock, Vercel Edge, and dedicated bare-metal server aisles."
    onSelect={() => console.log('Open release notes')}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 6. PLATFORMS SHOWCASE: CLOUD, AI & HOME MEDIA SERVER INTEGRATIONS
// Pairs each platform with relevant hardware/cinema visuals + overlaid badges!
// ---------------------------------------------------------------------------
export const PlatformIntegrationsShowcase: Story = {
  name: 'Platforms: Cloud, AI & Media Servers',
  render: () => {
    const assets = useDomainAssetMap();
    const [status, setStatus] = useState(
      'Select any platform capsule below (AWS Bedrock, Vercel Edge, Jellyfin 4K Media Vault, or Kubernetes GPU Pool).'
    );

    const OverlayEmblem: React.FC<{ label: string; sub: string; accent: string }> = ({
      label,
      sub,
      accent,
    }) => (
      <div
        style={{
          padding: '0.35rem 0.68rem',
          borderRadius: '12px',
          background: 'rgba(9, 13, 22, 0.76)',
          border: `1px solid ${accent}`,
          backdropFilter: 'blur(8px)',
          lineHeight: 1.15,
          color: '#ffffff',
        }}
      >
        <strong
          style={{
            fontSize: '0.92rem',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            color: accent,
            display: 'block',
          }}
        >
          {label}
        </strong>
        <span style={{ fontSize: '0.58rem', opacity: 0.88, letterSpacing: '0.08em' }}>{sub}</span>
      </div>
    );

    return (
      <div style={{ padding: '28px', backgroundColor: '#090d16', borderRadius: '22px' }}>
        <PillTelemetryBar darkMode status={status} />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
            gap: '20px',
          }}
        >
          {/* 1. AWS Bedrock (Server Rack Enclave + AWS Badge) */}
          <PillCard
            layout="compact"
            design="skeuomorphic"
            darkMode
            darkBackgroundColor="#141924"
            tactile
            interactive
            hoverEffect="subtle"
            splitRatio={38}
            imageSrc={assets.kmsServerBlades}
            imageAlt="AWS Bedrock regional inference rack"
            darkModeColors={{ light: '#ff9900', dark: '#ff9900' }}
            mediaContent={<OverlayEmblem label="AWS" sub="BEDROCK" accent="#ff9900" />}
            title="Amazon Nova Pro KB"
            subtitle="us-west-2 • 42ms Vector P50"
            fontFamily="Inter, system-ui, sans-serif"
            onSelect={() => setStatus('Connected Platform: AWS Bedrock Knowledge Base (us-west-2)')}
          />

          {/* 2. Vercel AI / Edge Network (Optical Light Matrix + Edge Badge) */}
          <PillCard
            layout="compact"
            design="outline"
            darkMode
            darkBackgroundColor="#0d1017"
            tactile
            interactive
            hoverEffect="subtle"
            splitRatio={38}
            imageSrc={assets.opticalLightMatrix}
            imageAlt="Global optical edge routing network"
            darkModeColors={{ light: '#2563eb', dark: '#38bdf8' }}
            mediaContent={<OverlayEmblem label="▲ EDGE" sub="18 POPS" accent="#38bdf8" />}
            title="Vercel AI Gateway"
            subtitle="Global Anycast • Streaming SSE"
            fontFamily="Inter, system-ui, sans-serif"
            onSelect={() => setStatus('Connected Platform: Vercel Edge Streaming Gateway')}
          />

          {/* 3. Jellyfin / Plex Home Media Server (4K Wakanda Cinema Art + Direct Play Badge) */}
          <PillCard
            layout="compact"
            design="material"
            trueGlass
            darkMode
            tactile
            interactive
            hoverEffect="subtle"
            splitRatio={38}
            imageSrc={assets.cinemaStreamArt}
            imageAlt="Jellyfin 4K HDR cinema stream"
            darkModeColors={{ light: '#7c3aed', dark: '#c084fc' }}
            mediaContent={<OverlayEmblem label="4K HDR" sub="DIRECT" accent="#c084fc" />}
            title="Jellyfin Media Vault"
            subtitle="Black Panther • TrueHD Atmos"
            fontFamily="Inter, system-ui, sans-serif"
            onSelect={() => setStatus('Connected Platform: Jellyfin / Plex NAS Direct Play Engine')}
          />

          {/* 4. Kubernetes / Prometheus GPU Pool (Silicon PCB Die + K8S Badge) */}
          <PillCard
            layout="compact"
            design="neumorphic"
            darkMode
            darkBackgroundColor="#161b26"
            tactile
            interactive
            hoverEffect="subtle"
            splitRatio={38}
            imageSrc={assets.siliconComputeDie}
            imageAlt="Kubernetes GPU tensor compute node"
            darkModeColors={{ light: '#10b981', dark: '#10b981' }}
            mediaContent={<OverlayEmblem label="K8S" sub="32 GPUS" accent="#10b981" />}
            title="Prometheus GPU Pool"
            subtitle="gpu-pool-alpha • 68% VRAM"
            fontFamily="Inter, system-ui, sans-serif"
            onSelect={() => setStatus('Connected Platform: Kubernetes + Prometheus GPU Telemetry')}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Showcases all 4 `design` variants (`skeuomorphic`, `outline`, `material` + `trueGlass`, and `neumorphic`) across **AWS Bedrock**, **Vercel Edge**, **Jellyfin / Plex Media Servers**, and **Kubernetes / Prometheus**, pairing each capsule with domain-specific hardware or 4K cinema imagery.',
      },
      source: {
        code: `import React from 'react';
import { PillCard } from '@emeraldemperaur/mito-ui';

export const PlatformStatusStrip = () => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
    <PillCard
      layout="compact"
      design="skeuomorphic"
      darkMode
      tactile
      interactive
      splitRatio={38}
      imageSrc="https://images.pexels.com/photos/1148820/pexels-photo-1148820.jpeg?auto=compress&cs=tinysrgb&w=800"
      imageAlt="AWS Bedrock regional inference rack"
      mediaContent={<strong style={{ color: '#ff9900' }}>AWS</strong>}
      title="Amazon Nova Pro KB"
      subtitle="us-west-2 • 42ms Vector P50"
    />

    <PillCard
      layout="compact"
      design="outline"
      darkMode
      tactile
      interactive
      splitRatio={38}
      imageSrc="https://images.pexels.com/photos/373543/pexels-photo-373543.jpeg?auto=compress&cs=tinysrgb&w=800"
      imageAlt="Global optical edge routing network"
      mediaContent={<strong style={{ color: '#38bdf8' }}>▲ EDGE</strong>}
      title="Vercel AI Gateway"
      subtitle="Global Anycast • Streaming SSE"
    />

    <PillCard
      layout="compact"
      design="material"
      trueGlass
      darkMode
      tactile
      interactive
      splitRatio={38}
      imageSrc="https://image.tmdb.org/t/p/w780/b6ZJZHUdMEFECvGiDpJjlfUWela.jpg"
      imageAlt="Jellyfin 4K HDR cinema stream"
      mediaContent={<strong style={{ color: '#c084fc' }}>4K HDR</strong>}
      title="Jellyfin Media Vault"
      subtitle="Black Panther • TrueHD Atmos"
    />

    <PillCard
      layout="compact"
      design="neumorphic"
      darkMode
      tactile
      interactive
      splitRatio={38}
      imageSrc="https://images.pexels.com/photos/2582937/pexels-photo-2582937.jpeg?auto=compress&cs=tinysrgb&w=800"
      imageAlt="Kubernetes GPU tensor compute node"
      mediaContent={<strong style={{ color: '#10b981' }}>K8S</strong>}
      title="Prometheus GPU Pool"
      subtitle="gpu-pool-alpha • 68% VRAM"
    />
  </div>
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 7. SQUARED ZERO-RADIUS CAPSULES (`borderRadius={0}`)
// Overrides default '9999px' stadium end-caps for sharp architectural tiles
// ---------------------------------------------------------------------------
export const SquaredZeroRadiusPillCards: Story = {
  name: 'Squared Tiles (borderRadius={0})',
  render: () => {
    const assets = useDomainAssetMap();
    const [status, setStatus] = useState(
      'Demonstrating borderRadius={0} — sharp 0px architectural corners while preserving two-half splits, capsuleSeam, and tactile hover.'
    );

    return (
      <div style={{ padding: '28px', backgroundColor: '#090d16', borderRadius: '22px' }}>
        <PillTelemetryBar darkMode status={status} />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
            gap: '22px',
          }}
        >
          <PillCard
            layout="left"
            design="skeuomorphic"
            darkMode
            darkBackgroundColor="#141924"
            borderRadius={0}
            splitRatio={40}
            tactile
            interactive
            hoverEffect="medium"
            imageSrc={assets.edgePatchCables}
            imageAlt={DOMAIN_MEDIA_ASSETS.edgePatchCables.alt}
            badge="0px Radius"
            title="Squared Patch Node"
            subtitle="Skeuomorphic • Left Split"
            description="Crisp 0px corners with a 40% patch-bay cap and capsule join seam."
            fontFamily="Inter, system-ui, sans-serif"
            onSelect={() => setStatus('Selected Squared Patch Node (borderRadius={0}, layout="left")')}
          />

          <PillCard
            layout="right"
            design="material"
            trueGlass
            darkMode
            borderRadius={0}
            splitRatio={38}
            tactile
            interactive
            hoverEffect="medium"
            imageSrc={assets.siliconComputeDie}
            imageAlt={DOMAIN_MEDIA_ASSETS.siliconComputeDie.alt}
            badge="TrueGlass"
            title="Squared Compute Tile"
            subtitle="Material • Right Split"
            description="Frosted glass squared tile with zero-radius right media cap."
            fontFamily="Inter, system-ui, sans-serif"
            onSelect={() =>
              setStatus('Selected Squared Compute Tile (borderRadius={0}, layout="right")')
            }
          />

          <PillCard
            layout="compact"
            design="neumorphic"
            darkMode
            darkBackgroundColor="#1e2430"
            borderRadius="0px"
            splitRatio={34}
            tactile
            interactive
            hoverEffect="subtle"
            darkMediaBackgroundColor="#0284c7"
            darkMediaTextColor="#ffffff"
            mediaContent={<strong style={{ fontSize: '1.25rem' }}>0px</strong>}
            title="Squared Metric Block"
            subtitle="Neumorphic • Compact"
            fontFamily="Inter, system-ui, sans-serif"
            onSelect={() => setStatus('Selected Squared Metric Block (borderRadius="0px")')}
          />

          <PillCard
            layout="compact"
            design="outline"
            borderWidth={1.5}
            darkMode
            darkBackgroundColor="#0d1017"
            borderRadius={0}
            splitRatio={34}
            tactile
            interactive
            hoverEffect="subtle"
            darkMediaBackgroundColor="#f59e0b"
            darkMediaTextColor="#090d16"
            mediaContent={<Icon name="layers" width="22" height="22" color="#090d16" />}
            title="Squared Outline Block"
            subtitle="Outline • Compact"
            fontFamily="Inter, system-ui, sans-serif"
            onSelect={() => setStatus('Selected Squared Outline Block (borderRadius={0})')}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Showcases borderRadius={0} (and "0px") across all four design variants (skeuomorphic, material + trueGlass, neumorphic, and outline), turning the rounded capsule silhouette into crisp squared architectural tiles without losing splitRatio or capsuleSeam.',
      },
      source: {
        code: `import React from 'react';
import { PillCard } from '@emeraldemperaur/mito-ui';

export const SquaredPillCardGrid = () => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 22 }}>
    <PillCard
      layout="left"
      design="skeuomorphic"
      darkMode
      borderRadius={0}
      splitRatio={40}
      tactile
      interactive
      imageSrc="https://images.pexels.com/photos/159304/network-cable-ethernet-computer-159304.jpeg?auto=compress&cs=tinysrgb&w=800"
      imageAlt="Ethernet and fiber-optic patch cables connected to an edge network switch"
      badge="0px Radius"
      title="Squared Patch Node"
      description="Crisp 0px corners with a 40% patch-bay cap and capsule join seam."
    />

    <PillCard
      layout="compact"
      design="neumorphic"
      darkMode
      borderRadius={0}
      splitRatio={34}
      tactile
      interactive
      darkMediaBackgroundColor="#0284c7"
      darkMediaTextColor="#ffffff"
      mediaContent={<strong style={{ fontSize: '1.25rem' }}>0px</strong>}
      title="Squared Metric Block"
      subtitle="Neumorphic • Compact"
    />
  </div>
);`,
      },
    },
  },
};