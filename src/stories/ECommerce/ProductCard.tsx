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
import { adjustColor, getNearestParentBackground } from "../../utils/Vinci";
import { useGlobalUIContext } from "../Layout/GlobalUIContext";

/* -------------------------------------------------------------------------- */
/* STRICT ENTERPRISE TYPES & MCP CONTEXT-INJECTION CONTRACTS                  */
/* -------------------------------------------------------------------------- */

/**
 * @type ProductCardDesignVariant
 * @description Standardized enterprise design variants governing surface depth, borders, and 3D lighting.
 */
export type ProductCardDesignVariant = "material" | "outline" | "neumorphic" | "skeuomorphic";

/**
 * @type ProductCardLayout
 * @description Structural presentation presets synthesized from the five reference product card paradigms.
 * - `'showcase'`: Interactive hero card with tilted hover back-plate, dual-image clip-path swap, shine sweep, slide-in actions, and floating cart bar.
 * - `'sleek'`: Clean full-bleed top cover image with description and inline price + pill CTA footer.
 * - `'floating'`: Horizontal Material display card with an elevated overhanging square media card on the left.
 * - `'clay'`: Tactile padded bezel frame around rounded matte imagery (pairs natively with `ProductCard.Carousel`).
 * - `'horizontal'`: Two-column widescreen e-commerce catalog and upsell layout.
 */
export type ProductCardLayout = "showcase" | "sleek" | "floating" | "clay" | "horizontal";

/**
 * @type ProductCardHoverEffect
 * @description Kinetic hover lift and shadow intensity presets matching `Card.tsx`.
 */
export type ProductCardHoverEffect = "subtle" | "medium" | "pronounced";

/**
 * @type ProductStockStatus
 * @description Inventory availability state governing stock badges and Add-to-Cart button disablement.
 */
export type ProductStockStatus = "in-stock" | "low-stock" | "out-of-stock";

/**
 * @type ProductCardQRTarget
 * @description Target contact or commerce channel encoded into the scannable SVG QR code.
 */
export type ProductCardQRTarget =
  | "vcard"
  | "product"
  | "phone"
  | "email"
  | "instagram"
  | "facebook"
  | "linkedin"
  | "custom";

/**
 * @interface ProductBadgeItem
 * @description Structured promotional or status pill rendered in `ProductCard.Badges`.
 */
export interface ProductBadgeItem {
  /** Unique identifier for the badge. */
  id?: string;
  /** Visible badge text (e.g., `'New'`, `'-15%'`, `'Limited'`). */
  label: string;
  /** Semantic tone controlling default pill colors (`'new'`, `'sale'`, `'warning'`, or `'custom'`). @default 'new' */
  tone?: "new" | "sale" | "warning" | "custom";
  /** Explicit CSS background color when `tone` is `'custom'`. */
  color?: string;
}

/**
 * @interface ProductColorSwatch
 * @description Interactive product color/finish variant option capable of dynamically swapping card imagery and accent hues.
 */
export interface ProductColorSwatch {
  /** Unique variant or SKU color identifier (e.g., `'sage'`, `'obsidian'`). */
  id: string;
  /** Accessible human-readable color name (e.g., `'Sage Green'`). */
  label: string;
  /** CSS color fill rendered inside the circular swatch dot. */
  color: string;
  /** Optional primary product image URL activated when this swatch is selected. */
  imageSrc?: string;
  /** Optional secondary hover product image URL activated when this swatch is selected. */
  hoverImageSrc?: string;
  /** Optional card accent color override applied when this swatch is selected. */
  accentColor?: string;
  /** Marks this specific color variant as sold out. @default false */
  disabled?: boolean;
}

/**
 * @interface ProductMerchantContact
 * @description Seller, concierge, or brand contact metadata encoded by `qrCode` (`vcard`, `phone`, `email`, `instagram`, `facebook`, `linkedin`).
 */
export interface ProductMerchantContact {
  /** Seller, brand representative, or store name (encoded in vCard `FN` / `ORG`). */
  name: string;
  /** Optional company or storefront title. */
  company?: string;
  /** Direct phone number for concierge inquiries or SMS/call QR scanning. */
  phone?: string;
  /** Direct support or sales inquiry email address. */
  email?: string;
  /** Instagram handle or profile URL (e.g., `'@mitostudio'` or `'https://instagram.com/mitostudio'`). */
  instagram?: string;
  /** Facebook page or profile URL. */
  facebook?: string;
  /** LinkedIn company or representative profile URL. */
  linkedin?: string;
  /** Storefront or product landing page URL. */
  website?: string;
}

/**
 * @interface ProductCardQRCodeConfig
 * @description Granular configuration object for the `qrCode` prop.
 */
export interface ProductCardQRCodeConfig {
  /** Enables QR code generation and the quick-action QR toggle trigger. @default true */
  enabled?: boolean;
  /** Primary target encoded into the QR code (`'vcard'`, `'product'`, `'phone'`, `'email'`, `'instagram'`, `'facebook'`, `'linkedin'`, or `'custom'`). @default 'vcard' */
  target?: ProductCardQRTarget;
  /** Explicit raw string payload when `target` is `'custom'` or overriding automatic URI synthesis. */
  value?: string;
  /** Presentation mode: `'drawer'` toggles a frosted glass overlay via the quick-action icon, `'inline'` embeds the QR block directly inside the card body. @default 'drawer' */
  display?: "drawer" | "inline";
  /** Renders interactive pills allowing shoppers to switch between scanning Contact vCard, Phone, Email, Instagram, Facebook, LinkedIn, or Product Link. @default true */
  allowTargetSwitch?: boolean;
  /** Pixel width and height of the rendered SVG QR code. @default 144 */
  size?: number;
  /** Optional helper caption displayed beneath the QR code. */
  caption?: string;
  /** Foreground QR module color. @default '#111827' */
  fgColor?: string;
  /** Quiet-zone background color. @default '#ffffff' */
  bgColor?: string;
}

/**
 * @interface ProductSelectionSnapshot
 * @description Downstream e-commerce payload emitted to `onAddToCart`, `onQuickView`, `onToggleWishlist`, and `getSelectionSnapshot()`.
 */
export interface ProductSelectionSnapshot {
  /** Product identifier or SKU. */
  productId: string;
  /** Product display title. */
  title: string;
  /** Active numeric unit price. */
  price?: number;
  /** Currency ISO code (e.g., `'USD'`, `'EUR'`, `'CAD'`). */
  currency: string;
  /** Selected quantity count. */
  quantity: number;
  /** Currently selected `ProductColorSwatch` (if swatches are provided). */
  selectedSwatch?: ProductColorSwatch;
  /** Currently selected size string (if `sizes` are provided). */
  selectedSize?: string;
  /** Indicates whether the product is currently wishlisted. */
  wishlisted: boolean;
  /** Currently displayed primary image URL. */
  activeImageSrc?: string;
}

/**
 * @interface ProductCardHandle
 * @description Imperative ref API exposed by `ProductCard` for external cart drawers, keyboard shortcuts, and automated testing.
 */
export interface ProductCardHandle {
  /** Programmatically triggers the Add-to-Cart flow and emits `ProductSelectionSnapshot`. */
  addToCart: () => void;
  /** Toggles the wishlist state and triggers the heart-pop animation. */
  toggleWishlist: () => void;
  /** Opens or closes the scannable QR code drawer. */
  toggleQRCode: (open?: boolean) => void;
  /** Resets any active 3D perspective tilt back to `0deg`. */
  reset3DTilt: () => void;
  /** Returns the current synchronous `ProductSelectionSnapshot`. */
  getSelectionSnapshot: () => ProductSelectionSnapshot;
}

/**
 * @interface ProductCardSubComponentProps
 * @description Base props contract for composite `ProductCard` subcomponents.
 */
export interface ProductCardSubComponentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Unique DOM identifier for deterministic querying and WCAG accessibility linking. */
  id?: string;
  /** Merges component props onto the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
 * @interface ProductCardCarouselProps
 * @description Props for `ProductCard.Carousel`, a zero-GSAP, RAF-optimized horizontal 3D Coverflow track inspired by the Glass/Clay Carousel CodePen.
 */
export interface ProductCardCarouselProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Enables real-time 3D `rotateY` and Z-depth coverflow interpolation as cards scroll across the viewport center. @default true */
  coverflow3D?: boolean;
  /** Maximum Y-axis rotation angle in degrees at the outer edges of the carousel. @default 38 */
  maxRotationDeg?: number;
  /** Width of each card slot in pixels inside the horizontal track. @default 330 */
  itemWidth?: number;
  /** Gap between carousel items in pixels or CSS units. @default '2.25rem' */
  gap?: string | number;
  /** Applies soft alpha-mask edge fades on the left and right sides of the viewport. @default true */
  edgeFade?: boolean;
}

/**
 * @interface ProductCardProps
 * @description Master prop contract for `ProductCard` (and `ProductCard.Root`).
 * Every prop is strictly typed and documented with rich JSDoc context for optimal downstream MCP context-injection.
 */
