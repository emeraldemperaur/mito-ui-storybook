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
 * @type BusinessCardDesignVariant
 * @description Standardized enterprise design variants governing surface depth, borders, and 3D lighting.
 */
export type BusinessCardDesignVariant = "material" | "outline" | "neumorphic" | "skeuomorphic";

/**
 * @type BusinessCardLayout
 * @description Structural layout presets for `BusinessCard`.
 * - `'vanguard'`: Signature mobile card with floating circular avatar and diagonal angled brand header.
 * - `'horizontal'`: Widescreen two-column executive card pairing an identity sidebar with contact details.
 * - `'executive'`: Flat-top vertical card with an inline header avatar (zero top overhang for dense grids).
 * - `'compact'`: Streamlined profile badge with quick-action contact buttons.
 */
export type BusinessCardLayout = "vanguard" | "horizontal" | "executive" | "compact";

/**
 * @type BusinessCardHoverEffect
 * @description Intensity preset for kinetic hover elevation when `tactile` is enabled (matches `Card.tsx`).
 */
export type BusinessCardHoverEffect = "subtle" | "medium" | "pronounced";

/**
 * @type BusinessCardContactType
 * @description Standardized communication channel and social profile types for automatic icons and URI formatting.
 */
export type BusinessCardContactType =
  | "phone"
  | "email"
  | "linkedin"
  | "instagram"
  | "facebook"
  | "x"
  | "github"
  | "website"
  | "schedule"
  | "location"
  | "custom";

/**
 * @type BusinessCardQRTarget
 * @description Contact data target encoded into the rendered QR code.
 */
export type BusinessCardQRTarget =
  | "vcard"
  | "phone"
  | "email"
  | "linkedin"
  | "instagram"
  | "facebook"
  | "website"
  | "schedule"
  | "custom";

/**
 * @interface BusinessCardContact
 * @description Structured descriptor for an individual interactive contact row inside `BusinessCard`.
 */
export interface BusinessCardContact {
  /** Optional unique identifier for the contact row. */
  id?: string;
  /** Channel classification controlling the built-in vector icon and automatic `tel:`/`mailto:`/`https:` linking. */
  type: BusinessCardContactType;
  /** Uppercase micro-label rendered above the contact value (e.g., `'Mobile'`, `'Email'`, `'LinkedIn'`). */
  label: string;
  /** Visible contact string (e.g., `'865-000-0000'`, `'linkedin.com/in/chromito.me'`, `'Book a Meeting'`). */
  value: string;
  /** Explicit hyperlink target overriding auto-generated `tel:` / `mailto:` / `https:` URLs. */
  href?: string;
  /** Optional custom icon ReactNode overriding the built-in vector glyph for `type`. */
  icon?: ReactNode;
  /** Opens the link in a new browser tab (`target="_blank"`). Defaults to `true` for external web links. */
  external?: boolean;
  /** Optional copy-to-clipboard button enabled on this row. @default false */
  copyable?: boolean;
}

/**
 * @interface BusinessCardQRCodeConfig
 * @description Granular configuration object for the `qrCode` prop.
 */
export interface BusinessCardQRCodeConfig {
  /** Enables QR code generation and display. @default true */
  enabled?: boolean;
  /** Primary contact target encoded into the QR code (`'vcard'`, `'phone'`, `'email'`, `'linkedin'`, `'instagram'`, `'facebook'`, `'website'`, `'schedule'`, or `'custom'`). @default 'vcard' */
  target?: BusinessCardQRTarget;
  /** Explicit raw string payload overriding automatic generation when `target` is `'custom'` or a specific URL is desired. */
  value?: string;
  /** Presentation mode: `'toggle'` reveals/hides the QR panel via an action button, `'inline'` displays it permanently inside the card body. @default 'toggle' */
  display?: "toggle" | "inline";
  /** Renders quick-switch pills inside the QR panel allowing visitors to switch between scanning vCard, Phone, Email, LinkedIn, Instagram, or Facebook. @default true */
  allowTargetSwitch?: boolean;
  /** Rendered SVG pixel dimension of the QR code graphic. @default 156 */
  size?: number;
  /** Optional caption rendered directly beneath the QR code. */
  caption?: string;
  /** Optional custom foreground module color for the QR code. */
  fgColor?: string;
  /** Optional custom background color for the QR code quiet zone. */
  bgColor?: string;
  /** Optional render escape hatch allowing consumers to plug in a third-party QR library while retaining payload resolution. */
  renderQRCode?: (payload: string, size: number) => ReactNode;
}

/**
 * @interface BusinessCardHandle
 * @description Imperative ref handle exposed by `BusinessCard` for programmatic vCard export, sharing, and QR toggles.
 */
export interface BusinessCardHandle {
  /** Generates and downloads the `.vcf` vCard file for this profile. */
  downloadVCard: () => void;
  /** Invokes the native Web Share API or copies the profile URL to the clipboard. */
  shareProfile: () => Promise<void>;
  /** Toggles visibility of the QR code panel (or forces it open/closed when a boolean is supplied). */
  toggleQRCode: (open?: boolean) => void;
  /** Copies any string to the clipboard and displays the scoped confirmation toast. */
  copyText: (text: string, toastLabel?: string) => Promise<void>;
  /** Returns the RFC 6350 vCard 3.0 string synthesized from the card's contact metadata. */
  getVCardString: () => string;
}

/**
 * @interface BusinessCardSubComponentProps
 * @description Shared props for composite `BusinessCard` subcomponents.
 */
export interface BusinessCardSubComponentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Unique DOM identifier for deterministic querying and WCAG accessibility linking. */
  id?: string;
  /** Delegates element rendering to its immediate child via Radix Slot. @default false */
  asChild?: boolean;
}

/**
 * @interface BusinessCardContactItemProps
 * @description Props for rendering an individual `BusinessCardContactItem` inside a composite `BusinessCard`.
 */
export interface BusinessCardContactItemProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Structured `BusinessCardContact` data object describing the row. */
  contact: BusinessCardContact;
  /** Optional click callback fired alongside navigation. */
  onContactClick?: (contact: BusinessCardContact, e: React.MouseEvent<HTMLAnchorElement>) => void;
}

/**
 * @interface BusinessCardQRCodeProps
 * @description Props for the standalone-capable `BusinessCardQRCode` subcomponent.
 */
export interface BusinessCardQRCodeProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Explicit string payload to encode into a scannable SVG QR code (overrides context target payload when supplied). */
  value?: string;
  /** Active target preset when rendered inside `BusinessCard`. */
  target?: BusinessCardQRTarget;
  /** Pixel width/height of the rendered SVG QR code. @default 156 */
  size?: number;
  /** Foreground QR module color. @default '#0f172a' */
  fgColor?: string;
  /** Background quiet-zone fill color. @default '#ffffff' */
  bgColor?: string;
  /** Optional descriptive caption rendered below the QR graphic. */
  caption?: ReactNode;
  /** Displays interactive target switcher pills when multiple targets are available in context. @default true */
  allowTargetSwitch?: boolean;
}

/**
 * @interface BusinessCardProps
 * @description Master prop contract for `BusinessCard` (and `BusinessCard.Root`).
 * Every prop is strictly typed and documented with rich JSDoc context for downstream MCP context-injection.
 */
