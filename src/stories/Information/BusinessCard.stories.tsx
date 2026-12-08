import React, { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import {
  BusinessCard,
  BusinessCardRoot,
  BusinessCardHeader,
  BusinessCardAvatar,
  BusinessCardContactList,
  BusinessCardContactItem,
  BusinessCardQRCode,
  BusinessCardActions,
  BusinessCardFooter,
  type BusinessCardProps,
  type BusinessCardHandle,
  type BusinessCardContact,
  type BusinessCardQRTarget,
} from './BusinessCard';
import { Button } from '../Buttons/Button';
import { Icon } from '../../components/icons/Icons';
import '../../styles/fonts.scss';


const AVATAR_PRESET_CATALOG = {
  'Giulia Moretti (Milan, Italy)':
    'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Amara Okafor (Lagos, Nigeria)':
    'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Charlotte Finch (London, UK)':
    'https://images.pexels.com/photos/1181686/pexels-photo-1181686.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Chidi Nwosu (Abuja, Nigeria)':
    'https://images.pexels.com/photos/1681010/pexels-photo-1681010.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Chiara Conti (Turin, Italy)':
    'https://images.pexels.com/photos/733872/pexels-photo-733872.jpeg?auto=compress&cs=tinysrgb&w=400',
  'None (Monogram Initials Fallback)': '',
} as const;

const EXTRA_SECOPS_CONTACTS: BusinessCardContact[] = [
  {
    id: 'ext-github',
    type: 'github',
    label: 'GitHub',
    value: 'github.com/ekosecops',
    href: 'https://github.com/ekosecops',
    external: true,
    copyable: true,
  },
  {
    id: 'ext-x',
    type: 'x',
    label: 'X / Dispatch',
    value: '@ekosecops_ng',
    href: 'https://x.com/ekosecops_ng',
    external: true,
  },
];

// ---------------------------------------------------------------------------
// SHARED TELEMETRY BAR
// ---------------------------------------------------------------------------
const BusinessCardTelemetryBar: React.FC<{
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
      <strong style={{ color: darkMode ? '#38bdf8' : '#800020' }}>[BusinessCard Telemetry]:</strong>{' '}
      {status}
    </div>
    {actions && <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>{actions}</div>}
  </div>
);

// ---------------------------------------------------------------------------
// STORYBOOK META (100% PROP COVERAGE — CONCRETE DEFAULTS, ZERO UNION SUMMARIES)
// ---------------------------------------------------------------------------
export interface BusinessCardStoryProps extends BusinessCardProps {
  customAvatarUrl?: string;
  includeCustomContacts?: boolean;
  qrEnabled?: boolean;
  qrTarget?: BusinessCardQRTarget;
  qrDisplay?: 'toggle' | 'inline';
  qrAllowTargetSwitch?: boolean;
  qrSize?: number;
  brandLightColor?: string;
  brandDarkColor?: string;
}

const meta: Meta<BusinessCardStoryProps> = {
  title: 'Information/BusinessCard',
  component: BusinessCard as React.ComponentType<any>,
  subcomponents: {
    BusinessCardRoot: BusinessCardRoot as React.ComponentType<any>,
    BusinessCardHeader: BusinessCardHeader as React.ComponentType<any>,
    BusinessCardAvatar: BusinessCardAvatar as React.ComponentType<any>,
    BusinessCardContactList: BusinessCardContactList as React.ComponentType<any>,
    BusinessCardContactItem: BusinessCardContactItem as React.ComponentType<any>,
    BusinessCardQRCode: BusinessCardQRCode as React.ComponentType<any>,
    BusinessCardActions: BusinessCardActions as React.ComponentType<any>,
    BusinessCardFooter: BusinessCardFooter as React.ComponentType<any>,
  },
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      story: { inline: true },
      description: {
        component:
          'Enterprise-grade digital `BusinessCard` supporting **4 layouts** (`vanguard`, `horizontal`, `executive`, `compact`), **4 architectural design variants** (`material`, `outline`, `neumorphic`, `skeuomorphic`) + `trueGlass`, a **zero-dependency ISO/IEC 18004 SVG QR code encoder** (vCard, Phone, Email, LinkedIn, Instagram, Facebook, Website, Schedule), dynamic RFC 6350 `.vcf` contact export, Web Share API with clipboard toast fallback, tactile hover physics, imperative `BusinessCardHandle` controls, and full compound composition (`<BusinessCard.Root>`).',
      },
    },
  },
  argTypes: {
    // 1. IDENTITY & PROFILE METADATA
    name: {
      control: 'text',
      description: "Full name of the individual displayed prominently in the header (e.g., `'Giulia Moretti'`). Required.",
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: "'Giulia Moretti'" },
        type: { summary: 'string' },
      },
    },
    title: {
      control: 'text',
      description: "Professional job title, role, or headline (e.g., `'Managing Design Director'`).",
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    company: {
      control: 'text',
      description: 'Organization, company, or studio name displayed in the footer and embedded in vCard exports.',
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    avatarUrl: {
      control: 'select',
      options: Object.keys(AVATAR_PRESET_CATALOG),
      mapping: AVATAR_PRESET_CATALOG,
      description:
        'Profile headshot or avatar image URL. Select `"None (Monogram Initials Fallback)"` to preview automatic initials, or paste a link in **`avatarUrl (custom URL)`** below.',
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    customAvatarUrl: {
      name: 'avatarUrl (custom URL)',
      control: 'text',
      description: 'Optional external `https://...` headshot URL overriding the `avatarUrl` preset.',
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    avatarAlt: {
      control: 'text',
      description: 'Accessible `alt` text for `avatarUrl`. Defaults to `name` when omitted.',
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: 'name' },
        type: { summary: 'string' },
      },
    },
    statusBadge: {
      control: 'text',
      description: "Optional verification or availability status badge rendered in the header (e.g., `'Available'`, `'Verified'`).",
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    bio: {
      control: 'text',
      description: "Short bio or tagline rendered inside `'executive'` and `'horizontal'` layouts.",
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    phone: {
      control: 'text',
      description: "Primary phone number (e.g., `'+39 02 5550 1842'`). Auto-added to contact list, vCard, and QR targets.",
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    email: {
      control: 'text',
      description: "Primary email address (e.g., `'giulia@atelierbellini.it'`). Auto-added to contact list, vCard, and QR targets.",
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    linkedin: {
      control: 'text',
      description: "LinkedIn profile URL or handle (e.g., `'https://www.linkedin.com/in/giuliamoretti/'`).",
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    instagram: {
      control: 'text',
      description: "Instagram profile URL or `@handle` (e.g., `'@giuliamoretti.milano'`).",
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    facebook: {
      control: 'text',
      description: "Facebook profile or page URL (e.g., `'https://facebook.com/atelierbellini'`).",
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    website: {
      control: 'text',
      description: 'Personal or company website URL.',
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    scheduleUrl: {
      control: 'text',
      description: 'Calendar booking link (e.g., Calendly or Cal.com URL).',
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    scheduleLabel: {
      control: 'text',
      description: 'Display label for `scheduleUrl` in the contact list.',
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: "'Book a Meeting'" },
        type: { summary: 'string' },
      },
    },
    location: {
      control: 'text',
      description: 'Optional city, office, or territory location string.',
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    contacts: {
      control: false,
      description:
        'Optional array of custom `BusinessCardContact` rows appended to the auto-generated contact list. Toggle **`contacts (extra rows)`** below to test.',
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'BusinessCardContact[]' },
      },
    },
    includeCustomContacts: {
      name: 'contacts (extra rows)',
      control: 'boolean',
      description: 'Virtual toggle appending GitHub and X rows via the `contacts` prop.',
      table: {
        category: 'Identity & Contact Details',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },

    // 2. QR CODE, VCARD & SHARE ACTIONS
    qrCode: {
      control: false,
      description:
        'Enables scannable QR code generation (`boolean`, target string, or `BusinessCardQRCodeConfig` object). Configure via the virtual `qrCode.*` controls below.',
      table: {
        category: 'QR Code, vCard & Actions',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean | BusinessCardQRTarget | BusinessCardQRCodeConfig' },
      },
    },
    qrEnabled: {
      name: 'qrCode.enabled',
      control: 'boolean',
      description: 'Virtual toggle enabling QR code generation on the Playground card.',
      table: {
        category: 'QR Code, vCard & Actions',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    qrTarget: {
      name: 'qrCode.target',
      control: 'select',
      options: ['vcard', 'phone', 'email', 'linkedin', 'instagram', 'facebook', 'website', 'schedule'],
      description: 'Primary contact payload target encoded into the SVG QR code.',
      table: {
        category: 'QR Code, vCard & Actions',
        defaultValue: { summary: "'vcard'" },
        type: { summary: "'vcard' | 'phone' | 'email' | 'linkedin' | 'instagram' | 'facebook' | 'website' | 'schedule' | 'custom'" },
      },
    },
    qrDisplay: {
      name: 'qrCode.display',
      control: 'inline-radio',
      options: ['toggle', 'inline'],
      description: "Presentation mode: `'toggle'` reveals via button, `'inline'` displays permanently.",
      table: {
        category: 'QR Code, vCard & Actions',
        defaultValue: { summary: "'toggle'" },
        type: { summary: "'toggle' | 'inline'" },
      },
    },
    qrAllowTargetSwitch: {
      name: 'qrCode.allowTargetSwitch',
      control: 'boolean',
      description: 'Renders interactive target switcher tabs inside the QR panel.',
      table: {
        category: 'QR Code, vCard & Actions',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    qrSize: {
      name: 'qrCode.size',
      control: { type: 'range', min: 96, max: 240, step: 8 },
      description: 'Rendered SVG pixel dimension of the QR code graphic.',
      table: {
        category: 'QR Code, vCard & Actions',
        defaultValue: { summary: '156' },
        type: { summary: 'number' },
      },
    },
    vcardUrl: {
      control: 'text',
      description:
        'Optional static `.vcf` file URL for the Save Contact button. When omitted, a standards-compliant vCard 3.0 file is synthesized in memory.',
      table: {
        category: 'QR Code, vCard & Actions',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    saveContactLabel: {
      control: 'text',
      description: 'Custom label for the primary Save Contact CTA button.',
      table: {
        category: 'QR Code, vCard & Actions',
        defaultValue: { summary: "'Save Contact'" },
        type: { summary: 'ReactNode' },
      },
    },
    showSaveContact: {
      control: 'boolean',
      description: 'Displays or hides the primary Save Contact button.',
      table: {
        category: 'QR Code, vCard & Actions',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    showShareButton: {
      control: 'boolean',
      description: 'Displays or hides the Share Profile button (Web Share API + clipboard toast fallback).',
      table: {
        category: 'QR Code, vCard & Actions',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    shareUrl: {
      control: 'text',
      description: 'Custom URL shared by `shareProfile()` (defaults to `website` or `window.location.href`).',
      table: {
        category: 'QR Code, vCard & Actions',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    shareText: {
      control: 'text',
      description: 'Custom share message text forwarded to `navigator.share`.',
      table: {
        category: 'QR Code, vCard & Actions',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    footerLogo: {
      control: false,
      description: 'Optional brand logo `ReactNode` rendered in the card footer (falls back to `company` text).',
      table: {
        category: 'QR Code, vCard & Actions',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    footerLogoHref: {
      control: 'text',
      description: 'Optional hyperlink URL wrapping the footer company/brand logo.',
      table: {
        category: 'QR Code, vCard & Actions',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    showFooterAccent: {
      control: 'boolean',
      description: 'Renders the signature bottom brand accent bar (auto-hidden in `horizontal` layout).',
      table: {
        category: 'QR Code, vCard & Actions',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },

    // 3. LAYOUT, TACTILE HOVER & DIMENSIONS
    layout: {
      control: 'select',
      options: ['vanguard', 'horizontal', 'executive', 'compact'],
      description:
        "Structural layout preset (`'vanguard'` floating avatar + angled header, `'horizontal'` 2-column executive, `'executive'` flat-top grid card, `'compact'` quick-action badge).",
      table: {
        category: 'Layout & Dimensions',
        defaultValue: { summary: "'vanguard'" },
        type: { summary: "'vanguard' | 'horizontal' | 'executive' | 'compact'" },
      },
    },
    tactile: {
      control: 'boolean',
      description: 'Enables physical hover lift and variant-aware kinetic drop-shadow expansion.',
      table: {
        category: 'Layout & Dimensions',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    hoverEffect: {
      control: 'inline-radio',
      options: ['subtle', 'medium', 'pronounced'],
      description: 'Severity of the kinetic hover effect when `tactile` is `true`.',
      table: {
        category: 'Layout & Dimensions',
        defaultValue: { summary: "'medium'" },
        type: { summary: "'subtle' | 'medium' | 'pronounced'" },
      },
    },
    width: {
      control: 'text',
      description: "Explicit CSS width override (e.g., `'420px'`, `'100%'`, `560`). Leave empty for layout defaults.",
      table: {
        category: 'Layout & Dimensions',
        defaultValue: { summary: "'100%'" },
        type: { summary: 'string | number' },
      },
    },
    height: {
      control: 'text',
      description: "Explicit CSS height or min-height override (e.g., `'560px'`, `'auto'`).",
      table: {
        category: 'Layout & Dimensions',
        defaultValue: { summary: "'auto'" },
        type: { summary: 'string | number' },
      },
    },
    borderRadius: {
      control: 'text',
      description: "Explicit CSS `border-radius` override (e.g., `'20px'`, `'1.5rem'`, `16`).",
      table: {
        category: 'Layout & Dimensions',
        defaultValue: { summary: "'20px'" },
        type: { summary: 'string | number' },
      },
    },

    // 4. DESIGN VARIANTS, TRUEGLASS & THEMING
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
      description: 'Backwards-compatible alias for `design`. When both are provided, `design` takes precedence.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'material'" },
        type: { summary: "'material' | 'outline' | 'neumorphic' | 'skeuomorphic'" },
      },
    },
    trueGlass: {
      control: 'boolean',
      description: 'Toggles frosted glassmorphism with backdrop saturation and subtle noise grain.',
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
      description: 'Custom CSS `font-family` string applied across all `BusinessCard` typography.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: '"Bodoni Moda Variable", "Montserrat", -apple-system, BlinkMacSystemFont, sans-serif' },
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
        defaultValue: { summary: "{ light: '#c62027', dark: '#c62027' }" },
        type: { summary: '{ light: string; dark: string }' },
      },
    },
    brandLightColor: {
      name: 'darkModeColors.light',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.light`.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#800020'" },
        type: { summary: 'string' },
      },
    },
    brandDarkColor: {
      name: 'darkModeColors.dark',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.dark`.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#b01e3f'" },
        type: { summary: 'string' },
      },
    },
    accentColor: {
      control: 'color',
      description: 'Primary brand accent color override (header banner, hover icons, accent bar) in light mode.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#c62027'" },
        type: { summary: 'string' },
      },
    },
    darkAccentColor: {
      control: 'color',
      description: 'Primary brand accent color override specifically for dark mode contexts.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#c62027'" },
        type: { summary: 'string' },
      },
    },
    backgroundColor: {
      control: 'color',
      description: 'Explicit card surface background color override in light mode.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#ffffff'" },
        type: { summary: 'string' },
      },
    },
    darkBackgroundColor: {
      control: 'color',
      description: 'Explicit card surface background color override in dark mode.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#111827'" },
        type: { summary: 'string' },
      },
    },
    textColor: {
      control: 'color',
      description: 'Explicit primary text color override in light mode.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#1f2937'" },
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

    // 5. 3D EXTRUSION (NEUMORPHIC & SKEUOMORPHIC)
    elevation: {
      control: { type: 'range', min: 2, max: 20, step: 1 },
      description: 'Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic shadow spread and offset.',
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

    // 6. CALLBACKS
    onSaveContact: {
      control: false,
      description: 'Fired when the Save Contact button is clicked, receiving the synthesized RFC 6350 vCard 3.0 string.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(vcardString: string) => void' },
      },
    },
    onShare: {
      control: false,
      description: 'Fired when Share Profile completes via Web Share API (`"native"`) or copies to clipboard (`"clipboard"`).',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: "(sharedUrl: string, method: 'native' | 'clipboard') => void" },
      },
    },
    onContactClick: {
      control: false,
      description: 'Fired when any contact row or compact chip is clicked.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(contact: BusinessCardContact, e: React.MouseEvent<HTMLAnchorElement>) => void' },
      },
    },

    // 7. UNIVERSAL ATTRIBUTES
    asChild: {
      control: 'boolean',
      description: 'Delegates root container rendering to its immediate child via Radix Slot.',
      table: {
        category: 'Universal Attributes',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    children: {
      control: false,
      description: 'Composite child subcomponents (`Header`, `ContactList`, `QRCode`, `Actions`, `Footer`) when using `<BusinessCard.Root>`.',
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
    name: 'Giulia Moretti',
    title: 'Managing Design Director',
    company: 'Atelier Bellini',
    avatarUrl: 'Giulia Moretti (Milan, Italy)' as unknown as string,
    customAvatarUrl: '',
    avatarAlt: 'Giulia Moretti portrait',
    statusBadge: '',
    bio: 'Leading industrial design systems, bespoke automotive HMI, and luxury digital experiences from Milan.',
    phone: '+39 02 5550 1842',
    email: 'giulia@atelierbellini.it',
    linkedin: 'https://www.linkedin.com/in/giuliamoretti/',
    instagram: '@giuliamoretti.milano',
    facebook: '',
    website: 'https://www.atelierbellini.it',
    scheduleUrl: 'https://calendly.com/giuliamoretti',
    scheduleLabel: 'Book a Studio Call',
    location: 'Milan, Italy',
    includeCustomContacts: false,
    qrEnabled: true,
    qrTarget: 'vcard',
    qrDisplay: 'toggle',
    qrAllowTargetSwitch: true,
    qrSize: 156,
    vcardUrl: '',
    saveContactLabel: 'Save Contact',
    showSaveContact: true,
    showShareButton: true,
    shareUrl: '',
    shareText: '',
    footerLogoHref: 'https://www.atelierbellini.it',
    showFooterAccent: true,
    layout: 'vanguard',
    tactile: true,
    hoverEffect: 'medium',
    width: '',
    height: '',
    borderRadius: '20px',
    design: 'material',
    variant: 'material',
    trueGlass: false,
    dropShadow: '',
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    darkMode: false,
    brandLightColor: '#800020',
    brandDarkColor: '#b01e3f',
    accentColor: '#800020',
    darkAccentColor: '',
    backgroundColor: '',
    darkBackgroundColor: '',
    textColor: '',
    darkTextColor: '',
    elevation: 8,
    neuIntensity: 1,
    lightSource: 'top-left',
    asChild: false,
    id: '',
    className: '',
  },
};

export default meta;
type Story = StoryObj<BusinessCardStoryProps>;

// ---------------------------------------------------------------------------
// 1. INTERACTIVE PLAYGROUND (ITALIAN FEMALE PERSONA + #800020 BURGUNDY ACCENT)
// ---------------------------------------------------------------------------
export const Playground: Story = {
  render: ({
    customAvatarUrl,
    includeCustomContacts = false,
    qrEnabled = true,
    qrTarget = 'vcard',
    qrDisplay = 'toggle',
    qrAllowTargetSwitch = true,
    qrSize = 156,
    brandLightColor,
    brandDarkColor,
    width,
    height,
    dropShadow,
    vcardUrl,
    shareUrl,
    shareText,
    darkAccentColor,
    backgroundColor,
    darkBackgroundColor,
    textColor,
    darkTextColor,
    statusBadge,
    id,
    className,
    ...args
  }) => {
    const cardRef = useRef<BusinessCardHandle>(null);
    const [telemetry, setTelemetry] = useState(
      'Click "Show QR" to switch scannable vCard/Phone/Email/Social QR targets, or trigger imperative ref actions above.'
    );

    const isDark = Boolean(args.darkMode);
    const resolvedAvatar =
      customAvatarUrl && customAvatarUrl.trim().length > 0
        ? customAvatarUrl.trim()
        : args.avatarUrl || undefined;

    return (
      <div
        style={{
          padding: '32px 24px',
          borderRadius: '24px',
          background: args.trueGlass
            ? isDark
              ? 'radial-gradient(circle at 20% 25%, rgba(128, 0, 32, 0.45) 0%, transparent 48%), radial-gradient(circle at 80% 75%, rgba(56, 189, 248, 0.28) 0%, transparent 48%), #090d16'
              : 'linear-gradient(135deg, #fce7f3 0%, #f1f5f9 50%, #dbeafe 100%)'
            : isDark
              ? darkBackgroundColor || '#131720'
              : backgroundColor || '#e6ecf5',
        }}
      >
        <BusinessCardTelemetryBar
          darkMode={isDark}
          status={telemetry}
          actions={
            <>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#800020"
                darkBackgroundColor="#b01e3f"
                textColor="#ffffff"
                darkTextColor="#ffffff"
                onClick={() => cardRef.current?.toggleQRCode()}
              >
                Ref: Toggle QR
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#0f172a"
                darkBackgroundColor="#38bdf8"
                textColor="#ffffff"
                darkTextColor="#090d16"
                onClick={() => {
                  const vcf = cardRef.current?.getVCardString() || '';
                  void cardRef.current?.copyText(vcf, 'vCard 3.0 Copied!');
                  setTelemetry(`getVCardString() copied (${vcf.split('\n').length} RFC 6350 lines).`);
                }}
              >
                Ref: Copy vCard
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#334155"
                darkBackgroundColor="#475569"
                textColor="#ffffff"
                darkTextColor="#f8fafc"
                onClick={() => void cardRef.current?.shareProfile()}
              >
                Ref: Share Profile
              </Button>
            </>
          }
        />

        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0' }}>
          <BusinessCard
            ref={cardRef}
            {...args}
            id={id || undefined}
            className={className || undefined}
            avatarUrl={resolvedAvatar}
            statusBadge={statusBadge || undefined}
            contacts={includeCustomContacts ? EXTRA_SECOPS_CONTACTS : undefined}
            width={width || undefined}
            height={height || undefined}
            dropShadow={dropShadow || undefined}
            vcardUrl={vcardUrl || undefined}
            shareUrl={shareUrl || undefined}
            shareText={shareText || undefined}
            darkAccentColor={darkAccentColor || undefined}
            backgroundColor={backgroundColor || undefined}
            darkBackgroundColor={darkBackgroundColor || undefined}
            textColor={textColor || undefined}
            darkTextColor={darkTextColor || undefined}
            darkModeColors={
              brandLightColor || brandDarkColor
                ? { light: brandLightColor || '#800020', dark: brandDarkColor || '#b01e3f' }
                : undefined
            }
            qrCode={{
              enabled: qrEnabled,
              target: qrTarget,
              display: qrDisplay,
              allowTargetSwitch: qrAllowTargetSwitch,
              size: qrSize,
            }}
            onSaveContact={(vcf) =>
              setTelemetry(`onSaveContact() generated ${vcf.length}-byte .vcf download`)
            }
            onShare={(url, method) =>
              setTelemetry(`onShare("${url}", method="${method}") completed`)
            }
            onContactClick={(contact, e) => {
              e.preventDefault();
              setTelemetry(`onContactClick("${contact.label}": "${contact.value}")`);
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
          'Full interactive workbench styled with `#800020` burgundy accents, exposing all 54 `BusinessCard` props alongside imperative `BusinessCardHandle` methods (`toggleQRCode`, `getVCardString`, `copyText`, `shareProfile`, `downloadVCard`).',
      },
      source: {
        code: `import React, { useRef } from 'react';
import { BusinessCard, type BusinessCardHandle } from '@emeraldemperaur/mito-ui';

export const InteractiveBusinessCard = () => {
  const cardRef = useRef<BusinessCardHandle>(null);

  return (
    <BusinessCard
      ref={cardRef}
      layout="vanguard"
      design="material"
      tactile
      hoverEffect="medium"
      accentColor="#800020"
      name="Giulia Moretti"
      title="Managing Design Director"
      company="Atelier Bellini"
      avatarUrl="https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=400"
      phone="+39 02 5550 1842"
      email="giulia@atelierbellini.it"
      linkedin="https://www.linkedin.com/in/giuliamoretti/"
      instagram="@giuliamoretti.milano"
      scheduleUrl="https://calendly.com/giuliamoretti"
      scheduleLabel="Book a Studio Call"
      location="Milan, Italy"
      footerLogoHref="https://www.atelierbellini.it"
      qrCode={{
        enabled: true,
        target: 'vcard',
        display: 'toggle',
        allowTargetSwitch: true,
      }}
    />
  );
};`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 2. DESIGN VARIANT: MATERIAL + VANGUARD MOBILE CARD (MILAN, ITALY — FEMALE)
// ---------------------------------------------------------------------------
export const MaterialVanguardMobileCard: Story = {
  name: 'Material + Vanguard Mobile Card (Milan, Italy)',
  render: () => {
    const [status, setStatus] = useState(
      'Signature `layout="vanguard"` + `design="material"` with `#800020` angled header, floating avatar, and multi-target QR switcher.'
    );

    return (
      <div style={{ padding: '32px 24px', backgroundColor: '#f8fafc', borderRadius: '22px' }}>
        <BusinessCardTelemetryBar status={status} />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <BusinessCard
            layout="vanguard"
            design="material"
            tactile
            hoverEffect="medium"
            accentColor="#800020"
            name="Giulia Moretti"
            title="Managing Design Director"
            company="Atelier Bellini"
            avatarUrl={AVATAR_PRESET_CATALOG['Giulia Moretti (Milan, Italy)']}
            phone="+39 02 5550 1842"
            email="giulia@atelierbellini.it"
            linkedin="https://www.linkedin.com/in/giuliamoretti/"
            instagram="@giuliamoretti.milano"
            scheduleUrl="https://calendly.com/giuliamoretti"
            scheduleLabel="Book a Studio Call"
            location="Milan, Italy"
            footerLogoHref="https://www.atelierbellini.it"
            fontFamily="Inter, system-ui, sans-serif"
            qrCode={{
              enabled: true,
              target: 'vcard',
              display: 'toggle',
              allowTargetSwitch: true,
            }}
            onSaveContact={() => setStatus('Synthesized & downloaded giulia-moretti.vcf')}
            onShare={(url, method) => setStatus(`Shared "${url}" via ${method}`)}
            onContactClick={(contact, e) => {
              e.preventDefault();
              setStatus(`Clicked contact row: ${contact.label} (${contact.value})`);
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
          'Showcases `design="material"` with `layout="vanguard"`—featuring the floating top avatar, angled `#800020` burgundy brand header, copyable Italian phone/email rows, Calendly schedule link, and toggleable vCard/Social QR switcher.',
      },
      source: {
        code: `import React from 'react';
import { BusinessCard } from '@emeraldemperaur/mito-ui';

export const VanguardMobileCard = () => (
  <BusinessCard
    layout="vanguard"
    design="material"
    tactile
    hoverEffect="medium"
    accentColor="#800020"
    name="Giulia Moretti"
    title="Managing Design Director"
    company="Atelier Bellini"
    avatarUrl="https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=400"
    phone="+39 02 5550 1842"
    email="giulia@atelierbellini.it"
    linkedin="https://www.linkedin.com/in/giuliamoretti/"
    instagram="@giuliamoretti.milano"
    scheduleUrl="https://calendly.com/giuliamoretti"
    scheduleLabel="Book a Studio Call"
    location="Milan, Italy"
    footerLogoHref="https://www.atelierbellini.it"
    qrCode={{
      enabled: true,
      target: 'vcard',
      display: 'toggle',
      allowTargetSwitch: true,
    }}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 3. DESIGN VARIANT: SKEUOMORPHIC + TRUEGLASS HORIZONTAL (LAGOS, NIGERIA — FEMALE)
// ---------------------------------------------------------------------------
export const SkeuomorphicTrueGlassHorizontal: Story = {
  name: 'Skeuomorphic TrueGlass + Horizontal (Lagos, Nigeria)',
  render: () => {
    const [status, setStatus] = useState(
      'Widescreen `layout="horizontal"` + `design="skeuomorphic"` + `trueGlass` dark executive card with an inline LinkedIn QR code.'
    );

    return (
      <div
        style={{
          padding: '36px 24px',
          borderRadius: '24px',
          background:
            'radial-gradient(circle at 18% 24%, rgba(16, 185, 129, 0.34) 0%, transparent 45%), radial-gradient(circle at 82% 76%, rgba(56, 189, 248, 0.32) 0%, transparent 48%), linear-gradient(135deg, #070a12 0%, #0f172a 100%)',
        }}
      >
        <BusinessCardTelemetryBar darkMode status={status} />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <BusinessCard
            layout="horizontal"
            design="skeuomorphic"
            trueGlass
            darkMode
            darkAccentColor="#059669"
            tactile
            hoverEffect="subtle"
            name="Amara Okafor"
            title="Principal Systems Architect"
            company="Kora Cloud Labs"
            avatarUrl={AVATAR_PRESET_CATALOG['Amara Okafor (Lagos, Nigeria)']}
            bio="Architecting distributed fintech payment rails and zero-trust cloud infrastructure across West Africa."
            statusBadge="Available"
            phone="+234 809 555 0192"
            email="amara@koracloud.ng"
            linkedin="https://www.linkedin.com/in/amaraokafor"
            location="Victoria Island, Lagos"
            fontFamily="Inter, system-ui, sans-serif"
            qrCode={{
              enabled: true,
              target: 'linkedin',
              display: 'inline',
              size: 132,
            }}
            onSaveContact={() => setStatus('Downloaded amara-okafor.vcf')}
            onContactClick={(c, e) => {
              e.preventDefault();
              setStatus(`Activated ${c.label}: ${c.value}`);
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
          'Widescreen two-column `layout="horizontal"` executive card rendered with `design="skeuomorphic"`, `trueGlass`, `darkMode`, status badge, bio, and a permanently visible inline LinkedIn QR panel.',
      },
      source: {
        code: `import React from 'react';
import { BusinessCard } from '@emeraldemperaur/mito-ui';

export const HorizontalExecutiveCard = () => (
  <BusinessCard
    layout="horizontal"
    design="skeuomorphic"
    trueGlass
    darkMode
    darkAccentColor="#059669"
    tactile
    hoverEffect="subtle"
    name="Amara Okafor"
    title="Principal Systems Architect"
    company="Kora Cloud Labs"
    avatarUrl="https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=400"
    bio="Architecting distributed fintech payment rails and zero-trust cloud infrastructure across West Africa."
    statusBadge="Available"
    phone="+234 809 555 0192"
    email="amara@koracloud.ng"
    linkedin="https://www.linkedin.com/in/amaraokafor"
    location="Victoria Island, Lagos"
    qrCode={{
      enabled: true,
      target: 'linkedin',
      display: 'inline',
      size: 132,
    }}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 4. DESIGN VARIANT: NEUMORPHIC + COMPOUND EXECUTIVE (LONDON, UK — FEMALE)
// ---------------------------------------------------------------------------
export const NeumorphicCompositeExecutive: Story = {
  name: 'Neumorphic + Compound Executive (London, UK)',
  render: () => {
    const [isDark, setIsDark] = useState(false);
    const [status, setStatus] = useState(
      'Composed via `<BusinessCard.Root>` with `layout="executive"`, `design="neumorphic"`, and an explicit `<BusinessCard.QRCode target="email" />` slot.'
    );

    return (
      <div
        style={{
          padding: '36px 24px',
          borderRadius: '24px',
          backgroundColor: isDark ? '#1c212b' : '#e6ecf5',
          transition: 'background-color 0.3s ease',
        }}
      >
        <BusinessCardTelemetryBar
          darkMode={isDark}
          status={status}
          actions={
            <Button
              variant="material"
              darkMode={isDark}
              backgroundColor="#1e3a8a"
              darkBackgroundColor="#38bdf8"
              textColor="#ffffff"
              darkTextColor="#090d16"
              onClick={() => setIsDark((d) => !d)}
            >
              {isDark ? 'Switch to Porcelain Light' : 'Switch to Obsidian Dark'}
            </Button>
          }
        />

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <BusinessCard.Root
            layout="executive"
            design="neumorphic"
            darkMode={isDark}
            backgroundColor="#e6ecf5"
            darkBackgroundColor="#1c212b"
            accentColor="#1e3a8a"
            darkAccentColor="#3b82f6"
            tactile
            hoverEffect="pronounced"
            name="Charlotte Finch"
            title="Head of Product"
            company="Mayfair Systems"
            avatarUrl={AVATAR_PRESET_CATALOG['Charlotte Finch (London, UK)']}
            phone="+44 20 7946 0821"
            email="charlotte@mayfairsystems.co.uk"
            location="Canary Wharf, London"
            qrCode="email"
            fontFamily="Inter, system-ui, sans-serif"
            onSaveContact={() => setStatus('Downloaded charlotte-finch.vcf from composite card')}
            onContactClick={(c, e) => {
              e.preventDefault();
              setStatus(`Composite contact clicked: ${c.label} -> ${c.value}`);
            }}
          >
            <BusinessCard.Header />
            <div className="mito-bcard-main-col">
              <BusinessCard.ContactList />
              <BusinessCard.QRCode target="email" caption="Scan to email Charlotte directly" />
              <BusinessCard.Actions />
            </div>
          </BusinessCard.Root>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates full compound composition (`<BusinessCard.Root>`, `<BusinessCard.Header />`, `<BusinessCard.ContactList />`, `<BusinessCard.QRCode target="email" />`, `<BusinessCard.Actions />`) with `design="neumorphic"` and `layout="executive"` (flat-top header with inline avatar for dense grids).',
      },
      source: {
        code: `import React from 'react';
import { BusinessCard } from '@emeraldemperaur/mito-ui';

export const CompositeExecutiveCard = () => (
  <BusinessCard.Root
    layout="executive"
    design="neumorphic"
    accentColor="#1e3a8a"
    tactile
    hoverEffect="pronounced"
    name="Charlotte Finch"
    title="Head of Product"
    company="Mayfair Systems"
    avatarUrl="https://images.pexels.com/photos/1181686/pexels-photo-1181686.jpeg?auto=compress&cs=tinysrgb&w=400"
    phone="+44 20 7946 0821"
    email="charlotte@mayfairsystems.co.uk"
    location="Canary Wharf, London"
    qrCode="email"
  >
    <BusinessCard.Header />
    <div className="mito-bcard-main-col">
      <BusinessCard.ContactList />
      <BusinessCard.QRCode target="email" caption="Scan to email Charlotte directly" />
      <BusinessCard.Actions />
    </div>
  </BusinessCard.Root>
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 5. DESIGN VARIANT: OUTLINE + COMPACT DIRECTORY (ABUJA [1 MALE] & TURIN [FEMALE])
// ---------------------------------------------------------------------------
export const OutlineCompactDirectory: Story = {
  name: 'Outline + Compact Directory (Abuja & Turin)',
  render: () => {
    const [status, setStatus] = useState(
      'Zero-shadow `design="outline"` + `layout="compact"` international directory featuring quick-action chips, custom `footerLogo`, and monogram fallbacks.'
    );

    return (
      <div style={{ padding: '28px', backgroundColor: '#ffffff', borderRadius: '22px' }}>
        <BusinessCardTelemetryBar status={status} />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
            gap: '22px',
            justifyItems: 'center',
          }}
        >
          <BusinessCard
            layout="compact"
            design="outline"
            tactile
            hoverEffect="subtle"
            accentColor="#0f766e"
            name="Chidi Nwosu"
            title="Staff Security Engineer"
            company="Eko SecOps"
            statusBadge="On-Call"
            avatarUrl={AVATAR_PRESET_CATALOG['Chidi Nwosu (Abuja, Nigeria)']}
            phone="+234 803 555 0148"
            email="chidi@ekosecops.ng"
            location="Abuja, Nigeria"
            contacts={EXTRA_SECOPS_CONTACTS}
            footerLogo={
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.9rem' }}>
                <Icon name="layers" width="16" height="16" color="#0f766e" />
                <span>EKO SECOPS</span>
              </span>
            }
            qrCode={{ enabled: true, target: 'vcard', display: 'toggle', size: 132 }}
            fontFamily="Inter, system-ui, sans-serif"
            onContactClick={(c, e) => {
              e.preventDefault();
              setStatus(`Quick chip clicked for Chidi: ${c.label}`);
            }}
          />

          <BusinessCard
            layout="compact"
            design="outline"
            tactile
            hoverEffect="subtle"
            accentColor="#7c3aed"
            name="Chiara Conti"
            title="VP of Infrastructure"
            company="Navigli Cloud"
            statusBadge="Verified"
            phone="+39 011 5550 137"
            email="chiara@naviglicloud.it"
            linkedin="https://www.linkedin.com/in/chiaraconti"
            scheduleUrl="https://cal.com/chiaraconti"
            scheduleLabel="15m Intro"
            location="Turin, Italy"
            showFooterAccent={false}
            fontFamily="Inter, system-ui, sans-serif"
            onContactClick={(c, e) => {
              e.preventDefault();
              setStatus(`Quick chip clicked for Chiara: ${c.label}`);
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
          'Showcases `design="outline"` in streamlined `layout="compact"` mode—converting contact rows into pill chips alongside custom `contacts` (`github`, `x`), custom `footerLogo`, and automatic monogram initials (`CC`) when `avatarUrl` is omitted.',
      },
      source: {
        code: `import React from 'react';
import { BusinessCard, Icon } from '@emeraldemperaur/mito-ui';

export const CompactDirectoryCard = () => (
  <BusinessCard
    layout="compact"
    design="outline"
    tactile
    hoverEffect="subtle"
    accentColor="#0f766e"
    name="Chidi Nwosu"
    title="Staff Security Engineer"
    company="Eko SecOps"
    statusBadge="On-Call"
    phone="+234 803 555 0148"
    email="chidi@ekosecops.ng"
    location="Abuja, Nigeria"
    contacts={[
      { type: 'github', label: 'GitHub', value: 'github.com/ekosecops', href: 'https://github.com/ekosecops', external: true },
    ]}
    footerLogo={
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        <Icon name="layers" width="16" height="16" color="#0f766e" />
        <span>EKO SECOPS</span>
      </span>
    }
    qrCode={{ enabled: true, target: 'vcard', display: 'toggle', size: 132 }}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 6. STANDALONE ZERO-DEPENDENCY <BusinessCard.QRCode /> SHOWCASE
// ---------------------------------------------------------------------------
export const StandaloneQRCodeShowcase: Story = {
  name: 'Standalone <BusinessCard.QRCode />',
  render: () => (
    <div
      style={{
        padding: '28px',
        borderRadius: '22px',
        backgroundColor: '#090d16',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: '24px',
        color: '#f8fafc',
      }}
    >
      <BusinessCard.QRCode
        value="https://www.linkedin.com/in/amaraokafor"
        size={148}
        fgColor="#059669"
        bgColor="#ecfdf5"
        caption="Amara Okafor • LinkedIn"
        style={{ margin: 0, background: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.14)' }}
      />
      <BusinessCard.QRCode
        value="mailto:giulia@atelierbellini.it"
        size={148}
        fgColor="#800020"
        bgColor="#fff5f7"
        caption="Giulia Moretti • Email"
        style={{ margin: 0, background: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.14)' }}
      />
      <BusinessCard.QRCode
        value="tel:+442079460821"
        size={148}
        fgColor="#1e3a8a"
        bgColor="#eff6ff"
        caption="Charlotte Finch • UK Direct"
        style={{ margin: 0, background: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.14)' }}
      />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates mounting `<BusinessCard.QRCode />` standalone outside `<BusinessCard>` with explicit `value`, `size`, `fgColor`, `bgColor`, and `caption` props powered by the built-in ISO/IEC 18004 SVG encoder.',
      },
      source: {
        code: `import React from 'react';
import { BusinessCard } from '@emeraldemperaur/mito-ui';

export const BrandedStandaloneQR = () => (
  <BusinessCard.QRCode
    value="mailto:giulia@atelierbellini.it"
    size={148}
    fgColor="#800020"
    bgColor="#fff5f7"
    caption="Giulia Moretti • Email"
  />
);`,
      },
    },
  },
};