export interface ProductCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title" | "onSelect"> {
  /** Unique identifier for the `ProductCard` DOM element and default `productId` fallback. */
  id?: string;
  /** Canonical e-commerce SKU or database product ID emitted in cart/wishlist callbacks. @default 'mito-product' */
  productId?: string;

  // --- CORE PRODUCT MERCHANDISING DATA ---
  /** Primary product name or headline (e.g., `'Studio Wireless'`, `'Nike Air Max'`). */
  title?: ReactNode;
  /** Secondary 3D stacked accent word rendered when using layered 3D typography, or concise product subtitle. */
  subtitle?: ReactNode;
  /** Uppercase collection or category eyebrow (e.g., `'Audio Collection'`, `'Performance'`). */
  category?: ReactNode;
  /** Concise product summary rendered in `'sleek'`, `'horizontal'`, or custom composite layouts. */
  description?: ReactNode;
  /** Auxiliary listing metadata such as seller location or timestamp (e.g., `'United States • 2h ago'` for `'floating'` layout). */
  metaSubtext?: ReactNode;
  /** Primary product image URL (supports transparent PNG cutouts in `'showcase'` and full-bleed photos in `'sleek'`/`'clay'`). */
  imageSrc?: string;
  /** Secondary alternate-angle product image URL revealed via circular `clip-path` transition on hover. */
  hoverImageSrc?: string;
  /** Accessible `alt` description for the product image. @default '' */
  imageAlt?: string;
  /** Controls how the product image fits inside its stage (`'contain'` for cutouts in `'showcase'`, `'cover'` for full-bleed photos). */
  imageFit?: "contain" | "cover";
  /** Percentage scale (`50` to `100`) applied to contained cutout images in `'showcase'` mode (e.g., `68` for perfume, `82` for footwear). @default 76 */
  imageScalePercent?: number;

  // --- PRICING, RATINGS, BADGES & VARIANTS ---
  /** Current numeric selling price (e.g., `179` or `149.99`). */
  price?: number;
  /** Original numeric price prior to discount, rendered with strikethrough and used for auto-calculating sale `%` badges. */
  compareAtPrice?: number;
  /** ISO 4217 currency code used by `Intl.NumberFormat` (e.g., `'USD'`, `'EUR'`, `'GBP'`, `'CAD'`). @default 'USD' */
  currency?: string;
  /** BCP-47 locale tag governing currency formatting (e.g., `'en-US'`, `'de-DE'`). @default 'en-US' */
  locale?: string;
  /** Automatically appends a calculated `-XX%` sale badge when `compareAtPrice > price`. @default true */
  autoSaleBadge?: boolean;
  /** Marks the product with a `'New'` promotional badge. @default false */
  isNew?: boolean;
  /** Custom array of `ProductBadgeItem` pills rendered in the top-left badge stack. */
  badges?: ProductBadgeItem[];
  /** Average customer star rating (`0` to `5`, supports half-stars such as `4.8`). */
  rating?: number;
  /** Optional total review count displayed beside the numeric rating (e.g., `128` -> `(128)`). */
  reviewCount?: number;
  /** Inventory status (`'in-stock'`, `'low-stock'`, or `'out-of-stock'`). Disables Add-to-Cart when `'out-of-stock'`. @default 'in-stock' */
  stockStatus?: ProductStockStatus;
  /** Optional remaining unit count surfaced when `stockStatus` is `'low-stock'` (e.g., `'Only 3 left'`). */
  stockCount?: number;
  /** Interactive color/finish swatches allowing shoppers to preview alternate variant colors and images inline. */
  swatches?: ProductColorSwatch[];
  /** Controlled active color swatch ID. */
  selectedSwatchId?: string;
  /** Initial active color swatch ID in uncontrolled mode. */
  defaultSwatchId?: string;
  /** Interactive size pills (e.g., `['S', 'M', 'L', 'XL']` or `['US 9', 'US 10']`). */
  sizes?: string[];
  /** Controlled active size value. */
  selectedSize?: string;
  /** Initial active size value in uncontrolled mode. */
  defaultSize?: string;

  // --- INTERACTIVE CART, WISHLIST & MERCHANT QR CODE ---
  /** Controlled boolean indicating whether the item is saved to the user's wishlist. */
  wishlisted?: boolean;
  /** Initial wishlist boolean when operating in uncontrolled mode. @default false */
  defaultWishlisted?: boolean;
  /** Displays an inline `- / +` quantity stepper beside or inside the cart action bar. @default false */
  enableQuantityStepper?: boolean;
  /** Initial item quantity for the cart payload. @default 1 */
  defaultQuantity?: number;
  /** Custom label for the primary Add-to-Cart CTA button. @default 'Add to cart' */
  addToCartLabel?: ReactNode;
  /** Label displayed when `stockStatus === 'out-of-stock'`. @default 'Sold out' */
  outOfStockLabel?: ReactNode;
  /** Controls whether the `'showcase'` Add-to-Cart button reveals on hover (`'hover-reveal'`) or stays permanently docked (`'static'`). @default 'hover-reveal' */
  cartButtonBehavior?: "hover-reveal" | "static";
  /** Toggles visibility of the Quick View, Wishlist, Share, and QR floating action buttons. @default true */
  showQuickActions?: boolean;
  /** Toggles the tilted colored accent back-plate behind `'showcase'` cards on hover. @default true */
  showBackLayer?: boolean;
  /** Canonical product URL used by Share and `'product'` QR codes. */
  productUrl?: string;
  /** Seller, brand, or concierge contact profile (`name`, `phone`, `email`, `instagram`, `facebook`, `linkedin`) encoded by `qrCode`. */
  merchantContact?: ProductMerchantContact;
  /** Renders a scannable SVG QR code for contact or product info (`true`, a target like `'vcard'`/`'phone'`/`'email'`/`'instagram'`/`'facebook'`/`'linkedin'`, or `ProductCardQRCodeConfig`). @default false */
  qrCode?: boolean | ProductCardQRTarget | ProductCardQRCodeConfig;

  // --- LAYOUT, 3D MODE, TACTILE HOVER & DIMENSIONS ---
  /** Structural card layout (`'showcase'`, `'sleek'`, `'floating'`, `'clay'`, or `'horizontal'`). @default 'showcase' */
  layout?: ProductCardLayout;
  /** Enables GPU-accelerated interactive 3D tilt, dynamic specular glare, and multi-plane Z-axis parallax (`translateZ`). @default false */
  threeDMode?: boolean;
  /** Exact spec alias for `threeDMode` (usable via spread `{...{ "3dMode": true }}` or JSON/MCP prop injection). @default false */
  "3dMode"?: boolean;
  /** Maximum 3D tilt angle in degrees when `threeDMode` / `"3dMode"` is enabled. @default 12 */
  maxTiltDeg?: number;
  /** Enables physical hover lift and variant-aware kinetic drop-shadow transitions matching `Card.tsx`. @default true */
  tactile?: boolean;
  /** Severity of the tactile hover lift (`'subtle'`, `'medium'`, or `'pronounced'`). @default 'medium' */
  hoverEffect?: ProductCardHoverEffect;
  /** Explicit CSS width override (e.g., `'360px'`, `'100%'`, `380`). Defaults adapt per `layout`. */
  width?: string | number;
  /** Explicit CSS height or min-height override (e.g., `'520px'`, `'auto'`, `480`). */
  height?: string | number;
  /** Explicit CSS `border-radius` override (e.g., `'28px'`, `'1.25rem'`, `20`). @default '26px' */
  borderRadius?: string | number;

  // --- MULTI-VARIANT DESIGN, THEME, COLORS & TRUEGLASS ---
  /** Enterprise architectural design variant (`'material'`, `'outline'`, `'neumorphic'`, `'skeuomorphic'`). @default 'material' */
  design?: ProductCardDesignVariant;
  /** Backwards-compatible alias for `design`. When both are supplied, `design` takes precedence. */
  variant?: ProductCardDesignVariant;
  /** Enables hyper-realistic opaque-translucent frosted glassmorphism with backdrop saturation and specular rim highlights. @default false */
  trueGlass?: boolean;
  /** Explicit CSS `box-shadow` override replacing the default resting drop shadow. */
  dropShadow?: string;
  /** Custom CSS `font-family` string applied across all card typography. @default '"DM Sans", "Inter", -apple-system, sans-serif' */
  fontFamily?: string;
  /** Forces dark mode rendering independent of global UI context or OS preference. @default false */
  darkMode?: boolean;
  /** Dynamic light/dark mode brand accent color mapping overriding global UI context tokens. */
  darkModeColors?: { light: string; dark: string };
  /** Primary accent color override (sale badges, back-plate, glow aura, hover buttons) in light mode. */
  accentColor?: string;
  /** Primary accent color override specifically for dark mode contexts. */
  darkAccentColor?: string;
  /** Explicit card surface background color override for light mode contexts. */
  backgroundColor?: string;
  /** Explicit card surface background color override specifically for dark mode contexts. */
  darkBackgroundColor?: string;
  /** Explicit primary text color override for light mode contexts. */
  textColor?: string;
  /** Explicit primary text color override specifically for dark mode contexts. */
  darkTextColor?: string;
  /** Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic shadow spread and offset. @default 9 */
  elevation?: number;
  /** Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity. @default 1 */
  neuIntensity?: number;
  /** Global lighting angle dictating X/Y shadow trajectories for Neumorphic and Skeuomorphic variants. @default 'top-left' */
  lightSource?: "top-left" | "top-right" | "bottom-left" | "bottom-right";

  // --- E-COMMERCE LIFECYCLE CALLBACKS ---
  /** Invoked when the user clicks Add-to-Cart, receiving the complete `ProductSelectionSnapshot`. */
  onAddToCart?: (snapshot: ProductSelectionSnapshot) => void | Promise<void>;
  /** Invoked when the Wishlist heart button is toggled. */
  onToggleWishlist?: (wishlisted: boolean, snapshot: ProductSelectionSnapshot) => void;
  /** Invoked when the Quick View eye button is clicked. */
  onQuickView?: (snapshot: ProductSelectionSnapshot) => void;
  /** Invoked when the Share button completes native sharing or copies the product link. */
  onShare?: (sharedUrl: string, snapshot: ProductSelectionSnapshot) => void;
  /** Invoked when the active color swatch selection changes. */
  onSwatchChange?: (swatch: ProductColorSwatch) => void;
  /** Invoked when the active size pill selection changes. */
  onSizeChange?: (size: string) => void;
  /** Merges root wrapper DOM and attributes onto the immediate child via Radix Slot. @default false */
  asChild?: boolean;
}

/* -------------------------------------------------------------------------- */
/* ZERO-DEPENDENCY QR CODE ENCODER & E-COMMERCE CONVENIENCE UTILITIES         */
/* -------------------------------------------------------------------------- */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let v = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = v;
    GF_LOG[v] = i;
    v <<= 1;
    if (v & 0x100) v ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

const gfMul = (a: number, b: number): number =>
  a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];

const computeRSEc = (data: Uint8Array, ecLen: number): Uint8Array => {
  let gen = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array<number>(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= gfMul(gen[j], GF_EXP[i]);
    }
    gen = next;
  }
  const buf = new Uint8Array(data.length + ecLen);
  buf.set(data);
  for (let i = 0; i < data.length; i++) {
    const f = buf[i];
    if (f !== 0) {
      for (let j = 0; j < gen.length; j++) buf[i + j] ^= gfMul(gen[j], f);
    }
  }
  return buf.slice(data.length);
};

const QR_TABLE = [
  { size: 21, bytes: 19, blocks: 1, ec: 7, align: [] as number[] },
  { size: 25, bytes: 34, blocks: 1, ec: 10, align: [6, 18] },
  { size: 29, bytes: 55, blocks: 1, ec: 15, align: [6, 22] },
  { size: 33, bytes: 80, blocks: 1, ec: 20, align: [6, 26] },
  { size: 37, bytes: 108, blocks: 1, ec: 26, align: [6, 30] },
  { size: 41, bytes: 136, blocks: 2, ec: 18, align: [6, 34] },
];

const encodeQRMatrix = (raw: string): boolean[][] => {
  const utf8 = new TextEncoder().encode(raw.slice(0, 134));
  const spec = QR_TABLE.find((s) => utf8.length + 2 <= s.bytes) || QR_TABLE[QR_TABLE.length - 1];
  const payload = utf8.slice(0, spec.bytes - 2);

  const bits: number[] = [];
  const push = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  push(0b0100, 4);
  push(payload.length, 8);
  for (let i = 0; i < payload.length; i++) push(payload[i], 8);
  for (let i = 0; i < 4 && bits.length < spec.bytes * 8; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const cw = new Uint8Array(spec.bytes);
  let idx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    cw[idx++] = b;
  }
  const pads = [0xec, 0x11];
  let p = 0;
  while (idx < spec.bytes) cw[idx++] = pads[p++ % 2];

  const blkLen = spec.bytes / spec.blocks;
  const dBlocks: Uint8Array[] = [];
  const eBlocks: Uint8Array[] = [];
  for (let b = 0; b < spec.blocks; b++) {
    const part = cw.slice(b * blkLen, (b + 1) * blkLen);
    dBlocks.push(part);
    eBlocks.push(computeRSEc(part, spec.ec));
  }

  const stream: number[] = [];
  for (let i = 0; i < blkLen; i++) for (let b = 0; b < spec.blocks; b++) stream.push(dBlocks[b][i]);
  for (let i = 0; i < spec.ec; i++) for (let b = 0; b < spec.blocks; b++) stream.push(eBlocks[b][i]);

  const n = spec.size;
  const mat: boolean[][] = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const used: boolean[][] = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const mark = (r: number, c: number, dark: boolean) => {
    if (r >= 0 && r < n && c >= 0 && c < n) {
      mat[r][c] = dark;
      used[r][c] = true;
    }
  };

  const finder = (r0: number, c0: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const inside =
          dr >= 0 &&
          dr <= 6 &&
          dc >= 0 &&
          dc <= 6 &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        mark(r0 + dr, c0 + dc, inside);
      }
    }
  };
  finder(0, 0);
  finder(0, n - 7);
  finder(n - 7, 0);

  for (const r of spec.align) {
    for (const c of spec.align) {
      if (used[r][c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          mark(r + dr, c + dc, Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0));
        }
      }
    }
  }

  for (let i = 8; i < n - 8; i++) {
    mark(6, i, i % 2 === 0);
    mark(i, 6, i % 2 === 0);
  }
  mark(n - 8, 8, true);

  const fmt = 0x77c4;
  for (let i = 0; i <= 5; i++) mark(8, i, ((fmt >> (14 - i)) & 1) === 1);
  mark(8, 7, ((fmt >> 8) & 1) === 1);
  mark(8, 8, ((fmt >> 7) & 1) === 1);
  mark(7, 8, ((fmt >> 6) & 1) === 1);
  for (let i = 0; i <= 5; i++) mark(5 - i, 8, ((fmt >> (5 - i)) & 1) === 1);
  for (let i = 0; i <= 6; i++) mark(n - 1 - i, 8, ((fmt >> (14 - i)) & 1) === 1);
  for (let i = 0; i <= 7; i++) mark(8, n - 8 + i, ((fmt >> (7 - i)) & 1) === 1);

  let bitPtr = 0;
  const maxPtr = stream.length * 8;
  let up = true;
  for (let col = n - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let s = 0; s < n; s++) {
      const r = up ? n - 1 - s : s;
      for (let dx = 0; dx < 2; dx++) {
        const c = col - dx;
        if (used[r][c]) continue;
        const bit =
          bitPtr < maxPtr ? ((stream[bitPtr >> 3] >> (7 - (bitPtr++ & 7))) & 1) === 1 : false;
        mat[r][c] = (r + c) % 2 === 0 ? !bit : bit;
      }
    }
    up = !up;
  }
  return mat;
};