export interface BusinessCardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** Unique identifier for the `BusinessCard`, essential for deterministic DOM querying and WCAG ARIA linking. */
  id?: string;

  // --- IDENTITY & CONTACT DETAILS ---
  /** Full name of the individual displayed prominently in the header (e.g., `'Drew Sparks'`). */
  name: string;
  /** Professional job title, role, or headline (e.g., `'Tenstreet Concierge'`). */
  title?: string;
  /** Organization, company, or studio name displayed in the footer and embedded in vCard exports. */
  company?: string;
  /** Profile headshot or avatar image URL. Falls back to monogram initials when omitted. */
  avatarUrl?: string;
  /** Accessible alt text for `avatarUrl`. Defaults to `name`. */
  avatarAlt?: string;
  /** Primary phone number (e.g., `'+1 865-000-0000'`). Automatically added to contact list, vCard, and QR targets. */
  phone?: string;
  /** Primary email address (e.g., `'drew@tenstreet.com'`). Automatically added to contact list, vCard, and QR targets. */
  email?: string;
  /** LinkedIn profile URL or handle (e.g., `'https://www.linkedin.com/in/chromito.me/'`). */
  linkedin?: string;
  /** Instagram profile URL or `@handle` (e.g., `'@chromito.me'` or `'https://instagram.com/chromito.me'`). */
  instagram?: string;
  /** Facebook profile or page URL (e.g., `'https://facebook.com/chromito.me'`). */
  facebook?: string;
  /** Personal or company website URL. */
  website?: string;
  /** Calendar booking link (e.g., Calendly or Cal.com URL). */
  scheduleUrl?: string;
  /** Display label for `scheduleUrl` in the contact list. @default 'Book a Meeting' */
  scheduleLabel?: string;
  /** Optional city, office, or territory location string. */
  location?: string;
  /** Optional short bio or tagline rendered in `'executive'` or `'horizontal'` layouts. */
  bio?: string;
  /** Optional array of custom `BusinessCardContact` rows appended to (or replacing) the auto-generated contact rows. */
  contacts?: BusinessCardContact[];
  /** Optional verification or availability status badge rendered beside the name or avatar (e.g., `'Available'`, `'Verified'`). */
  statusBadge?: ReactNode;

  // --- QR CODE, VCARD & SHARE ACTIONS ---
  /** Enables scannable QR code generation for contact info (`true` for vCard, a target string like `'phone'`/`'email'`/`'linkedin'`/`'instagram'`/`'facebook'`, or a `BusinessCardQRCodeConfig` object). @default false */
  qrCode?: boolean | BusinessCardQRTarget | BusinessCardQRCodeConfig;
  /** Optional static `.vcf` file URL for the Save Contact button. When omitted, a standards-compliant `.vcf` file is generated dynamically in memory. */
  vcardUrl?: string;
  /** Custom label for the primary Save Contact CTA button. @default 'Save Contact' */
  saveContactLabel?: ReactNode;
  /** Displays the primary Save Contact button. @default true */
  showSaveContact?: boolean;
  /** Displays the Share Profile button (uses Web Share API with clipboard fallback + toast). @default true */
  showShareButton?: boolean;
  /** Custom URL shared by `shareProfile()` (defaults to `website` or `window.location.href`). */
  shareUrl?: string;
  /** Custom share message text forwarded to `navigator.share`. */
  shareText?: string;
  /** Optional brand logo ReactNode rendered in the card footer. */
  footerLogo?: ReactNode;
  /** Optional hyperlink URL wrapping the footer company/brand logo. */
  footerLogoHref?: string;
  /** Renders the signature bottom brand accent bar from the CodePen. @default true */
  showFooterAccent?: boolean;

  // --- LAYOUT, TACTILE HOVER & DIMENSIONS ---
  /** Structural layout preset (`'vanguard'`, `'horizontal'`, `'executive'`, or `'compact'`). @default 'vanguard' */
  layout?: BusinessCardLayout;
  /** Enables physical hover lift and variant-aware kinetic drop-shadow expansion matching `Card.tsx`. @default false */
  tactile?: boolean;
  /** Severity of the kinetic hover effect when `tactile` is `true` (`'subtle'`, `'medium'`, or `'pronounced'`). @default 'medium' */
  hoverEffect?: BusinessCardHoverEffect;
  /** Explicit CSS width override (e.g., `'420px'`, `'100%'`, `560`). Defaults adapt cleanly per `layout`. */
  width?: string | number;
  /** Explicit CSS height or min-height override (e.g., `'560px'`, `'auto'`, `320`). */
  height?: string | number;
  /** Explicit CSS `border-radius` override (e.g., `'20px'`, `'1.5rem'`, `16`). @default '20px' */
  borderRadius?: string | number;

  // --- MULTI-VARIANT DESIGN, THEME, COLORS & TRUEGLASS ---
  /** Enterprise architectural design variant (`'material'`, `'outline'`, `'neumorphic'`, `'skeuomorphic'`). @default 'material' */
  design?: BusinessCardDesignVariant;
  /** Backwards-compatible alias for `design`. When both are provided, `design` takes precedence. */
  variant?: BusinessCardDesignVariant;
  /** Toggles hyper-realistic opaque-translucent frosted glassmorphism with backdrop saturation and grain. @default false */
  trueGlass?: boolean;
  /** Explicit CSS `box-shadow` override replacing the default resting drop shadow. */
  dropShadow?: string;
  /** Custom CSS `font-family` string applied across all `BusinessCard` typography. @default '"Bodoni Moda Variable", "Montserrat", -apple-system, sans-serif' */
  fontFamily?: string;
  /** Forces dark mode rendering independent of global UI context or OS preference. @default false */
  darkMode?: boolean;
  /** Dynamic light/dark mode brand accent color mapping overriding global UI context tokens. */
  darkModeColors?: { light: string; dark: string };
  /** Primary brand accent color override (header banner, hover icons, accent bar) in light mode. @default '#c62027' */
  accentColor?: string;
  /** Primary brand accent color override specifically for dark mode contexts. */
  darkAccentColor?: string;
  /** Explicit card surface background color override for light mode contexts. */
  backgroundColor?: string;
  /** Explicit card surface background color override specifically for dark mode contexts. */
  darkBackgroundColor?: string;
  /** Explicit primary text color override for light mode contexts. */
  textColor?: string;
  /** Explicit primary text color override specifically for dark mode contexts. */
  darkTextColor?: string;
  /** Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic shadow spread and offset. @default 8 */
  elevation?: number;
  /** Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity. @default 1 */
  neuIntensity?: number;
  /** Global lighting angle dictating X/Y shadow trajectories for Neumorphic and Skeuomorphic variants. @default 'top-left' */
  lightSource?: "top-left" | "top-right" | "bottom-left" | "bottom-right";

  // --- CALLBACKS & SLOT OVERRIDES ---
  /** Fired when the Save Contact button is clicked, receiving the generated vCard string. */
  onSaveContact?: (vcardString: string) => void;
  /** Fired when the Share Profile button completes sharing or copies the link. */
  onShare?: (sharedUrl: string, method: "native" | "clipboard") => void;
  /** Fired when any contact row is clicked. */
  onContactClick?: (contact: BusinessCardContact, e: React.MouseEvent<HTMLAnchorElement>) => void;
  /** Delegates root container rendering to its immediate child via Radix Slot. @default false */
  asChild?: boolean;
}

/* -------------------------------------------------------------------------- */
/* ZERO-DEPENDENCY ISO/IEC 18004 QR CODE ENCODER (VERSIONS 1–6, ECC-L)        */
/* -------------------------------------------------------------------------- */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

const gfMul = (a: number, b: number): number =>
  a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];

const rsComputeEc = (data: Uint8Array, ecCount: number): Uint8Array => {
  let gen = [1];
  for (let i = 0; i < ecCount; i++) {
    const next = new Array<number>(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= gfMul(gen[j], GF_EXP[i]);
    }
    gen = next;
  }
  const msg = new Uint8Array(data.length + ecCount);
  msg.set(data);
  for (let i = 0; i < data.length; i++) {
    const factor = msg[i];
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j++) {
        msg[i + j] ^= gfMul(gen[j], factor);
      }
    }
  }
  return msg.slice(data.length);
};

interface QRVersionSpec {
  ver: number;
  size: number;
  dataBytes: number;
  blocks: number;
  ecPerBlock: number;
  align: number[];
}

const QR_SPECS: QRVersionSpec[] = [
  { ver: 1, size: 21, dataBytes: 19, blocks: 1, ecPerBlock: 7, align: [] },
  { ver: 2, size: 25, dataBytes: 34, blocks: 1, ecPerBlock: 10, align: [6, 18] },
  { ver: 3, size: 29, dataBytes: 55, blocks: 1, ecPerBlock: 15, align: [6, 22] },
  { ver: 4, size: 33, dataBytes: 80, blocks: 1, ecPerBlock: 20, align: [6, 26] },
  { ver: 5, size: 37, dataBytes: 108, blocks: 1, ecPerBlock: 26, align: [6, 30] },
  { ver: 6, size: 41, dataBytes: 136, blocks: 2, ecPerBlock: 18, align: [6, 34] },
];

/**
 * @function generateQRMatrix
 * @description Pure-TypeScript ISO/IEC 18004 QR Code matrix generator (Versions 1–6, Byte mode, ECC-L, Mask 0).
 */
