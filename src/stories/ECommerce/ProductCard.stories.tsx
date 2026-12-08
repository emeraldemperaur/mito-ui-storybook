import React, { useEffect, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import {
  ProductCard,
  ProductCardRoot,
  ProductCardBadges,
  ProductCardQuickActions,
  ProductCardMedia,
  ProductCardBody,
  ProductCardVariants,
  ProductCardPrice,
  ProductCardActions,
  ProductCardQRCode,
  ProductCardCarousel,
  useProductCardContext,
  formatProductPrice,
  type ProductCardProps,
  type ProductCardHandle,
  type ProductColorSwatch,
  type ProductBadgeItem,
  type ProductMerchantContact,
  type ProductCardQRTarget,
} from './ProductCard';
import { Button } from '../Buttons/Button';
import '../../styles/fonts.scss';

// ---------------------------------------------------------------------------
// CURATED MERCHANDISING IMAGERY & OFFLINE CUTOUT / EDITORIAL FALLBACKS
// ---------------------------------------------------------------------------
const makeHeadphoneCutoutSvg = (coat: string, cushion: string, angle: 'front' | 'side'): string => {
  const svg =
    angle === 'front'
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
          <defs>
            <linearGradient id="band" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="${coat}"/>
              <stop offset="100%" stop-color="${cushion}"/>
            </linearGradient>
          </defs>
          <path d="M150 320 C150 155, 450 155, 450 320" fill="none" stroke="url(#band)" stroke-width="34" stroke-linecap="round"/>
          <path d="M172 315 C172 182, 428 182, 428 315" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="6" stroke-linecap="round"/>
          <rect x="116" y="295" width="68" height="156" rx="34" fill="${coat}"/>
          <rect x="158" y="308" width="38" height="130" rx="19" fill="${cushion}"/>
          <rect x="416" y="295" width="68" height="156" rx="34" fill="${coat}"/>
          <rect x="404" y="308" width="38" height="130" rx="19" fill="${cushion}"/>
        </svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
          <path d="M235 140 C355 140, 395 250, 355 365" fill="none" stroke="${coat}" stroke-width="32" stroke-linecap="round"/>
          <ellipse cx="290" cy="375" rx="92" ry="118" transform="rotate(-14 290 375)" fill="${coat}"/>
          <ellipse cx="272" cy="380" rx="64" ry="88" transform="rotate(-14 272 380)" fill="${cushion}"/>
          <circle cx="302" cy="368" r="22" fill="rgba(255,255,255,0.22)"/>
        </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const makeEditorialProductSvg = (title: string, sub: string, c1: string, c2: string): string => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 720 720">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="720" height="720" fill="url(#g)"/>
    <rect x="260" y="150" width="200" height="340" rx="36" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.4)" stroke-width="3"/>
    <rect x="295" y="108" width="130" height="44" rx="12" fill="rgba(255,255,255,0.34)"/>
    <text x="360" y="568" fill="#ffffff" font-family="system-ui, sans-serif" font-weight="800" font-size="30" text-anchor="middle" letter-spacing="2">${title}</text>
    <text x="360" y="604" fill="rgba(255,255,255,0.75)" font-family="ui-monospace, monospace" font-weight="600" font-size="16" text-anchor="middle" letter-spacing="3">${sub}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const PRODUCT_ASSETS = {
  headphonesFront: {
    url: 'https://pngimg.com/uploads/headphones/headphones_PNG101975.png',
    fallback: makeHeadphoneCutoutSvg('#5d7464', '#2f3e34', 'front'),
  },
  headphonesHover: {
    url: 'https://pngimg.com/uploads/headphones/headphones_PNG101923.png',
    fallback: makeHeadphoneCutoutSvg('#5d7464', '#1f2922', 'side'),
  },
  sneakerRed: {
    url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80',
    fallback: makeEditorialProductSvg('AIR MAX PULSE', 'ENGINEERED MESH', '#991b1b', '#0f172a'),
  },
  iphonePro: {
    url: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?auto=format&fit=crop&w=600&q=80',
    fallback: makeEditorialProductSvg('PRO MAX 1TB', 'TITANIUM CHASSIS', '#1e293b', '#090d16'),
  },
  cameraRangefinder: {
    url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=600&q=80',
    fallback: makeEditorialProductSvg('Q3 MONOCHROM', 'SUMMILUX 28MM', '#27272a', '#09090b'),
  },
  serumBottle: {
    url: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=700&q=80',
    fallback: makeEditorialProductSvg('BARRIER SERUM', 'CLINICAL SERIES', '#cbd5e1', '#64748b'),
  },
  mineralSpf: {
    url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=700&q=80',
    fallback: makeEditorialProductSvg('SPF 50 MINERAL', 'DAILY DEFENSE', '#fde68a', '#d97706'),
  },
  renewalCream: {
    url: 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=700&q=80',
    fallback: makeEditorialProductSvg('RENEWAL CREAM', 'NIGHT RECOVERY', '#ddd6fe', '#6d28d9'),
  },
  botanicalOil: {
    url: 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=700&q=80',
    fallback: makeEditorialProductSvg('BOTANICAL ELIXIR', 'LIPID REPAIR', '#bbf7d0', '#15803d'),
  },
  espressoMachine: {
    url: 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=800&q=80',
    fallback: makeEditorialProductSvg('LINEA MICRA', 'ROTARY PUMP 9-BAR', '#78350f', '#1c1917'),
  },
} as const;

type AssetKey = keyof typeof PRODUCT_ASSETS;

const IMAGE_PRESET_CATALOG = {
  'Studio Headphones Cutout (PNG)': PRODUCT_ASSETS.headphonesFront.url,
  'Nike Air Max Sneaker (Photo)': PRODUCT_ASSETS.sneakerRed.url,
  'Barrier Serum Dropper (Skincare)': PRODUCT_ASSETS.serumBottle.url,
  'iPhone Pro Titanium (Hardware)': PRODUCT_ASSETS.iphonePro.url,
  'Espresso Rotary Machine (Appliance)': PRODUCT_ASSETS.espressoMachine.url,
} as const;

const HOVER_IMAGE_PRESET_CATALOG = {
  'Headphones Alternate Angle (PNG)': PRODUCT_ASSETS.headphonesHover.url,
  'None (Single Image Zoom)': '',
} as const;

const IMAGE_FIT_MAPPING = {
  'auto (per layout)': undefined,
  contain: 'contain',
  cover: 'cover',
} as const;

const probeImg = (url: string): Promise<boolean> =>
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

const useVerifiedProductAssets = () => {
  const [resolved, setResolved] = useState<Record<AssetKey, string>>(() =>
    Object.fromEntries(
      (Object.keys(PRODUCT_ASSETS) as AssetKey[]).map((k) => [k, PRODUCT_ASSETS[k].url])
    ) as Record<AssetKey, string>
  );

  useEffect(() => {
    let cancelled = false;
    const keys = Object.keys(PRODUCT_ASSETS) as AssetKey[];
    void Promise.all(
      keys.map(async (k) => {
        const ok = await probeImg(PRODUCT_ASSETS[k].url);
        return [k, ok ? PRODUCT_ASSETS[k].url : PRODUCT_ASSETS[k].fallback] as const;
      })
    ).then((entries) => {
      if (!cancelled) {
        setResolved(Object.fromEntries(entries) as Record<AssetKey, string>);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return resolved;
};

const STUDIO_HEADPHONE_SWATCHES: ProductColorSwatch[] = [
  {
    id: 'sage',
    label: 'Sage Green',
    color: '#5d7464',
    accentColor: '#5d7464',
  },
  {
    id: 'copper',
    label: 'Warm Copper',
    color: '#ad7442',
    accentColor: '#ad7442',
    imageSrc: makeHeadphoneCutoutSvg('#ad7442', '#4a2c14', 'front'),
    hoverImageSrc: makeHeadphoneCutoutSvg('#ad7442', '#361f0d', 'side'),
  },
  {
    id: 'slate',
    label: 'Cobalt Slate',
    color: '#556b8d',
    accentColor: '#556b8d',
    imageSrc: makeHeadphoneCutoutSvg('#556b8d', '#1e293b', 'front'),
    hoverImageSrc: makeHeadphoneCutoutSvg('#556b8d', '#0f172a', 'side'),
  },
  {
    id: 'sand',
    label: 'Dune Sand (Sold Out)',
    color: '#d6c7b2',
    disabled: true,
  },
];

const DEFAULT_MERCHANT_CONTACT: ProductMerchantContact = {
  name: 'Mito Audio Concierge',
  company: 'Mito Acoustics Lab',
  phone: '+1 800-555-0199',
  email: 'concierge@mitoaudio.com',
  instagram: '@mitoaudio',
  facebook: 'https://facebook.com/mitoaudio',
  linkedin: 'https://linkedin.com/company/mitoaudio',
  website: 'https://mito-ui.dev/store/studio-wireless',
};

const CUSTOM_PROMO_BADGES: ProductBadgeItem[] = [
  { id: 'b-award', label: ' Editors’ Pick', tone: 'custom', color: '#4f46e5' },
];

// ---------------------------------------------------------------------------
// SHARED TELEMETRY BAR & COMPOSITE CONTEXT INSPECTOR
// ---------------------------------------------------------------------------
const ProductTelemetryBar: React.FC<{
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
      <strong style={{ color: darkMode ? '#38bdf8' : '#5d7464' }}>[Commerce Telemetry]:</strong>{' '}
      {status}
    </div>
    {actions && <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>{actions}</div>}
  </div>
);

/** Demonstrates reading live variant/price state via `useProductCardContext()` inside `<ProductCard.Root>` */
const LiveSkuSelectionReadout: React.FC = () => {
  const { activeSize, activeSwatch, quantity, price, currency, locale } = useProductCardContext();
  const unitTotal = price !== undefined ? price * quantity : undefined;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontSize: '0.72rem',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        padding: '0.35rem 0.6rem',
        borderRadius: '8px',
        background: 'rgba(128, 128, 128, 0.08)',
        marginTop: '0.2rem',
      }}
    >
      <span>
        SKU: {activeSwatch?.id.toUpperCase() || 'STD'} • {activeSize || 'OS'}
      </span>
      {unitTotal !== undefined && (
        <strong>Subtotal: {formatProductPrice(unitTotal, currency, locale)}</strong>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// STORYBOOK META (ALL 76 PROPS — CONCRETE DEFAULTS, ZERO UNION SUMMARIES)
// ---------------------------------------------------------------------------
export interface ProductCardStoryProps extends ProductCardProps {
  customImageSrc?: string;
  customHoverImageSrc?: string;
  enableSwatchesPreset?: boolean;
  enableSizesPreset?: boolean;
  enableCustomBadgesPreset?: boolean;
  enableMerchantContactPreset?: boolean;
  qrEnabled?: boolean;
  qrTarget?: ProductCardQRTarget;
  qrDisplay?: 'drawer' | 'inline';
  qrAllowTargetSwitch?: boolean;
  qrSize?: number;
  brandLightColor?: string;
  brandDarkColor?: string;
}

const meta: Meta<ProductCardStoryProps> = {
  title: 'E-Commerce/ProductCard',
  component: ProductCard as React.ComponentType<any>,
  subcomponents: {
    ProductCardRoot: ProductCardRoot as React.ComponentType<any>,
    ProductCardBadges: ProductCardBadges as React.ComponentType<any>,
    ProductCardQuickActions: ProductCardQuickActions as React.ComponentType<any>,
    ProductCardMedia: ProductCardMedia as React.ComponentType<any>,
    ProductCardBody: ProductCardBody as React.ComponentType<any>,
    ProductCardVariants: ProductCardVariants as React.ComponentType<any>,
    ProductCardPrice: ProductCardPrice as React.ComponentType<any>,
    ProductCardActions: ProductCardActions as React.ComponentType<any>,
    ProductCardQRCode: ProductCardQRCode as React.ComponentType<any>,
    ProductCardCarousel: ProductCardCarousel as React.ComponentType<any>,
  },
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      story: { inline: true },
      description: {
        component:
          'Enterprise-grade e-commerce merchandising card uniting **5 structural layouts** (`showcase`, `sleek`, `floating`, `clay`, `horizontal`), **4 architectural design variants** (`material`, `outline`, `neumorphic`, `skeuomorphic`) + `trueGlass`, GPU-accelerated **`threeDMode` / `"3dMode"`** perspective tilt & Z-parallax, dual-image circular `clip-path` hover swaps, interactive color swatches & size selectors, zero-dependency scannable **Merchant / Product QR codes**, imperative `ProductCardHandle` controls, and a RAF-driven 3D Coverflow `<ProductCard.Carousel>`.',
      },
    },
  },
  argTypes: {
    // 1. LAYOUT, 3D MODE, TACTILE HOVER & DIMENSIONS
    layout: {
      control: 'select',
      options: ['showcase', 'sleek', 'floating', 'clay', 'horizontal'],
      description:
        "Structural presentation preset (`'showcase'` hero cutout + back-plate, `'sleek'` full-bleed cover, `'floating'` overhanging Material display, `'clay'` tactile bezel frame, or `'horizontal'` 2-column catalog).",
      table: {
        category: 'Layout, 3D & Tactile Physics',
        defaultValue: { summary: "'showcase'" },
        type: { summary: "'showcase' | 'sleek' | 'floating' | 'clay' | 'horizontal'" },
      },
    },
    threeDMode: {
      control: 'boolean',
      description:
        'Enables GPU-accelerated interactive 3D pointer tilt, dynamic specular glare, and multi-plane Z-axis parallax (`translateZ`).',
      table: {
        category: 'Layout, 3D & Tactile Physics',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    '3dMode': {
      control: 'boolean',
      description:
        'Exact spec alias for `threeDMode` (usable via prop spread `{...{ "3dMode": true }}` or JSON/MCP prop injection).',
      table: {
        category: 'Layout, 3D & Tactile Physics',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    maxTiltDeg: {
      control: { type: 'range', min: 4, max: 24, step: 1 },
      description: 'Maximum 3D tilt angle in degrees when `threeDMode` or `"3dMode"` is enabled.',
      table: {
        category: 'Layout, 3D & Tactile Physics',
        defaultValue: { summary: '12' },
        type: { summary: 'number' },
      },
    },
    tactile: {
      control: 'boolean',
      description: 'Enables physical hover lift and variant-aware kinetic drop-shadow transitions.',
      table: {
        category: 'Layout, 3D & Tactile Physics',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    hoverEffect: {
      control: 'inline-radio',
      options: ['subtle', 'medium', 'pronounced'],
      description: 'Severity of the tactile hover lift when `tactile` is `true` (and `threeDMode` is inactive).',
      table: {
        category: 'Layout, 3D & Tactile Physics',
        defaultValue: { summary: "'medium'" },
        type: { summary: "'subtle' | 'medium' | 'pronounced'" },
      },
    },
    showBackLayer: {
      control: 'boolean',
      description: "Toggles the tilted colored accent back-plate behind `'showcase'` cards on hover.",
      table: {
        category: 'Layout, 3D & Tactile Physics',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    width: {
      control: 'text',
      description: "Explicit CSS width override (e.g., `'360px'`, `'100%'`, `380`). Leave empty for layout defaults.",
      table: {
        category: 'Layout, 3D & Tactile Physics',
        defaultValue: { summary: "'100%'" },
        type: { summary: 'string | number' },
      },
    },
    height: {
      control: 'text',
      description: "Explicit CSS height or min-height override (e.g., `'520px'`, `'auto'`).",
      table: {
        category: 'Layout, 3D & Tactile Physics',
        defaultValue: { summary: "'auto'" },
        type: { summary: 'string | number' },
      },
    },
    borderRadius: {
      control: 'text',
      description: "Explicit CSS `border-radius` override (e.g., `'26px'`, `'1.25rem'`, `20`).",
      table: {
        category: 'Layout, 3D & Tactile Physics',
        defaultValue: { summary: "'26px'" },
        type: { summary: 'string | number' },
      },
    },

    // 2. CORE MERCHANDISING DATA & IMAGERY
    productId: {
      control: 'text',
      description: 'Canonical e-commerce SKU or database product ID emitted in `ProductSelectionSnapshot`.',
      table: {
        category: 'Merchandising & Media',
        defaultValue: { summary: "'mito-product'" },
        type: { summary: 'string' },
      },
    },
    title: {
      control: 'text',
      description: "Primary product name or headline (e.g., `'Studio Wireless'`).",
      table: {
        category: 'Merchandising & Media',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    subtitle: {
      control: 'text',
      description: 'Secondary 3D stacked accent subtitle rendered beneath `title`.',
      table: {
        category: 'Merchandising & Media',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    category: {
      control: 'text',
      description: "Uppercase collection or category eyebrow (e.g., `'Audio Collection'`).",
      table: {
        category: 'Merchandising & Media',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    description: {
      control: 'text',
      description: "Concise product summary rendered in `'sleek'`, `'horizontal'`, or composite layouts.",
      table: {
        category: 'Merchandising & Media',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    metaSubtext: {
      control: 'text',
      description: "Auxiliary listing metadata such as location or timestamp (ideal for `'floating'` layout).",
      table: {
        category: 'Merchandising & Media',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    imageSrc: {
      control: 'select',
      options: Object.keys(IMAGE_PRESET_CATALOG),
      mapping: IMAGE_PRESET_CATALOG,
      description:
        'Primary product image preset. Paste any custom URL in **`imageSrc (custom URL)`** below.',
      table: {
        category: 'Merchandising & Media',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    customImageSrc: {
      name: 'imageSrc (custom URL)',
      control: 'text',
      description: 'Optional external `https://...` product image URL overriding the `imageSrc` preset.',
      table: {
        category: 'Merchandising & Media',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    hoverImageSrc: {
      control: 'select',
      options: Object.keys(HOVER_IMAGE_PRESET_CATALOG),
      mapping: HOVER_IMAGE_PRESET_CATALOG,
      description:
        'Secondary alternate-angle product image revealed via circular `clip-path` transition on hover.',
      table: {
        category: 'Merchandising & Media',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    customHoverImageSrc: {
      name: 'hoverImageSrc (custom URL)',
      control: 'text',
      description: 'Optional external `https://...` hover image URL overriding the `hoverImageSrc` preset.',
      table: {
        category: 'Merchandising & Media',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    imageAlt: {
      control: 'text',
      description: 'Accessible `alt` description for the product image.',
      table: {
        category: 'Merchandising & Media',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    imageFit: {
      control: 'select',
      options: Object.keys(IMAGE_FIT_MAPPING),
      mapping: IMAGE_FIT_MAPPING,
      description:
        "Controls how the image fits inside its stage (`'contain'` for cutouts in `'showcase'`, `'cover'` for full-bleed photos).",
      table: {
        category: 'Merchandising & Media',
        defaultValue: { summary: "'contain'" },
        type: { summary: "'contain' | 'cover'" },
      },
    },
    imageScalePercent: {
      control: { type: 'range', min: 50, max: 100, step: 2 },
      description: "Percentage scale (`50`–`100`) applied when `imageFit` resolves to `'contain'`.",
      table: {
        category: 'Merchandising & Media',
        defaultValue: { summary: '76' },
        type: { summary: 'number' },
      },
    },

    // 3. PRICING, RATINGS, INVENTORY & VARIANTS
    price: {
      control: { type: 'number', min: 0, max: 5000, step: 1 },
      description: 'Current numeric selling price (e.g., `179` or `149.99`).',
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'number' },
      },
    },
    compareAtPrice: {
      control: { type: 'number', min: 0, max: 5000, step: 1 },
      description: 'Original numeric price prior to discount (renders strikethrough + auto `-%` badge).',
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'number' },
      },
    },
    currency: {
      control: 'select',
      options: ['USD', 'CAD', 'EUR', 'GBP', 'JPY'],
      description: 'ISO 4217 currency code formatted via `Intl.NumberFormat`.',
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: "'USD'" },
        type: { summary: 'string' },
      },
    },
    locale: {
      control: 'select',
      options: ['en-US', 'en-CA', 'en-GB', 'de-DE', 'fr-FR', 'ja-JP'],
      description: 'BCP-47 locale tag governing currency symbol placement and separators.',
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: "'en-US'" },
        type: { summary: 'string' },
      },
    },
    autoSaleBadge: {
      control: 'boolean',
      description: 'Automatically appends a calculated `-XX%` sale badge when `compareAtPrice > price`.',
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    isNew: {
      control: 'boolean',
      description: "Marks the product with a `'New'` promotional badge.",
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    badges: {
      control: false,
      description:
        'Custom array of `ProductBadgeItem` pills rendered in the top-left stack. Toggle **`badges (custom pill)`** below.',
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ProductBadgeItem[]' },
      },
    },
    enableCustomBadgesPreset: {
      name: 'badges (custom pill)',
      control: 'boolean',
      description: 'Virtual toggle appending a custom `"Editors’ Pick"` pill via `badges`.',
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    rating: {
      control: { type: 'range', min: 0, max: 5, step: 0.1 },
      description: 'Average customer star rating (`0` to `5`).',
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'number' },
      },
    },
    reviewCount: {
      control: { type: 'number', min: 0, max: 5000, step: 1 },
      description: 'Total review count displayed beside the numeric rating.',
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'number' },
      },
    },
    stockStatus: {
      control: 'inline-radio',
      options: ['in-stock', 'low-stock', 'out-of-stock'],
      description: "Inventory status (`'out-of-stock'` disables Add-to-Cart and adds a `'Sold Out'` badge).",
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: "'in-stock'" },
        type: { summary: "'in-stock' | 'low-stock' | 'out-of-stock'" },
      },
    },
    stockCount: {
      control: { type: 'number', min: 1, max: 50, step: 1 },
      description: "Remaining unit count surfaced when `stockStatus` is `'low-stock'`.",
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'number' },
      },
    },
    swatches: {
      control: false,
      description:
        'Interactive `ProductColorSwatch[]` options dynamically swapping imagery and `accentColor`. Toggle **`swatches (preset)`** below.',
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ProductColorSwatch[]' },
      },
    },
    enableSwatchesPreset: {
      name: 'swatches (preset)',
      control: 'boolean',
      description: 'Virtual toggle enabling Sage, Copper, Slate, and Sold-Out Sand color swatches.',
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    selectedSwatchId: {
      control: false,
      description: 'Controlled active color swatch ID. Omit to allow interactive clicking via `defaultSwatchId`.',
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    defaultSwatchId: {
      control: 'select',
      options: ['sage', 'copper', 'slate'],
      description: 'Initial active color swatch ID when operating in uncontrolled mode.',
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: "'sage'" },
        type: { summary: 'string' },
      },
    },
    sizes: {
      control: false,
      description: 'Interactive size pills (`string[]`). Toggle **`sizes (preset)`** below.',
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string[]' },
      },
    },
    enableSizesPreset: {
      name: 'sizes (preset)',
      control: 'boolean',
      description: 'Virtual toggle adding `["S", "M", "L", "XL"]` size selector pills.',
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    selectedSize: {
      control: false,
      description: 'Controlled active size value. Omit to allow interactive clicking via `defaultSize`.',
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    defaultSize: {
      control: 'text',
      description: 'Initial active size value when operating in uncontrolled mode.',
      table: {
        category: 'Pricing, Stock & Variants',
        defaultValue: { summary: "'M'" },
        type: { summary: 'string' },
      },
    },

    // 4. CART, WISHLIST, QUICK ACTIONS & MERCHANT QR
    wishlisted: {
      control: false,
      description: 'Controlled boolean indicating whether the product is wishlisted. Omit to use `defaultWishlisted`.',
      table: {
        category: 'Cart, Wishlist & Merchant QR',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'boolean' },
      },
    },
    defaultWishlisted: {
      control: 'boolean',
      description: 'Initial wishlist state when operating in uncontrolled mode.',
      table: {
        category: 'Cart, Wishlist & Merchant QR',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    enableQuantityStepper: {
      control: 'boolean',
      description: 'Displays an inline `− / +` quantity stepper beside or above the Add-to-Cart button.',
      table: {
        category: 'Cart, Wishlist & Merchant QR',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    defaultQuantity: {
      control: { type: 'number', min: 1, max: 20, step: 1 },
      description: 'Initial item quantity for the cart payload.',
      table: {
        category: 'Cart, Wishlist & Merchant QR',
        defaultValue: { summary: '1' },
        type: { summary: 'number' },
      },
    },
    addToCartLabel: {
      control: 'text',
      description: 'Custom label for the primary Add-to-Cart CTA button.',
      table: {
        category: 'Cart, Wishlist & Merchant QR',
        defaultValue: { summary: "'Add to cart'" },
        type: { summary: 'ReactNode' },
      },
    },
    outOfStockLabel: {
      control: 'text',
      description: "Label displayed on the disabled CTA when `stockStatus === 'out-of-stock'`.",
      table: {
        category: 'Cart, Wishlist & Merchant QR',
        defaultValue: { summary: "'Sold out'" },
        type: { summary: 'ReactNode' },
      },
    },
    cartButtonBehavior: {
      control: 'inline-radio',
      options: ['hover-reveal', 'static'],
      description:
        "Controls whether the `'showcase'` Add-to-Cart bar slides in on hover (`'hover-reveal'`) or stays docked (`'static'`).",
      table: {
        category: 'Cart, Wishlist & Merchant QR',
        defaultValue: { summary: "'hover-reveal'" },
        type: { summary: "'hover-reveal' | 'static'" },
      },
    },
    showQuickActions: {
      control: 'boolean',
      description: 'Toggles visibility of the Quick View, Wishlist, Share, and QR floating action buttons.',
      table: {
        category: 'Cart, Wishlist & Merchant QR',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    productUrl: {
      control: 'text',
      description: "Canonical product URL used by Share and `'product'` QR codes.",
      table: {
        category: 'Cart, Wishlist & Merchant QR',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    merchantContact: {
      control: false,
      description:
        'Seller or concierge contact profile (`name`, `phone`, `email`, `instagram`, `facebook`, `linkedin`) encoded by `qrCode`. Toggle **`merchantContact (preset)`** below.',
      table: {
        category: 'Cart, Wishlist & Merchant QR',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ProductMerchantContact' },
      },
    },
    enableMerchantContactPreset: {
      name: 'merchantContact (preset)',
      control: 'boolean',
      description: 'Virtual toggle attaching `Mito Audio Concierge` contact details for multi-target QR codes.',
      table: {
        category: 'Cart, Wishlist & Merchant QR',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    qrCode: {
      control: false,
      description:
        'Renders a scannable SVG QR code (`boolean`, target string, or `ProductCardQRCodeConfig`). Configure via `qrCode.*` controls below.',
      table: {
        category: 'Cart, Wishlist & Merchant QR',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean | ProductCardQRTarget | ProductCardQRCodeConfig' },
      },
    },
    qrEnabled: {
      name: 'qrCode.enabled',
      control: 'boolean',
      description: 'Virtual toggle enabling QR code generation and the top-right QR quick-action button.',
      table: {
        category: 'Cart, Wishlist & Merchant QR',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    qrTarget: {
      name: 'qrCode.target',
      control: 'select',
      options: ['vcard', 'product', 'phone', 'email', 'instagram', 'facebook', 'linkedin'],
      description: 'Primary target encoded into the scannable QR graphic.',
      table: {
        category: 'Cart, Wishlist & Merchant QR',
        defaultValue: { summary: "'vcard'" },
        type: { summary: "'vcard' | 'product' | 'phone' | 'email' | 'instagram' | 'facebook' | 'linkedin' | 'custom'" },
      },
    },
    qrDisplay: {
      name: 'qrCode.display',
      control: 'inline-radio',
      options: ['drawer', 'inline'],
      description: "Presentation mode (`'drawer'` frosted overlay via icon button, or `'inline'` inside card body).",
      table: {
        category: 'Cart, Wishlist & Merchant QR',
        defaultValue: { summary: "'drawer'" },
        type: { summary: "'drawer' | 'inline'" },
      },
    },
    qrAllowTargetSwitch: {
      name: 'qrCode.allowTargetSwitch',
      control: 'boolean',
      description: 'Renders interactive pills inside the QR view to switch between Contact, Phone, Email, Social, and Product.',
      table: {
        category: 'Cart, Wishlist & Merchant QR',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    qrSize: {
      name: 'qrCode.size',
      control: { type: 'range', min: 96, max: 220, step: 8 },
      description: 'Pixel width and height of the rendered SVG QR code.',
      table: {
        category: 'Cart, Wishlist & Merchant QR',
        defaultValue: { summary: '144' },
        type: { summary: 'number' },
      },
    },

    // 5. DESIGN VARIANTS, TRUEGLASS, THEME & 3D LIGHTING
    design: {
      control: 'select',
      options: ['material', 'outline', 'neumorphic', 'skeuomorphic'],
      description: 'Enterprise architectural design variant governing surface depth, borders, and 3D lighting.',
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
      description: 'Enables opaque-translucent frosted glassmorphism with backdrop saturation and specular rim highlights.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    dropShadow: {
      control: 'text',
      description: 'Explicit CSS `box-shadow` override replacing the default resting drop shadow.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    fontFamily: {
      control: 'text',
      description: 'Custom CSS `font-family` string applied across all card typography.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: '"DM Sans", "Inter", -apple-system, BlinkMacSystemFont, sans-serif' },
        type: { summary: 'string' },
      },
    },
    darkMode: {
      control: 'boolean',
      description: 'Forces dark mode rendering independent of global UI context or OS preference.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    darkModeColors: {
      control: false,
      description: 'Dynamic light/dark mode brand accent color mapping overriding global UI context tokens.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "{ light: '#5d7464', dark: '#5d7464' }" },
        type: { summary: '{ light: string; dark: string }' },
      },
    },
    brandLightColor: {
      name: 'darkModeColors.light',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.light`.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#5d7464'" },
        type: { summary: 'string' },
      },
    },
    brandDarkColor: {
      name: 'darkModeColors.dark',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.dark`.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#6ee7b7'" },
        type: { summary: 'string' },
      },
    },
    accentColor: {
      control: 'color',
      description: 'Primary accent color override (sale badges, back-plate, glow aura, hover buttons) in light mode.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#5d7464'" },
        type: { summary: 'string' },
      },
    },
    darkAccentColor: {
      control: 'color',
      description: 'Primary accent color override specifically for dark mode contexts.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#5d7464'" },
        type: { summary: 'string' },
      },
    },
    backgroundColor: {
      control: 'color',
      description: 'Explicit card surface background color override in light mode.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#f8f8f6'" },
        type: { summary: 'string' },
      },
    },
    darkBackgroundColor: {
      control: 'color',
      description: 'Explicit card surface background color override in dark mode.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#14171f'" },
        type: { summary: 'string' },
      },
    },
    textColor: {
      control: 'color',
      description: 'Explicit primary text color override in light mode.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#191919'" },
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
      description: 'Z-axis 3D extrusion distance in pixels for Neumorphic, Skeuomorphic, and Clay surfaces.',
      table: {
        category: '3D Extrusion (Neu/Skeuo/Clay)',
        defaultValue: { summary: '9' },
        type: { summary: 'number' },
      },
    },
    neuIntensity: {
      control: { type: 'range', min: 0.1, max: 2, step: 0.1 },
      description: 'Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity.',
      table: {
        category: '3D Extrusion (Neu/Skeuo/Clay)',
        defaultValue: { summary: '1' },
        type: { summary: 'number' },
      },
    },
    lightSource: {
      control: 'select',
      options: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
      description: 'Global lighting angle dictating X/Y shadow trajectories for Neumorphic and Skeuomorphic variants.',
      table: {
        category: '3D Extrusion (Neu/Skeuo/Clay)',
        defaultValue: { summary: "'top-left'" },
        type: { summary: "'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'" },
      },
    },

    // 6. LIFECYCLE CALLBACKS
    onAddToCart: {
      control: false,
      description: 'Invoked when Add-to-Cart is clicked, receiving the synchronous `ProductSelectionSnapshot`.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(snapshot: ProductSelectionSnapshot) => void | Promise<void>' },
      },
    },
    onToggleWishlist: {
      control: false,
      description: 'Invoked when the Wishlist heart button is toggled.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(wishlisted: boolean, snapshot: ProductSelectionSnapshot) => void' },
      },
    },
    onQuickView: {
      control: false,
      description: 'Invoked when the Quick View eye button is clicked (passing this prop reveals the eye button).',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(snapshot: ProductSelectionSnapshot) => void' },
      },
    },
    onShare: {
      control: false,
      description: 'Invoked when Share completes via Web Share API or copies `productUrl` to clipboard.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(sharedUrl: string, snapshot: ProductSelectionSnapshot) => void' },
      },
    },
    onSwatchChange: {
      control: false,
      description: 'Invoked when the active color swatch selection changes.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(swatch: ProductColorSwatch) => void' },
      },
    },
    onSizeChange: {
      control: false,
      description: 'Invoked when the active size pill selection changes.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(size: string) => void' },
      },
    },

    // 7. UNIVERSAL ATTRIBUTES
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
      description: 'Composite child elements (`Badges`, `QuickActions`, `Media`, `Body`, etc.) when using `<ProductCard.Root>`.',
      table: {
        category: 'Universal Attributes',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    id: {
      control: 'text',
      description: 'Unique DOM identifier and default `productId` fallback.',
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
    productId: 'sku-mito-studio-wireless',
    layout: 'showcase',
    design: 'material',
    variant: 'material',
    threeDMode: true,
    '3dMode': false,
    maxTiltDeg: 12,
    tactile: true,
    hoverEffect: 'pronounced',
    showBackLayer: true,
    trueGlass: false,
    darkMode: false,
    isNew: true,
    autoSaleBadge: true,
    category: 'Audio Collection',
    title: 'Studio Wireless',
    subtitle: 'Spatial ANC Edition',
    description: 'Custom 40mm beryllium drivers with adaptive lossless spatial audio.',
    metaSubtext: '',
    price: 179,
    compareAtPrice: 199,
    currency: 'USD',
    locale: 'en-US',
    rating: 4.8,
    reviewCount: 214,
    stockStatus: 'in-stock',
    stockCount: 3,
    imageSrc: 'Studio Headphones Cutout (PNG)' as unknown as string,
    customImageSrc: '',
    hoverImageSrc: 'Headphones Alternate Angle (PNG)' as unknown as string,
    customHoverImageSrc: '',
    imageAlt: 'Studio Wireless over-ear headphones',
    imageFit: 'auto (per layout)' as unknown as 'contain' | 'cover',
    imageScalePercent: 76,
    enableSwatchesPreset: true,
    defaultSwatchId: 'sage',
    enableSizesPreset: false,
    defaultSize: 'M',
    enableCustomBadgesPreset: false,
    defaultWishlisted: false,
    enableQuantityStepper: false,
    defaultQuantity: 1,
    addToCartLabel: 'Add to cart',
    outOfStockLabel: 'Sold out',
    cartButtonBehavior: 'hover-reveal',
    showQuickActions: true,
    productUrl: 'https://mito-ui.dev/store/studio-wireless',
    enableMerchantContactPreset: true,
    qrEnabled: true,
    qrTarget: 'vcard',
    qrDisplay: 'drawer',
    qrAllowTargetSwitch: true,
    qrSize: 144,
    width: '',
    height: '',
    borderRadius: '26px',
    dropShadow: '',
    fontFamily: '"DM Sans", "Inter", system-ui, -apple-system, sans-serif',
    brandLightColor: '#5d7464',
    brandDarkColor: '#6ee7b7',
    accentColor: '#5d7464',
    darkAccentColor: '',
    backgroundColor: '',
    darkBackgroundColor: '',
    textColor: '',
    darkTextColor: '',
    elevation: 9,
    neuIntensity: 1,
    lightSource: 'top-left',
    asChild: false,
    id: '',
    className: '',
  },
};

export default meta;
type Story = StoryObj<ProductCardStoryProps>;

// ---------------------------------------------------------------------------
// 1. INTERACTIVE PLAYGROUND (ALL 76 PROPS + IMPERATIVE ProductCardHandle)
// ---------------------------------------------------------------------------
export const Playground: Story = {
  render: ({
    customImageSrc,
    customHoverImageSrc,
    enableSwatchesPreset = true,
    enableSizesPreset = false,
    enableCustomBadgesPreset = false,
    enableMerchantContactPreset = true,
    qrEnabled = true,
    qrTarget = 'vcard',
    qrDisplay = 'drawer',
    qrAllowTargetSwitch = true,
    qrSize = 144,
    brandLightColor,
    brandDarkColor,
    width,
    height,
    dropShadow,
    subtitle,
    description,
    metaSubtext,
    darkAccentColor,
    backgroundColor,
    darkBackgroundColor,
    textColor,
    darkTextColor,
    id,
    className,
    ...args
  }) => {
    const cardRef = useRef<ProductCardHandle>(null);
    const assets = useVerifiedProductAssets();
    const [telemetry, setTelemetry] = useState(
      'Hover the card for 3D Z-parallax, dual-image clip-path swap, and slide-in actions — or click the color swatches!'
    );

    const isDark = Boolean(args.darkMode);

    // Map preset URLs to verified assets (preserving offline cutout fallbacks if needed)
    const mappedMainImg =
      args.imageSrc === PRODUCT_ASSETS.headphonesFront.url
        ? assets.headphonesFront
        : args.imageSrc === PRODUCT_ASSETS.sneakerRed.url
          ? assets.sneakerRed
          : args.imageSrc === PRODUCT_ASSETS.serumBottle.url
            ? assets.serumBottle
            : args.imageSrc === PRODUCT_ASSETS.iphonePro.url
              ? assets.iphonePro
              : args.imageSrc === PRODUCT_ASSETS.espressoMachine.url
                ? assets.espressoMachine
                : args.imageSrc;

    const mappedHoverImg =
      args.hoverImageSrc === PRODUCT_ASSETS.headphonesHover.url
        ? assets.headphonesHover
        : args.hoverImageSrc || undefined;

    const resolvedMainImg =
      customImageSrc && customImageSrc.trim().length > 0 ? customImageSrc.trim() : mappedMainImg;
    const resolvedHoverImg =
      customHoverImageSrc && customHoverImageSrc.trim().length > 0
        ? customHoverImageSrc.trim()
        : mappedHoverImg;

    // Hydrate Sage swatch with verified primary/hover headphone cutouts
    const playgroundSwatches: ProductColorSwatch[] | undefined = enableSwatchesPreset
      ? STUDIO_HEADPHONE_SWATCHES.map((s) =>
          s.id === 'sage'
            ? { ...s, imageSrc: resolvedMainImg, hoverImageSrc: resolvedHoverImg }
            : s
        )
      : undefined;

    return (
      <div
        style={{
          padding: '36px 28px 44px',
          borderRadius: '24px',
          background: args.trueGlass
            ? isDark
              ? 'radial-gradient(circle at 22% 25%, rgba(93, 116, 100, 0.45) 0%, transparent 48%), radial-gradient(circle at 80% 75%, rgba(56, 189, 248, 0.3) 0%, transparent 48%), #090d16'
              : 'linear-gradient(135deg, #dce7df 0%, #f8fafc 50%, #dbeafe 100%)'
            : isDark
              ? darkBackgroundColor || '#0f131a'
              : backgroundColor || '#ecece8',
        }}
      >
        <ProductTelemetryBar
          darkMode={isDark}
          status={telemetry}
          actions={
            <>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#5d7464"
                darkBackgroundColor="#6ee7b7"
                textColor="#ffffff"
                darkTextColor="#090d16"
                onClick={() => cardRef.current?.addToCart()}
              >
                Ref: Add to Cart
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#1e293b"
                darkBackgroundColor="#38bdf8"
                textColor="#ffffff"
                darkTextColor="#090d16"
                onClick={() => cardRef.current?.toggleQRCode()}
              >
                Ref: Toggle QR
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#be123c"
                darkBackgroundColor="#f43f5e"
                textColor="#ffffff"
                darkTextColor="#ffffff"
                onClick={() => cardRef.current?.toggleWishlist()}
              >
                Ref: Wishlist
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#334155"
                darkBackgroundColor="#475569"
                textColor="#ffffff"
                darkTextColor="#f8fafc"
                onClick={() => {
                  const snap = cardRef.current?.getSelectionSnapshot();
                  if (snap) {
                    setTelemetry(
                      `getSelectionSnapshot() → sku="${snap.productId}" • qty=${snap.quantity} • color="${snap.selectedSwatch?.label || 'N/A'}" • wishlisted=${snap.wishlisted}`
                    );
                  }
                }}
              >
                Read Snapshot
              </Button>
            </>
          }
        />

        <div style={{ display: 'flex', justifyContent: 'center', padding: '14px 0 24px' }}>
          <ProductCard
            ref={cardRef}
            key={`${args.defaultSwatchId}-${args.defaultWishlisted}-${args.defaultQuantity}`}
            {...args}
            id={id || undefined}
            className={className || undefined}
            subtitle={subtitle || undefined}
            description={args.layout === 'showcase' ? undefined : description || undefined}
            metaSubtext={metaSubtext || undefined}
            imageSrc={resolvedMainImg}
            hoverImageSrc={resolvedHoverImg}
            swatches={playgroundSwatches}
            sizes={enableSizesPreset ? ['S', 'M', 'L', 'XL'] : undefined}
            badges={enableCustomBadgesPreset ? CUSTOM_PROMO_BADGES : undefined}
            merchantContact={enableMerchantContactPreset ? DEFAULT_MERCHANT_CONTACT : undefined}
            qrCode={{
              enabled: qrEnabled,
              target: qrTarget,
              display: qrDisplay,
              allowTargetSwitch: qrAllowTargetSwitch,
              size: qrSize,
            }}
            width={width || undefined}
            height={height || undefined}
            dropShadow={dropShadow || undefined}
            darkAccentColor={darkAccentColor || undefined}
            backgroundColor={backgroundColor || undefined}
            darkBackgroundColor={darkBackgroundColor || undefined}
            textColor={textColor || undefined}
            darkTextColor={darkTextColor || undefined}
            darkModeColors={
              brandLightColor || brandDarkColor
                ? { light: brandLightColor || '#5d7464', dark: brandDarkColor || '#6ee7b7' }
                : undefined
            }
            onAddToCart={(snap) =>
              setTelemetry(
                `onAddToCart() → ${snap.quantity}x "${snap.title}" (${snap.selectedSwatch?.label || 'Default'}) @ ${formatProductPrice(snap.price, snap.currency, args.locale)}`
              )
            }
            onQuickView={(snap) =>
              setTelemetry(`onQuickView() opened modal for "${snap.title}" (${snap.productId})`)
            }
            onToggleWishlist={(w, snap) =>
              setTelemetry(`onToggleWishlist(${w}) on "${snap.title}"`)
            }
            onShare={(url) => setTelemetry(`onShare("${url}") copied/shared`)}
            onSwatchChange={(sw) =>
              setTelemetry(`onSwatchChange("${sw.label}") → dynamic accent=${sw.accentColor || 'default'}`)
            }
            onSizeChange={(sz) => setTelemetry(`onSizeChange("${sz}")`)}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Interactive merchandising workbench exposing all 76 `ProductCard` props alongside imperative `ProductCardHandle` triggers (`addToCart`, `toggleQRCode`, `toggleWishlist`, `getSelectionSnapshot`).',
      },
      source: {
        code: `import React, { useRef } from 'react';
import { ProductCard, type ProductCardHandle } from '@emeraldemperaur/mito-ui';

export const InteractiveShowcaseCard = () => {
  const cardRef = useRef<ProductCardHandle>(null);

  return (
    <ProductCard
      ref={cardRef}
      productId="sku-mito-studio-wireless"
      layout="showcase"
      design="material"
      threeDMode
      tactile
      hoverEffect="pronounced"
      accentColor="#5d7464"
      isNew
      category="Audio Collection"
      title="Studio Wireless"
      subtitle="Spatial ANC Edition"
      price={179}
      compareAtPrice={199}
      rating={4.8}
      reviewCount={214}
      imageSrc="https://pngimg.com/uploads/headphones/headphones_PNG101975.png"
      hoverImageSrc="https://pngimg.com/uploads/headphones/headphones_PNG101923.png"
      swatches={[
        { id: 'sage', label: 'Sage Green', color: '#5d7464', accentColor: '#5d7464' },
        { id: 'copper', label: 'Warm Copper', color: '#ad7442', accentColor: '#ad7442' },
        { id: 'slate', label: 'Cobalt Slate', color: '#556b8d', accentColor: '#556b8d' },
      ]}
      merchantContact={{
        name: 'Mito Audio Concierge',
        phone: '+1 800-555-0199',
        email: 'concierge@mitoaudio.com',
        instagram: '@mitoaudio',
        linkedin: 'https://linkedin.com/company/mitoaudio',
      }}
      qrCode={{ enabled: true, target: 'vcard', allowTargetSwitch: true }}
      onAddToCart={(snap) => console.log('Added to cart:', snap)}
      onQuickView={(snap) => console.log('Quick view:', snap)}
    />
  );
};`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 2. DESIGN VARIANT: MATERIAL + SHOWCASE 3D DUAL-IMAGE SWAP & MERCHANT QR
// ---------------------------------------------------------------------------
export const MaterialShowcase3DAudio: Story = {
  name: 'Material + Showcase 3D & Dual-Image Swap',
  render: () => {
    const assets = useVerifiedProductAssets();
    const [status, setStatus] = useState(
      'Hover over the headphones to trigger 3D Z-parallax, tilted accent back-plate, circular clip-path angle swap, and slide-in QR/Wishlist actions!'
    );

    const swatchesWithCutouts: ProductColorSwatch[] = STUDIO_HEADPHONE_SWATCHES.map((s) =>
      s.id === 'sage'
        ? { ...s, imageSrc: assets.headphonesFront, hoverImageSrc: assets.headphonesHover }
        : s
    );

    return (
      <div style={{ padding: '36px 24px 48px', backgroundColor: '#ecece8', borderRadius: '24px' }}>
        <ProductTelemetryBar status={status} />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <ProductCard
            productId="mito-anc-01"
            layout="showcase"
            design="material"
            threeDMode
            tactile
            hoverEffect="pronounced"
            accentColor="#5d7464"
            isNew
            category="Audio Collection"
            title="Studio Wireless"
            price={179}
            compareAtPrice={199}
            rating={4.8}
            reviewCount={214}
            imageSrc={assets.headphonesFront}
            hoverImageSrc={assets.headphonesHover}
            swatches={swatchesWithCutouts}
            merchantContact={DEFAULT_MERCHANT_CONTACT}
            qrCode={{ enabled: true, target: 'vcard', allowTargetSwitch: true }}
            onSwatchChange={(sw) => setStatus(`Switched finish to "${sw.label}" (${sw.color})`)}
            onAddToCart={(snap) =>
              setStatus(`Added "${snap.title}" (${snap.selectedSwatch?.label}) to bag!`)
            }
            onQuickView={(snap) => setStatus(`Quick View triggered for "${snap.title}"`)}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Showcases `design="material"` + `layout="showcase"` with `threeDMode`, tilted hover back-plate (`showBackLayer`), circular `clip-path` dual-image transition, color swatches that re-tint `accentColor` on the fly, and a glassmorphic Merchant QR drawer.',
      },
      source: {
        code: `import React from 'react';
import { ProductCard } from '@emeraldemperaur/mito-ui';

export const StudioAudioShowcase = () => (
  <ProductCard
    layout="showcase"
    design="material"
    threeDMode
    tactile
    hoverEffect="pronounced"
    accentColor="#5d7464"
    isNew
    category="Audio Collection"
    title="Studio Wireless"
    price={179}
    compareAtPrice={199}
    rating={4.8}
    reviewCount={214}
    imageSrc="https://pngimg.com/uploads/headphones/headphones_PNG101975.png"
    hoverImageSrc="https://pngimg.com/uploads/headphones/headphones_PNG101923.png"
    swatches={[
      { id: 'sage', label: 'Sage Green', color: '#5d7464', accentColor: '#5d7464' },
      { id: 'copper', label: 'Warm Copper', color: '#ad7442', accentColor: '#ad7442' },
      { id: 'slate', label: 'Cobalt Slate', color: '#556b8d', accentColor: '#556b8d' },
    ]}
    merchantContact={{
      name: 'Mito Audio Concierge',
      phone: '+1 800-555-0199',
      email: 'concierge@mitoaudio.com',
      instagram: '@mitoaudio',
      linkedin: 'https://linkedin.com/company/mitoaudio',
    }}
    qrCode={{ enabled: true, target: 'vcard', allowTargetSwitch: true }}
    onAddToCart={(snap) => console.log('Added to cart:', snap)}
    onQuickView={(snap) => console.log('Quick view:', snap)}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 3. DESIGN VARIANT: NEUMORPHIC + TRUEGLASS 3D COVERFLOW CAROUSEL (`layout="clay"`)
// ---------------------------------------------------------------------------
export const NeumorphicClayCoverflowCarousel: Story = {
  name: 'Neumorphic TrueGlass + 3D Coverflow Carousel',
  render: () => {
    const assets = useVerifiedProductAssets();
    const [status, setStatus] = useState(
      'Scroll horizontally across `<ProductCard.Carousel coverflow3D>` to see real-time RAF `rotateY` & Z-depth interpolation!'
    );

    const items = [
      {
        id: 'serum-01',
        title: 'Barrier Serum',
        category: 'Clinical Series',
        price: 64,
        rating: 4.9,
        img: assets.serumBottle,
        accent: '#0f766e',
        isNew: true,
      },
      {
        id: 'spf-02',
        title: 'SPF 50 Mineral',
        category: 'Daily Defense',
        price: 42,
        compareAtPrice: 52,
        rating: 4.7,
        img: assets.mineralSpf,
        accent: '#d97706',
      },
      {
        id: 'cream-03',
        title: 'Renewal Cream',
        category: 'Night Recovery',
        price: 78,
        rating: 4.8,
        img: assets.renewalCream,
        accent: '#6d28d9',
      },
      {
        id: 'oil-04',
        title: 'Botanical Elixir',
        category: 'Lipid Repair',
        price: 86,
        rating: 5.0,
        img: assets.botanicalOil,
        accent: '#15803d',
      },
    ];

    return (
      <div
        style={{
          padding: '28px 20px',
          borderRadius: '24px',
          background:
            'radial-gradient(circle at 20% 20%, rgba(255, 255, 255, 0.7) 0%, transparent 50%), linear-gradient(135deg, #dce6f2 0%, #e6eef5 55%, #d8e4ef 100%)',
        }}
      >
        <ProductTelemetryBar status={status} />

        <ProductCard.Carousel coverflow3D maxRotationDeg={38} itemWidth={315} edgeFade>
          {items.map((item) => (
            <ProductCard
              key={item.id}
              productId={item.id}
              layout="clay"
              design="neumorphic"
              trueGlass
              accentColor={item.accent}
              isNew={item.isNew}
              title={item.title}
              category={item.category}
              price={item.price}
              compareAtPrice={item.compareAtPrice}
              rating={item.rating}
              imageSrc={item.img}
              onAddToCart={(snap) =>
                setStatus(`Added "${snap.title}" ($${snap.price}) from 3D Coverflow Carousel!`)
              }
            />
          ))}
        </ProductCard.Carousel>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Pairs `design="neumorphic"`, `layout="clay"`, and `trueGlass` inside `<ProductCard.Carousel coverflow3D maxRotationDeg={38} itemWidth={315}>` for zero-GSAP, hardware-accelerated 3D Coverflow merchandising.',
      },
      source: {
        code: `import React from 'react';
import { ProductCard } from '@emeraldemperaur/mito-ui';

export const SkincareCoverflowCarousel = () => (
  <ProductCard.Carousel coverflow3D maxRotationDeg={38} itemWidth={315} edgeFade>
    <ProductCard
      layout="clay"
      design="neumorphic"
      trueGlass
      accentColor="#0f766e"
      isNew
      title="Barrier Serum"
      category="Clinical Series"
      price={64}
      imageSrc="https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=700&q=80"
    />
    <ProductCard
      layout="clay"
      design="neumorphic"
      trueGlass
      accentColor="#d97706"
      title="SPF 50 Mineral"
      category="Daily Defense"
      price={42}
      compareAtPrice={52}
      imageSrc="https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=700&q=80"
    />
    <ProductCard
      layout="clay"
      design="neumorphic"
      trueGlass
      accentColor="#6d28d9"
      title="Renewal Cream"
      category="Night Recovery"
      price={78}
      imageSrc="https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=700&q=80"
    />
  </ProductCard.Carousel>
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 4. DESIGN VARIANT: SKEUOMORPHIC + FLOATING PROTRUDING DISPLAY CARDS
// ---------------------------------------------------------------------------
export const SkeuomorphicFloatingMarketplace: Story = {
  name: 'Skeuomorphic + Floating Display Cards',
  render: () => {
    const assets = useVerifiedProductAssets();
    const [status, setStatus] = useState(
      'Protruding overhanging `layout="floating"` + `design="skeuomorphic"` dark hardware cards with localized CAD & EUR pricing.'
    );

    return (
      <div style={{ padding: '32px 24px', backgroundColor: '#090d16', borderRadius: '22px' }}>
        <ProductTelemetryBar darkMode status={status} />

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '28px',
            padding: '12px 0',
          }}
        >
          <ProductCard
            productId="hw-iphone-16pm"
            layout="floating"
            design="skeuomorphic"
            darkMode
            tactile
            hoverEffect="medium"
            accentColor="#f9aa33"
            darkAccentColor="#f9aa33"
            category="Verified Listing"
            title="iPhone 16 Pro Max"
            price={1599}
            compareAtPrice={1749}
            currency="CAD"
            locale="en-CA"
            rating={4.9}
            reviewCount={48}
            metaSubtext="Vancouver, BC • 2 hours ago"
            imageSrc={assets.iphonePro}
            onClick={() => setStatus('Selected listing: iPhone 16 Pro Max (CA$1,599)')}
          />

          <ProductCard
            productId="hw-leica-q3"
            layout="floating"
            design="skeuomorphic"
            darkMode
            tactile
            hoverEffect="medium"
            accentColor="#38bdf8"
            darkAccentColor="#38bdf8"
            category="Mint Collector"
            title="Leica Q3 Monochrom"
            price={5950}
            currency="EUR"
            locale="de-DE"
            rating={5.0}
            reviewCount={19}
            stockStatus="low-stock"
            stockCount={1}
            metaSubtext="Milan, IT • 45 mins ago"
            imageSrc={assets.cameraRangefinder}
            onClick={() => setStatus('Selected listing: Leica Q3 Monochrom (5.950 €)')}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Showcases `design="skeuomorphic"` in `layout="floating"` mode—featuring an overhanging square media thumbnail (`margin-left: -46px`), brushed metallic dark gradients, `metaSubtext`, and localized `CAD` / `EUR` `Intl.NumberFormat` pricing.',
      },
      source: {
        code: `import React from 'react';
import { ProductCard } from '@emeraldemperaur/mito-ui';

export const FloatingHardwareCard = () => (
  <ProductCard
    layout="floating"
    design="skeuomorphic"
    darkMode
    tactile
    hoverEffect="medium"
    darkAccentColor="#f9aa33"
    category="Verified Listing"
    title="iPhone 16 Pro Max"
    price={1599}
    compareAtPrice={1749}
    currency="CAD"
    locale="en-CA"
    rating={4.9}
    reviewCount={48}
    metaSubtext="Vancouver, BC • 2 hours ago"
    imageSrc="https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?auto=format&fit=crop&w=600&q=80"
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 5. DESIGN VARIANT: OUTLINE + COMPOSITE ARCHITECTURE (<ProductCard.Root>)
// ---------------------------------------------------------------------------
export const OutlineCompositeFootwearCard: Story = {
  name: 'Outline + Composite E-Commerce (<ProductCard.Root>)',
  render: () => {
    const assets = useVerifiedProductAssets();
    const [status, setStatus] = useState(
      'Composed via `<ProductCard.Root design="outline" {...{ "3dMode": true }}>` with size pills, quantity stepper, and `useProductCardContext()` subtotal!'
    );

    return (
      <div style={{ padding: '32px 24px', backgroundColor: '#ffffff', borderRadius: '22px' }}>
        <ProductTelemetryBar status={status} />

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <ProductCard.Root
            productId="nike-airmax-red"
            layout="sleek"
            design="outline"
            {...{ '3dMode': true }}
            accentColor="#dc2626"
            isNew
            title="Nike Air Max Red"
            description="Engineered breathable mesh upper with responsive Max Air heel cushioning."
            price={149.99}
            compareAtPrice={175}
            enableQuantityStepper
            swatches={[
              { id: 'crimson', label: 'University Red', color: '#dc2626', accentColor: '#dc2626' },
              { id: 'obsidian', label: 'Obsidian', color: '#0f172a', accentColor: '#0f172a' },
            ]}
            sizes={['US 8', 'US 9', 'US 10', 'US 11']}
            defaultSize="US 10"
            imageSrc={assets.sneakerRed}
            onAddToCart={(snap) =>
              setStatus(
                `Composite Checkout → ${snap.quantity}x ${snap.title} (Size ${snap.selectedSize}, ${snap.selectedSwatch?.label})`
              )
            }
            onSizeChange={(sz) => setStatus(`Selected footwear size: ${sz}`)}
          >
            <ProductCard.Badges />
            <ProductCard.QuickActions />
            <ProductCard.Media />
            <ProductCard.Body>
              <span className="mito-prodcard-category">Performance Running</span>
              <h3 className="mito-prodcard-title mito-prodcard-3d-mid">Nike Air Max Red</h3>
              <p className="mito-prodcard-desc">
                Engineered breathable mesh upper with responsive Max Air heel cushioning.
              </p>
              <ProductCard.Variants />
              <LiveSkuSelectionReadout />
              <ProductCard.Actions />
            </ProductCard.Body>
          </ProductCard.Root>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates full compound composition (`<ProductCard.Root>`, `<ProductCard.Badges />`, `<ProductCard.QuickActions />`, `<ProductCard.Media />`, `<ProductCard.Body>`, `<ProductCard.Variants />`, `<ProductCard.Actions />`) with `design="outline"`, the `"3dMode"` prop alias, `enableQuantityStepper`, and a live subtotal readout powered by `useProductCardContext()`.',
      },
      source: {
        code: `import React from 'react';
import { ProductCard } from '@emeraldemperaur/mito-ui';

export const CompositeSneakerCard = () => (
  <ProductCard.Root
    layout="sleek"
    design="outline"
    {...{ '3dMode': true }}
    accentColor="#dc2626"
    isNew
    title="Nike Air Max Red"
    description="Engineered breathable mesh upper with responsive Max Air heel cushioning."
    price={149.99}
    compareAtPrice={175}
    enableQuantityStepper
    sizes={['US 8', 'US 9', 'US 10', 'US 11']}
    defaultSize="US 10"
    imageSrc="https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80"
  >
    <ProductCard.Badges />
    <ProductCard.QuickActions />
    <ProductCard.Media />
    <ProductCard.Body>
      <span className="mito-prodcard-category">Performance Running</span>
      <h3 className="mito-prodcard-title">Nike Air Max Red</h3>
      <ProductCard.Variants />
      <ProductCard.Actions />
    </ProductCard.Body>
  </ProductCard.Root>
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 6. HORIZONTAL CATALOG UPSELL, INLINE QR & INVENTORY STOCK STATES
// ---------------------------------------------------------------------------
export const HorizontalUpsellAndStockStates: Story = {
  name: 'Horizontal Upsell, Inline QR & Stock States',
  render: () => {
    const assets = useVerifiedProductAssets();
    const [status, setStatus] = useState(
      'Showcasing `layout="horizontal"` widescreen upsell card (`stockStatus="low-stock"` + inline QR) alongside `stockStatus="out-of-stock"`.'
    );

    return (
      <div
        style={{
          padding: '32px 24px',
          backgroundColor: '#f8fafc',
          borderRadius: '22px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '28px',
        }}
      >
        <div style={{ width: '100%' }}>
          <ProductTelemetryBar status={status} />
        </div>

        {/* Widescreen Horizontal Card w/ Low-Stock Warning & Inline Product QR */}
        <ProductCard
          productId="espresso-micra-01"
          layout="horizontal"
          design="material"
          tactile
          hoverEffect="subtle"
          accentColor="#9a3412"
          category="Barista Hardware"
          title="Linea Micra Espresso"
          description="Dual stainless-steel boilers, commercial rotary vane pump, and integrated PID thermal stability."
          price={3900}
          rating={4.9}
          reviewCount={86}
          stockStatus="low-stock"
          stockCount={2}
          enableQuantityStepper
          imageSrc={assets.espressoMachine}
          productUrl="https://mito-ui.dev/store/linea-micra"
          qrCode={{
            enabled: true,
            target: 'product',
            display: 'inline',
            size: 108,
            caption: 'Scan for countertop AR dimensions',
          }}
          onAddToCart={(snap) =>
            setStatus(`Reserved ${snap.quantity}x "${snap.title}" (Low stock: 2 remaining)`)
          }
        />

        {/* Sold-Out State Verification (`stockStatus="out-of-stock"`) */}
        <ProductCard
          productId="serum-archive-oos"
          layout="sleek"
          design="outline"
          tactile={false}
          accentColor="#475569"
          category="Limited Batch"
          title="Peptide Archive Vault"
          description="Small-batch cold-fermented copper peptide concentrate. Next allocation drops Q1."
          price={110}
          stockStatus="out-of-stock"
          outOfStockLabel="Allocation Claimed"
          imageSrc={assets.serumBottle}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates `layout="horizontal"` widescreen merchandising with `qrCode={{ display: "inline", target: "product" }}` and `stockStatus="low-stock"` (`Only 2 left`), paired with an `out-of-stock` card displaying automatic `"Sold Out"` badges and a disabled CTA.',
      },
      source: {
        code: `import React from 'react';
import { ProductCard } from '@emeraldemperaur/mito-ui';

export const HorizontalUpsellCard = () => (
  <ProductCard
    layout="horizontal"
    design="material"
    tactile
    hoverEffect="subtle"
    accentColor="#9a3412"
    category="Barista Hardware"
    title="Linea Micra Espresso"
    description="Dual stainless-steel boilers, commercial rotary vane pump, and integrated PID thermal stability."
    price={3900}
    rating={4.9}
    reviewCount={86}
    stockStatus="low-stock"
    stockCount={2}
    enableQuantityStepper
    imageSrc="https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=800&q=80"
    productUrl="https://mito-ui.dev/store/linea-micra"
    qrCode={{
      enabled: true,
      target: 'product',
      display: 'inline',
      size: 108,
      caption: 'Scan for countertop AR dimensions',
    }}
  />
);`,
      },
    },
  },
};