/**
 * @function formatProductPrice
 * @description Formats a numeric price using `Intl.NumberFormat` while gracefully stripping `.00` on whole integers when appropriate.
 */
export const formatProductPrice = (
  amount?: number,
  currency = "USD",
  locale = "en-US"
): string => {
  if (amount === undefined || amount === null || Number.isNaN(amount)) return "";
  const isWhole = Number.isInteger(amount);
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: isWhole ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `$${isWhole ? amount : amount.toFixed(2)}`;
  }
};

/**
 * @function calculateDiscountPercent
 * @description Calculates the integer discount percentage between `price` and `compareAtPrice` (e.g., `179` vs `199` -> `10`).
 */
export const calculateDiscountPercent = (price?: number, compareAtPrice?: number): number => {
  if (
    price === undefined ||
    compareAtPrice === undefined ||
    compareAtPrice <= 0 ||
    price >= compareAtPrice
  ) {
    return 0;
  }
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
};

const normalizeSocialHref = (input: string, baseUrl: string): string => {
  const clean = input.trim();
  if (/^https?:\/\//i.test(clean)) return clean;
  return `${baseUrl}${clean.replace(/^@/, "")}`;
};

const buildMerchantVCard = (m: ProductMerchantContact): string => {
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `FN:${m.name}`];
  if (m.company) lines.push(`ORG:${m.company}`);
  if (m.phone) lines.push(`TEL;TYPE=CELL:${m.phone}`);
  if (m.email) lines.push(`EMAIL:${m.email}`);
  if (m.website || m.linkedin) lines.push(`URL:${m.website || m.linkedin}`);
  lines.push("END:VCARD");
  return lines.join("\n");
};

/* -------------------------------------------------------------------------- */
/* INTERNAL CONTEXT & SCOPED ENTERPRISE STYLES                                */
/* -------------------------------------------------------------------------- */

interface ProductCardContextValue {
  productId: string;
  layout: ProductCardLayout;
  design: ProductCardDesignVariant;
  darkMode: boolean;
  trueGlass: boolean;
  is3D: boolean;
  title?: ReactNode;
  subtitle?: ReactNode;
  category?: ReactNode;
  description?: ReactNode;
  metaSubtext?: ReactNode;
  activeImageSrc?: string;
  activeHoverImageSrc?: string;
  imageAlt: string;
  imageFit: "contain" | "cover";
  imageScalePercent: number;
  price?: number;
  compareAtPrice?: number;
  currency: string;
  locale: string;
  resolvedBadges: ProductBadgeItem[];
  rating?: number;
  reviewCount?: number;
  stockStatus: ProductStockStatus;
  stockCount?: number;
  swatches?: ProductColorSwatch[];
  activeSwatch?: ProductColorSwatch;
  setActiveSwatchId: (id: string) => void;
  sizes?: string[];
  activeSize?: string;
  setActiveSize: (sz: string) => void;
  wishlisted: boolean;
  justAdded: boolean;
  quantity: number;
  setQuantity: React.Dispatch<React.SetStateAction<number>>;
  enableQuantityStepper: boolean;
  addToCartLabel: ReactNode;
  outOfStockLabel: ReactNode;
  cartButtonBehavior: "hover-reveal" | "static";
  showQuickActions: boolean;
  qrEnabled: boolean;
  qrDisplay: "drawer" | "inline";
  qrOpen: boolean;
  setQrOpen: React.Dispatch<React.SetStateAction<boolean>>;
  activeQrTarget: ProductCardQRTarget;
  setActiveQrTarget: (t: ProductCardQRTarget) => void;
  availableQrTargets: Array<{ key: ProductCardQRTarget; label: string; payload: string }>;
  qrConfig: ProductCardQRCodeConfig;
  triggerAddToCart: () => void;
  triggerToggleWishlist: () => void;
  triggerQuickView?: () => void;
  triggerShare: () => Promise<void>;
}

const ProductCardContext = createContext<ProductCardContextValue | undefined>(undefined);

/**
 * @function useProductCardContext
 * @description Hook giving composite subcomponents access to `ProductCard` merchandising state, variants, and cart dispatchers.
 */
export const useProductCardContext = (): ProductCardContextValue => {
  const ctx = useContext(ProductCardContext);
  if (!ctx) {
    throw new Error(
      "[Mito UI - ProductCard] Composite subcomponents must be rendered inside <ProductCard> or <ProductCard.Root>."
    );
  }
  return ctx;
};

const NOISE_SVG = `url("data:image/svg+xml;utf8,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E")`;