const generateQRMatrix = (text: string): boolean[][] => {
  const bytes = new TextEncoder().encode(text.slice(0, 134));
  const spec = QR_SPECS.find((s) => bytes.length + 2 <= s.dataBytes) || QR_SPECS[QR_SPECS.length - 1];
  const clampedBytes = bytes.slice(0, spec.dataBytes - 2);

  // Encode byte-mode bit stream
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(clampedBytes.length, 8);
  for (let i = 0; i < clampedBytes.length; i++) pushBits(clampedBytes[i], 8);
  const maxBits = spec.dataBytes * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCw = new Uint8Array(spec.dataBytes);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    dataCw[byteIdx++] = b;
  }
  const padBytes = [0xec, 0x11];
  let padTurn = 0;
  while (byteIdx < spec.dataBytes) dataCw[byteIdx++] = padBytes[padTurn++ % 2];

  // Reed-Solomon error correction & block interleaving
  const blockDataLen = spec.dataBytes / spec.blocks;
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = dataCw.slice(b * blockDataLen, (b + 1) * blockDataLen);
    dataBlocks.push(slice);
    ecBlocks.push(rsComputeEc(slice, spec.ecPerBlock));
  }

  const finalCw: number[] = [];
  for (let i = 0; i < blockDataLen; i++) {
    for (let b = 0; b < spec.blocks; b++) finalCw.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) finalCw.push(ecBlocks[b][i]);
  }

  const n = spec.size;
  const mat: boolean[][] = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const reserved: boolean[][] = Array.from({ length: n }, () => Array<boolean>(n).fill(false));

  const setModule = (r: number, c: number, dark: boolean) => {
    if (r >= 0 && r < n && c >= 0 && c < n) {
      mat[r][c] = dark;
      reserved[r][c] = true;
    }
  };

  // Finder patterns + separators
  const drawFinder = (r0: number, c0: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= n || c < 0 || c >= n) continue;
        const isDark =
          dr >= 0 &&
          dr <= 6 &&
          dc >= 0 &&
          dc <= 6 &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setModule(r, c, isDark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  // Alignment patterns (Versions 2–6)
  for (const r of spec.align) {
    for (const c of spec.align) {
      if (reserved[r][c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const isDark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setModule(r + dr, c + dc, isDark);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    setModule(6, i, i % 2 === 0);
    setModule(i, 6, i % 2 === 0);
  }

  // Dark module & Format Information (ECC-L + Mask 0 -> 0x77C4)
  setModule(n - 8, 8, true);
  const fmt = 0x77c4;
  for (let i = 0; i <= 5; i++) setModule(8, i, ((fmt >> (14 - i)) & 1) === 1);
  setModule(8, 7, ((fmt >> 8) & 1) === 1);
  setModule(8, 8, ((fmt >> 7) & 1) === 1);
  setModule(7, 8, ((fmt >> 6) & 1) === 1);
  for (let i = 0; i <= 5; i++) setModule(5 - i, 8, ((fmt >> (5 - i)) & 1) === 1);
  for (let i = 0; i <= 6; i++) setModule(n - 1 - i, 8, ((fmt >> (14 - i)) & 1) === 1);
  for (let i = 0; i <= 7; i++) setModule(8, n - 8 + i, ((fmt >> (7 - i)) & 1) === 1);

  // Place data bits with Mask 0: (r + c) % 2 === 0
  let bitIndex = 0;
  const totalBits = finalCw.length * 8;
  let upward = true;
  for (let col = n - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < n; step++) {
      const row = upward ? n - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = col - dx;
        if (reserved[row][c]) continue;
        let bit = false;
        if (bitIndex < totalBits) {
          bit = ((finalCw[bitIndex >> 3] >> (7 - (bitIndex & 7))) & 1) === 1;
          bitIndex++;
        }
        mat[row][c] = (row + c) % 2 === 0 ? !bit : bit;
      }
    }
    upward = !upward;
  }

  return mat;
};

/* -------------------------------------------------------------------------- */
/* VCARD, URL NORMALIZATION & VECTOR ICON HELPERS                             */
/* -------------------------------------------------------------------------- */

/**
 * @function generateVCardString
 * @description Builds a standards-compliant RFC 6350 vCard 3.0 payload from `BusinessCard` contact properties.
 */
export const generateVCardString = (info: {
  name: string;
  title?: string;
  company?: string;
  phone?: string;
  email?: string;
  website?: string;
  linkedin?: string;
  location?: string;
}): string => {
  const parts = info.name.trim().split(/\s+/);
  const first = parts[0] || "";
  const last = parts.slice(1).join(" ");
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${last};${first};;;`,
    `FN:${info.name}`,
  ];
  if (info.company) lines.push(`ORG:${info.company}`);
  if (info.title) lines.push(`TITLE:${info.title}`);
  if (info.phone) lines.push(`TEL;TYPE=CELL:${info.phone}`);
  if (info.email) lines.push(`EMAIL:${info.email}`);
  if (info.website || info.linkedin) lines.push(`URL:${info.website || info.linkedin}`);
  if (info.location) lines.push(`ADR;TYPE=WORK:;;${info.location};;;;`);
  lines.push("END:VCARD");
  return lines.join("\n");
};

/**
 * @function downloadVCardFile
 * @description Triggers a browser `.vcf` contact download for the supplied vCard string.
 */
export const downloadVCardFile = (vcard: string, filename = "contact"): void => {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const safeName = filename.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "contact";
  const blob = new Blob([vcard], { type: "text/vcard;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${safeName}.vcf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

const normalizeSocialUrl = (raw: string, base: string): string => {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${base}${trimmed.replace(/^@/, "")}`;
};

const formatDisplayHandle = (raw: string): string =>
  raw.trim().replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");

const getInitials = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

const ContactChannelIcon: React.FC<{ type: BusinessCardContactType }> = ({ type }) => {
  switch (type) {
    case "phone":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
        </svg>
      );
    case "email":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
        </svg>
      );
    case "linkedin":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z" />
          <circle cx="4" cy="4" r="2" />
        </svg>
      );
    case "instagram":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      );
    case "facebook":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );
    case "schedule":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
          <path d="m9 16 2 2 4-4" />
        </svg>
      );
    case "location":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      );
    default:
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      );
  }
};

/* -------------------------------------------------------------------------- */
/* INTERNAL CONTEXT & SCOPED STYLES                                           */
/* -------------------------------------------------------------------------- */

interface BusinessCardContextValue {
  name: string;
  title?: string;
  company?: string;
  avatarUrl?: string;
  avatarAlt: string;
  bio?: string;
  statusBadge?: ReactNode;
  layout: BusinessCardLayout;
  design: BusinessCardDesignVariant;
  darkMode: boolean;
  trueGlass: boolean;
  contacts: BusinessCardContact[];
  qrEnabled: boolean;
  qrDisplay: "toggle" | "inline";
  qrOpen: boolean;
  setQrOpen: React.Dispatch<React.SetStateAction<boolean>>;
  activeQrTarget: BusinessCardQRTarget;
  setActiveQrTarget: (t: BusinessCardQRTarget) => void;
  availableQrTargets: Array<{ key: BusinessCardQRTarget; label: string; payload: string }>;
  qrConfig: BusinessCardQRCodeConfig;
  showSaveContact: boolean;
  saveContactLabel: ReactNode;
  showShareButton: boolean;
  footerLogo?: ReactNode;
  footerLogoHref?: string;
  showFooterAccent: boolean;
  handleSaveContact: () => void;
  handleShareProfile: () => Promise<void>;
  copyText: (text: string, label?: string) => Promise<void>;
  onContactClick?: (contact: BusinessCardContact, e: React.MouseEvent<HTMLAnchorElement>) => void;
}

const BusinessCardContext = createContext<BusinessCardContextValue | undefined>(undefined);

/**
 * @function useBusinessCardContext
 * @description Hook providing composite subcomponents access to the active `BusinessCard` state and dispatchers.
 */
export const useBusinessCardContext = (): BusinessCardContextValue | undefined =>
  useContext(BusinessCardContext);

const NOISE_SVG = `url("data:image/svg+xml;utf8,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E")`;

const BUSINESS_CARD_STYLES = `
  .mito-bcard-host,
  .mito-bcard-host *,
  .mito-bcard-host *::before,
  .mito-bcard-host *::after {
    box-sizing: border-box;
  }

  .mito-bcard-host {
    position: relative;
    width: var(--mito-bc-w, 100%);
    max-width: var(--mito-bc-max-w, 420px);
    display: flex;
    flex-direction: column;
    font-family: var(--mito-bc-font);
    color: var(--mito-bc-text);
    isolation: isolate;
    transition: transform 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  }
  .mito-bcard-host.layout-vanguard.has-floating-avatar {
    padding-top: 56px;
  }
  .mito-bcard-host.layout-horizontal {
    max-width: var(--mito-bc-max-w, 720px);
  }

  /* Tactile Hover Physics (Card.tsx Parity) */
  .mito-bcard-host.is-tactile {
    will-change: transform;
  }
  .mito-bcard-host.is-tactile.hover-subtle:hover { transform: translateY(-2px); }
  .mito-bcard-host.is-tactile.hover-medium:hover { transform: translateY(-5px); }
  .mito-bcard-host.is-tactile.hover-pronounced:hover { transform: translateY(-9px) scale(1.01); }

  /* Floating Circular Avatar (CodePen Vanguard Signature) */
  .mito-bcard-avatar-float {
    position: absolute;
    top: 2px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 20;
  }
  .mito-bcard-avatar {
    width: 108px;
    height: 108px;
    border-radius: 50%;
    object-fit: cover;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--mito-bc-surface);
    color: var(--mito-bc-accent);
    font-size: 2rem;
    font-weight: 800;
    border: 4px solid var(--mito-bc-surface);
    box-shadow: 0 10px 26px rgba(0, 0, 0, 0.22);
    overflow: hidden;
    flex-shrink: 0;
  }
  .mito-bcard-avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .layout-executive .mito-bcard-avatar,
  .layout-compact .mito-bcard-avatar {
    width: 68px;
    height: 68px;
    font-size: 1.35rem;
    border-width: 3px;
  }
  .layout-horizontal .mito-bcard-avatar {
    width: 92px;
    height: 92px;
    font-size: 1.7rem;
  }

  /* Main Inner Card Surface */
  .mito-bcard-shell {
    position: relative;
    width: 100%;
    height: var(--mito-bc-h, auto);
    border-radius: var(--mito-bc-radius, 20px);
    background-color: var(--mito-bc-surface);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    transition: box-shadow 0.3s ease, border-color 0.25s ease, background-color 0.3s ease;
  }
  .layout-horizontal .mito-bcard-shell {
    display: grid;
    grid-template-columns: minmax(220px, 38%) minmax(0, 1fr);
  }

  /* 4 Enterprise Design Variants */
  .mito-bcard-design-material .mito-bcard-shell {
    border: 1px solid var(--mito-bc-border);
    box-shadow: var(
      --mito-bc-custom-shadow,
      0 15px 35px rgba(0, 0, 0, 0.16),
      0 5px 15px rgba(0, 0, 0, 0.08)
    );
  }
  .mito-bcard-dark.mito-bcard-design-material .mito-bcard-shell {
    box-shadow: var(
      --mito-bc-custom-shadow,
      0 20px 44px rgba(0, 0, 0, 0.52),
      0 6px 16px rgba(0, 0, 0, 0.32)
    );
  }
  .mito-bcard-design-outline .mito-bcard-shell {
    border: 1.5px solid var(--mito-bc-border);
    box-shadow: var(--mito-bc-custom-shadow, none);
  }
  .mito-bcard-design-neumorphic .mito-bcard-shell {
    background-color: var(--mito-bc-env-bg, var(--mito-bc-surface));
    border: 1px solid rgba(255, 255, 255, 0.2);
    box-shadow: var(
      --mito-bc-custom-shadow,
      var(--mito-bc-x, 8px) var(--mito-bc-y, 8px) var(--mito-bc-blur, 16px) var(--mito-bc-shadow-dark, rgba(0, 0, 0, 0.2)),
      calc(var(--mito-bc-x, 8px) * -1) calc(var(--mito-bc-y, 8px) * -1) var(--mito-bc-blur, 16px) var(--mito-bc-shadow-light, rgba(255, 255, 255, 0.8))
    );
  }
  .mito-bcard-dark.mito-bcard-design-neumorphic .mito-bcard-shell {
    border-color: rgba(255, 255, 255, 0.06);
  }
  .mito-bcard-design-skeuomorphic .mito-bcard-shell {
    background-color: var(--mito-bc-env-bg, var(--mito-bc-surface));
    background-image: linear-gradient(180deg, rgba(255,255,255,0.28) 0%, transparent 28%, rgba(0,0,0,0.1) 100%);
    border: 1px solid rgba(0, 0, 0, 0.22);
    border-top: 1px solid rgba(255, 255, 255, 0.72);
    box-shadow: var(
      --mito-bc-custom-shadow,
      inset 0 2px 3px rgba(255, 255, 255, 0.65),
      0 18px 36px rgba(0, 0, 0, 0.22)
    );
  }
  .mito-bcard-dark.mito-bcard-design-skeuomorphic .mito-bcard-shell {
    background-image: linear-gradient(180deg, rgba(255,255,255,0.1) 0%, transparent 28%, rgba(0,0,0,0.4) 100%);
    border-color: rgba(255, 255, 255, 0.12);
    box-shadow: var(
      --mito-bc-custom-shadow,
      inset 0 1px 2px rgba(255, 255, 255, 0.14),
      0 22px 46px rgba(0, 0, 0, 0.62)
    );
  }

  /* Tactile Variant Shadow Boosts */
  .is-tactile.mito-bcard-design-material:hover .mito-bcard-shell {
    box-shadow: var(--mito-bc-custom-shadow, 0 24px 48px rgba(0, 0, 0, 0.24), 0 10px 20px rgba(0, 0, 0, 0.12));
  }
  .is-tactile.mito-bcard-design-outline:hover .mito-bcard-shell {
    border-color: var(--mito-bc-accent);
    box-shadow: var(--mito-bc-custom-shadow, 0 14px 28px rgba(0, 0, 0, 0.12));
  }
  .is-tactile.mito-bcard-design-neumorphic:hover .mito-bcard-shell {
    box-shadow: var(
      --mito-bc-custom-shadow,
      calc(var(--mito-bc-x, 8px) * 1.45) calc(var(--mito-bc-y, 8px) * 1.45) calc(var(--mito-bc-blur, 16px) * 1.25) var(--mito-bc-shadow-dark),
      calc(var(--mito-bc-x, 8px) * -1.45) calc(var(--mito-bc-y, 8px) * -1.45) calc(var(--mito-bc-blur, 16px) * 1.25) var(--mito-bc-shadow-light)
    );
  }

  /* Apotheosis TrueGlass Optics */
  .mito-bcard-glass .mito-bcard-shell {
    background: var(--mito-bc-glass-bg) !important;
    backdrop-filter: blur(22px) saturate(1.7);
    -webkit-backdrop-filter: blur(22px) saturate(1.7);
    border: 1px solid var(--mito-bc-glass-border) !important;
    box-shadow: var(
      --mito-bc-custom-shadow,
      0 20px 44px rgba(0, 0, 0, 0.2),
      inset 0 1px 1px rgba(255, 255, 255, 0.32)
    ) !important;
  }
  .mito-bcard-noise {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: ${NOISE_SVG};
    mix-blend-mode: overlay;
    z-index: 1;
  }

  /* --------------------------------------------- */
  /* HEADER VARIANTS (ANGLED VANGUARD / EXEC / H)  */
  /* --------------------------------------------- */
  .mito-bcard-header {
    position: relative;
    z-index: 3;
    background: linear-gradient(
      145deg,
      var(--mito-bc-accent) 0%,
      color-mix(in srgb, var(--mito-bc-accent) 76%, #000000) 100%
    );
    color: #ffffff;
    padding: 68px 28px 38px;
    text-align: center;
    clip-path: polygon(0 0, 100% 0, 100% 86%, 0 100%);
  }
  .mito-bcard-glass .mito-bcard-header {
    background: linear-gradient(
      145deg,
      color-mix(in srgb, var(--mito-bc-accent) 82%, transparent) 0%,
      color-mix(in srgb, var(--mito-bc-accent) 62%, rgba(0, 0, 0, 0.35)) 100%
    );
  }
  .layout-executive .mito-bcard-header,
  .layout-compact .mito-bcard-header {
    clip-path: none;
    padding: 1.4rem 1.5rem;
    text-align: left;
    display: flex;
    align-items: center;
    gap: 1rem;
  }
  .layout-horizontal .mito-bcard-header {
    clip-path: none;
    padding: 2rem 1.5rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.9rem;
    height: 100%;
  }

  .mito-bcard-name {
    margin: 0 0 6px 0;
    font-size: clamp(1.45rem, 4vw, 1.9rem);
    font-weight: 800;
    line-height: 1.1;
    letter-spacing: 0.02em;
    text-transform: uppercase;
    text-shadow: 0 2px 6px rgba(0, 0, 0, 0.16);
  }
  .layout-executive .mito-bcard-name,
  .layout-compact .mito-bcard-name {
    font-size: 1.25rem;
    margin-bottom: 3px;
  }
  .mito-bcard-role {
    margin: 0;
    font-size: 0.8rem;
    font-weight: 600;
    opacity: 0.92;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }
  .mito-bcard-status-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    margin-top: 0.55rem;
    padding: 0.18rem 0.6rem;
    border-radius: 999px;
    font-size: 0.66rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    background: rgba(255, 255, 255, 0.18);
    border: 1px solid rgba(255, 255, 255, 0.32);
    color: #ffffff;
  }
  .mito-bcard-bio {
    margin: 0.55rem 0 0 0;
    font-size: 0.8rem;
    line-height: 1.48;
    opacity: 0.88;
  }

  /* --------------------------------------------- */
  /* CONTACT LIST & INTERACTIVE ICON ROWS          */
  /* --------------------------------------------- */
  .mito-bcard-main-col {
    position: relative;
    z-index: 2;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .mito-bcard-contacts {
    padding: 8px 0 14px;
    display: flex;
    flex-direction: column;
  }
  .mito-bcard-contact-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 13px 26px;
    text-decoration: none;
    color: var(--mito-bc-text);
    border-left: 4px solid transparent;
    transition: background-color 0.2s ease, border-color 0.2s ease;
    cursor: pointer;
  }
  .mito-bcard-contact-row:hover {
    background-color: var(--mito-bc-row-hover);
    border-left-color: var(--mito-bc-accent);
  }
  .mito-bcard-contact-left {
    display: flex;
    align-items: center;
    gap: 16px;
    min-width: 0;
  }
  .mito-bcard-icon-box {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background-color: var(--mito-bc-icon-bg);
    color: var(--mito-bc-accent);
    transition: background-color 0.2s ease, color 0.2s ease, transform 0.2s ease;
  }
  .mito-bcard-contact-row:hover .mito-bcard-icon-box {
    background-color: var(--mito-bc-accent);
    color: #ffffff;
    transform: scale(1.05);
  }
  .mito-bcard-info-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .mito-bcard-info-label {
    font-size: 0.64rem;
    font-weight: 700;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--mito-bc-muted);
    margin-bottom: 2px;
  }
  .mito-bcard-info-value {
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--mito-bc-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .mito-bcard-copy-mini {
    border: 1px solid var(--mito-bc-border);
    background: transparent;
    color: var(--mito-bc-muted);
    border-radius: 7px;
    padding: 0.22rem 0.45rem;
    font-size: 0.68rem;
    font-weight: 600;
    cursor: pointer;
    flex-shrink: 0;
  }
  .mito-bcard-copy-mini:hover {
    border-color: var(--mito-bc-accent);
    color: var(--mito-bc-accent);
  }

  /* Compact Quick-Action Icon Bar */
  .mito-bcard-compact-bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.55rem;
    padding: 1rem 1.4rem;
  }
  .mito-bcard-compact-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.45rem 0.8rem;
    border-radius: 999px;
    border: 1px solid var(--mito-bc-border);
    background: var(--mito-bc-icon-bg);
    color: var(--mito-bc-text);
    text-decoration: none;
    font-size: 0.76rem;
    font-weight: 600;
    transition: border-color 0.2s ease, background-color 0.2s ease, color 0.2s ease;
  }
  .mito-bcard-compact-chip:hover {
    background: var(--mito-bc-accent);
    border-color: var(--mito-bc-accent);
    color: #ffffff;
  }

  /* --------------------------------------------- */
  /* SCANNABLE QR CODE PANEL & TARGET SWITCHER     */
  /* --------------------------------------------- */
  .mito-bcard-qr-panel {
    margin: 0.25rem 26px 1rem;
    padding: 1rem;
    border-radius: 16px;
    border: 1px solid var(--mito-bc-border);
    background: var(--mito-bc-row-hover);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.7rem;
    text-align: center;
  }
  .mito-bcard-qr-tabs {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.3rem;
  }
  .mito-bcard-qr-tab {
    border: 1px solid var(--mito-bc-border);
    background: transparent;
    color: var(--mito-bc-muted);
    border-radius: 999px;
    padding: 0.2rem 0.6rem;
    font-family: inherit;
    font-size: 0.68rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    cursor: pointer;
    transition: all 0.18s ease;
  }
  .mito-bcard-qr-tab.is-active,
  .mito-bcard-qr-tab:hover {
    background: var(--mito-bc-accent);
    border-color: var(--mito-bc-accent);
    color: #ffffff;
  }
  .mito-bcard-qr-frame {
    padding: 10px;
    border-radius: 14px;
    background: #ffffff;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.1);
    display: inline-flex;
  }
  .mito-bcard-qr-caption {
    font-size: 0.74rem;
    color: var(--mito-bc-muted);
    font-weight: 600;
  }

  /* --------------------------------------------- */
  /* ACTIONS, FOOTER BRAND & DECORATION            */
  /* --------------------------------------------- */
  .mito-bcard-actions {
    padding: 0 26px 20px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .mito-bcard-primary-btn {
    width: 100%;
    padding: 14px 18px;
    border-radius: 12px;
    border: none;
    background: var(--mito-bc-cta-bg);
    color: var(--mito-bc-cta-fg);
    font-family: inherit;
    font-size: 0.82rem;
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    cursor: pointer;
    box-shadow: 0 6px 14px rgba(0, 0, 0, 0.14);
    transition: transform 0.14s ease, opacity 0.2s ease, box-shadow 0.2s ease;
  }
  .mito-bcard-primary-btn:hover {
    opacity: 0.92;
    transform: translateY(-1px);
  }
  .mito-bcard-primary-btn:active {
    transform: scale(0.985);
  }
  .mito-bcard-secondary-row {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .mito-bcard-ghost-btn {
    background: transparent;
    border: 1px solid transparent;
    color: var(--mito-bc-muted);
    font-family: inherit;
    font-size: 0.78rem;
    font-weight: 600;
    padding: 7px 14px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease;
  }
  .mito-bcard-ghost-btn:hover,
  .mito-bcard-ghost-btn.is-active {
    background: var(--mito-bc-row-hover);
    border-color: var(--mito-bc-border);
    color: var(--mito-bc-accent);
  }

  .mito-bcard-footer {
    padding: 4px 26px 18px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .mito-bcard-footer-brand {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--mito-bc-text);
    text-decoration: none;
    font-size: 1.15rem;
    font-weight: 800;
    letter-spacing: -0.01em;
    opacity: 0.85;
    transition: opacity 0.2s ease, color 0.2s ease;
  }
  .mito-bcard-footer-brand:hover {
    opacity: 1;
    color: var(--mito-bc-accent);
  }
  .mito-bcard-footer-bar {
    height: 12px;
    width: 100%;
    background: var(--mito-bc-accent);
    margin-top: auto;
  }

  /* Scoped Toast Notification */
  .mito-bcard-toast {
    position: absolute;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%) translateY(16px);
    background: #0f172a;
    color: #ffffff;
    padding: 8px 16px;
    border-radius: 999px;
    font-size: 0.76rem;
    font-weight: 600;
    box-shadow: 0 8px 22px rgba(0, 0, 0, 0.3);
    opacity: 0;
    pointer-events: none;
    z-index: 30;
    transition: opacity 0.25s ease, transform 0.25s ease;
    white-space: nowrap;
  }
  .mito-bcard-toast.is-visible {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }

  @media (max-width: 680px) {
    .layout-horizontal .mito-bcard-shell {
      grid-template-columns: 1fr;
    }
    .mito-bcard-contact-row {
      padding: 12px 20px;
    }
    .mito-bcard-actions,
    .mito-bcard-footer {
      padding-left: 20px;
      padding-right: 20px;
    }
  }
`;