const PRODUCT_CARD_STYLES = `
  .mito-prodcard,
  .mito-prodcard *,
  .mito-prodcard *::before,
  .mito-prodcard *::after,
  .mito-prodcard-carousel,
  .mito-prodcard-carousel * {
    box-sizing: border-box;
  }

  .mito-prodcard {
    position: relative;
    width: var(--mito-pc-w, 100%);
    max-width: var(--mito-pc-max-w, 360px);
    font-family: var(--mito-pc-font);
    color: var(--mito-pc-text);
    isolation: isolate;
    z-index: 1;
  }
  .mito-prodcard.is-3d-host {
    perspective: 1100px;
  }
  .mito-prodcard.layout-floating {
    max-width: var(--mito-pc-max-w, 430px);
    padding-left: 46px;
  }
  .mito-prodcard.layout-horizontal {
    max-width: var(--mito-pc-max-w, 660px);
  }
  .mito-prodcard.layout-showcase {
    padding-bottom: 18px;
  }

  /* Tilted Hover Back-Plate (Pen 1 Signature) */
  .mito-prodcard-backplate {
    position: absolute;
    inset: 12px 12px 28px 12px;
    border-radius: calc(var(--mito-pc-radius, 26px) + 3px);
    background: var(--mito-pc-accent);
    z-index: -1;
    opacity: 0;
    transform: translateY(0) rotate(0deg);
    transition:
      transform 0.58s cubic-bezier(0.2, 0.8, 0.2, 1),
      opacity 0.38s ease,
      background-color 0.35s ease;
    pointer-events: none;
  }
  .mito-prodcard.layout-showcase:hover .mito-prodcard-backplate {
    opacity: 1;
    transform: translateY(14px) translateX(11px) rotate(3deg);
  }

  /* Main Inner Card Surface */
  .mito-prodcard-shell {
    position: relative;
    width: 100%;
    height: var(--mito-pc-h, auto);
    min-height: var(--mito-pc-min-h, auto);
    border-radius: var(--mito-pc-radius, 26px);
    background-color: var(--mito-pc-surface);
    display: flex;
    flex-direction: column;
    z-index: 2;
    transition:
      transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1),
      box-shadow 0.45s ease,
      border-color 0.3s ease,
      background-color 0.3s ease;
  }
  .mito-prodcard.layout-sleek .mito-prodcard-shell,
  .mito-prodcard.layout-horizontal .mito-prodcard-shell {
    overflow: hidden;
  }
  .mito-prodcard.layout-showcase .mito-prodcard-shell,
  .mito-prodcard.layout-floating .mito-prodcard-shell {
    overflow: visible;
  }
  .mito-prodcard.layout-floating .mito-prodcard-shell {
    flex-direction: row;
    align-items: center;
    min-height: var(--mito-pc-min-h, 188px);
    padding: 1rem 1.25rem 1rem 0;
  }
  .mito-prodcard.layout-horizontal .mito-prodcard-shell {
    display: grid;
    grid-template-columns: minmax(180px, 42%) minmax(0, 1fr);
  }
  .mito-prodcard.layout-clay .mito-prodcard-shell {
    padding: 12px;
    gap: 0.65rem;
  }

  /* Performant 3D Tilt & Multi-Plane Z-Parallax (Pen 4 + GPU RAF Engine) */
  .mito-prodcard.is-3d-host .mito-prodcard-shell {
    transform-style: preserve-3d;
    will-change: transform;
    transform: rotateX(var(--mito-pc-rx, 0deg)) rotateY(var(--mito-pc-ry, 0deg));
    transition: transform 0.14s ease-out, box-shadow 0.4s ease;
  }
  .mito-prodcard.is-3d-host:not(:hover) .mito-prodcard-shell {
    transition: transform 0.55s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.45s ease;
  }
  .mito-prodcard-glare {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    z-index: 18;
    opacity: var(--mito-pc-glare-o, 0);
    background: radial-gradient(
      circle at var(--mito-pc-glare-x, 50%) var(--mito-pc-glare-y, 50%),
      rgba(255, 255, 255, 0.34) 0%,
      rgba(255, 255, 255, 0.06) 38%,
      transparent 68%
    );
    transition: opacity 0.28s ease;
  }
  .mito-prodcard.is-3d-host .mito-prodcard-3d-pop {
    transform: translateZ(36px);
    transform-style: preserve-3d;
  }
  .mito-prodcard.is-3d-host .mito-prodcard-3d-mid {
    transform: translateZ(22px);
    transform-style: preserve-3d;
  }

  /* 4 Enterprise Design Variants */
  .mito-prodcard-material .mito-prodcard-shell {
    border: 1px solid var(--mito-pc-border);
    box-shadow: var(
      --mito-pc-custom-shadow,
      0 10px 30px rgba(0, 0, 0, 0.07),
      0 2px 8px rgba(0, 0, 0, 0.04)
    );
  }
  .mito-prodcard-dark.mito-prodcard-material .mito-prodcard-shell {
    box-shadow: var(
      --mito-pc-custom-shadow,
      0 16px 38px rgba(0, 0, 0, 0.48),
      0 4px 12px rgba(0, 0, 0, 0.3)
    );
  }
  .mito-prodcard-outline .mito-prodcard-shell {
    border: 1.5px solid var(--mito-pc-border);
    box-shadow: var(--mito-pc-custom-shadow, none);
  }
  .mito-prodcard-neumorphic .mito-prodcard-shell,
  .mito-prodcard.layout-clay:not(.mito-prodcard-outline) .mito-prodcard-shell {
    background-color: var(--mito-pc-env-bg, var(--mito-pc-surface));
    border: 2px solid rgba(255, 255, 255, 0.36);
    box-shadow: var(
      --mito-pc-custom-shadow,
      var(--mito-pc-x, 9px) var(--mito-pc-y, 9px) var(--mito-pc-blur, 18px) var(--mito-pc-shadow-dark, rgba(0, 0, 0, 0.18)),
      calc(var(--mito-pc-x, 9px) * -1) calc(var(--mito-pc-y, 9px) * -1) var(--mito-pc-blur, 18px) var(--mito-pc-shadow-light, rgba(255, 255, 255, 0.82)),
      inset 3px 3px 7px rgba(255, 255, 255, 0.45),
      inset -3px -3px 7px rgba(0, 0, 0, 0.04)
    );
  }
  .mito-prodcard-dark.mito-prodcard-neumorphic .mito-prodcard-shell,
  .mito-prodcard-dark.layout-clay:not(.mito-prodcard-outline) .mito-prodcard-shell {
    border-color: rgba(255, 255, 255, 0.07);
    box-shadow: var(
      --mito-pc-custom-shadow,
      var(--mito-pc-x, 9px) var(--mito-pc-y, 9px) var(--mito-pc-blur, 18px) var(--mito-pc-shadow-dark, rgba(0, 0, 0, 0.55)),
      calc(var(--mito-pc-x, 9px) * -1) calc(var(--mito-pc-y, 9px) * -1) var(--mito-pc-blur, 18px) var(--mito-pc-shadow-light, rgba(255, 255, 255, 0.06)),
      inset 2px 2px 5px rgba(255, 255, 255, 0.06)
    );
  }
  .mito-prodcard-skeuomorphic .mito-prodcard-shell {
    background-color: var(--mito-pc-env-bg, var(--mito-pc-surface));
    background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.34) 0%, transparent 28%, rgba(0, 0, 0, 0.1) 100%);
    border: 1px solid rgba(0, 0, 0, 0.2);
    border-top: 1px solid rgba(255, 255, 255, 0.78);
    box-shadow: var(
      --mito-pc-custom-shadow,
      inset 0 2px 3px rgba(255, 255, 255, 0.7),
      0 16px 34px rgba(0, 0, 0, 0.18)
    );
  }
  .mito-prodcard-dark.mito-prodcard-skeuomorphic .mito-prodcard-shell {
    background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.1) 0%, transparent 28%, rgba(0, 0, 0, 0.42) 100%);
    border-color: rgba(255, 255, 255, 0.12);
    box-shadow: var(
      --mito-pc-custom-shadow,
      inset 0 1px 2px rgba(255, 255, 255, 0.16),
      0 20px 42px rgba(0, 0, 0, 0.58)
    );
  }

  /* Apotheosis TrueGlass Optics */
  .mito-prodcard-glass .mito-prodcard-shell {
    background: var(--mito-pc-glass-bg) !important;
    backdrop-filter: blur(22px) saturate(1.7);
    -webkit-backdrop-filter: blur(22px) saturate(1.7);
    border: 1px solid var(--mito-pc-glass-border) !important;
    box-shadow: var(
      --mito-pc-custom-shadow,
      0 20px 44px rgba(0, 0, 0, 0.16),
      inset 0 1.5px 1px rgba(255, 255, 255, 0.45)
    ) !important;
  }
  .mito-prodcard-noise {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    background: ${NOISE_SVG};
    mix-blend-mode: overlay;
    z-index: 1;
  }

  /* Tactile Hover Physics (Card.tsx Parity when not overridden by 3D tilt) */
  .mito-prodcard.is-tactile:hover {
    z-index: 6;
  }
  .mito-prodcard.is-tactile:not(.is-3d-host).hover-subtle:hover .mito-prodcard-shell {
    transform: translateY(-3px);
  }
  .mito-prodcard.is-tactile:not(.is-3d-host).hover-medium:hover .mito-prodcard-shell {
    transform: translateY(-8px);
  }
  .mito-prodcard.is-tactile:not(.is-3d-host).hover-pronounced:hover .mito-prodcard-shell {
    transform: translateY(-13px);
  }
  .mito-prodcard.is-tactile.mito-prodcard-material:hover .mito-prodcard-shell {
    box-shadow: var(--mito-pc-custom-shadow, 0 28px 52px rgba(0, 0, 0, 0.14), 0 10px 20px rgba(0, 0, 0, 0.06));
  }
  .mito-prodcard-dark.is-tactile.mito-prodcard-material:hover .mito-prodcard-shell {
    box-shadow: var(--mito-pc-custom-shadow, 0 30px 58px rgba(0, 0, 0, 0.62), 0 10px 22px rgba(0, 0, 0, 0.4));
  }
  .mito-prodcard.is-tactile.mito-prodcard-outline:hover .mito-prodcard-shell {
    border-color: var(--mito-pc-accent);
    box-shadow: var(--mito-pc-custom-shadow, 0 14px 28px rgba(0, 0, 0, 0.1));
  }

  /* --------------------------------------------- */
  /* BADGES & FLOATING QUICK ACTIONS (PEN 1)       */
  /* --------------------------------------------- */
  .mito-prodcard-badges {
    position: absolute;
    top: 18px;
    left: 18px;
    z-index: 20;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    pointer-events: none;
  }
  .mito-prodcard-badge {
    min-width: 46px;
    padding: 6px 11px;
    border-radius: 999px;
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: #ffffff;
    background: #171717;
    backdrop-filter: blur(8px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.14);
  }
  .mito-prodcard-badge.tone-sale {
    background: var(--mito-pc-accent);
  }
  .mito-prodcard-badge.tone-warning {
    background: #d97706;
  }

  .mito-prodcard-quick-actions {
    position: absolute;
    top: 18px;
    right: 18px;
    z-index: 22;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .mito-prodcard-action-btn {
    width: 38px;
    height: 38px;
    border: 1px solid rgba(255, 255, 255, 0.35);
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.88);
    color: #18181b;
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    box-shadow: 0 5px 16px rgba(0, 0, 0, 0.1);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    opacity: 0;
    transform: translateX(18px) scale(0.84);
    transition:
      opacity 0.32s ease,
      transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1),
      background-color 0.22s ease,
      color 0.22s ease;
  }
  .mito-prodcard-dark .mito-prodcard-action-btn {
    background: rgba(24, 28, 38, 0.84);
    border-color: rgba(255, 255, 255, 0.14);
    color: #f8fafc;
  }
  .mito-prodcard-action-btn:nth-child(2) { transition-delay: 0.04s; }
  .mito-prodcard-action-btn:nth-child(3) { transition-delay: 0.08s; }
  .mito-prodcard-action-btn:nth-child(4) { transition-delay: 0.12s; }

  .mito-prodcard:hover .mito-prodcard-action-btn,
  .mito-prodcard:focus-within .mito-prodcard-action-btn,
  .mito-prodcard-action-btn.is-active {
    opacity: 1;
    transform: translateX(0) scale(1);
  }
  .mito-prodcard-action-btn:hover {
    background: var(--mito-pc-accent) !important;
    color: #ffffff !important;
    transform: scale(1.08) !important;
  }
  .mito-prodcard-action-btn.is-wishlisted {
    background: #18181b;
    color: #f43f5e;
    opacity: 1;
    transform: translateX(0) scale(1);
  }
  .mito-prodcard-action-btn.is-wishlisted svg {
    animation: mitoHeartPop 0.38s ease;
  }
  @keyframes mitoHeartPop {
    0% { transform: scale(0.5); }
    60% { transform: scale(1.35); }
    100% { transform: scale(1); }
  }

  /* --------------------------------------------- */
  /* MEDIA STAGE, GLOW, SHINE & CLIP-PATH SWAP     */
  /* --------------------------------------------- */
  .mito-prodcard-media {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }
  .layout-showcase .mito-prodcard-media {
    height: 295px;
    border-radius: var(--mito-pc-radius, 26px) var(--mito-pc-radius, 26px) 0 0;
  }
  .layout-sleek .mito-prodcard-media {
    height: 245px;
  }
  .layout-clay .mito-prodcard-media {
    height: 280px;
    border-radius: calc(var(--mito-pc-radius, 26px) - 8px);
  }
  .layout-horizontal .mito-prodcard-media {
    height: 100%;
    min-height: 220px;
  }
  /* Pen 3 Overhanging Protruding Thumbnail */
  .layout-floating .mito-prodcard-media {
    width: 142px;
    height: 142px;
    margin-left: -46px;
    margin-right: 16px;
    border-radius: 18px;
    flex-shrink: 0;
    background: var(--mito-pc-accent);
    box-shadow: 0 14px 28px rgba(0, 0, 0, 0.26);
    z-index: 5;
  }

  /* Radial Soft Aura & Floor Glow (Showcase) */
  .mito-prodcard-aura {
    position: absolute;
    width: 220px;
    height: 220px;
    border-radius: 50%;
    background: radial-gradient(
      circle,
      color-mix(in srgb, var(--mito-pc-accent) 24%, transparent) 0%,
      transparent 70%
    );
    transform: scale(0.9);
    opacity: 0.78;
    transition: transform 0.68s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.4s ease;
    pointer-events: none;
  }
  .mito-prodcard:hover .mito-prodcard-aura {
    transform: scale(1.26);
    opacity: 1;
  }
  .mito-prodcard-glow {
    position: absolute;
    bottom: 28px;
    width: 175px;
    height: 32px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--mito-pc-accent) 34%, rgba(0, 0, 0, 0.14));
    filter: blur(16px);
    opacity: 0.75;
    transition: transform 0.55s ease, opacity 0.55s ease;
    pointer-events: none;
  }
  .mito-prodcard:hover .mito-prodcard-glow {
    transform: scaleX(1.24) translateY(5px);
    opacity: 1;
  }

  /* Diagonal Specular Shine Sweep */
  .mito-prodcard-shine {
    position: absolute;
    top: -30%;
    left: -75%;
    width: 42%;
    height: 170%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.58), transparent);
    transform: rotate(18deg);
    opacity: 0;
    transition: left 0.85s ease, opacity 0.3s ease;
    z-index: 12;
    pointer-events: none;
  }
  .mito-prodcard:hover .mito-prodcard-shine {
    left: 130%;
    opacity: 1;
  }

  /* Product Images (Cutout Contain vs Full-Bleed Cover + Dual Hover Swap) */
  .mito-prodcard-img-wrap {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 4;
  }
  .mito-prodcard-img {
    position: absolute;
    transition:
      transform 0.7s cubic-bezier(0.2, 0.8, 0.2, 1),
      opacity 0.42s ease,
      clip-path 0.7s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .mito-prodcard-img.fit-contain {
    width: var(--mito-pc-img-scale, 76%);
    height: var(--mito-pc-img-scale, 76%);
    object-fit: contain;
    filter: drop-shadow(0 18px 16px rgba(0, 0, 0, 0.16));
  }
  .mito-prodcard-img.fit-cover {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .layout-clay .mito-prodcard-img.fit-cover {
    filter: saturate(0.94) contrast(1.06);
  }

  .mito-prodcard-img.is-main {
    opacity: 1;
    transform: scale(1) rotate(0deg);
    clip-path: circle(100% at 50% 50%);
  }
  .mito-prodcard-img.is-hover-alt {
    opacity: 0;
    transform: scale(0.74) rotate(-14deg) translateX(24px);
    clip-path: circle(0% at 70% 30%);
  }
  .mito-prodcard:hover .mito-prodcard-media.has-alt .mito-prodcard-img.is-main {
    opacity: 0;
    transform: scale(0.74) rotate(12deg) translateX(-22px);
    clip-path: circle(0% at 30% 70%);
  }
  .mito-prodcard:hover .mito-prodcard-media.has-alt .mito-prodcard-img.is-hover-alt {
    opacity: 1;
    transform: scale(1.04) rotate(0deg) translateX(0);
    clip-path: circle(100% at 50% 50%);
  }
  .mito-prodcard:hover .mito-prodcard-media:not(.has-alt) .mito-prodcard-img.fit-cover {
    transform: scale(1.055);
  }
  .mito-prodcard:hover .mito-prodcard-media:not(.has-alt) .mito-prodcard-img.fit-contain {
    transform: scale(1.05) translateY(-4px);
  }

  /* --------------------------------------------- */
  /* BODY INFO, RATING, SWATCHES, SIZES & PRICE    */
  /* --------------------------------------------- */
  .mito-prodcard-body {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    padding: 0.85rem 1.55rem 1.55rem;
    gap: 0.45rem;
    z-index: 6;
  }
  .layout-showcase .mito-prodcard-body {
    padding: 0.35rem 1.65rem 1.75rem;
  }
  .layout-floating .mito-prodcard-body {
    padding: 0;
    justify-content: center;
  }
  .layout-clay .mito-prodcard-body {
    padding: 0.45rem 0.65rem 0.55rem;
  }

  .mito-prodcard-category {
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--mito-pc-muted);
  }
  .mito-prodcard-title {
    margin: 0;
    font-size: 1.35rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.2;
    color: var(--mito-pc-text);
  }
  .layout-floating .mito-prodcard-title {
    font-size: 1.08rem;
    color: var(--mito-pc-accent);
  }
  .mito-prodcard-subtitle-3d {
    display: block;
    font-size: 0.82em;
    font-weight: 400;
    opacity: 0.78;
  }
  .mito-prodcard-desc {
    margin: 0.15rem 0 0.35rem;
    font-size: 0.86rem;
    line-height: 1.5;
    color: var(--mito-pc-muted);
  }
  .mito-prodcard-meta-sub {
    font-size: 0.74rem;
    color: var(--mito-pc-muted);
  }

  /* Rating Row */
  .mito-prodcard-rating {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    color: #d99b38;
    font-size: 0.78rem;
  }
  .mito-prodcard-rating-score {
    margin-left: 5px;
    color: var(--mito-pc-muted);
    font-size: 0.76rem;
    font-weight: 600;
  }

  /* Interactive Swatches & Size Pills */
  .mito-prodcard-variants {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    margin: 0.2rem 0;
  }
  .mito-prodcard-swatch-row,
  .mito-prodcard-size-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .mito-prodcard-swatch {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    border: 2px solid rgba(255, 255, 255, 0.85);
    box-shadow: 0 0 0 1px var(--mito-pc-border);
    cursor: pointer;
    padding: 0;
    transition: transform 0.18s ease, box-shadow 0.18s ease;
  }
  .mito-prodcard-swatch.is-selected {
    transform: scale(1.16);
    box-shadow: 0 0 0 2px var(--mito-pc-accent);
  }
  .mito-prodcard-swatch:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
  .mito-prodcard-size-pill {
    padding: 0.18rem 0.52rem;
    border-radius: 7px;
    border: 1px solid var(--mito-pc-border);
    background: transparent;
    color: var(--mito-pc-text);
    font-family: inherit;
    font-size: 0.7rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.16s ease;
  }
  .mito-prodcard-size-pill.is-selected,
  .mito-prodcard-size-pill:hover {
    background: var(--mito-pc-accent);
    border-color: var(--mito-pc-accent);
    color: #ffffff;
  }

  /* Price & Stock Row */
  .mito-prodcard-price-wrap {
    display: flex;
    align-items: baseline;
    gap: 0.55rem;
    transition: transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .layout-showcase:hover .mito-prodcard-price-wrap.shift-on-hover {
    transform: translateY(-3px);
  }
  .mito-prodcard-price {
    font-size: 1.3rem;
    font-weight: 800;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
    color: var(--mito-pc-text);
  }
  .layout-sleek .mito-prodcard-price {
    color: var(--mito-pc-accent);
  }
  .mito-prodcard-old-price {
    font-size: 0.88rem;
    color: var(--mito-pc-muted);
    text-decoration: line-through;
    font-variant-numeric: tabular-nums;
  }
  .mito-prodcard-stock-low {
    font-size: 0.7rem;
    font-weight: 700;
    color: #d97706;
  }

  /* --------------------------------------------- */
  /* ADD TO CART ACTIONS (SHOWCASE SLIDE + INLINE) */
  /* --------------------------------------------- */
  .mito-prodcard-footer-inline {
    margin-top: auto;
    padding-top: 0.55rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    flex-wrap: wrap;
  }

  .mito-prodcard-qty {
    display: inline-flex;
    align-items: center;
    border: 1px solid var(--mito-pc-border);
    border-radius: 10px;
    overflow: hidden;
    height: 36px;
  }
  .mito-prodcard-qty button {
    width: 28px;
    height: 100%;
    border: none;
    background: transparent;
    color: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  .mito-prodcard-qty span {
    min-width: 24px;
    text-align: center;
    font-size: 0.8rem;
    font-weight: 700;
  }

  /* Pen 2 Pill CTA */
  .mito-prodcard-pill-cta {
    border: none;
    border-radius: 999px;
    padding: 0.62rem 1.25rem;
    background: var(--mito-pc-accent);
    color: #ffffff;
    font-family: inherit;
    font-size: 0.84rem;
    font-weight: 700;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    transition: transform 0.18s ease, opacity 0.2s ease, box-shadow 0.2s ease;
    box-shadow: 0 6px 16px color-mix(in srgb, var(--mito-pc-accent) 32%, transparent);
  }
  .mito-prodcard-pill-cta:hover:not(:disabled) {
    transform: translateY(-1px);
    opacity: 0.94;
  }
  .mito-prodcard-pill-cta:disabled {
    opacity: 0.48;
    cursor: not-allowed;
  }

  /* Pen 1 Floating / Hover-Reveal Showcase Cart Bar */
  .mito-prodcard-showcase-cta {
    width: 100%;
    height: 50px;
    margin-top: 0.5rem;
    border: none;
    border-radius: 15px;
    background: var(--mito-pc-cta-bg);
    color: #ffffff;
    padding: 0 7px 0 18px;
    font-family: inherit;
    font-size: 0.82rem;
    font-weight: 600;
    letter-spacing: 0.02em;
    display: flex;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    z-index: 25;
    transition:
      opacity 0.35s ease,
      transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1),
      background-color 0.28s ease;
  }
  .mito-prodcard-showcase-cta.mode-hover {
    position: absolute;
    left: 22px;
    right: 22px;
    bottom: -20px;
    width: auto;
    opacity: 0;
    transform: translateY(-16px) scale(0.96);
    pointer-events: none;
    box-shadow: 0 14px 28px rgba(0, 0, 0, 0.22);
  }
  .mito-prodcard:hover .mito-prodcard-showcase-cta.mode-hover,
  .mito-prodcard:focus-within .mito-prodcard-showcase-cta.mode-hover {
    opacity: 1;
    transform: translateY(0) scale(1);
    pointer-events: auto;
  }
  .mito-prodcard-showcase-cta:hover:not(:disabled) {
    background: var(--mito-pc-accent);
  }
  .mito-prodcard-showcase-cta:disabled {
    opacity: 0.5 !important;
    cursor: not-allowed;
  }
  .mito-prodcard-bag-box {
    width: 37px;
    height: 37px;
    border-radius: 11px;
    background: rgba(255, 255, 255, 0.14);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: transform 0.32s ease, background-color 0.32s ease;
  }
  .mito-prodcard-showcase-cta:hover .mito-prodcard-bag-box {
    transform: rotate(-8deg);
    background: rgba(255, 255, 255, 0.24);
  }

  /* --------------------------------------------- */
  /* SCANNABLE CONTACT / PRODUCT QR DRAWER & PANEL */
  /* --------------------------------------------- */
  .mito-prodcard-qr-drawer {
    position: absolute;
    inset: 0;
    z-index: 28;
    border-radius: inherit;
    background: rgba(12, 15, 22, 0.86);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    color: #f8fafc;
    padding: 1.25rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.65rem;
    text-align: center;
    animation: mitoQrFade 0.24s ease;
  }
  .mito-prodcard-qr-inline {
    margin-top: 0.6rem;
    padding: 0.85rem;
    border-radius: 14px;
    border: 1px solid var(--mito-pc-border);
    background: rgba(128, 128, 128, 0.06);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.55rem;
    text-align: center;
  }
  @keyframes mitoQrFade {
    from { opacity: 0; transform: scale(0.96); }
    to { opacity: 1; transform: scale(1); }
  }
  .mito-prodcard-qr-close {
    position: absolute;
    top: 14px;
    right: 14px;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.22);
    background: rgba(255, 255, 255, 0.1);
    color: #ffffff;
    cursor: pointer;
  }
  .mito-prodcard-qr-tabs {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.28rem;
  }
  .mito-prodcard-qr-tab {
    border: 1px solid rgba(128, 128, 128, 0.35);
    background: transparent;
    color: inherit;
    border-radius: 999px;
    padding: 0.18rem 0.55rem;
    font-family: inherit;
    font-size: 0.64rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    cursor: pointer;
  }
  .mito-prodcard-qr-tab.is-active {
    background: var(--mito-pc-accent);
    border-color: var(--mito-pc-accent);
    color: #ffffff;
  }
  .mito-prodcard-qr-box {
    padding: 9px;
    border-radius: 12px;
    background: #ffffff;
    display: inline-flex;
    box-shadow: 0 8px 22px rgba(0, 0, 0, 0.25);
  }
  .mito-prodcard-qr-caption {
    font-size: 0.72rem;
    opacity: 0.84;
    font-weight: 600;
  }

  /* --------------------------------------------- */
  /* 3D COVERFLOW CAROUSEL TRACK (PEN 5 ADAPTATION)*/
  /* --------------------------------------------- */
  .mito-prodcard-carousel {
    width: 100%;
    perspective: 1200px;
    overflow-x: auto;
    overflow-y: visible;
    padding: 2rem 0 2.75rem;
    scroll-snap-type: x mandatory;
    scrollbar-width: thin;
  }
  .mito-prodcard-carousel.has-edge-fade {
    mask-image: linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent);
    -webkit-mask-image: linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent);
  }
  .mito-prodcard-carousel-track {
    display: flex;
    align-items: center;
    gap: var(--mito-pcc-gap, 2.25rem);
    padding: 0 calc(50% - (var(--mito-pcc-item-w, 330px) / 2));
    transform-style: preserve-3d;
    width: max-content;
  }
  .mito-prodcard-carousel-slot {
    flex: 0 0 var(--mito-pcc-item-w, 330px);
    scroll-snap-align: center;
    transform-style: preserve-3d;
    will-change: transform;
    transition: transform 0.12s ease-out;
  }

  /* Touch & Responsive Breakpoints */
  @media (hover: none) {
    .mito-prodcard-action-btn {
      opacity: 1;
      transform: none;
    }
    .mito-prodcard-showcase-cta.mode-hover {
      position: relative;
      left: auto;
      right: auto;
      bottom: auto;
      width: 100%;
      opacity: 1;
      transform: none;
      pointer-events: auto;
    }
  }

  @media (max-width: 640px) {
    .mito-prodcard.layout-horizontal .mito-prodcard-shell {
      grid-template-columns: 1fr;
    }
    .mito-prodcard.layout-floating {
      padding-left: 28px;
    }
    .layout-floating .mito-prodcard-media {
      width: 112px;
      height: 112px;
      margin-left: -28px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .mito-prodcard-shell,
    .mito-prodcard-img,
    .mito-prodcard-shine {
      transition: none !important;
      transform: none !important;
    }
  }
`;