/* -------------------------------------------------------------------------- */
/* COMPOSITE SUBCOMPONENTS                                                    */
/* -------------------------------------------------------------------------- */

/**
 * @component BusinessCardAvatar
 * @description Renders the circular profile headshot (or monogram fallback) styled per active `BusinessCard` layout.
 */
export const BusinessCardAvatar = forwardRef<HTMLDivElement, BusinessCardSubComponentProps>(
  ({ id, asChild = false, className = "", children, ...props }, ref): JSX.Element => {
    const ctx = useBusinessCardContext();
    const Comp = asChild ? Slot : "div";

    return (
      <Comp id={id} ref={ref} className={`mito-bcard-avatar ${className}`.trim()} {...props}>
        {children ? (
          children
        ) : ctx?.avatarUrl ? (
          <img src={ctx.avatarUrl} alt={ctx.avatarAlt} loading="lazy" />
        ) : (
          <span>{getInitials(ctx?.name || "?")}</span>
        )}
      </Comp>
    );
  }
);
BusinessCardAvatar.displayName = "BusinessCardAvatar";

/**
 * @component BusinessCardHeader
 * @description Renders the branded identity banner (`name`, `title`, optional `statusBadge`, and inline avatar in non-vanguard layouts).
 */
export const BusinessCardHeader = forwardRef<HTMLDivElement, BusinessCardSubComponentProps>(
  ({ id, asChild = false, className = "", children, ...props }, ref): JSX.Element => {
    const ctx = useBusinessCardContext();
    const Comp = asChild ? Slot : "header";

    return (
      <Comp id={id} ref={ref} className={`mito-bcard-header ${className}`.trim()} {...props}>
        {children ? (
          children
        ) : (
          <>
            {ctx && ctx.layout !== "vanguard" && <BusinessCardAvatar />}
            <div>
              <h3 className="mito-bcard-name">{ctx?.name}</h3>
              {ctx?.title && <p className="mito-bcard-role">{ctx.title}</p>}
              {ctx?.statusBadge && <span className="mito-bcard-status-pill">{ctx.statusBadge}</span>}
              {ctx?.bio && (ctx.layout === "horizontal" || ctx.layout === "executive") && (
                <p className="mito-bcard-bio">{ctx.bio}</p>
              )}
            </div>
          </>
        )}
      </Comp>
    );
  }
);
BusinessCardHeader.displayName = "BusinessCardHeader";

/**
 * @component BusinessCardContactItem
 * @description Interactive contact row with circular hover-inverting icon, micro-label, value, and optional copy button.
 */