/* -------------------------------------------------------------------------- */
/* COMPOSITE SUBCOMPONENTS                                                    */
/* -------------------------------------------------------------------------- */

/**
 * @component ProductCardBadges
 * @description Renders the top-left stack of promotional pills (`New`, `-10%`, `Low Stock`, or custom `badges`).
 */
export const ProductCardBadges = forwardRef<HTMLDivElement, ProductCardSubComponentProps>(
  ({ id, asChild = false, className = "", children, ...props }, ref): JSX.Element | null => {
    const { resolvedBadges, is3D } = useProductCardContext();
    if (!children && resolvedBadges.length === 0) return null;

    const Comp = asChild ? Slot : "div";
    return (
      <Comp
        id={id}
        ref={ref}
        className={`mito-prodcard-badges ${is3D ? "mito-prodcard-3d-mid" : ""} ${className}`.trim()}
        {...props}
      >
        {children
          ? children
          : resolvedBadges.map((b, idx) => (
              <span
                key={b.id || `${b.label}-${idx}`}
                className={`mito-prodcard-badge tone-${b.tone || "new"}`}
                style={b.color ? { backgroundColor: b.color } : undefined}
              >
                {b.label}
              </span>
            ))}
      </Comp>
    );
  }
);
ProductCardBadges.displayName = "ProductCardBadges";

/**
 * @component ProductCardQuickActions
 * @description Renders the staggered top-right floating utility buttons (Quick View, Wishlist with heart-pop, Share, and QR Code).
 */
export const ProductCardQuickActions = forwardRef<HTMLDivElement, ProductCardSubComponentProps>(
  ({ id, asChild = false, className = "", children, ...props }, ref): JSX.Element | null => {
    const {
      showQuickActions,
      wishlisted,
      qrEnabled,
      qrDisplay,
      qrOpen,
      setQrOpen,
      triggerToggleWishlist,
      triggerQuickView,
      triggerShare,
    } = useProductCardContext();

    if (!children && !showQuickActions) return null;
    const Comp = asChild ? Slot : "div";

    return (
      <Comp
        id={id}
        ref={ref}
        className={`mito-prodcard-quick-actions ${className}`.trim()}
        {...props}
      >
        {children ? (
          children
        ) : (
          <>
            {triggerQuickView && (
              <button
                type="button"
                className="mito-prodcard-action-btn"
                aria-label="Quick view product"
                title="Quick view"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerQuickView();
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            )}

            <button
              type="button"
              className={`mito-prodcard-action-btn ${wishlisted ? "is-wishlisted" : ""}`}
              aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
              aria-pressed={wishlisted}
              title={wishlisted ? "Saved in wishlist" : "Add to wishlist"}
              onClick={(e) => {
                e.stopPropagation();
                triggerToggleWishlist();
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill={wishlisted ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </button>

            <button
              type="button"
              className="mito-prodcard-action-btn"
              aria-label="Share product"
              title="Share"
              onClick={(e) => {
                e.stopPropagation();
                void triggerShare();
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                <polyline points="16 6 12 2 8 6" />
                <line x1="12" y1="2" x2="12" y2="15" />
              </svg>
            </button>

            {qrEnabled && qrDisplay === "drawer" && (
              <button
                type="button"
                className={`mito-prodcard-action-btn ${qrOpen ? "is-active" : ""}`}
                aria-label="Show contact or product QR code"
                aria-expanded={qrOpen}
                title="Scan QR Code"
                onClick={(e) => {
                  e.stopPropagation();
                  setQrOpen((p) => !p);
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="3" y="3" width="7" height="7" />
                  <rect x="14" y="3" width="7" height="7" />
                  <rect x="3" y="14" width="7" height="7" />
                  <path d="M14 14h3v3h-3zM20 14v3h-3M14 20h6" />
                </svg>
              </button>
            )}
          </>
        )}
      </Comp>
    );
  }
);
ProductCardQuickActions.displayName = "ProductCardQuickActions";

/**
 * @component ProductCardMedia
 * @description Renders the product imagery stage with optional radial aura, floor glow, diagonal shine sweep, 3D Z-pop, and circular `clip-path` hover image swap.
 */
export const ProductCardMedia = forwardRef<HTMLDivElement, ProductCardSubComponentProps>(
  ({ id, asChild = false, className = "", children, ...props }, ref): JSX.Element => {
    const {
      layout,
      is3D,
      activeImageSrc,
      activeHoverImageSrc,
      imageAlt,
      imageFit,
      imageScalePercent,
    } = useProductCardContext();

    const Comp = asChild ? Slot : "div";
    const hasAlt = Boolean(activeHoverImageSrc);
    const isShowcase = layout === "showcase";

    return (
      <Comp
        id={id}
        ref={ref}
        className={`mito-prodcard-media ${hasAlt ? "has-alt" : ""} ${className}`.trim()}
        style={{ "--mito-pc-img-scale": `${imageScalePercent}%` } as CSSProperties}
        {...props}
      >
        {children ? (
          children
        ) : (
          <>
            {isShowcase && <span className="mito-prodcard-aura" aria-hidden="true" />}
            {isShowcase && <span className="mito-prodcard-glow" aria-hidden="true" />}
            {isShowcase && <span className="mito-prodcard-shine" aria-hidden="true" />}

            <div className={`mito-prodcard-img-wrap ${is3D ? "mito-prodcard-3d-pop" : ""}`}>
              {activeImageSrc && (
                <img
                  src={activeImageSrc}
                  alt={imageAlt}
                  loading="lazy"
                  className={`mito-prodcard-img fit-${imageFit} is-main`}
                />
              )}
              {activeHoverImageSrc && (
                <img
                  src={activeHoverImageSrc}
                  alt={`${imageAlt} alternate view`.trim()}
                  loading="lazy"
                  className={`mito-prodcard-img fit-${imageFit} is-hover-alt`}
                />
              )}
            </div>
          </>
        )}
      </Comp>
    );
  }
);
ProductCardMedia.displayName = "ProductCardMedia";

/**
 * @component ProductCardVariants
 * @description Renders interactive color swatches and size selector pills inside `ProductCard.Body`.
 */
export const ProductCardVariants = forwardRef<HTMLDivElement, ProductCardSubComponentProps>(
  ({ id, asChild = false, className = "", ...props }, ref): JSX.Element | null => {
    const {
      swatches,
      activeSwatch,
      setActiveSwatchId,
      sizes,
      activeSize,
      setActiveSize,
    } = useProductCardContext();

    if ((!swatches || swatches.length === 0) && (!sizes || sizes.length === 0)) return null;
    const Comp = asChild ? Slot : "div";

    return (
      <Comp id={id} ref={ref} className={`mito-prodcard-variants ${className}`.trim()} {...props}>
        {swatches && swatches.length > 0 && (
          <div className="mito-prodcard-swatch-row" role="radiogroup" aria-label="Product color">
            {swatches.map((sw) => (
              <button
                key={sw.id}
                type="button"
                role="radio"
                disabled={sw.disabled}
                aria-checked={activeSwatch?.id === sw.id}
                aria-label={sw.label}
                title={sw.label}
                className={`mito-prodcard-swatch ${
                  activeSwatch?.id === sw.id ? "is-selected" : ""
                }`}
                style={{ backgroundColor: sw.color }}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveSwatchId(sw.id);
                }}
              />
            ))}
          </div>
        )}

        {sizes && sizes.length > 0 && (
          <div className="mito-prodcard-size-row" role="radiogroup" aria-label="Product size">
            {sizes.map((sz) => (
              <button
                key={sz}
                type="button"
                role="radio"
                aria-checked={activeSize === sz}
                className={`mito-prodcard-size-pill ${activeSize === sz ? "is-selected" : ""}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveSize(sz);
                }}
              >
                {sz}
              </button>
            ))}
          </div>
        )}
      </Comp>
    );
  }
);
ProductCardVariants.displayName = "ProductCardVariants";

/**
 * @component ProductCardPrice
 * @description Renders formatted localized currency price, strikethrough `compareAtPrice`, and low-stock indicators.
 */
export const ProductCardPrice = forwardRef<HTMLDivElement, ProductCardSubComponentProps>(
  ({ id, asChild = false, className = "", ...props }, ref): JSX.Element | null => {
    const {
      price,
      compareAtPrice,
      currency,
      locale,
      stockStatus,
      stockCount,
      cartButtonBehavior,
    } = useProductCardContext();

    if (price === undefined) return null;
    const Comp = asChild ? Slot : "div";

    return (
      <Comp
        id={id}
        ref={ref}
        className={`mito-prodcard-price-wrap ${
          cartButtonBehavior === "hover-reveal" ? "shift-on-hover" : ""
        } ${className}`.trim()}
        {...props}
      >
        <span className="mito-prodcard-price">{formatProductPrice(price, currency, locale)}</span>
        {compareAtPrice !== undefined && compareAtPrice > price && (
          <span className="mito-prodcard-old-price">
            {formatProductPrice(compareAtPrice, currency, locale)}
          </span>
        )}
        {stockStatus === "low-stock" && (
          <span className="mito-prodcard-stock-low">
            {stockCount ? `Only ${stockCount} left` : "Low stock"}
          </span>
        )}
      </Comp>
    );
  }
);
ProductCardPrice.displayName = "ProductCardPrice";

/**
 * @component ProductCardActions
 * @description Renders the Add-to-Cart trigger (either Showcase animated bar or Sleek pill CTA) and optional quantity stepper.
 */
export const ProductCardActions = forwardRef<HTMLDivElement, ProductCardSubComponentProps>(
  ({ id, asChild = false, className = "", children, ...props }, ref): JSX.Element => {
    const {
      layout,
      stockStatus,
      justAdded,
      quantity,
      setQuantity,
      enableQuantityStepper,
      addToCartLabel,
      outOfStockLabel,
      cartButtonBehavior,
      triggerAddToCart,
    } = useProductCardContext();

    const Comp = asChild ? Slot : "div";
    const isSoldOut = stockStatus === "out-of-stock";
    const btnText = isSoldOut ? outOfStockLabel : justAdded ? "✓ Added" : addToCartLabel;

    if (children) {
      return (
        <Comp id={id} ref={ref} className={className} {...props}>
          {children}
        </Comp>
      );
    }

    if (layout === "showcase") {
      return (
        <Comp id={id} ref={ref} className={className} {...props}>
          {enableQuantityStepper && !isSoldOut && (
            <div className="mito-prodcard-qty" style={{ marginBottom: "0.45rem" }}>
              <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
              <span>{quantity}</span>
              <button type="button" onClick={() => setQuantity((q) => q + 1)} aria-label="Increase quantity">+</button>
            </div>
          )}
          <button
            type="button"
            disabled={isSoldOut}
            className={`mito-prodcard-showcase-cta ${
              cartButtonBehavior === "hover-reveal" ? "mode-hover" : "mode-static"
            }`}
            onClick={(e) => {
              e.stopPropagation();
              triggerAddToCart();
            }}
          >
            <span>{btnText}</span>
            <span className="mito-prodcard-bag-box" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
            </span>
          </button>
        </Comp>
      );
    }

    return (
      <Comp id={id} ref={ref} className={`mito-prodcard-footer-inline ${className}`.trim()} {...props}>
        <ProductCardPrice />
        <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
          {enableQuantityStepper && !isSoldOut && (
            <div className="mito-prodcard-qty">
              <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
              <span>{quantity}</span>
              <button type="button" onClick={() => setQuantity((q) => q + 1)} aria-label="Increase quantity">+</button>
            </div>
          )}
          <button
            type="button"
            disabled={isSoldOut}
            className="mito-prodcard-pill-cta"
            onClick={(e) => {
              e.stopPropagation();
              triggerAddToCart();
            }}
          >
            <span>{btnText}</span>
          </button>
        </div>
      </Comp>
    );
  }
);
ProductCardActions.displayName = "ProductCardActions";

/**
 * @component ProductCardQRCode
 * @description Renders the scannable SVG QR Code (Contact vCard, Phone, Email, Instagram, Facebook, LinkedIn, or Product Link) as either a glassmorphic drawer or inline panel.
 */
export const ProductCardQRCode = forwardRef<HTMLDivElement, ProductCardSubComponentProps>(
  ({ id, className = "", ...props }, ref): JSX.Element | null => {
    const {
      qrEnabled,
      qrDisplay,
      qrOpen,
      setQrOpen,
      activeQrTarget,
      setActiveQrTarget,
      availableQrTargets,
      qrConfig,
    } = useProductCardContext();

    if (!qrEnabled) return null;
    if (qrDisplay === "drawer" && !qrOpen) return null;

    const currentEntry = availableQrTargets.find((t) => t.key === activeQrTarget) || availableQrTargets[0];
    const payload = qrConfig.value || currentEntry?.payload || "";
    const matrix = encodeQRMatrix(payload || "https://mito-ui.dev");
    const n = matrix.length;
    const quiet = 2;
    const view = n + quiet * 2;
    const qrSize = qrConfig.size ?? 144;
    const fg = qrConfig.fgColor ?? "#111827";
    const bg = qrConfig.bgColor ?? "#ffffff";

    return (
      <div
        id={id}
        ref={ref}
        className={`${
          qrDisplay === "drawer" ? "mito-prodcard-qr-drawer" : "mito-prodcard-qr-inline"
        } ${className}`.trim()}
        onClick={(e) => e.stopPropagation()}
        {...props}
      >
        {qrDisplay === "drawer" && (
          <button
            type="button"
            className="mito-prodcard-qr-close"
            aria-label="Close QR code overlay"
            onClick={() => setQrOpen(false)}
          >
            ✕
          </button>
        )}

        {qrConfig.allowTargetSwitch !== false && availableQrTargets.length > 1 && !qrConfig.value && (
          <div className="mito-prodcard-qr-tabs" role="tablist" aria-label="QR Code Target">
            {availableQrTargets.map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={activeQrTarget === opt.key}
                className={`mito-prodcard-qr-tab ${activeQrTarget === opt.key ? "is-active" : ""}`}
                onClick={() => setActiveQrTarget(opt.key)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        <div className="mito-prodcard-qr-box" style={{ background: bg }}>
          <svg
            width={qrSize}
            height={qrSize}
            viewBox={`0 0 ${view} ${view}`}
            shapeRendering="crispEdges"
            role="img"
            aria-label={`QR code for ${currentEntry?.label || "Product"}`}
          >
            <rect width={view} height={view} fill={bg} />
            {matrix.map((row, r) =>
              row.map((dark, c) =>
                dark ? (
                  <rect key={`${r}-${c}`} x={c + quiet} y={r + quiet} width={1} height={1} fill={fg} />
                ) : null
              )
            )}
          </svg>
        </div>

        <span className="mito-prodcard-qr-caption">
          {qrConfig.caption || `Scan for ${currentEntry?.label || "Details"}`}
        </span>
      </div>
    );
  }
);
ProductCardQRCode.displayName = "ProductCardQRCode";

/**
 * @component ProductCardBody
 * @description Composite merchandising content block assembling category, title, rating, description, variants, price, and actions.
 */
export const ProductCardBody = forwardRef<HTMLDivElement, ProductCardSubComponentProps>(
  ({ id, asChild = false, className = "", children, ...props }, ref): JSX.Element => {
    const {
      layout,
      is3D,
      category,
      title,
      subtitle,
      description,
      metaSubtext,
      rating,
      reviewCount,
      qrDisplay,
    } = useProductCardContext();

    const Comp = asChild ? Slot : "div";

    return (
      <Comp id={id} ref={ref} className={`mito-prodcard-body ${className}`.trim()} {...props}>
        {children ? (
          children
        ) : (
          <>
            {category && <span className="mito-prodcard-category">{category}</span>}

            {title && (
              <h3 className={`mito-prodcard-title ${is3D ? "mito-prodcard-3d-mid" : ""}`}>
                {title}
                {subtitle && <span className="mito-prodcard-subtitle-3d">{subtitle}</span>}
              </h3>
            )}

            {rating !== undefined && (
              <div className="mito-prodcard-rating" aria-label={`Rated ${rating} out of 5`}>
                {Array.from({ length: 5 }, (_, i) => {
                  const diff = rating - i;
                  return (
                    <span key={i} aria-hidden="true" style={{ opacity: diff >= 0.35 ? 1 : 0.3 }}>
                      ★
                    </span>
                  );
                })}
                <span className="mito-prodcard-rating-score">
                  {rating.toFixed(1)}
                  {reviewCount !== undefined ? ` (${reviewCount})` : ""}
                </span>
              </div>
            )}

            {description && <p className="mito-prodcard-desc">{description}</p>}
            {metaSubtext && <span className="mito-prodcard-meta-sub">{metaSubtext}</span>}

            <ProductCardVariants />

            {layout === "showcase" && <ProductCardPrice />}
            {layout === "floating" ? (
              <ProductCardPrice />
            ) : (
              <ProductCardActions />
            )}

            {qrDisplay === "inline" && <ProductCardQRCode />}
          </>
        )}
      </Comp>
    );
  }
);
ProductCardBody.displayName = "ProductCardBody";

/**
 * @component ProductCardCarousel
 * @description Zero-GSAP, RAF-optimized horizontal 3D Coverflow carousel track adapting the Glass/Clay Carousel CodePen.
 */
export const ProductCardCarousel = forwardRef<HTMLDivElement, ProductCardCarouselProps>(
  (
    {
      coverflow3D = true,
      maxRotationDeg = 38,
      itemWidth = 330,
      gap = "2.25rem",
      edgeFade = true,
      className = "",
      style,
      children,
      ...props
    },
    ref
  ): JSX.Element => {
    const viewportRef = useRef<HTMLDivElement | null>(null);
    const rafIdRef = useRef<number | null>(null);

    const updateCoverflow = useCallback(() => {
      const vp = viewportRef.current;
      if (!vp || !coverflow3D) return;
      const vpRect = vp.getBoundingClientRect();
      const vpCenter = vpRect.left + vpRect.width / 2;
      const halfWidth = Math.max(1, vpRect.width * 0.5);

      const slots = vp.querySelectorAll<HTMLElement>(".mito-prodcard-carousel-slot");
      slots.forEach((slot) => {
        const r = slot.getBoundingClientRect();
        const itemCenter = r.left + r.width / 2;
        const dist = itemCenter - vpCenter;
        const clampedRot = Math.max(
          -maxRotationDeg,
          Math.min(maxRotationDeg, (dist / halfWidth) * maxRotationDeg)
        );
        const scale = Math.max(0.76, 1 - Math.abs(dist) / (vpRect.width * 1.85));
        const z = -Math.abs(dist) * 0.32;
        slot.style.transform = `translate3d(0, 0, ${z.toFixed(1)}px) rotateY(${clampedRot.toFixed(
          2
        )}deg) scale(${scale.toFixed(3)})`;
      });
    }, [coverflow3D, maxRotationDeg]);

    useEffect(() => {
      updateCoverflow();
      const onResize = () => updateCoverflow();
      window.addEventListener("resize", onResize);
      return () => {
        window.removeEventListener("resize", onResize);
        if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
      };
    }, [updateCoverflow, children]);

    const resolvedGap = typeof gap === "number" ? `${gap}px` : gap;

    return (
      <div
        ref={(node) => {
          viewportRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
        }}
        className={`mito-prodcard-carousel ${edgeFade ? "has-edge-fade" : ""} ${className}`.trim()}
        style={
          {
            "--mito-pcc-item-w": `${itemWidth}px`,
            "--mito-pcc-gap": resolvedGap,
            ...style,
          } as CSSProperties
        }
        onScroll={() => {
          if (!coverflow3D) return;
          if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = requestAnimationFrame(updateCoverflow);
        }}
        {...props}
      >
        <style dangerouslySetInnerHTML={{ __html: PRODUCT_CARD_STYLES }} />
        <div className="mito-prodcard-carousel-track">
          {React.Children.map(children, (child, i) => (
            <div key={i} className="mito-prodcard-carousel-slot">
              {child}
            </div>
          ))}
        </div>
      </div>
    );
  }
);
ProductCardCarousel.displayName = "ProductCardCarousel";

/* -------------------------------------------------------------------------- */
/* MASTER PRODUCTCARD ROOT ORCHESTRATOR                                       */
/* -------------------------------------------------------------------------- */

const ProductCardBase = forwardRef<ProductCardHandle, ProductCardProps>(
  (
    {
      id,
      productId = "mito-product",
      title,
      subtitle,
      category,
      description,
      metaSubtext,
      imageSrc,
      hoverImageSrc,
      imageAlt = "",
      imageFit,
      imageScalePercent = 76,
      price,
      compareAtPrice,
      currency = "USD",
      locale = "en-US",
      autoSaleBadge = true,
      isNew = false,
      badges,
      rating,
      reviewCount,
      stockStatus = "in-stock",
      stockCount,
      swatches,
      selectedSwatchId: controlledSwatchId,
      defaultSwatchId,
      sizes,
      selectedSize: controlledSize,
      defaultSize,
      wishlisted: controlledWishlisted,
      defaultWishlisted = false,
      enableQuantityStepper = false,
      defaultQuantity = 1,
      addToCartLabel = "Add to cart",
      outOfStockLabel = "Sold out",
      cartButtonBehavior = "hover-reveal",
      showQuickActions = true,
      showBackLayer = true,
      productUrl,
      merchantContact,
      qrCode = false,
      layout = "showcase",
      threeDMode = false,
      "3dMode": spec3dMode = false,
      maxTiltDeg = 12,
      tactile = true,
      hoverEffect = "medium",
      width,
      height,
      borderRadius = "26px",
      design,
      variant,
      trueGlass = false,
      dropShadow,
      fontFamily = '"DM Sans", "Inter", -apple-system, BlinkMacSystemFont, sans-serif',
      darkMode = false,
      darkModeColors,
      accentColor,
      darkAccentColor,
      backgroundColor,
      darkBackgroundColor,
      textColor,
      darkTextColor,
      elevation = 9,
      neuIntensity = 1,
      lightSource = "top-left",
      onAddToCart,
      onToggleWishlist,
      onQuickView,
      onShare,
      onSwatchChange,
      onSizeChange,
      asChild = false,
      className = "",
      style,
      onPointerMove,
      onPointerLeave,
      children,
      ...props
    },
    ref
  ): JSX.Element => {
    const resolvedDesign: ProductCardDesignVariant = design || variant || "material";
    const is3D = Boolean(threeDMode || spec3dMode);

    const hostRef = useRef<HTMLDivElement | null>(null);
    const tiltRafRef = useRef<number | null>(null);
    const addedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const [internalSwatchId, setInternalSwatchId] = useState<string | undefined>(
      defaultSwatchId ?? swatches?.[0]?.id
    );
    const [internalSize, setInternalSize] = useState<string | undefined>(
      defaultSize ?? sizes?.[0]
    );
    const [internalWishlisted, setInternalWishlisted] = useState<boolean>(defaultWishlisted);
    const [quantity, setQuantity] = useState<number>(Math.max(1, defaultQuantity));
    const [justAdded, setJustAdded] = useState<boolean>(false);
    const [neuVars, setNeuVars] = useState<CSSProperties>({});

    const activeSwatchId = controlledSwatchId !== undefined ? controlledSwatchId : internalSwatchId;
    const activeSwatch = useMemo(
      () => swatches?.find((s) => s.id === activeSwatchId),
      [swatches, activeSwatchId]
    );
    const activeSize = controlledSize !== undefined ? controlledSize : internalSize;
    const activeWishlisted =
      controlledWishlisted !== undefined ? controlledWishlisted : internalWishlisted;

    const activeImageSrc = activeSwatch?.imageSrc || imageSrc;
    const activeHoverImageSrc = activeSwatch?.hoverImageSrc || hoverImageSrc;
    const resolvedImageFit =
      imageFit ?? (layout === "showcase" ? "contain" : "cover");

    // Normalize `qrCode` prop
    const qrConfig: ProductCardQRCodeConfig = useMemo(() => {
      if (typeof qrCode === "boolean") {
        return { enabled: qrCode, target: merchantContact ? "vcard" : "product", display: "drawer" };
      }
      if (typeof qrCode === "string") {
        return { enabled: true, target: qrCode, display: "drawer" };
      }
      return {
        enabled: qrCode.enabled ?? true,
        target: qrCode.target ?? (merchantContact ? "vcard" : "product"),
        display: qrCode.display ?? "drawer",
        ...qrCode,
      };
    }, [qrCode, merchantContact]);

    const [qrOpen, setQrOpen] = useState<boolean>(
      Boolean(qrConfig.enabled && qrConfig.display === "inline")
    );
    const [activeQrTarget, setActiveQrTarget] = useState<ProductCardQRTarget>(
      qrConfig.target || "vcard"
    );

    useEffect(() => {
      if (qrConfig.target) setActiveQrTarget(qrConfig.target);
    }, [qrConfig.target]);

    useEffect(() => () => {
      if (tiltRafRef.current) cancelAnimationFrame(tiltRafRef.current);
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    }, []);

    // Synthesize available QR targets from `merchantContact` & `productUrl`
    const availableQrTargets = useMemo(() => {
      const list: Array<{ key: ProductCardQRTarget; label: string; payload: string }> = [];
      const fallbackUrl =
        productUrl ||
        merchantContact?.website ||
        (typeof window !== "undefined" ? window.location.href : "https://mito-ui.dev");

      if (merchantContact) {
        list.push({
          key: "vcard",
          label: "Contact",
          payload: buildMerchantVCard(merchantContact),
        });
        if (merchantContact.phone) {
          list.push({
            key: "phone",
            label: "Phone",
            payload: `tel:${merchantContact.phone.replace(/[^+\d]/g, "")}`,
          });
        }
        if (merchantContact.email) {
          const subject = typeof title === "string" ? `?subject=${encodeURIComponent(title)}` : "";
          list.push({
            key: "email",
            label: "Email",
            payload: `mailto:${merchantContact.email}${subject}`,
          });
        }
        if (merchantContact.instagram) {
          list.push({
            key: "instagram",
            label: "Instagram",
            payload: normalizeSocialHref(merchantContact.instagram, "https://www.instagram.com/"),
          });
        }
        if (merchantContact.facebook) {
          list.push({
            key: "facebook",
            label: "Facebook",
            payload: normalizeSocialHref(merchantContact.facebook, "https://www.facebook.com/"),
          });
        }
        if (merchantContact.linkedin) {
          list.push({
            key: "linkedin",
            label: "LinkedIn",
            payload: normalizeSocialHref(merchantContact.linkedin, "https://www.linkedin.com/in/"),
          });
        }
      }

      list.push({ key: "product", label: "Product", payload: fallbackUrl });
      return list;
    }, [merchantContact, productUrl, title]);

    // Synthesize badges (`isNew`, `autoSaleBadge`, `stockStatus`, + custom `badges`)
    const resolvedBadges = useMemo((): ProductBadgeItem[] => {
      const out: ProductBadgeItem[] = [];
      if (isNew) out.push({ id: "auto-new", label: "New", tone: "new" });
      const discount = calculateDiscountPercent(price, compareAtPrice);
      if (autoSaleBadge && discount > 0) {
        out.push({ id: "auto-sale", label: `-${discount}%`, tone: "sale" });
      }
      if (stockStatus === "out-of-stock") {
        out.push({ id: "auto-oos", label: "Sold Out", tone: "warning" });
      }
      if (badges && badges.length > 0) out.push(...badges);
      return out;
    }, [isNew, price, compareAtPrice, autoSaleBadge, stockStatus, badges]);

    const buildSnapshot = useCallback(
      (overrides: Partial<ProductSelectionSnapshot> = {}): ProductSelectionSnapshot => ({
        productId: id || productId,
        title: typeof title === "string" ? title : productId,
        price,
        currency,
        quantity,
        selectedSwatch: activeSwatch,
        selectedSize: activeSize,
        wishlisted: activeWishlisted,
        activeImageSrc,
        ...overrides,
      }),
      [
        id,
        productId,
        title,
        price,
        currency,
        quantity,
        activeSwatch,
        activeSize,
        activeWishlisted,
        activeImageSrc,
      ]
    );

    const triggerAddToCart = useCallback(() => {
      if (stockStatus === "out-of-stock") return;
      setJustAdded(true);
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
      addedTimerRef.current = setTimeout(() => setJustAdded(false), 1600);
      void onAddToCart?.(buildSnapshot());
    }, [stockStatus, onAddToCart, buildSnapshot]);

    const triggerToggleWishlist = useCallback(() => {
      const next = !activeWishlisted;
      if (controlledWishlisted === undefined) setInternalWishlisted(next);
      onToggleWishlist?.(next, buildSnapshot({ wishlisted: next }));
    }, [activeWishlisted, controlledWishlisted, onToggleWishlist, buildSnapshot]);

    const triggerShare = useCallback(async () => {
      const url =
        productUrl || (typeof window !== "undefined" ? window.location.href : "");
      const snap = buildSnapshot();
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        try {
          await navigator.share({ title: snap.title, url });
          onShare?.(url, snap);
          return;
        } catch {
          // Fallback to clipboard
        }
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      }
      onShare?.(url, snap);
    }, [productUrl, buildSnapshot, onShare]);

    const reset3DTilt = useCallback(() => {
      const el = hostRef.current;
      if (!el) return;
      el.style.setProperty("--mito-pc-rx", "0deg");
      el.style.setProperty("--mito-pc-ry", "0deg");
      el.style.setProperty("--mito-pc-glare-o", "0");
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        addToCart: triggerAddToCart,
        toggleWishlist: triggerToggleWishlist,
        toggleQRCode: (open) => setQrOpen((prev) => (open !== undefined ? open : !prev)),
        reset3DTilt,
        getSelectionSnapshot: () => buildSnapshot(),
      }),
      [triggerAddToCart, triggerToggleWishlist, reset3DTilt, buildSnapshot]
    );

    // Theme & Parent-Adaptive Neumorphic / Skeuomorphic Vinci Lighting
    const globalContext = useGlobalUIContext();
    const resolvedAccent =
      activeSwatch?.accentColor ||
      (darkMode
        ? darkAccentColor ||
          accentColor ||
          darkModeColors?.dark ||
          globalContext.themeColors?.dark ||
          "#5d7464"
        : accentColor ||
          darkModeColors?.light ||
          globalContext.themeColors?.light ||
          "#5d7464");

    const isAmbient3D =
      resolvedDesign === "neumorphic" ||
      resolvedDesign === "skeuomorphic" ||
      layout === "clay";

    const defaultSurface = darkMode
      ? isAmbient3D
        ? "#1b202a"
        : "#14171f"
      : layout === "clay"
        ? "#e6eef5"
        : layout === "showcase"
          ? "#f8f8f6"
          : "#ffffff";

    const resolvedSurface = darkMode
      ? darkBackgroundColor || backgroundColor || defaultSurface
      : backgroundColor || defaultSurface;

    const resolvedText = darkMode
      ? darkTextColor || textColor || "#f8fafc"
      : textColor || "#191919";

    useEffect(() => {
      if (!isAmbient3D || !hostRef.current) {
        setNeuVars({});
        return;
      }
      const explicit = darkMode ? darkBackgroundColor || backgroundColor : backgroundColor;
      const envBg =
        explicit ||
        (typeof document !== "undefined"
          ? getNearestParentBackground(hostRef.current.parentElement || document.body)
          : resolvedSurface) ||
        resolvedSurface;

      const x = lightSource.includes("left") ? elevation : -elevation;
      const y = lightSource.includes("top") ? elevation : -elevation;

      setNeuVars({
        "--mito-pc-env-bg": envBg,
        "--mito-pc-shadow-dark": adjustColor(envBg, -18 * neuIntensity),
        "--mito-pc-shadow-light": adjustColor(envBg, 18 * neuIntensity),
        "--mito-pc-x": `${x}px`,
        "--mito-pc-y": `${y}px`,
        "--mito-pc-blur": `${elevation * 2}px`,
      } as CSSProperties);
    }, [
      isAmbient3D,
      darkMode,
      backgroundColor,
      darkBackgroundColor,
      resolvedSurface,
      lightSource,
      elevation,
      neuIntensity,
    ]);

    const resolvedW =
      width !== undefined ? (typeof width === "number" ? `${width}px` : width) : undefined;
    const resolvedH =
      height !== undefined ? (typeof height === "number" ? `${height}px` : height) : undefined;
    const resolvedRadius =
      typeof borderRadius === "number" ? `${borderRadius}px` : borderRadius;

    const cssVars = {
      "--mito-pc-font": fontFamily,
      "--mito-pc-accent": resolvedAccent,
      "--mito-pc-surface": resolvedSurface,
      "--mito-pc-text": resolvedText,
      "--mito-pc-muted": darkMode ? "rgba(226, 232, 240, 0.64)" : "#78787e",
      "--mito-pc-border": darkMode ? "rgba(255, 255, 255, 0.12)" : "rgba(15, 23, 42, 0.09)",
      "--mito-pc-cta-bg": darkMode ? "#262b38" : "#181818",
      "--mito-pc-radius": resolvedRadius,
      "--mito-pc-glass-bg": darkMode ? "rgba(17, 22, 32, 0.62)" : "rgba(255, 255, 255, 0.62)",
      "--mito-pc-glass-border": darkMode
        ? "rgba(255, 255, 255, 0.16)"
        : "rgba(255, 255, 255, 0.62)",
      ...(resolvedW ? { "--mito-pc-w": resolvedW, "--mito-pc-max-w": resolvedW } : {}),
      ...(resolvedH ? { "--mito-pc-h": resolvedH } : {}),
      ...(dropShadow ? { "--mito-pc-custom-shadow": dropShadow } : {}),
      ...neuVars,
    } as CSSProperties;

    const contextValue: ProductCardContextValue = {
      productId: id || productId,
      layout,
      design: resolvedDesign,
      darkMode,
      trueGlass,
      is3D,
      title,
      subtitle,
      category,
      description,
      metaSubtext,
      activeImageSrc,
      activeHoverImageSrc,
      imageAlt: imageAlt || (typeof title === "string" ? title : "Product image"),
      imageFit: resolvedImageFit,
      imageScalePercent,
      price,
      compareAtPrice,
      currency,
      locale,
      resolvedBadges,
      rating,
      reviewCount,
      stockStatus,
      stockCount,
      swatches,
      activeSwatch,
      setActiveSwatchId: (swId) => {
        if (controlledSwatchId === undefined) setInternalSwatchId(swId);
        const found = swatches?.find((s) => s.id === swId);
        if (found) onSwatchChange?.(found);
      },
      sizes,
      activeSize,
      setActiveSize: (sz) => {
        if (controlledSize === undefined) setInternalSize(sz);
        onSizeChange?.(sz);
      },
      wishlisted: activeWishlisted,
      justAdded,
      quantity,
      setQuantity,
      enableQuantityStepper,
      addToCartLabel,
      outOfStockLabel,
      cartButtonBehavior,
      showQuickActions,
      qrEnabled: Boolean(qrConfig.enabled),
      qrDisplay: qrConfig.display || "drawer",
      qrOpen,
      setQrOpen,
      activeQrTarget,
      setActiveQrTarget,
      availableQrTargets,
      qrConfig,
      triggerAddToCart,
      triggerToggleWishlist,
      triggerQuickView: onQuickView ? () => onQuickView(buildSnapshot()) : undefined,
      triggerShare,
    };

    const Comp = asChild ? Slot : "div";

    return (
      <ProductCardContext.Provider value={contextValue}>
        <Comp
          id={id}
          ref={hostRef}
          role="article"
          className={`mito-prodcard layout-${layout} mito-prodcard-${resolvedDesign} ${
            darkMode ? "mito-prodcard-dark" : ""
          } ${trueGlass ? "mito-prodcard-glass" : ""} ${is3D ? "is-3d-host" : ""} ${
            tactile ? `is-tactile hover-${hoverEffect}` : ""
          } ${className}`.trim()}
          style={{ ...cssVars, ...style }}
          onPointerMove={(e: React.PointerEvent<HTMLDivElement>) => {
            if (is3D && hostRef.current) {
              const clientX = e.clientX;
              const clientY = e.clientY;
              if (tiltRafRef.current) cancelAnimationFrame(tiltRafRef.current);
              tiltRafRef.current = requestAnimationFrame(() => {
                const el = hostRef.current;
                if (!el) return;
                const rect = el.getBoundingClientRect();
                const nx = (clientX - rect.left) / Math.max(1, rect.width);
                const ny = (clientY - rect.top) / Math.max(1, rect.height);
                const ry = (nx - 0.5) * 2 * maxTiltDeg;
                const rx = (0.5 - ny) * 2 * maxTiltDeg;
                el.style.setProperty("--mito-pc-rx", `${rx.toFixed(2)}deg`);
                el.style.setProperty("--mito-pc-ry", `${ry.toFixed(2)}deg`);
                el.style.setProperty("--mito-pc-glare-x", `${(nx * 100).toFixed(1)}%`);
                el.style.setProperty("--mito-pc-glare-y", `${(ny * 100).toFixed(1)}%`);
                el.style.setProperty("--mito-pc-glare-o", "1");
              });
            }
            onPointerMove?.(e);
          }}
          onPointerLeave={(e: React.PointerEvent<HTMLDivElement>) => {
            if (is3D) reset3DTilt();
            onPointerLeave?.(e);
          }}
          {...props}
        >
          <style dangerouslySetInnerHTML={{ __html: PRODUCT_CARD_STYLES }} />

          {layout === "showcase" && showBackLayer && (
            <div className="mito-prodcard-backplate" aria-hidden="true" />
          )}

          <div className="mito-prodcard-shell">
            {trueGlass && <span className="mito-prodcard-noise" aria-hidden="true" />}
            {is3D && <span className="mito-prodcard-glare" aria-hidden="true" />}

            {children ? (
              children
            ) : (
              <>
                {layout !== "floating" && <ProductCardBadges />}
                {layout !== "floating" && <ProductCardQuickActions />}
                <ProductCardMedia />
                <ProductCardBody />
                {qrConfig.display === "drawer" && <ProductCardQRCode />}
              </>
            )}
          </div>
        </Comp>
      </ProductCardContext.Provider>
    );
  }
);
ProductCardBase.displayName = "ProductCard";

/**
 * @component ProductCardRoot
 * @description Explicit compound-component root alias for `ProductCard` when composing custom e-commerce card layouts.
 */
export const ProductCardRoot = ProductCardBase;

/**
 * @component ProductCard
 * @description Enterprise-grade e-commerce merchandising card uniting 5 layouts (`showcase`, `sleek`, `floating`, `clay`, `horizontal`),
 * GPU-accelerated `3dMode` tilt & Z-parallax, scannable merchant/social QR codes, interactive color/size variants,
 * 4 Vinci-calibrated design variants, `trueGlass` optics, and a 3D Coverflow `<ProductCard.Carousel>`.
 */
export const ProductCard = Object.assign(ProductCardBase, {
  Root: ProductCardRoot,
  Badges: ProductCardBadges,
  QuickActions: ProductCardQuickActions,
  Media: ProductCardMedia,
  Body: ProductCardBody,
  Variants: ProductCardVariants,
  Price: ProductCardPrice,
  Actions: ProductCardActions,
  QRCode: ProductCardQRCode,
  Carousel: ProductCardCarousel,
});

export default ProductCard;