export const BusinessCardContactItem = forwardRef<HTMLAnchorElement, BusinessCardContactItemProps>(
  ({ contact, onContactClick, className = "", ...props }, ref): JSX.Element => {
    const ctx = useBusinessCardContext();
    const isExternal =
      contact.external ??
      (contact.type !== "phone" && contact.type !== "email" && Boolean(contact.href));

    return (
      <a
        ref={ref}
        href={contact.href || "#"}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
        className={`mito-bcard-contact-row ${className}`.trim()}
        onClick={(e) => {
          if (!contact.href) e.preventDefault();
          onContactClick?.(contact, e);
          ctx?.onContactClick?.(contact, e);
        }}
        {...props}
      >
        <span className="mito-bcard-contact-left">
          <span className="mito-bcard-icon-box">
            {contact.icon || <ContactChannelIcon type={contact.type} />}
          </span>
          <span className="mito-bcard-info-text">
            <span className="mito-bcard-info-label">{contact.label}</span>
            <span className="mito-bcard-info-value">{contact.value}</span>
          </span>
        </span>

        {contact.copyable && ctx && (
          <button
            type="button"
            className="mito-bcard-copy-mini"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              void ctx.copyText(contact.value, `${contact.label} Copied!`);
            }}
          >
            Copy
          </button>
        )}
      </a>
    );
  }
);
BusinessCardContactItem.displayName = "BusinessCardContactItem";

/**
 * @component BusinessCardContactList
 * @description Renders the vertical list of `BusinessCardContactItem` rows (or compact pill chips when `layout === 'compact'`).
 */
export const BusinessCardContactList = forwardRef<HTMLDivElement, BusinessCardSubComponentProps>(
  ({ id, asChild = false, className = "", children, ...props }, ref): JSX.Element => {
    const ctx = useBusinessCardContext();
    const Comp = asChild ? Slot : "div";

    if (children) {
      return (
        <Comp id={id} ref={ref} className={`mito-bcard-contacts ${className}`.trim()} {...props}>
          {children}
        </Comp>
      );
    }

    if (ctx?.layout === "compact") {
      return (
        <Comp id={id} ref={ref} className={`mito-bcard-compact-bar ${className}`.trim()} {...props}>
          {ctx.contacts.map((item, idx) => (
            <a
              key={item.id || `${item.type}-${idx}`}
              href={item.href || "#"}
              target={item.external ? "_blank" : undefined}
              rel={item.external ? "noopener noreferrer" : undefined}
              className="mito-bcard-compact-chip"
              onClick={(e) => ctx.onContactClick?.(item, e)}
            >
              {item.icon || <ContactChannelIcon type={item.type} />}
              <span>{item.label}</span>
            </a>
          ))}
        </Comp>
      );
    }

    return (
      <Comp id={id} ref={ref} className={`mito-bcard-contacts ${className}`.trim()} {...props}>
        {ctx?.contacts.map((item, idx) => (
          <BusinessCardContactItem key={item.id || `${item.type}-${idx}`} contact={item} />
        ))}
      </Comp>
    );
  }
);
BusinessCardContactList.displayName = "BusinessCardContactList";

/**
 * @component BusinessCardQRCode
 * @description Renders a scannable, zero-dependency ISO/IEC 18004 SVG QR Code for vCard, Phone, Email, LinkedIn, Instagram, or Facebook contact targets.
 */
export const BusinessCardQRCode = forwardRef<HTMLDivElement, BusinessCardQRCodeProps>(
  (
    {
      value,
      target,
      size,
      fgColor,
      bgColor,
      caption,
      allowTargetSwitch,
      className = "",
      ...props
    },
    ref
  ): JSX.Element | null => {
    const ctx = useBusinessCardContext();
    const resolvedTarget = target ?? ctx?.activeQrTarget ?? "vcard";
    const activeEntry = ctx?.availableQrTargets.find((t) => t.key === resolvedTarget);
    const payload = value ?? ctx?.qrConfig.value ?? activeEntry?.payload ?? "";

    const resolvedSize = size ?? ctx?.qrConfig.size ?? 156;
    const resolvedFg = fgColor ?? ctx?.qrConfig.fgColor ?? "#0f172a";
    const resolvedBg = bgColor ?? ctx?.qrConfig.bgColor ?? "#ffffff";
    const showSwitcher =
      (allowTargetSwitch ?? ctx?.qrConfig.allowTargetSwitch ?? true) &&
      Boolean(ctx && ctx.availableQrTargets.length > 1 && !value && !ctx.qrConfig.value);

    const matrix = useMemo(() => (payload ? generateQRMatrix(payload) : []), [payload]);
    if (!payload) return null;

    const moduleCount = matrix.length;
    const quiet = 2;
    const viewSize = moduleCount + quiet * 2;
    const resolvedCaption =
      caption ??
      ctx?.qrConfig.caption ??
      `Scan for ${activeEntry?.label || "Contact"}`;

    return (
      <div ref={ref} className={`mito-bcard-qr-panel ${className}`.trim()} {...props}>
        {showSwitcher && ctx && (
          <div className="mito-bcard-qr-tabs" role="tablist" aria-label="QR Code Target">
            {ctx.availableQrTargets.map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={ctx.activeQrTarget === opt.key}
                className={`mito-bcard-qr-tab ${ctx.activeQrTarget === opt.key ? "is-active" : ""}`}
                onClick={() => ctx.setActiveQrTarget(opt.key)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        <div className="mito-bcard-qr-frame" style={{ background: resolvedBg }}>
          {ctx?.qrConfig.renderQRCode ? (
            ctx.qrConfig.renderQRCode(payload, resolvedSize)
          ) : (
            <svg
              width={resolvedSize}
              height={resolvedSize}
              viewBox={`0 0 ${viewSize} ${viewSize}`}
              shapeRendering="crispEdges"
              role="img"
              aria-label={`QR code for ${activeEntry?.label || "contact"}`}
            >
              <rect width={viewSize} height={viewSize} fill={resolvedBg} />
              {matrix.map((row, r) =>
                row.map((dark, c) =>
                  dark ? (
                    <rect
                      key={`${r}-${c}`}
                      x={c + quiet}
                      y={r + quiet}
                      width={1}
                      height={1}
                      fill={resolvedFg}
                    />
                  ) : null
                )
              )}
            </svg>
          )}
        </div>

        {resolvedCaption && <span className="mito-bcard-qr-caption">{resolvedCaption}</span>}
      </div>
    );
  }
);
BusinessCardQRCode.displayName = "BusinessCardQRCode";

/**
 * @component BusinessCardActions
 * @description Renders the primary Save Contact (`.vcf`) CTA alongside Share Profile and QR Code toggle actions.
 */
export const BusinessCardActions = forwardRef<HTMLDivElement, BusinessCardSubComponentProps>(
  ({ id, asChild = false, className = "", children, ...props }, ref): JSX.Element => {
    const ctx = useBusinessCardContext();
    const Comp = asChild ? Slot : "div";

    return (
      <Comp id={id} ref={ref} className={`mito-bcard-actions ${className}`.trim()} {...props}>
        {children ? (
          children
        ) : (
          <>
            {ctx?.showSaveContact && (
              <button
                type="button"
                className="mito-bcard-primary-btn"
                onClick={ctx.handleSaveContact}
              >
                {ctx.saveContactLabel}
              </button>
            )}

            {(ctx?.showShareButton || (ctx?.qrEnabled && ctx.qrDisplay === "toggle")) && (
              <div className="mito-bcard-secondary-row">
                {ctx.showShareButton && (
                  <button
                    type="button"
                    className="mito-bcard-ghost-btn"
                    onClick={() => void ctx.handleShareProfile()}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <circle cx="18" cy="5" r="3" />
                      <circle cx="6" cy="12" r="3" />
                      <circle cx="18" cy="19" r="3" />
                      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                    </svg>
                    <span>Share Profile</span>
                  </button>
                )}

                {ctx.qrEnabled && ctx.qrDisplay === "toggle" && (
                  <button
                    type="button"
                    className={`mito-bcard-ghost-btn ${ctx.qrOpen ? "is-active" : ""}`}
                    aria-expanded={ctx.qrOpen}
                    onClick={() => ctx.setQrOpen((p) => !p)}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <rect x="3" y="3" width="7" height="7" />
                      <rect x="14" y="3" width="7" height="7" />
                      <rect x="3" y="14" width="7" height="7" />
                      <path d="M14 14h3v3h-3zM20 14v3h-3M14 20h6" />
                    </svg>
                    <span>{ctx.qrOpen ? "Hide QR" : "Show QR"}</span>
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </Comp>
    );
  }
);
BusinessCardActions.displayName = "BusinessCardActions";

/**
 * @component BusinessCardFooter
 * @description Renders the company/brand footer emblem and optional hyperlink.
 */
export const BusinessCardFooter = forwardRef<HTMLDivElement, BusinessCardSubComponentProps>(
  ({ id, asChild = false, className = "", children, ...props }, ref): JSX.Element | null => {
    const ctx = useBusinessCardContext();
    if (!children && !ctx?.footerLogo && !ctx?.company) return null;

    const Comp = asChild ? Slot : "div";
    const brandNode = ctx?.footerLogo || (
      <>
        <span style={{ color: "var(--mito-bc-accent)" }}>›</span>
        <span>{ctx?.company}</span>
      </>
    );

    return (
      <Comp id={id} ref={ref} className={`mito-bcard-footer ${className}`.trim()} {...props}>
        {children ? (
          children
        ) : ctx?.footerLogoHref ? (
          <a
            href={ctx.footerLogoHref}
            target="_blank"
            rel="noopener noreferrer"
            className="mito-bcard-footer-brand"
          >
            {brandNode}
          </a>
        ) : (
          <span className="mito-bcard-footer-brand">{brandNode}</span>
        )}
      </Comp>
    );
  }
);
BusinessCardFooter.displayName = "BusinessCardFooter";

/* -------------------------------------------------------------------------- */
/* MASTER BUSINESSCARD ROOT ORCHESTRATOR                                      */
/* -------------------------------------------------------------------------- */

const BusinessCardBase = forwardRef<BusinessCardHandle, BusinessCardProps>(
  (
    {
      id,
      name,
      title,
      company,
      avatarUrl,
      avatarAlt,
      phone,
      email,
      linkedin,
      instagram,
      facebook,
      website,
      scheduleUrl,
      scheduleLabel = "Book a Meeting",
      location,
      bio,
      contacts: customContacts,
      statusBadge,
      qrCode = false,
      vcardUrl,
      saveContactLabel = "Save Contact",
      showSaveContact = true,
      showShareButton = true,
      shareUrl,
      shareText,
      footerLogo,
      footerLogoHref,
      showFooterAccent = true,
      layout = "vanguard",
      tactile = false,
      hoverEffect = "medium",
      width,
      height,
      borderRadius = "20px",
      design,
      variant,
      trueGlass = false,
      dropShadow,
      fontFamily = '"Bodoni Moda Variable", "Montserrat", -apple-system, BlinkMacSystemFont, sans-serif',
      darkMode = false,
      darkModeColors,
      accentColor,
      darkAccentColor,
      backgroundColor,
      darkBackgroundColor,
      textColor,
      darkTextColor,
      elevation = 8,
      neuIntensity = 1,
      lightSource = "top-left",
      onSaveContact,
      onShare,
      onContactClick,
      asChild = false,
      className = "",
      style,
      children,
      ...props
    },
    ref
  ): JSX.Element => {
    const resolvedDesign: BusinessCardDesignVariant = design || variant || "material";
    const hostRef = useRef<HTMLDivElement | null>(null);
    const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Normalize `qrCode` prop (boolean | target string | config object)
    const qrConfig: BusinessCardQRCodeConfig = useMemo(() => {
      if (typeof qrCode === "boolean") {
        return { enabled: qrCode, target: "vcard", display: "toggle", allowTargetSwitch: true };
      }
      if (typeof qrCode === "string") {
        return { enabled: true, target: qrCode, display: "toggle", allowTargetSwitch: true };
      }
      return {
        enabled: qrCode.enabled ?? true,
        target: qrCode.target ?? "vcard",
        display: qrCode.display ?? "toggle",
        allowTargetSwitch: qrCode.allowTargetSwitch ?? true,
        ...qrCode,
      };
    }, [qrCode]);

    const [qrOpen, setQrOpen] = useState<boolean>(
      Boolean(qrConfig.enabled && qrConfig.display === "inline")
    );
    const [activeQrTarget, setActiveQrTarget] = useState<BusinessCardQRTarget>(
      qrConfig.target || "vcard"
    );
    const [toastMsg, setToastMsg] = useState<string | null>(null);
    const [neuVars, setNeuVars] = useState<CSSProperties>({});

    useEffect(() => {
      if (qrConfig.target) setActiveQrTarget(qrConfig.target);
    }, [qrConfig.target]);

    useEffect(() => {
      if (qrConfig.display === "inline" && qrConfig.enabled) setQrOpen(true);
    }, [qrConfig.display, qrConfig.enabled]);

    useEffect(() => () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    }, []);

    const showToast = useCallback((message: string) => {
      setToastMsg(message);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setToastMsg(null), 2600);
    }, []);

    // Synthesize contact list from declarative props + optional custom `contacts`
    const resolvedContacts = useMemo((): BusinessCardContact[] => {
      const list: BusinessCardContact[] = [];
      if (phone) {
        list.push({
          id: "bc-phone",
          type: "phone",
          label: "Mobile",
          value: phone,
          href: `tel:${phone.replace(/[^+\d]/g, "")}`,
          external: false,
          copyable: true,
        });
      }
      if (email) {
        list.push({
          id: "bc-email",
          type: "email",
          label: "Email",
          value: email,
          href: `mailto:${email}`,
          external: false,
          copyable: true,
        });
      }
      if (linkedin) {
        list.push({
          id: "bc-linkedin",
          type: "linkedin",
          label: "LinkedIn",
          value: formatDisplayHandle(linkedin),
          href: normalizeSocialUrl(linkedin, "https://www.linkedin.com/in/"),
          external: true,
        });
      }
      if (instagram) {
        list.push({
          id: "bc-instagram",
          type: "instagram",
          label: "Instagram",
          value: formatDisplayHandle(instagram),
          href: normalizeSocialUrl(instagram, "https://www.instagram.com/"),
          external: true,
        });
      }
      if (facebook) {
        list.push({
          id: "bc-facebook",
          type: "facebook",
          label: "Facebook",
          value: formatDisplayHandle(facebook),
          href: normalizeSocialUrl(facebook, "https://www.facebook.com/"),
          external: true,
        });
      }
      if (website) {
        list.push({
          id: "bc-website",
          type: "website",
          label: "Website",
          value: formatDisplayHandle(website),
          href: normalizeSocialUrl(website, "https://"),
          external: true,
        });
      }
      if (scheduleUrl) {
        list.push({
          id: "bc-schedule",
          type: "schedule",
          label: "Schedule",
          value: scheduleLabel,
          href: normalizeSocialUrl(scheduleUrl, "https://"),
          external: true,
        });
      }
      if (location) {
        list.push({
          id: "bc-location",
          type: "location",
          label: "Location",
          value: location,
        });
      }
      if (customContacts && customContacts.length > 0) {
        list.push(...customContacts);
      }
      return list;
    }, [phone, email, linkedin, instagram, facebook, website, scheduleUrl, scheduleLabel, location, customContacts]);

    const vcardString = useMemo(
      () =>
        generateVCardString({
          name,
          title,
          company,
          phone,
          email,
          website: website ? normalizeSocialUrl(website, "https://") : undefined,
          linkedin: linkedin ? normalizeSocialUrl(linkedin, "https://www.linkedin.com/in/") : undefined,
          location,
        }),
      [name, title, company, phone, email, website, linkedin, location]
    );

    const availableQrTargets = useMemo(() => {
      const targets: Array<{ key: BusinessCardQRTarget; label: string; payload: string }> = [
        { key: "vcard", label: "Contact", payload: vcardString },
      ];
      if (phone) targets.push({ key: "phone", label: "Phone", payload: `tel:${phone.replace(/[^+\d]/g, "")}` });
      if (email) targets.push({ key: "email", label: "Email", payload: `mailto:${email}` });
      if (linkedin) {
        targets.push({
          key: "linkedin",
          label: "LinkedIn",
          payload: normalizeSocialUrl(linkedin, "https://www.linkedin.com/in/"),
        });
      }
      if (instagram) {
        targets.push({
          key: "instagram",
          label: "Instagram",
          payload: normalizeSocialUrl(instagram, "https://www.instagram.com/"),
        });
      }
      if (facebook) {
        targets.push({
          key: "facebook",
          label: "Facebook",
          payload: normalizeSocialUrl(facebook, "https://www.facebook.com/"),
        });
      }
      if (website) {
        targets.push({
          key: "website",
          label: "Website",
          payload: normalizeSocialUrl(website, "https://"),
        });
      }
      if (scheduleUrl) {
        targets.push({
          key: "schedule",
          label: "Schedule",
          payload: normalizeSocialUrl(scheduleUrl, "https://"),
        });
      }
      return targets;
    }, [vcardString, phone, email, linkedin, instagram, facebook, website, scheduleUrl]);

    const copyText = useCallback(
      async (text: string, label = "Link Copied!") => {
        if (typeof navigator !== "undefined" && navigator.clipboard) {
          await navigator.clipboard.writeText(text);
          showToast(label);
        }
      },
      [showToast]
    );

    const handleSaveContact = useCallback(() => {
      onSaveContact?.(vcardString);
      if (vcardUrl && typeof document !== "undefined") {
        const a = document.createElement("a");
        a.href = vcardUrl;
        a.download = "";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } else {
        downloadVCardFile(vcardString, name);
      }
      showToast("Contact Saved!");
    }, [onSaveContact, vcardString, vcardUrl, name, showToast]);

    const handleShareProfile = useCallback(async () => {
      const targetUrl =
        shareUrl ||
        (website ? normalizeSocialUrl(website, "https://") : undefined) ||
        (typeof window !== "undefined" ? window.location.href : "");

      const data = {
        title: company ? `${name} - ${company}` : name,
        text: shareText || `Connect with ${name}${title ? `, ${title}` : ""}${company ? ` at ${company}` : ""}.`,
        url: targetUrl,
      };

      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        try {
          await navigator.share(data);
          onShare?.(targetUrl, "native");
          return;
        } catch {
          // Fall through to clipboard copy if user dismissed or Web Share is blocked
        }
      }
      await copyText(targetUrl, "Link Copied!");
      onShare?.(targetUrl, "clipboard");
    }, [shareUrl, website, company, name, shareText, title, onShare, copyText]);

    useImperativeHandle(
      ref,
      () => ({
        downloadVCard: handleSaveContact,
        shareProfile: handleShareProfile,
        toggleQRCode: (open) => setQrOpen((prev) => (open !== undefined ? open : !prev)),
        copyText,
        getVCardString: () => vcardString,
      }),
      [handleSaveContact, handleShareProfile, copyText, vcardString]
    );

    // Theme & Parent-Adaptive Neumorphic / Skeuomorphic Vinci Lighting
    const globalContext = useGlobalUIContext();
    const resolvedAccent = darkMode
      ? darkAccentColor || accentColor || darkModeColors?.dark || globalContext.themeColors?.dark || "#c62027"
      : accentColor || darkModeColors?.light || globalContext.themeColors?.light || "#c62027";

    const is3D = resolvedDesign === "neumorphic" || resolvedDesign === "skeuomorphic";
    const resolvedSurface = darkMode
      ? darkBackgroundColor || backgroundColor || (is3D ? "#1c212b" : "#111827")
      : backgroundColor || (is3D ? "#e6ecf5" : "#ffffff");

    const resolvedText = darkMode
      ? darkTextColor || textColor || "#f8fafc"
      : textColor || "#1f2937";

    useEffect(() => {
      if (!is3D || !hostRef.current) {
        setNeuVars({});
        return;
      }
      const explicitBg = darkMode ? darkBackgroundColor || backgroundColor : backgroundColor;
      const envBg =
        explicitBg ||
        (typeof document !== "undefined"
          ? getNearestParentBackground(hostRef.current.parentElement || document.body)
          : resolvedSurface) ||
        resolvedSurface;

      const x = lightSource.includes("left") ? elevation : -elevation;
      const y = lightSource.includes("top") ? elevation : -elevation;

      setNeuVars({
        "--mito-bc-env-bg": envBg,
        "--mito-bc-shadow-dark": adjustColor(envBg, -18 * neuIntensity),
        "--mito-bc-shadow-light": adjustColor(envBg, 18 * neuIntensity),
        "--mito-bc-x": `${x}px`,
        "--mito-bc-y": `${y}px`,
        "--mito-bc-blur": `${elevation * 2}px`,
      } as CSSProperties);
    }, [is3D, darkMode, backgroundColor, darkBackgroundColor, resolvedSurface, lightSource, elevation, neuIntensity]);

    const resolvedW = width !== undefined ? (typeof width === "number" ? `${width}px` : width) : undefined;
    const resolvedH = height !== undefined ? (typeof height === "number" ? `${height}px` : height) : undefined;
    const resolvedRadius = typeof borderRadius === "number" ? `${borderRadius}px` : borderRadius;

    const cssVars = {
      "--mito-bc-font": fontFamily,
      "--mito-bc-accent": resolvedAccent,
      "--mito-bc-surface": resolvedSurface,
      "--mito-bc-text": resolvedText,
      "--mito-bc-muted": darkMode ? "rgba(226, 232, 240, 0.65)" : "#6b7280",
      "--mito-bc-border": darkMode ? "rgba(255, 255, 255, 0.12)" : "rgba(15, 23, 42, 0.1)",
      "--mito-bc-row-hover": darkMode ? "rgba(255, 255, 255, 0.05)" : "rgba(15, 23, 42, 0.035)",
      "--mito-bc-icon-bg": darkMode ? "rgba(255, 255, 255, 0.08)" : "#f3f4f6",
      "--mito-bc-cta-bg": darkMode ? resolvedAccent : "#0f172a",
      "--mito-bc-cta-fg": "#ffffff",
      "--mito-bc-radius": resolvedRadius,
      "--mito-bc-glass-bg": darkMode ? "rgba(17, 24, 39, 0.62)" : "rgba(255, 255, 255, 0.64)",
      "--mito-bc-glass-border": darkMode ? "rgba(255, 255, 255, 0.16)" : "rgba(255, 255, 255, 0.6)",
      ...(resolvedW ? { "--mito-bc-w": resolvedW, "--mito-bc-max-w": resolvedW } : {}),
      ...(resolvedH ? { "--mito-bc-h": resolvedH } : {}),
      ...(dropShadow ? { "--mito-bc-custom-shadow": dropShadow } : {}),
      ...neuVars,
    } as CSSProperties;

    const contextValue: BusinessCardContextValue = {
      name,
      title,
      company,
      avatarUrl,
      avatarAlt: avatarAlt || name,
      bio,
      statusBadge,
      layout,
      design: resolvedDesign,
      darkMode,
      trueGlass,
      contacts: resolvedContacts,
      qrEnabled: Boolean(qrConfig.enabled),
      qrDisplay: qrConfig.display || "toggle",
      qrOpen,
      setQrOpen,
      activeQrTarget,
      setActiveQrTarget,
      availableQrTargets,
      qrConfig,
      showSaveContact,
      saveContactLabel,
      showShareButton,
      footerLogo,
      footerLogoHref,
      showFooterAccent,
      handleSaveContact,
      handleShareProfile,
      copyText,
      onContactClick,
    };

    const Comp = asChild ? Slot : "article";
    const showFloatingAvatar = layout === "vanguard";

    return (
      <BusinessCardContext.Provider value={contextValue}>
        <Comp
          id={id}
          ref={hostRef}
          className={`mito-bcard-host layout-${layout} mito-bcard-design-${resolvedDesign} ${
            darkMode ? "mito-bcard-dark" : ""
          } ${trueGlass ? "mito-bcard-glass" : ""} ${
            tactile ? `is-tactile hover-${hoverEffect}` : ""
          } ${showFloatingAvatar ? "has-floating-avatar" : ""} ${className}`.trim()}
          style={{ ...cssVars, ...style }}
          {...props}
        >
          <style dangerouslySetInnerHTML={{ __html: BUSINESS_CARD_STYLES }} />

          {showFloatingAvatar && (
            <div className="mito-bcard-avatar-float">
              <BusinessCardAvatar />
            </div>
          )}

          <div className="mito-bcard-shell">
            {trueGlass && <span className="mito-bcard-noise" aria-hidden="true" />}

            {children ? (
              children
            ) : (
              <>
                <BusinessCardHeader />

                <div className="mito-bcard-main-col">
                  <BusinessCardContactList />
                  {qrConfig.enabled && (qrConfig.display === "inline" || qrOpen) && (
                    <BusinessCardQRCode />
                  )}
                  <BusinessCardActions />
                  <BusinessCardFooter />
                  {showFooterAccent && layout !== "horizontal" && (
                    <div className="mito-bcard-footer-bar" aria-hidden="true" />
                  )}
                </div>
              </>
            )}
          </div>

          <div
            role="status"
            aria-live="polite"
            className={`mito-bcard-toast ${toastMsg ? "is-visible" : ""}`}
          >
            ✓ {toastMsg}
          </div>
        </Comp>
      </BusinessCardContext.Provider>
    );
  }
);
BusinessCardBase.displayName = "BusinessCard";

/**
 * @component BusinessCardRoot
 * @description Explicit compound-component root alias for `BusinessCard` when authoring custom layouts.
 */
export const BusinessCardRoot = BusinessCardBase;

/**
 * @component BusinessCard
 * @description Enterprise-grade digital business card supporting 4 layouts (`vanguard`, `horizontal`, `executive`, `compact`),
 * zero-dependency scannable QR codes (vCard, Phone, Email, LinkedIn, Instagram, Facebook), dynamic `.vcf` export,
 * Web Share API, 4 design variants, `trueGlass` optics, and `Card.tsx`-parity tactile hover physics.
 */
export const BusinessCard = Object.assign(BusinessCardBase, {
  Root: BusinessCardRoot,
  Header: BusinessCardHeader,
  Avatar: BusinessCardAvatar,
  ContactList: BusinessCardContactList,
  ContactItem: BusinessCardContactItem,
  QRCode: BusinessCardQRCode,
  Actions: BusinessCardActions,
  Footer: BusinessCardFooter,
});

export default BusinessCard;