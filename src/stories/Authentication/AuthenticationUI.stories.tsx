import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import {
  AuthenticationUI,
  OTPAuthentication,
  type AuthenticationUIProps,
  type AuthFederationProvider,
  type AuthCustomField,
  type AuthPasswordPolicy,
  type AuthCredentials,
  type AuthSecurityMetadata,
  type BuiltInSocialProvider,
} from './AuthenticationUI';
import { Button } from '../Buttons/Button';
import '../../styles/fonts.scss';
import BlobLogo from '../Navigation/DripLogo';

// ---------------------------------------------------------------------------
// SHARED BRAND ARTWORK PRESETS & CATALOGS
// Mapped via Storybook `argTypes.brandImage.mapping` so Controls never dump
// raw URL-encoded SVG strings into a giant textarea.
// ---------------------------------------------------------------------------
const NEBULA_SHOWCASE_ARTWORK = `data:image/svg+xml;utf8,${encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1400" viewBox="0 0 1200 1400">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#090d16"/>
        <stop offset="48%" stop-color="#1e1b4b"/>
        <stop offset="100%" stop-color="#0f172a"/>
      </linearGradient>
      <radialGradient id="orb1" cx="25%" cy="25%" r="55%">
        <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.48"/>
        <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="orb2" cx="80%" cy="75%" r="55%">
        <stop offset="0%" stop-color="#800020" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#800020" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="1400" fill="url(#bg)"/>
    <rect width="1200" height="1400" fill="url(#orb1)"/>
    <rect width="1200" height="1400" fill="url(#orb2)"/>
    <g stroke="rgba(255,255,255,0.06)" stroke-width="1">
      <line x1="0" y1="280" x2="1200" y2="280"/>
      <line x1="0" y1="560" x2="1200" y2="560"/>
      <line x1="0" y1="840" x2="1200" y2="840"/>
      <line x1="0" y1="1120" x2="1200" y2="1120"/>
      <line x1="300" y1="0" x2="300" y2="1400"/>
      <line x1="600" y1="0" x2="600" y2="1400"/>
      <line x1="900" y1="0" x2="900" y2="1400"/>
    </g>
  </svg>
`)}`;

const CRIMSON_SHOWCASE_ARTWORK = `data:image/svg+xml;utf8,${encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1400" viewBox="0 0 1200 1400">
    <defs>
      <linearGradient id="cbg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#14050c"/>
        <stop offset="52%" stop-color="#4c0519"/>
        <stop offset="100%" stop-color="#090d16"/>
      </linearGradient>
      <radialGradient id="corb" cx="70%" cy="30%" r="60%">
        <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.32"/>
        <stop offset="100%" stop-color="#fbbf24" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="1400" fill="url(#cbg)"/>
    <rect width="1200" height="1400" fill="url(#corb)"/>
  </svg>
`)}`;

const BRAND_IMAGE_PRESETS: Record<string, string> = {
  'Mito Nebula Mesh (Preset)': NEBULA_SHOWCASE_ARTWORK,
  'Crimson Executive Mesh (Preset)': CRIMSON_SHOWCASE_ARTWORK,
  'None (Solid Slate)': '',
};

const PROVIDER_CATALOG: Record<BuiltInSocialProvider, AuthFederationProvider> = {
  google: { id: 'google', label: 'Google', scopes: ['openid', 'email', 'profile'] },
  github: { id: 'github', label: 'GitHub', scopes: ['read:user', 'user:email'] },
  microsoft: { id: 'microsoft', label: 'Entra ID', scopes: ['openid', 'User.Read'] },
  apple: { id: 'apple', label: 'Apple', scopes: ['name', 'email'] },
  facebook: { id: 'facebook', label: 'Facebook', scopes: ['public_profile', 'email'] },
  sso: { id: 'sso', label: 'SAML SSO', scopes: ['enterprise:sso'] },
};

const ALL_SOCIAL_PROVIDERS: AuthFederationProvider[] = Object.values(PROVIDER_CATALOG);

type CustomFieldPresetKey = 'fullName' | 'organization' | 'phone' | 'inviteCode';

const CUSTOM_FIELD_CATALOG: Record<CustomFieldPresetKey, AuthCustomField> = {
  fullName: {
    name: 'fullName',
    label: 'Full Name',
    type: 'text',
    required: true,
    visibleIn: 'signup',
    autoComplete: 'name',
  },
  organization: {
    name: 'organization',
    label: 'Organization / Workspace',
    type: 'text',
    required: false,
    visibleIn: 'signup',
    autoComplete: 'organization',
  },
  phone: {
    name: 'phone',
    label: 'Mobile Number',
    type: 'tel',
    required: false,
    visibleIn: 'signup',
    autoComplete: 'tel',
  },
  inviteCode: {
    name: 'inviteCode',
    label: 'Enterprise Invite Code',
    type: 'text',
    required: false,
    visibleIn: 'both',
    autoComplete: 'off',
  },
};

const DEFAULT_CUSTOM_FIELDS: AuthCustomField[] = [
  CUSTOM_FIELD_CATALOG.fullName,
  CUSTOM_FIELD_CATALOG.organization,
];

const DEFAULT_PASSWORD_POLICY: AuthPasswordPolicy = {
  minLength: 8,
  requireUppercase: true,
  requireNumber: true,
  requireSpecialChar: false,
};

const AuthTelemetryBar: React.FC<{
  status: string;
  darkMode?: boolean;
  action?: React.ReactNode;
}> = ({ status, darkMode = false, action }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '12px',
      padding: '10px 20px',
      fontSize: '0.8rem',
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      backgroundColor: darkMode ? '#090d16' : '#f1f5f9',
      color: darkMode ? '#cbd5e1' : '#334155',
      borderBottom: darkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0',
    }}
  >
    <div>
      <strong style={{ color: darkMode ? '#38bdf8' : '#2563eb' }}>[Auth Telemetry]:</strong> {status}
    </div>
    {action}
  </div>
);

const formatMetaSummary = (action: string, creds?: AuthCredentials, meta?: AuthSecurityMetadata) => {
  const m = creds?.metadata || meta;
  const parts = [
    action,
    creds?.email ? `id="${creds.email}"` : null,
    m?.authFramework ? `framework=${m.authFramework}` : null,
    m?.tenantId ? `tenant=${m.tenantId}` : null,
    m?.pkce ? `PKCE=${m.pkce.codeChallengeMethod}(${m.pkce.codeChallenge.slice(0, 10)}…)` : null,
    m?.passwordHash ? `HMAC=${m.passwordHash.slice(0, 12)}…` : null,
    m?.csrfToken ? `CSRF=✓` : null,
  ].filter(Boolean);
  return parts.join(' • ');
};

// ---------------------------------------------------------------------------
// STORYBOOK META CONFIGURATION (ERGONOMIC VIRTUAL CONTROLS — ZERO RAW JSON)
// ---------------------------------------------------------------------------
export interface AuthenticationUIStoryProps extends AuthenticationUIProps {
  brandLightColor?: string;
  brandDarkColor?: string;
  enabledProviders?: BuiltInSocialProvider[];
  enabledCustomFields?: CustomFieldPresetKey[];
  pwdMinLength?: number;
  pwdRequireUppercase?: boolean;
  pwdRequireNumber?: boolean;
  pwdRequireSpecialChar?: boolean;
}

const meta: Meta<AuthenticationUIStoryProps> = {
  title: 'Identity/AuthenticationUI',
  component: AuthenticationUI as React.ComponentType<any>,
  subcomponents: {
    OTPAuthentication: OTPAuthentication as React.ComponentType<any>,
  },
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      story: { inline: true },
      description: {
        component:
          'Enterprise-grade, framework-agnostic authentication orchestrator supporting **Chaimara** split-screen, **Prometheus** CSS-Grid sliding dual-panel, and **Card** layouts. Features automatic YIQ button contrast calculation, full microcopy/i18n localization props, zero-dependency Web Crypto security (**RFC 7636 OAuth2 PKCE `S256`**, **HMAC-SHA256 client password hashing**, **AES-GCM encrypted session storage**), segmented **OTP verification**, 6 built-in social/SSO identity providers, and priority-driven `onPositive`/`onNegative` gate resolution.',
      },
    },
  },
  argTypes: {
    // ----------------------------------------------------------------------
    // 1. LAYOUT & ARCHITECTURAL DESIGN
    // ----------------------------------------------------------------------
    layout: {
      control: 'inline-radio',
      options: ['chaimara', 'prometheus', 'card'],
      description:
        "Structural layout mode (`'chaimara'` executive split-screen, `'prometheus'` 3D sliding dual-panel box, or `'card'` centered portal).",
      table: {
        category: 'Layout & Design Architecture',
        defaultValue: { summary: "'chaimara'" },
        type: { summary: "'chaimara' | 'prometheus' | 'card'" },
      },
    },
    design: {
      control: 'select',
      options: ['material', 'outline', 'neumorphic', 'skeuomorphic'],
      description: 'Enterprise architectural design variant governing surface depth, borders, and tactile inputs.',
      table: {
        category: 'Layout & Design Architecture',
        defaultValue: { summary: "'neumorphic'" },
        type: { summary: "'material' | 'outline' | 'neumorphic' | 'skeuomorphic'" },
      },
    },
    variant: {
      control: 'select',
      options: ['material', 'outline', 'neumorphic', 'skeuomorphic'],
      description: 'Backwards-compatible alias for `design`. When `design` is explicitly passed, `design` takes precedence.',
      table: {
        category: 'Layout & Design Architecture',
        type: { summary: "'material' | 'outline' | 'neumorphic' | 'skeuomorphic'" },
      },
    },
    trueGlass: {
      control: 'boolean',
      description:
        'Toggles ultra-translucent Apotheosis frosted glassmorphism (`backdrop-filter: blur(24px)`, 1px glass rims, and fractal noise grain).',
      table: {
        category: 'Layout & Design Architecture',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    dropShadow: {
      control: 'text',
      description: 'Explicit CSS `box-shadow` override applied to the primary authentication container.',
      table: {
        category: 'Layout & Design Architecture',
        type: { summary: 'string' },
      },
    },
    fontFamily: {
      control: 'text',
      description: 'Custom CSS font-family string applied across all authentication typography.',
      table: {
        category: 'Typography',
        defaultValue: { summary: '"Bodoni Moda Variable", -apple-system, sans-serif' },
        type: { summary: 'string' },
      },
    },

    // ----------------------------------------------------------------------
    // 2. THEME & COLOR OVERRIDES
    // ----------------------------------------------------------------------
    darkMode: {
      control: 'boolean',
      description: 'Force dark mode rendering independent of global UI context or OS preference.',
      table: { category: 'Theming: Global', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    darkModeColors: {
      control: false,
      description: 'Dynamic light/dark mode brand accent color mapping overriding global context tokens.',
      table: { category: 'Theming: Global', type: { summary: '{ light: string; dark: string }' } },
    },
    brandLightColor: {
      name: 'darkModeColors.light',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.light`.',
      table: { category: 'Theming: Global', type: { summary: 'string' } },
    },
    brandDarkColor: {
      name: 'darkModeColors.dark',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.dark`.',
      table: { category: 'Theming: Global', type: { summary: 'string' } },
    },
    errorColor: {
      control: 'color',
      description: 'Explicit error alert banner and border color override (propagates to embedded OTP alerts).',
      table: { category: 'Theming: Global', defaultValue: { summary: "'#ef4444'" }, type: { summary: 'string' } },
    },
    primaryColor: {
      control: 'color',
      description: 'Primary accent color override for buttons, focus rings, and active highlights in light mode.',
      table: { category: 'Theming: Light Mode', type: { summary: 'string' } },
    },
    buttonTextColor: {
      control: 'color',
      description: 'Explicit primary submit button text color override in light mode (auto-contrasted via YIQ luminance when omitted).',
      table: { category: 'Theming: Light Mode', type: { summary: 'string' } },
    },
    backgroundColor: {
      control: 'color',
      description: 'Explicit surface background color override for light mode contexts.',
      table: { category: 'Theming: Light Mode', type: { summary: 'string' } },
    },
    textColor: {
      control: 'color',
      description: 'Explicit primary text color override for light mode contexts.',
      table: { category: 'Theming: Light Mode', type: { summary: 'string' } },
    },
    mutedTextColor: {
      control: 'color',
      description: 'Explicit secondary/subtitle muted text color override for light mode contexts.',
      table: { category: 'Theming: Light Mode', type: { summary: 'string' } },
    },
    darkPrimaryColor: {
      control: 'color',
      description: 'Primary accent color override specifically for dark mode contexts.',
      table: { category: 'Theming: Dark Mode', type: { summary: 'string' } },
    },
    darkButtonTextColor: {
      control: 'color',
      description: 'Explicit primary submit button text color override in dark mode (auto-contrasted via YIQ luminance when omitted).',
      table: { category: 'Theming: Dark Mode', type: { summary: 'string' } },
    },
    darkBackgroundColor: {
      control: 'color',
      description: 'Explicit surface background color override specifically for dark mode contexts.',
      table: { category: 'Theming: Dark Mode', type: { summary: 'string' } },
    },
    darkTextColor: {
      control: 'color',
      description: 'Explicit primary text color override specifically for dark mode contexts.',
      table: { category: 'Theming: Dark Mode', type: { summary: 'string' } },
    },
    darkMutedTextColor: {
      control: 'color',
      description: 'Explicit secondary/subtitle muted text color override specifically for dark mode contexts.',
      table: { category: 'Theming: Dark Mode', type: { summary: 'string' } },
    },

    // ----------------------------------------------------------------------
    // 3. 3D EXTRUSION (NEUMORPHIC / SKEUOMORPHIC)
    // ----------------------------------------------------------------------
    elevation: {
      control: { type: 'range', min: 2, max: 24, step: 1 },
      description: 'Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic shadow spread and offset.',
      table: { category: '3D Extrusion (Neu/Skeuo)', defaultValue: { summary: '12' }, type: { summary: 'number' } },
    },
    neuIntensity: {
      control: { type: 'range', min: 0.1, max: 2, step: 0.1 },
      description: 'Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity.',
      table: { category: '3D Extrusion (Neu/Skeuo)', defaultValue: { summary: '1' }, type: { summary: 'number' } },
    },
    lightSource: {
      control: 'select',
      options: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
      description: 'Global lighting direction dictating X/Y shadow trajectories for Neumorphic and Skeuomorphic surfaces.',
      table: {
        category: '3D Extrusion (Neu/Skeuo)',
        defaultValue: { summary: "'top-left'" },
        type: { summary: "'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'" },
      },
    },

    // ----------------------------------------------------------------------
    // 4. BRANDING & 4-WAY LOGO INJECTION (FIXED CONTROLS)
    // ----------------------------------------------------------------------
    brandNode: {
      control: false,
      description: 'Custom ReactNode that completely overrides the default `brandImage`, `brandLogo`, `brandTitle`, and `brandSubtitle` showcase section.',
      table: { category: 'Branding & Logo', type: { summary: 'ReactNode' } },
    },
    brandImage: {
      control: 'select',
      options: Object.keys(BRAND_IMAGE_PRESETS),
      mapping: BRAND_IMAGE_PRESETS,
      description:
        'Background artwork URL displayed in the Chaimara split-screen brand panel. Mapped to curated presets in Storybook to avoid raw Data-URI text clutter (accepts any image URL string in code).',
      table: {
        category: 'Branding & Logo',
        defaultValue: { summary: "'/assets/default-bg.jpg'" },
        type: { summary: 'string' },
      },
    },
    brandLogo: {
      control: 'text',
      description: 'Secondary image URL rendered inside the default brand showcase section.',
      table: { category: 'Branding & Logo', type: { summary: 'string' } },
    },
    brandTitle: {
      control: 'text',
      description: 'Primary brand headline rendered inside the brand showcase section.',
      table: { category: 'Branding & Logo', defaultValue: { summary: "'Chímaira'" }, type: { summary: 'ReactNode' } },
    },
    brandSubtitle: {
      control: 'text',
      description: 'Secondary brand eyebrow or tagline rendered inside the brand showcase section.',
      table: { category: 'Branding & Logo', defaultValue: { summary: "'BUILT BY MITO UI'" }, type: { summary: 'ReactNode' } },
    },
    brandPanelTextColor: {
      control: 'color',
      description: 'Text color override for the Chaimara brand showcase panel.',
      table: { category: 'Branding & Logo', defaultValue: { summary: "'#ffffff'" }, type: { summary: 'string' } },
    },
    brandOverlayColor: {
      control: 'text',
      description: 'CSS background or `linear-gradient(...)` override for the Chaimara brand image overlay scrim.',
      table: { category: 'Branding & Logo', type: { summary: 'string' } },
    },
    logo: {
      control: false,
      description: 'ReactNode logo icon injected directly into the form header block.',
      table: { category: 'Branding & Logo', type: { summary: 'ReactNode' } },
    },
    logoWidth: {
      control: { type: 'range', min: 16, max: 96, step: 2 },
      description: "Explicit width applied to the injected `logo` container (accepts `number` in px or CSS `string` like `'44px'` in code).",
      table: {
        category: 'Branding & Logo',
        defaultValue: { summary: '32' },
        type: { summary: 'string | number' },
      },
    },
    logoHeight: {
      control: { type: 'range', min: 16, max: 96, step: 2 },
      description: "Explicit height applied to the injected `logo` container (accepts `number` in px or CSS `string` like `'44px'` in code).",
      table: {
        category: 'Branding & Logo',
        defaultValue: { summary: '32' },
        type: { summary: 'string | number' },
      },
    },
    logoPosition: {
      control: 'inline-radio',
      options: ['top', 'bottom', 'left', 'right'],
      description: "Controls the placement of the injected `logo` relative to the form title (`'top'`, `'bottom'`, `'left'`, `'right'`).",
      table: {
        category: 'Branding & Logo',
        defaultValue: { summary: "'top'" },
        type: { summary: "'top' | 'bottom' | 'left' | 'right'" },
      },
    },

    // ----------------------------------------------------------------------
    // 5. LOCALIZATION & FORM MICROCOPY
    // ----------------------------------------------------------------------
    signInText: {
      control: 'text',
      description: 'Custom heading text rendered in the form header during Sign In mode.',
      table: { category: 'Localization & Microcopy', defaultValue: { summary: "'Sign In'" }, type: { summary: 'ReactNode' } },
    },
    signUpText: {
      control: 'text',
      description: 'Custom heading text rendered in the form header during Sign Up mode.',
      table: { category: 'Localization & Microcopy', defaultValue: { summary: "'Create Account'" }, type: { summary: 'ReactNode' } },
    },
    SignUpText: {
      control: 'text',
      description: 'Convenience PascalCase alias for `signUpText` (`signUpText` takes precedence when both are provided).',
      table: { category: 'Localization & Microcopy', type: { summary: 'ReactNode' } },
    },
    signInSubtitle: {
      control: 'text',
      description: 'Custom subtitle rendered beneath the form title during Sign In mode.',
      table: {
        category: 'Localization & Microcopy',
        defaultValue: { summary: "'Authenticate to access your workspace.'" },
        type: { summary: 'ReactNode' },
      },
    },
    signUpSubtitle: {
      control: 'text',
      description: 'Custom subtitle rendered beneath the form title during Sign Up mode.',
      table: {
        category: 'Localization & Microcopy',
        defaultValue: { summary: "'Enter your details to provision access.'" },
        type: { summary: 'ReactNode' },
      },
    },
    signInPrompt: {
      control: 'text',
      description: 'Prompt copy asking existing users if they already have an account.',
      table: { category: 'Localization & Microcopy', defaultValue: { summary: "'Have an account?'" }, type: { summary: 'ReactNode' } },
    },
    signUpPrompt: {
      control: 'text',
      description: 'Prompt copy asking new users if they need an account.',
      table: { category: 'Localization & Microcopy', defaultValue: { summary: "'Need an account?'" }, type: { summary: 'ReactNode' } },
    },
    signInBtnText: {
      control: 'text',
      description: 'Custom label for Sign In submit and mode-switch buttons.',
      table: { category: 'Localization & Microcopy', defaultValue: { summary: "'Sign In'" }, type: { summary: 'ReactNode' } },
    },
    signUpBtnText: {
      control: 'text',
      description: 'Custom label for Sign Up submit and mode-switch buttons.',
      table: { category: 'Localization & Microcopy', defaultValue: { summary: "'Sign Up'" }, type: { summary: 'ReactNode' } },
    },
    processingText: {
      control: 'text',
      description: 'Custom text rendered on the submit button while an authentication request is processing.',
      table: { category: 'Localization & Microcopy', defaultValue: { summary: "'Processing...'" }, type: { summary: 'ReactNode' } },
    },
    dividerText: {
      control: 'text',
      description: 'Custom divider label displayed between federated social buttons and credential inputs.',
      table: { category: 'Localization & Microcopy', type: { summary: 'ReactNode' } },
    },
    identifierPlaceholder: {
      control: 'text',
      description: 'Custom placeholder override for the primary email/username input field.',
      table: { category: 'Localization & Microcopy', type: { summary: 'string' } },
    },
    passwordPlaceholder: {
      control: 'text',
      description: 'Custom placeholder override for the password input field.',
      table: { category: 'Localization & Microcopy', defaultValue: { summary: "'Password'" }, type: { summary: 'string' } },
    },
    confirmPasswordPlaceholder: {
      control: 'text',
      description: 'Custom placeholder override for the confirm password input field.',
      table: { category: 'Localization & Microcopy', defaultValue: { summary: "'Confirm Password'" }, type: { summary: 'string' } },
    },
    showPasswordText: {
      control: 'text',
      description: 'Custom label for the button revealing the password in plain text.',
      table: { category: 'Localization & Microcopy', defaultValue: { summary: "'Show'" }, type: { summary: 'ReactNode' } },
    },
    hidePasswordText: {
      control: 'text',
      description: 'Custom label for the button masking the password text.',
      table: { category: 'Localization & Microcopy', defaultValue: { summary: "'Hide'" }, type: { summary: 'ReactNode' } },
    },
    showRememberMe: {
      control: 'boolean',
      description: 'Renders the "Remember session" checkbox allowing users to toggle persistent vs. session-scoped storage.',
      table: { category: 'Localization & Microcopy', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    rememberSessionText: {
      control: 'text',
      description: 'Custom label rendered beside the Remember Me checkbox.',
      table: { category: 'Localization & Microcopy', defaultValue: { summary: "'Remember session'" }, type: { summary: 'ReactNode' } },
    },
    showForgotPassword: {
      control: 'boolean',
      description: 'Controls visibility of the Forgot Password button when `onForgotPassword` is provided.',
      table: { category: 'Localization & Microcopy', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },
    forgotPasswordText: {
      control: 'text',
      description: 'Custom label rendered inside the Forgot Password trigger button.',
      table: { category: 'Localization & Microcopy', defaultValue: { summary: "'Forgot password?'" }, type: { summary: 'ReactNode' } },
    },

    // ----------------------------------------------------------------------
    // 6. AUTH FRAMEWORKS, FEDERATION, CUSTOM FIELDS & PASSWORD POLICY
    // ----------------------------------------------------------------------
    authFramework: {
      control: 'select',
      options: ['basic', 'firebase', 'cognito', 'vercel', 'aspnet-core', 'oauth2'],
      description: 'Target backend authentication framework semantics forwarded in `AuthSecurityMetadata`.',
      table: {
        category: 'Auth Frameworks & OTP',
        defaultValue: { summary: "'basic'" },
        type: { summary: "'basic' | 'firebase' | 'cognito' | 'vercel' | 'aspnet-core' | 'oauth2'" },
      },
    },
    identifierType: {
      control: 'inline-radio',
      options: ['email', 'username', 'email-or-username'],
      description: "Controls whether the primary identifier input accepts `'email'`, `'username'`, or `'email-or-username'`.",
      table: {
        category: 'Auth Frameworks & OTP',
        defaultValue: { summary: "'email'" },
        type: { summary: "'email' | 'username' | 'email-or-username'" },
      },
    },
    defaultMode: {
      control: 'inline-radio',
      options: ['signin', 'signup', 'otp'],
      description: "Initial form mode when mounted (`'signin'`, `'signup'`, or `'otp'`).",
      table: {
        category: 'Auth Frameworks & OTP',
        defaultValue: { summary: "'signin'" },
        type: { summary: "'signin' | 'signup' | 'otp'" },
      },
    },
    otpAuthentication: {
      control: 'boolean',
      description: 'Launches directly into or enables the segmented enterprise OTP Authentication prompt flow.',
      table: { category: 'Auth Frameworks & OTP', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    otpLength: {
      control: { type: 'range', min: 4, max: 8, step: 1 },
      description: 'Number of segmented character cells displayed during OTP verification (clamped between 4 and 8).',
      table: { category: 'Auth Frameworks & OTP', defaultValue: { summary: '6' }, type: { summary: 'number' } },
    },
    autoSubmitOTP: {
      control: 'boolean',
      description: 'Automatically submits the OTP verification request once all `otpLength` cells are filled.',
      table: { category: 'Auth Frameworks & OTP', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    otpResendCooldown: {
      control: { type: 'number', min: 5, max: 120, step: 5 },
      description: 'Cooldown in seconds before the user can trigger another OTP resend.',
      table: { category: 'Auth Frameworks & OTP', defaultValue: { summary: '30' }, type: { summary: 'number' } },
    },
    otpBrandColor: {
      control: 'text',
      description: 'Optional CSS color or `linear-gradient(...)` forwarded to the embedded/standalone `OTPAuthentication` header.',
      table: { category: 'Auth Frameworks & OTP', type: { summary: 'string' } },
    },
    signInVerificationCode: {
      control: 'boolean',
      description: 'Enforces an OTP verification step after a successful Sign In when `res.requiresVerification` is `true`.',
      table: { category: 'Auth Frameworks & OTP', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    signUpVerificationCode: {
      control: 'boolean',
      description: 'Enforces an OTP verification step after a successful Sign Up when `res.requiresVerification` is `true`.',
      table: { category: 'Auth Frameworks & OTP', defaultValue: { summary: 'true' }, type: { summary: 'boolean' } },
    },

    // --- FLATTENED VIRTUAL CONTROLS FOR PROVIDERS, CUSTOM FIELDS & PASSWORD POLICY ---
    providers: {
      control: false,
      description:
        'Array of federated OAuth2/OIDC/Social providers (`google`, `github`, `microsoft`, `apple`, `facebook`, `sso`, or custom). Use the **`providers (toggle)`** checkboxes below to interactively add/remove providers without editing raw JSON.',
      table: { category: 'Federation, Fields & Policy', defaultValue: { summary: '[]' }, type: { summary: 'AuthFederationProvider[]' } },
    },
    enabledProviders: {
      name: 'providers (toggle)',
      control: 'inline-check',
      options: ['google', 'github', 'microsoft', 'apple', 'facebook', 'sso'],
      description: 'Interactive multi-select mapping directly to `providers` (`AuthFederationProvider[]`).',
      table: {
        category: 'Federation, Fields & Policy',
        type: { summary: "Array<'google' | 'github' | 'microsoft' | 'apple' | 'facebook' | 'sso'>" },
      },
    },
    customFields: {
      control: false,
      description:
        'Additional declarative fields appended to the form (`AuthCustomField[]`). Switch to **Sign Up** mode and toggle **`customFields (toggle)`** below to test live.',
      table: { category: 'Federation, Fields & Policy', defaultValue: { summary: '[]' }, type: { summary: 'AuthCustomField[]' } },
    },
    enabledCustomFields: {
      name: 'customFields (toggle)',
      control: 'inline-check',
      options: ['fullName', 'organization', 'phone', 'inviteCode'],
      description:
        'Interactive multi-select mapping to preset `AuthCustomField` definitions (`fullName`, `organization`, `phone` in Sign Up; `inviteCode` in both).',
      table: {
        category: 'Federation, Fields & Policy',
        type: { summary: "Array<'fullName' | 'organization' | 'phone' | 'inviteCode'>" },
      },
    },
    passwordPolicy: {
      control: false,
      description:
        'Client-side password complexity rules enforced during Sign Up. Controlled via the 4 **`passwordPolicy.*`** toggles below.',
      table: { category: 'Federation, Fields & Policy', type: { summary: 'AuthPasswordPolicy' } },
    },
    pwdMinLength: {
      name: 'passwordPolicy.minLength',
      control: { type: 'range', min: 6, max: 24, step: 1 },
      description: 'Minimum character length required during Sign Up.',
      table: { category: 'Federation, Fields & Policy', defaultValue: { summary: '8' }, type: { summary: 'number' } },
    },
    pwdRequireUppercase: {
      name: 'passwordPolicy.requireUppercase',
      control: 'boolean',
      description: 'Requires at least one uppercase character (`A-Z`) during Sign Up.',
      table: { category: 'Federation, Fields & Policy', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    pwdRequireNumber: {
      name: 'passwordPolicy.requireNumber',
      control: 'boolean',
      description: 'Requires at least one numeric digit (`0-9`) during Sign Up.',
      table: { category: 'Federation, Fields & Policy', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    pwdRequireSpecialChar: {
      name: 'passwordPolicy.requireSpecialChar',
      control: 'boolean',
      description: 'Requires at least one symbol (`!@#$...`) during Sign Up.',
      table: { category: 'Federation, Fields & Policy', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },

    // ----------------------------------------------------------------------
    // 7. SECURITY, CRYPTOGRAPHY & SESSION PERSISTENCE
    // ----------------------------------------------------------------------
    hashKey: {
      control: 'text',
      description: 'Optional HMAC-SHA256 secret/salt key used to compute `metadata.passwordHash` via Web Crypto prior to invoking auth callbacks.',
      table: { category: 'Security, Crypto & Session', type: { summary: 'string' } },
    },
    omitRawPasswordWhenHashed: {
      control: 'boolean',
      description: 'When `true` alongside `hashKey`, clears the plaintext `password` field in `AuthCredentials` so only `metadata.passwordHash` is emitted.',
      table: { category: 'Security, Crypto & Session', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    encryptionKey: {
      control: 'text',
      description: 'Optional passphrase used to AES-GCM encrypt persisted session tokens/envelopes in browser storage via Web Crypto.',
      table: { category: 'Security, Crypto & Session', type: { summary: 'string' } },
    },
    claims: {
      control: false,
      description: 'Custom JWT, OIDC, or ASP.NET Core identity claims attached to `AuthSecurityMetadata` and persisted session state.',
      table: { category: 'Security, Crypto & Session', type: { summary: 'Record<string, unknown>' } },
    },
    tenantId: {
      control: 'text',
      description: 'Multi-tenant identifier forwarded in `AuthSecurityMetadata` (e.g., Cognito User Pool, Azure Entra Tenant, ASP.NET Tenant).',
      table: { category: 'Security, Crypto & Session', type: { summary: 'string' } },
    },
    scopes: {
      control: 'check',
      options: ['openid', 'profile', 'email', 'offline_access', 'User.Read'],
      description: "OAuth2 / OIDC permission scopes requested during authentication (e.g., `['openid', 'profile', 'email']`).",
      table: { category: 'Security, Crypto & Session', type: { summary: 'string[]' } },
    },
    csrfToken: {
      control: 'text',
      description: 'Anti-forgery / CSRF token injected as a hidden `__RequestVerificationToken` input and attached to `AuthSecurityMetadata`.',
      table: { category: 'Security, Crypto & Session', type: { summary: 'string' } },
    },
    pkce: {
      control: 'boolean',
      description: 'Automatically generates RFC 7636 OAuth2 PKCE (`codeVerifier`, `codeChallenge` S256, `state`) via Web Crypto and attaches it to `metadata.pkce`.',
      table: { category: 'Security, Crypto & Session', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    persistSession: {
      control: 'select',
      options: [false, true, 'localStorage', 'sessionStorage', 'cookie'],
      description:
        "Persists authenticated session envelopes to `'localStorage'`, `'sessionStorage'`, `'cookie'`, `false` (disabled), or `true` (auto-selects via Remember Me).",
      table: {
        category: 'Security, Crypto & Session',
        defaultValue: { summary: 'false' },
        type: { summary: "boolean | 'localStorage' | 'sessionStorage' | 'cookie'" },
      },
    },
    storageKey: {
      control: 'text',
      description: 'Browser storage key name used when `persistSession` is active.',
      table: { category: 'Security, Crypto & Session', defaultValue: { summary: "'mito_auth_session'" }, type: { summary: 'string' } },
    },

    // ----------------------------------------------------------------------
    // 8. AUTHENTICATION LIFECYCLE HANDLERS
    // ----------------------------------------------------------------------
    onSignIn: {
      control: false,
      description: 'Handler invoked on Sign In submission. Receives `AuthCredentials` and returns an `AuthResult` (or Promise).',
      table: { category: 'Lifecycle Handlers', type: { summary: '(credentials: AuthCredentials) => Promise<AuthResult> | AuthResult' } },
    },
    onSignUp: {
      control: false,
      description: 'Handler invoked on Sign Up submission. Receives `AuthCredentials` and returns an `AuthResult` (or Promise).',
      table: { category: 'Lifecycle Handlers', type: { summary: '(credentials: AuthCredentials) => Promise<AuthResult> | AuthResult' } },
    },
    onVerifyCode: {
      control: false,
      description: 'Handler invoked when submitting the segmented OTP verification code. Returns an `AuthResult` (or Promise).',
      table: { category: 'Lifecycle Handlers', type: { summary: '(credentials: AuthCredentials) => Promise<AuthResult> | AuthResult' } },
    },
    onFederatedAuth: {
      control: false,
      description: 'Handler invoked when a federated provider button (`google`, `github`, `microsoft`, `apple`, `facebook`, `sso`) is clicked.',
      table: {
        category: 'Lifecycle Handlers',
        type: { summary: '(provider: AuthFederationProvider, metadata: AuthSecurityMetadata) => Promise<AuthResult | void> | AuthResult | void' },
      },
    },
    onResendCode: {
      control: false,
      description: 'Handler invoked when requesting a fresh OTP code.',
      table: { category: 'Lifecycle Handlers', type: { summary: '(identifier: string) => Promise<void> | void' } },
    },
    onForgotPassword: {
      control: false,
      description: 'Handler invoked when the user clicks the Forgot Password trigger.',
      table: { category: 'Lifecycle Handlers', type: { summary: '(identifier: string) => Promise<void> | void' } },
    },

    // ----------------------------------------------------------------------
    // 9. CONDITIONAL GATE RESOLUTION & ROUTING
    // ----------------------------------------------------------------------
    onPositive: {
      control: 'boolean',
      description: 'Forces or signals positive gate resolution, rendering `onPositiveNode` (priority) or redirecting to `onPositivePath`.',
      table: { category: 'Conditional Gate & Routing', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    onPositivePath: {
      control: 'text',
      description: 'Destination URL or route path navigated to upon positive resolution when `onPositiveNode` is not provided.',
      table: { category: 'Conditional Gate & Routing', type: { summary: 'string' } },
    },
    onPositiveNode: {
      control: false,
      description: 'ReactNode rendered upon positive resolution. Takes strict priority over `onPositivePath` when both are provided.',
      table: { category: 'Conditional Gate & Routing', type: { summary: 'ReactNode' } },
    },
    onNegative: {
      control: 'boolean',
      description: 'Forces or signals negative gate resolution, rendering `onNegativeNode` (priority) or redirecting to `onNegativePath`.',
      table: { category: 'Conditional Gate & Routing', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    onNegativePath: {
      control: 'text',
      description: 'Destination URL or route path navigated to upon negative resolution when `onNegativeNode` is not provided.',
      table: { category: 'Conditional Gate & Routing', type: { summary: 'string' } },
    },
    onNegativeNode: {
      control: false,
      description: 'ReactNode rendered upon negative resolution. Takes strict priority over `onNegativePath` when both are provided.',
      table: { category: 'Conditional Gate & Routing', type: { summary: 'ReactNode' } },
    },
    onRedirect: {
      control: false,
      description: 'Optional router-agnostic navigation callback (e.g., React Router `navigate` or Next.js `router.push`). Falls back to `window.location.assign`.',
      table: { category: 'Conditional Gate & Routing', type: { summary: '(path: string) => void' } },
    },
    linkComponent: {
      control: false,
      description: 'Optional custom router link primitive (e.g., React Router `Link` or Next.js `Link`) for auxiliary navigation links.',
      table: { category: 'Conditional Gate & Routing', type: { summary: 'React.ElementType' } },
    },

    // ----------------------------------------------------------------------
    // 10. UNIVERSAL ATTRIBUTES
    // ----------------------------------------------------------------------
    asChild: {
      control: 'boolean',
      description: 'Delegates root element rendering to its immediate child via Radix Slot.',
      table: { category: 'Universal Attributes', defaultValue: { summary: 'false' }, type: { summary: 'boolean' } },
    },
    children: {
      control: false,
      description: 'Optional auxiliary ReactNode rendered inside the form below the primary submit button.',
      table: { category: 'Universal Attributes', type: { summary: 'ReactNode' } },
    },
    className: {
      control: 'text',
      description: 'Standard CSS class name appended directly to the root wrapper element.',
      table: { category: 'Universal Attributes', type: { summary: 'string' } },
    },
    style: {
      control: 'object',
      description: 'Inline CSS style overrides applied to the root wrapper element.',
      table: { category: 'Universal Attributes', type: { summary: 'React.CSSProperties' } },
    },
  },
  args: {
    layout: 'chaimara',
    design: 'neumorphic',
    trueGlass: false,
    darkMode: false,
    errorColor: '#ef4444',
    elevation: 12,
    neuIntensity: 1,
    lightSource: 'top-left',
    brandImage: 'Mito Nebula Mesh (Preset)',
    brandTitle: 'Chímaira',
    brandSubtitle: 'BUILT BY MITO UI',
    brandPanelTextColor: '#ffffff',
    logoPosition: 'left',
    logoWidth: 32,
    logoHeight: 32,
    signInText: 'Sign In',
    signUpText: 'Create Account',
    signInSubtitle: 'Authenticate to access your workspace.',
    signUpSubtitle: 'Enter your details to provision access.',
    signInPrompt: 'Have an account?',
    signUpPrompt: 'Need an account?',
    signInBtnText: 'Sign In',
    signUpBtnText: 'Sign Up',
    processingText: 'Processing...',
    passwordPlaceholder: 'Password',
    confirmPasswordPlaceholder: 'Confirm Password',
    showPasswordText: 'Show',
    hidePasswordText: 'Hide',
    showRememberMe: true,
    rememberSessionText: 'Remember session',
    showForgotPassword: true,
    forgotPasswordText: 'Forgot password?',
    authFramework: 'basic',
    identifierType: 'email',
    defaultMode: 'signin',
    otpAuthentication: false,
    otpLength: 6,
    autoSubmitOTP: true,
    otpResendCooldown: 30,
    signInVerificationCode: true,
    signUpVerificationCode: true,
    enabledProviders: ['google', 'github', 'microsoft'],
    enabledCustomFields: ['fullName', 'organization'],
    pwdMinLength: 8,
    pwdRequireUppercase: true,
    pwdRequireNumber: true,
    pwdRequireSpecialChar: false,
    scopes: ['openid', 'profile', 'email'],
    omitRawPasswordWhenHashed: false,
    pkce: false,
    persistSession: false,
    storageKey: 'mito_auth_session',
    onPositive: false,
    onNegative: false,
    fontFamily: 'Inter, system-ui, sans-serif',
    asChild: false,
  },
};

export default meta;
type Story = StoryObj<AuthenticationUIStoryProps>;

// ---------------------------------------------------------------------------
// 1. INTERACTIVE PLAYGROUND
// ---------------------------------------------------------------------------
export const Playground: Story = {
  render: ({
    brandLightColor,
    brandDarkColor,
    enabledProviders = ['google', 'github', 'microsoft'],
    enabledCustomFields = ['fullName', 'organization'],
    pwdMinLength = 8,
    pwdRequireUppercase = true,
    pwdRequireNumber = true,
    pwdRequireSpecialChar = false,
    ...args
  }) => {
    const [flowKey, setFlowKey] = useState(0);
    const [telemetry, setTelemetry] = useState(
      'Awaiting user interaction — toggle providers, custom fields, or password rules in Controls.'
    );

    const resolvedProviders = enabledProviders.map((id) => PROVIDER_CATALOG[id]).filter(Boolean);
    const resolvedCustomFields = enabledCustomFields
      .map((key) => CUSTOM_FIELD_CATALOG[key])
      .filter(Boolean);
    const resolvedPasswordPolicy: AuthPasswordPolicy = {
      minLength: pwdMinLength,
      requireUppercase: pwdRequireUppercase,
      requireNumber: pwdRequireNumber,
      requireSpecialChar: pwdRequireSpecialChar,
    };

    return (
      <div>
        <AuthTelemetryBar
          status={telemetry}
          darkMode={args.darkMode}
          action={
            <Button
              variant="material"
              darkMode={args.darkMode}
              backgroundColor="#0f172a"
              textColor="#ffffff"
              darkBackgroundColor="#0f172a"
              darkTextColor="#ffffff"
              onClick={() => {
                setFlowKey((k) => k + 1);
                setTelemetry('Flow reset. Ready for authentication.');
              }}
            >
              Reset Flow
            </Button>
          }
        />
        <AuthenticationUI
          key={flowKey}
          {...args}
          providers={resolvedProviders}
          customFields={resolvedCustomFields}
          passwordPolicy={resolvedPasswordPolicy}
          fontFamily="Inter"
          style={{
            minHeight: 'auto',      
            paddingBlock: '3.5rem', 
            overflow: 'visible',   
            ...args.style,
          }}
          logo={<BlobLogo width="100%" height="100%" color={args.darkMode ? '#38bdf8' : '#2563eb'} />}
          darkModeColors={
            brandLightColor || brandDarkColor
              ? { light: brandLightColor || '#0f172a', dark: brandDarkColor || '#38bdf8' }
              : undefined
          }
          onSignIn={async (creds) => {
            setTelemetry(formatMetaSummary('onSignIn → OTP Step', creds));
            return { success: true, requiresVerification: args.signInVerificationCode };
          }}
          onSignUp={async (creds) => {
            setTelemetry(formatMetaSummary('onSignUp → OTP Step', creds));
            return { success: true, requiresVerification: args.signUpVerificationCode };
          }}
          onVerifyCode={async (creds) => {
            setTelemetry(`onVerifyCode("${creds.verificationCode}") → Session Authenticated`);
            return {
              success: true,
              token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mito.demo',
              user: { email: creds.email },
            };
          }}
          onFederatedAuth={async (prov, meta) => {
            setTelemetry(formatMetaSummary(`onFederatedAuth(${prov.id})`, undefined, meta));
            return { success: true, token: `oauth2_${prov.id}_token` };
          }}
          onResendCode={(id) => setTelemetry(`OTP resent to "${id || 'user'}"`)}
          onForgotPassword={(id) => setTelemetry(`Password reset dispatched for "${id || 'account'}"`)}
          onRedirect={(path) => setTelemetry(`onRedirect("${path}") intercepted`)}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Interactive playground exposing every prop via clean native Storybook controls (multi-select checkboxes for `providers` and `customFields`, individual toggles for `passwordPolicy`, range sliders for `logoWidth`/`logoHeight`, and curated presets for `brandImage`).',
      },
      source: {
        code: `import React from 'react';
import { AuthenticationUI, Icon } from '@emeraldemperaur/mito-ui';

export const EnterpriseAuthPortal = () => (
  <AuthenticationUI
    layout="chaimara"
    design="neumorphic"
    brandTitle="Chímaira"
    brandSubtitle="BUILT BY MITO UI"
    logo={<Icon name="rocket" width="28" height="28" color="#2563eb" />}
    logoPosition="left"
    signInVerificationCode
    autoSubmitOTP
    providers={[
      { id: 'google', label: 'Google' },
      { id: 'github', label: 'GitHub' },
      { id: 'microsoft', label: 'Entra ID' },
    ]}
    onSignIn={async ({ email, password }) => ({
      success: Boolean(email && password),
      requiresVerification: true,
    })}
    onVerifyCode={async ({ verificationCode }) => ({
      success: verificationCode?.length === 6,
      token: 'jwt-session-token',
    })}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 2. DESIGN VARIANT: MATERIAL
// ---------------------------------------------------------------------------
export const MaterialVariant: Story = {
  render: () => {
    const [status, setStatus] = useState('Material surface (`design="material"`) ready.');
    return (
      <div>
        <AuthTelemetryBar status={status} />
        <AuthenticationUI
          layout="chaimara"
          design="material"
          backgroundColor="#f8fafc"
          primaryColor="#2563eb"
          brandImage={NEBULA_SHOWCASE_ARTWORK}
          brandTitle="Mito Cloud"
          brandSubtitle="MATERIAL ARCHITECTURE"
          fontFamily="Google Sans Flex"
          logo={<BlobLogo width="44" height="44" color="#2563eb" />}
          logoPosition="left"
          providers={[
            { id: 'google', label: 'Google' },
            { id: 'github', label: 'GitHub' },
          ]}
          style={{ minHeight: '680px' }}
          onSignIn={async (creds) => {
            setStatus(formatMetaSummary('Material Sign In', creds));
            return { success: true };
          }}
          onFederatedAuth={async (p, m) => setStatus(formatMetaSummary(`Federated: ${p.label}`, undefined, m))}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story: 'Elevated `design="material"` split-screen surface with soft ambient shadows and clean 1px borders.',
      },
      source: {
        code: `import React from 'react';
import { AuthenticationUI, Icon } from '@emeraldemperaur/mito-ui';

export const MaterialAuth = () => (
  <AuthenticationUI
    layout="chaimara"
    design="material"
    primaryColor="#2563eb"
    brandTitle="Mito Cloud"
    brandSubtitle="MATERIAL ARCHITECTURE"
    logo={<Icon name="dashboard" width="28" height="28" color="#2563eb" />}
    logoPosition="left"
    providers={[
      { id: 'google', label: 'Google' },
      { id: 'github', label: 'GitHub' },
    ]}
    onSignIn={async ({ email, password }) => ({ success: Boolean(email && password) })}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 3. DESIGN VARIANT: OUTLINE (CARD LAYOUT)
// ---------------------------------------------------------------------------
export const OutlineCardVariant: Story = {
  render: () => {
    const [status, setStatus] = useState('Crisp `design="outline"` paired with `layout="card"`.');
    return (
      <div>
        <AuthTelemetryBar status={status} />
        <AuthenticationUI
          layout="card"
          design="outline"
          backgroundColor="#ffffff"
          primaryColor="#0f172a"
          logo={<BlobLogo width="44" height="44" color="#0f172a" />}
          fontFamily="Inter"
          logoPosition="top"
          providers={[
            { id: 'google', label: 'Google' },
            { id: 'sso', label: 'SAML SSO' },
          ]}
          style={{ minHeight: '640px' }}
          onSignIn={async (creds) => {
            setStatus(formatMetaSummary('Outline Card Sign In', creds));
            return { success: true };
          }}
          onFederatedAuth={async (p, m) => setStatus(formatMetaSummary(`Federated: ${p.label}`, undefined, m))}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story: 'Zero-shadow `design="outline"` rendered in focused `layout="card"` mode — ideal for modals, drawers, and minimalist SaaS portals.',
      },
      source: {
        code: `import React from 'react';
import { AuthenticationUI, Icon } from '@emeraldemperaur/mito-ui';

export const OutlineCardAuth = () => (
  <AuthenticationUI
    layout="card"
    design="outline"
    primaryColor="#0f172a"
    logo={<Icon name="layers" width="28" height="28" color="#0f172a" />}
    logoPosition="top"
    providers={[
      { id: 'google', label: 'Google' },
      { id: 'sso', label: 'SAML SSO' },
    ]}
    onSignIn={async ({ email, password }) => ({ success: Boolean(email && password) })}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 4. DESIGN VARIANT: NEUMORPHIC (PROMETHEUS OVERLAPPING GRID DUAL-PANEL)
// Calibrated to the crisp #f8fafc porcelain surface + #0f172a obsidian accent
// so the extruded active card and carved inset wells pop with maximum clarity.
// ---------------------------------------------------------------------------
export const NeumorphicPrometheusVariant: Story = {
  render: () => {
    const [status, setStatus] = useState('Click "Sign Up" or "Sign In" on the backdrop to glide the Prometheus card.');
    return (
      <div>
        <AuthTelemetryBar status={status} />
        <AuthenticationUI
          layout="prometheus"
          design="neumorphic"
          backgroundColor="#f8fafc"
          primaryColor="#0f172a"
          elevation={12}
          neuIntensity={1}
          lightSource="top-left"
          brandTitle="Prometheus"
          brandSubtitle="BUILT BY MITO UI"
          logo={<BlobLogo width="69" height="69" color="#2563eb" />}
          logoPosition="left"
          logoWidth={32}
          logoHeight={32}
          providers={[
            { id: 'google', label: 'Google' },
            { id: 'github', label: 'GitHub' },
            { id: 'microsoft', label: 'Entra ID' },
          ]}
          customFields={DEFAULT_CUSTOM_FIELDS}
          passwordPolicy={DEFAULT_PASSWORD_POLICY}
          fontFamily="Inter, system-ui, sans-serif"
          style={{ minHeight: '740px' }}
          onForgotPassword={(id) => setStatus(`Password reset dispatched for "${id || 'account'}"`)}
          onFederatedAuth={async (p, m) => setStatus(formatMetaSummary(`Prometheus Federated (${p.label})`, undefined, m))}
          onSignIn={async (creds) => {
            setStatus(formatMetaSummary('Prometheus Sign In', creds));
            return { success: true };
          }}
          onSignUp={async (creds) => {
            setStatus(formatMetaSummary('Prometheus Sign Up', creds));
            return { success: true, requiresVerification: false };
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Pairs crisp porcelain `design="neumorphic"` (`#f8fafc` surface with `#ffffff` specular highlights, `#dce0e6` extruded depth, carved inset input wells, and high-contrast `#0f172a` obsidian CTA) with the kinetic `layout="prometheus"` dual-panel stage.',
      },
      source: {
        code: `import React from 'react';
import { AuthenticationUI, Icon } from '@emeraldemperaur/mito-ui';

export const NeumorphicPrometheusAuth = () => (
  <AuthenticationUI
    layout="prometheus"
    design="neumorphic"
    backgroundColor="#f8fafc"
    primaryColor="#0f172a"
    elevation={12}
    neuIntensity={1}
    lightSource="top-left"
    brandTitle="Prometheus"
    brandSubtitle="BUILT BY MITO UI"
    logo={<Icon name="rocket" width="28" height="28" color="#2563eb" />}
    logoPosition="left"
    providers={[
      { id: 'google', label: 'Google' },
      { id: 'github', label: 'GitHub' },
      { id: 'microsoft', label: 'Entra ID' },
    ]}
    onForgotPassword={(email) => console.log('Reset:', email)}
    onSignIn={async ({ email, password }) => ({ success: Boolean(email && password) })}
    onSignUp={async ({ email, password }) => ({ success: Boolean(email && password) })}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 5. DESIGN VARIANT: SKEUOMORPHIC + TRUEGLASS (ENTERPRISE OAUTH2 PKCE)
// ---------------------------------------------------------------------------
export const SkeuomorphicTrueGlassOAuth2: Story = {
  render: () => {
    const [flowKey, setFlowKey] = useState(0);
    const [status, setStatus] = useState('OAuth2 + RFC 7636 PKCE (`S256`) + HMAC-SHA256 + AES-GCM Session Encryption armed.');

    return (
      <div>
        <AuthTelemetryBar
          darkMode
          status={status}
          action={
            <Button
              variant="material"
              darkMode
              backgroundColor="#38bdf8"
              darkBackgroundColor="#38bdf8"
              textColor="#090d16"
              darkTextColor="#090d16"
              onClick={() => {
                setFlowKey((k) => k + 1);
                setStatus('Reset complete.');
              }}
            >
              Reset Flow
            </Button>
          }
        />
        <AuthenticationUI
          key={flowKey}
          layout="chaimara"
          design="skeuomorphic"
          trueGlass
          darkMode
          authFramework="oauth2"
          pkce
          persistSession="localStorage"
          encryptionKey="mito-demo-aes-gcm-secret-key"
          hashKey="enterprise-client-salt-v1"
          tenantId="acme-corp-us-west"
          claims={{ portal: 'executive', mfaRequired: true }}
          scopes={['openid', 'profile', 'email', 'offline_access']}
          signInVerificationCode
          autoSubmitOTP
          brandImage={NEBULA_SHOWCASE_ARTWORK}
          brandTitle="OAuth2 + PKCE"
          brandSubtitle="APOTHEOSIS TRUEGLASS"
          fontFamily="Google Sans Flex"
          logo={<BlobLogo width="69" height="69" color="#38bdf8" />}
          logoPosition="left"
          providers={[
            { id: 'google', label: 'Google' },
            { id: 'github', label: 'GitHub' },
            { id: 'microsoft', label: 'Entra ID' },
          ]}
          onPositiveNode={
            <div
              style={{
                minHeight: '640px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #090d16 0%, #1e1b4b 100%)',
                color: '#f8fafc',
                fontFamily: 'Inter, system-ui, sans-serif',
                gap: '12px',
              }}
            >
              <h2 style={{ margin: 0 }}>Executive Portal Unlocked</h2>
              <p style={{ margin: 0, opacity: 0.78 }}>
                AES-GCM encrypted session stored under <code>localStorage[&quot;mito_auth_session&quot;]</code>.
              </p>
            </div>
          }
          style={{
            minHeight: '700px',
            background:
              'radial-gradient(circle at 18% 25%, #800020 0%, transparent 45%), radial-gradient(circle at 82% 75%, #0284c7 0%, transparent 48%), linear-gradient(135deg, #090d16 0%, #111827 100%)',
          }}
          onSignIn={async (creds) => {
            setStatus(formatMetaSummary('OAuth2 PKCE Sign In → OTP Required', creds));
            return { success: true, requiresVerification: true };
          }}
          onVerifyCode={async (creds) => {
            setStatus(`OTP "${creds.verificationCode}" verified → Encrypted JWT persisted`);
            return {
              success: true,
              token: 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.oauth2.pkce',
              refreshToken: 'rt_mito_99481a',
              user: { email: creds.email, tenant: 'acme-corp-us-west' },
            };
          }}
          onFederatedAuth={async (prov, meta) => {
            setStatus(formatMetaSummary(`OAuth2 PKCE Redirect (${prov.label})`, undefined, meta));
            return { success: true, token: `pkce_${prov.id}_jwt` };
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Showcases `design="skeuomorphic"` + `trueGlass` + `darkMode` running `authFramework="oauth2"` with Web Crypto `pkce` (`S256`), `hashKey` HMAC-SHA256 digesting, `encryptionKey` AES-GCM storage encryption, `tenantId`, and `signInVerificationCode`.',
      },
      source: {
        code: `import React from 'react';
import { AuthenticationUI } from '@emeraldemperaur/mito-ui';

export const EnterpriseOAuth2PKCE = () => (
  <AuthenticationUI
    layout="chaimara"
    design="skeuomorphic"
    trueGlass
    darkMode
    authFramework="oauth2"
    pkce
    persistSession="localStorage"
    encryptionKey={process.env.NEXT_PUBLIC_SESSION_SECRET}
    hashKey="enterprise-client-salt-v1"
    tenantId="acme-corp-us-west"
    claims={{ portal: 'executive', mfaRequired: true }}
    signInVerificationCode
    autoSubmitOTP
    providers={[
      { id: 'google', label: 'Google' },
      { id: 'github', label: 'GitHub' },
      { id: 'microsoft', label: 'Entra ID' },
    ]}
    onPositivePath="/dashboard"
    onSignIn={async ({ email, password, metadata }) => ({
      success: Boolean(email && password && metadata?.pkce),
      requiresVerification: true,
    })}
    onVerifyCode={async ({ email, verificationCode }) => ({
      success: verificationCode?.length === 6,
      token: 'jwt-access-token',
      user: { email },
    })}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 6. ALL 6 BUILT-IN FEDERATED IDENTITY PROVIDERS SHOWCASE
// ---------------------------------------------------------------------------
export const AllSocialFederationProviders: Story = {
  render: () => {
    const [status, setStatus] = useState(
      'Click any of the 6 built-in federated providers (`google`, `github`, `microsoft`, `apple`, `facebook`, `sso`).'
    );
    return (
      <div>
        <AuthTelemetryBar darkMode status={status} />
        <AuthenticationUI
          layout="card"
          design="skeuomorphic"
          darkMode
          darkBackgroundColor="#161922"
          darkPrimaryColor="#38bdf8"
          authFramework="oauth2"
          fontFamily="Inter"
          pkce
          providers={ALL_SOCIAL_PROVIDERS}
          style={{ minHeight: '680px', backgroundColor: '#090d16' }}
          onFederatedAuth={async (prov, meta) => {
            setStatus(
              `Provider="${prov.id}" (${prov.label}) • scopes=[${prov.scopes?.join(', ')}] • PKCE=${meta.pkce?.codeChallengeMethod}`
            );
          }}
          onSignIn={async (creds) => {
            setStatus(formatMetaSummary('Direct Email Sign In', creds));
            return { success: true };
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates all 6 pre-packaged vector identity providers (`google`, `github`, `microsoft`, `apple`, `facebook`, and `sso`) with provider-specific OAuth2 `scopes` and automatic PKCE bundle generation.',
      },
      source: {
        code: `import React from 'react';
import { AuthenticationUI, type AuthFederationProvider } from '@emeraldemperaur/mito-ui';

const providers: AuthFederationProvider[] = [
  { id: 'google', label: 'Google', scopes: ['openid', 'email', 'profile'] },
  { id: 'github', label: 'GitHub', scopes: ['read:user', 'user:email'] },
  { id: 'microsoft', label: 'Entra ID', scopes: ['openid', 'User.Read'] },
  { id: 'apple', label: 'Apple', scopes: ['name', 'email'] },
  { id: 'facebook', label: 'Facebook', scopes: ['public_profile', 'email'] },
  { id: 'sso', label: 'SAML SSO', scopes: ['enterprise:sso'] },
];

export const MultiProviderFederation = () => (
  <AuthenticationUI
    layout="card"
    design="skeuomorphic"
    darkMode
    authFramework="oauth2"
    pkce
    providers={providers}
    onFederatedAuth={async (provider, metadata) => {
      console.log('Redirecting to IdP:', provider.id, metadata.pkce);
    }}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 7. PROVIDER SHOWCASE: FIREBASE AUTHENTICATION
// ---------------------------------------------------------------------------
export const ProviderFirebaseAuth: Story = {
  render: () => {
    const [status, setStatus] = useState('Configured for `authFramework="firebase"` (Google, Apple & Email/Password).');
    return (
      <div>
        <AuthTelemetryBar status={status} />
        <AuthenticationUI
          layout="card"
          design="material"
          authFramework="firebase"
          primaryColor="#f59e0b"
          fontFamily="Inter"
          persistSession="localStorage"
          storageKey="mito_firebase_user"
          providers={[
            { id: 'google', label: 'Google' },
            { id: 'apple', label: 'Apple' },
          ]}
          logo={<BlobLogo width="33" height="33" color="#f59e0b" />}
          logoPosition="left"
          style={{ minHeight: '640px' }}
          onSignIn={async (creds) => {
            setStatus(formatMetaSummary('Firebase signInWithEmailAndPassword', creds));
            return { success: true, token: 'firebase_id_token_demo' };
          }}
          onFederatedAuth={async (prov, meta) => {
            setStatus(formatMetaSummary(`Firebase signInWithPopup(${prov.id})`, undefined, meta));
            return { success: true };
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story: 'Configured for **Firebase Authentication** (`authFramework="firebase"`) pairing `signInWithEmailAndPassword` and Google/Apple OAuth popups. Notice how YIQ contrast automatically picks dark readable button text against amber (`#f59e0b`).',
      },
      source: {
        code: `import React from 'react';
import { AuthenticationUI } from '@emeraldemperaur/mito-ui';

export const FirebaseAuthPortal = () => (
  <AuthenticationUI
    layout="card"
    design="material"
    authFramework="firebase"
    primaryColor="#f59e0b"
    persistSession="localStorage"
    storageKey="mito_firebase_user"
    providers={[
      { id: 'google', label: 'Google' },
      { id: 'apple', label: 'Apple' },
    ]}
    onSignIn={async ({ email, password }) => ({
      success: Boolean(email && password),
      token: 'firebase-id-token',
    })}
    onFederatedAuth={async () => ({ success: true })}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 8. PROVIDER SHOWCASE: AWS COGNITO USER POOLS (HOSTED UI REDIRECT + MFA)
// ---------------------------------------------------------------------------
export const ProviderAWSCognito: Story = {
  render: () => {
    const [flowKey, setFlowKey] = useState(0);
    const [redirectSimulation, setRedirectSimulation] = useState<{
      idp: string;
      authorizeUrl: string;
      phase: 'redirecting' | 'callback-complete';
    } | null>(null);
    const [status, setStatus] = useState(
      'Click "Cognito SAML" to simulate Hosted UI redirect, or submit credentials to test SMS/TOTP MFA.'
    );

    return (
      <div>
        <AuthTelemetryBar
          darkMode
          status={status}
          action={
            <Button
              variant="material"
              darkMode
              backgroundColor="#ff9900"
              darkBackgroundColor="#ff9900"
              textColor="#090d16"
              darkTextColor="#090d16"
              onClick={() => {
                setRedirectSimulation(null);
                setFlowKey((k) => k + 1);
                setStatus('Flow reset. Ready for Cognito authentication.');
              }}
            >
              Reset Flow
            </Button>
          }
        />

        {redirectSimulation ? (
          <div
            style={{
              minHeight: '680px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2rem',
              background: 'linear-gradient(135deg, #090d16 0%, #111827 100%)',
              color: '#f8fafc',
              fontFamily: 'Inter, system-ui, sans-serif',
              textAlign: 'center',
              gap: '16px',
            }}
          >
            <span
              style={{
                fontSize: '0.75rem',
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: '#ff9900',
                fontWeight: 700,
              }}
            >
              {redirectSimulation.phase === 'redirecting'
                ? 'AWS Cognito Hosted UI Redirect (Simulated)'
                : 'OAuth2 PKCE Callback Exchanged'}
            </span>
            <h2 style={{ margin: 0 }}>
              {redirectSimulation.phase === 'redirecting'
                ? `Redirecting to ${redirectSimulation.idp}...`
                : `Authenticated via ${redirectSimulation.idp}`}
            </h2>
            <code
              style={{
                maxWidth: '720px',
                padding: '12px 16px',
                borderRadius: '10px',
                backgroundColor: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.12)',
                fontSize: '0.78rem',
                wordBreak: 'break-all',
                color: '#cbd5e1',
              }}
            >
              {redirectSimulation.authorizeUrl}
            </code>
            <Button
              variant="outline"
              darkMode
              onClick={() => {
                setRedirectSimulation(null);
                setFlowKey((k) => k + 1);
              }}
            >
              Return to Cognito Sign In
            </Button>
          </div>
        ) : (
          <AuthenticationUI
            key={flowKey}
            layout="chaimara"
            design="outline"
            darkMode
            authFramework="cognito"
            pkce
            identifierType="email-or-username"
            tenantId="us-west-2_MitoPool"
            signInVerificationCode
            signUpVerificationCode
            autoSubmitOTP
            darkPrimaryColor="#ff9900"
            brandImage={NEBULA_SHOWCASE_ARTWORK}
            brandTitle="AWS Cognito"
            brandSubtitle="USER POOL: US-WEST-2"
            fontFamily="Inter"
            providers={[
              { id: 'sso', label: 'Cognito SAML' },
              { id: 'google', label: 'Google OIDC' },
            ]}
            style={{ minHeight: '680px' }}
            onSignIn={async (creds) => {
              setStatus(formatMetaSummary('Cognito InitiateAuth (SMS/TOTP Challenge)', creds));
              return { success: true, requiresVerification: true };
            }}
            onVerifyCode={async (creds) => {
              setStatus(`Cognito confirmSignIn("${creds.verificationCode}") → Session Issued`);
              return {
                success: true,
                token: 'cognito_id_jwt',
                redirectPath: '/dashboard',
              };
            }}
            onRedirect={(path) => setStatus(`onRedirect("${path}") → Navigating to Workspace`)}
            onFederatedAuth={async (prov, meta) => {
              const idpName = prov.id === 'sso' ? 'EnterpriseSAML' : 'Google';
              const authorizeUrl = `https://mito-corp.auth.us-west-2.amazoncognito.com/oauth2/authorize?identity_provider=${idpName}&response_type=code&client_id=4example2819&state=${meta.pkce?.state}&code_challenge=${meta.pkce?.codeChallenge}&code_challenge_method=${meta.pkce?.codeChallengeMethod}`;

              setStatus(`signInWithRedirect({ provider: "${idpName}" }) → Navigating to Cognito Hosted UI`);
              setRedirectSimulation({ idp: idpName, authorizeUrl, phase: 'redirecting' });

              setTimeout(() => {
                setRedirectSimulation({ idp: idpName, authorizeUrl, phase: 'callback-complete' });
                setStatus('Callback received (?code=8f92a1...) → PKCE verifier exchanged for Cognito JWT');
              }, 1300);
            }}
          />
        )}
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Configured for **AWS Cognito** (`authFramework="cognito"`). Clicking **Cognito SAML** or **Google OIDC** simulates the full Hosted UI OAuth2 PKCE redirect + callback handoff, while email/username login steps inline into SMS/TOTP MFA.',
      },
      source: {
        code: `import React from 'react';
import { signIn, confirmSignIn, signInWithRedirect, fetchAuthSession } from 'aws-amplify/auth';
import { AuthenticationUI } from '@emeraldemperaur/mito-ui';

export const CognitoAuthPortal = () => (
  <AuthenticationUI
    layout="chaimara"
    design="outline"
    darkMode
    authFramework="cognito"
    pkce
    identifierType="email-or-username"
    tenantId="us-west-2_MitoPool"
    signInVerificationCode
    autoSubmitOTP
    darkPrimaryColor="#ff9900"
    brandTitle="AWS Cognito"
    brandSubtitle="USER POOL: US-WEST-2"
    providers={[
      { id: 'sso', label: 'Cognito SAML' },
      { id: 'google', label: 'Google OIDC' },
    ]}
    onFederatedAuth={async (provider) => {
      await signInWithRedirect({
        provider: provider.id === 'google' ? 'Google' : { custom: 'EnterpriseSAML' },
      });
    }}
    onSignIn={async ({ email, username, password }) => {
      const { isSignedIn, nextStep } = await signIn({ username: username || email, password: password! });
      if (nextStep.signInStep.startsWith('CONFIRM_SIGN_IN')) {
        return { success: true, requiresVerification: true };
      }
      const session = await fetchAuthSession();
      return { success: isSignedIn, token: session.tokens?.idToken?.toString() };
    }}
    onVerifyCode={async ({ verificationCode }) => {
      const { isSignedIn } = await confirmSignIn({ challengeResponse: verificationCode! });
      const session = await fetchAuthSession();
      return { success: isSignedIn, token: session.tokens?.idToken?.toString(), redirectPath: '/dashboard' };
    }}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 9. PROVIDER SHOWCASE: VERCEL / NEXTAUTH (AUTH.JS + CSRF)
// ---------------------------------------------------------------------------
export const ProviderVercelNextAuth: Story = {
  render: () => {
    const [status, setStatus] = useState('Configured for `authFramework="vercel"` with CSRF token injection & GitHub/Google OAuth.');
    return (
      <div>
        <AuthTelemetryBar darkMode status={status} />
        <AuthenticationUI
          layout="card"
          design="outline"
          darkMode
          authFramework="vercel"
          csrfToken="vercel_csrf_9f82b10c4e8a7d"
          darkBackgroundColor="#000000"
          darkPrimaryColor="#ffffff"
          providers={[
            { id: 'github', label: 'GitHub' },
            { id: 'google', label: 'Google' },
          ]}
          style={{ minHeight: '640px', backgroundColor: '#000000' }}
          onSignIn={async (creds) => {
            setStatus(formatMetaSummary('Auth.js signIn("credentials")', creds));
            return { success: true };
          }}
          onFederatedAuth={async (prov, meta) => {
            setStatus(formatMetaSummary(`Auth.js signIn("${prov.id}")`, undefined, meta));
            return { success: true };
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Configured for **Vercel / Auth.js (NextAuth)** (`authFramework="vercel"`). Notice how `darkPrimaryColor="#ffffff"` automatically resolves crisp `#0a0a0c` dark button text via the built-in YIQ luminance helper.',
      },
      source: {
        code: `import React from 'react';
import { AuthenticationUI } from '@emeraldemperaur/mito-ui';

export const VercelAuthPortal = ({ csrfToken }: { csrfToken: string }) => (
  <AuthenticationUI
    layout="card"
    design="outline"
    darkMode
    authFramework="vercel"
    csrfToken={csrfToken}
    darkBackgroundColor="#000000"
    darkPrimaryColor="#ffffff"
    providers={[
      { id: 'github', label: 'GitHub' },
      { id: 'google', label: 'Google' },
    ]}
    onSignIn={async ({ email, password, metadata }) => ({
      success: Boolean(email && password && metadata?.csrfToken),
    })}
    onFederatedAuth={async (provider) => {
      console.log('signIn:', provider.id);
    }}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 10. PROVIDER SHOWCASE: ASP.NET CORE IDENTITY (ANTI-FORGERY + CLAIMS + COOKIE)
// ---------------------------------------------------------------------------
export const ProviderAspNetCoreIdentity: Story = {
  render: () => {
    const [status, setStatus] = useState(
      'Configured for `authFramework="aspnet-core"` with `__RequestVerificationToken`, `omitRawPasswordWhenHashed`, and Entra ID.'
    );
    return (
      <div>
        <AuthTelemetryBar status={status} />
        <AuthenticationUI
          layout="chaimara"
          design="skeuomorphic"
          backgroundColor="#e2e8f0"
          primaryColor="#512bd4"
          authFramework="aspnet-core"
          csrfToken="CfDJ8N_AspNetCore_AntiForgery_Token_v1"
          hashKey="aspnet-identity-hmac-salt"
          omitRawPasswordWhenHashed
          persistSession="cookie"
          tenantId="contoso-emea"
          claims={{ role: 'TenantAdmin', policy: 'RequireWindowsOrEntra' }}
          brandImage={NEBULA_SHOWCASE_ARTWORK}
          brandTitle="ASP.NET Core"
          brandSubtitle="IDENTITY + ENTRA ID + CSRF"
          fontFamily="Google Sans Flex"
          providers={[
            { id: 'microsoft', label: 'Microsoft Entra ID' },
            { id: 'sso', label: 'Active Directory' },
          ]}
          style={{ minHeight: '680px' }}
          onSignIn={async (creds) => {
            setStatus(
              `${formatMetaSummary('ASP.NET SignInManager', creds)} • rawPassword="${creds.password}" (omitted)`
            );
            return { success: true, token: 'aspnet_identity_cookie_ticket' };
          }}
          onFederatedAuth={async (prov, meta) => {
            setStatus(formatMetaSummary(`ASP.NET Challenge("${prov.id}")`, undefined, meta));
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Configured for **ASP.NET Core Identity** (`authFramework="aspnet-core"`). Injects `<input type="hidden" name="__RequestVerificationToken" />`, strips plaintext password when `omitRawPasswordWhenHashed` is active, attaches custom `claims`, and persists session state via `cookie`.',
      },
      source: {
        code: `import React from 'react';
import { AuthenticationUI } from '@emeraldemperaur/mito-ui';

export const AspNetCoreIdentityPortal = ({ requestVerificationToken }: { requestVerificationToken: string }) => (
  <AuthenticationUI
    layout="chaimara"
    design="skeuomorphic"
    backgroundColor="#e2e8f0"
    primaryColor="#512bd4"
    authFramework="aspnet-core"
    csrfToken={requestVerificationToken}
    hashKey="aspnet-identity-hmac-salt"
    omitRawPasswordWhenHashed
    persistSession="cookie"
    tenantId="contoso-emea"
    claims={{ role: 'TenantAdmin', policy: 'RequireWindowsOrEntra' }}
    brandTitle="ASP.NET Core"
    brandSubtitle="IDENTITY + ENTRA ID + CSRF"
    providers={[
      { id: 'microsoft', label: 'Microsoft Entra ID' },
      { id: 'sso', label: 'Active Directory' },
    ]}
    onSignIn={async ({ email, metadata }) => ({
      success: Boolean(email && metadata?.passwordHash && metadata?.csrfToken),
    })}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 11. LOCALIZATION (i18n MICROCOPY) & CUSTOM BRAND SCRIM SHOWCASE
// ---------------------------------------------------------------------------
export const LocalizedMicrocopyAndContrast: Story = {
  render: () => {
    const [status, setStatus] = useState(
      'Showcasing full French i18n microcopy props, `brandOverlayColor`, `errorColor="#e11d48"`, and explicit `buttonTextColor`.'
    );
    return (
      <div>
        <AuthTelemetryBar darkMode status={status} />
        <AuthenticationUI
          layout="chaimara"
          design="material"
          darkMode
          darkPrimaryColor="#fbbf24"
          darkButtonTextColor="#090d16"
          darkMutedTextColor="#94a3b8"
          errorColor="#e11d48"
          brandImage={CRIMSON_SHOWCASE_ARTWORK}
          brandTitle="Espace Client"
          brandSubtitle="PORTAIL SÉCURISÉ"
          fontFamily="Playfair Display"
          brandPanelTextColor="#fef3c7"
          brandOverlayColor="linear-gradient(180deg, rgba(128, 0, 32, 0.25) 0%, rgba(9, 13, 22, 0.92) 100%)"
          signInText="Connexion"
          signUpText="Créer un compte"
          signInSubtitle="Authentifiez-vous pour accéder à votre espace."
          signUpSubtitle="Renseignez vos informations professionnelles."
          signInPrompt="Déjà inscrit ?"
          signUpPrompt="Nouveau sur Mito ?"
          signInBtnText="Se connecter"
          signUpBtnText="S'inscrire"
          processingText="Vérification..."
          dividerText="ou continuer par courriel"
          identifierPlaceholder="Adresse e-mail professionnelle"
          passwordPlaceholder="Mot de passe"
          confirmPasswordPlaceholder="Confirmer le mot de passe"
          showPasswordText="Afficher"
          hidePasswordText="Masquer"
          rememberSessionText="Rester connecté"
          forgotPasswordText="Mot de passe oublié ?"
          providers={[
            { id: 'google', label: 'Google' },
            { id: 'sso', label: 'SSO Entreprise' },
          ]}
          style={{ minHeight: '680px' }}
          onForgotPassword={(email) => setStatus(`Réinitialisation envoyée à "${email || 'client'}"`)}
          onSignIn={async ({ email }) => {
            setStatus(`Tentative de connexion pour "${email}"`);
            return { success: false, error: 'Identifiants invalides — démonstration de errorColor (#e11d48).' };
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates zero hardcoded English strings by overriding every microcopy/i18n prop (`signInText`, `signUpText`, `dividerText`, `identifierPlaceholder`, `showPasswordText`, `rememberSessionText`, `forgotPasswordText`), alongside `brandOverlayColor`, `brandPanelTextColor`, and `errorColor`. Submit the form to preview the localized `#e11d48` alert banner.',
      },
      source: {
        code: `import React from 'react';
import { AuthenticationUI } from '@emeraldemperaur/mito-ui';

export const FrenchAuthPortal = () => (
  <AuthenticationUI
    layout="chaimara"
    design="material"
    darkMode
    darkPrimaryColor="#fbbf24"
    darkButtonTextColor="#090d16"
    errorColor="#e11d48"
    brandTitle="Espace Client"
    brandSubtitle="PORTAIL SÉCURISÉ"
    fontFamily="Playfair Display"
    brandPanelTextColor="#fef3c7"
    brandOverlayColor="linear-gradient(180deg, rgba(128, 0, 32, 0.25) 0%, rgba(9, 13, 22, 0.92) 100%)"
    signInText="Connexion"
    signUpText="Créer un compte"
    signInSubtitle="Authentifiez-vous pour accéder à votre espace."
    signUpSubtitle="Renseignez vos informations professionnelles."
    signInPrompt="Déjà inscrit ?"
    signUpPrompt="Nouveau sur Mito ?"
    signInBtnText="Se connecter"
    signUpBtnText="S'inscrire"
    processingText="Vérification..."
    dividerText="ou continuer par courriel"
    identifierPlaceholder="Adresse e-mail professionnelle"
    passwordPlaceholder="Mot de passe"
    confirmPasswordPlaceholder="Confirmer le mot de passe"
    showPasswordText="Afficher"
    hidePasswordText="Masquer"
    rememberSessionText="Rester connecté"
    forgotPasswordText="Mot de passe oublié ?"
    onForgotPassword={(email) => console.log('Reset:', email)}
    onSignIn={async ({ email, password }) => ({ success: Boolean(email && password) })}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 12. STANDALONE <OTPAuthentication /> SHOWCASE
// ---------------------------------------------------------------------------
export const StandaloneOTPVerification: Story = {
  render: () => {
    const [otpKey, setOtpKey] = useState(0);
    const [status, setStatus] = useState(
      'Type or paste any 6-digit code (try "123456" for success, anything else to test error alert).'
    );

    return (
      <div>
        <AuthTelemetryBar
          status={status}
          action={
            <Button
              variant="material"
              backgroundColor="#006b3c"
              darkBackgroundColor="#006b3c"
              textColor="#ffffff"
              darkTextColor="#ffffff"
              onClick={() => {
                setOtpKey((k) => k + 1);
                setStatus('OTP cells cleared. Enter "123456" to verify.');
              }}
            >
              Reset OTP
            </Button>
          }
        />
        <OTPAuthentication
          key={otpKey}
          design="skeuomorphic"
          darkMode={false}
          backgroundColor="#f1f5f9"
          primaryColor="#006b3c"
          buttonTextColor="#ffffff"
          textColor="#0f172a"
          mutedTextColor="#475569"
          brandTitle="Mito UI"
          brandColor="linear-gradient(90deg, #004d25 0%, #008000 55%, #059669 100%)"
          title="OTP Authentication"
          subtitle="Enter the 6-digit verification code sent to your email."
          submitLabel="Verify & Continue"
          verifyingText="Checking Code..."
          resendPromptText="Didn't receive an OTP?"
          resendBtnText="Resend Code"
          backBtnText="← Return to Login"
          length={6}
          autoSubmit
          resendCooldown={30}
          elevation={12}
          fontFamily="'IBM Plex Serif', Georgia, serif"
          logo={<BlobLogo width="64" height="64" color="#008000" />}
          logoWidth={64}
          logoHeight={64}
          logoPosition="top"
          style={{
            minHeight: 'auto',
            paddingBlock: '3.5rem',
          }}
          onVerify={async (code) => {
            const ok = code === '123456';
            setStatus(ok ? `OTP "${code}" verified!` : `OTP "${code}" rejected — try 123456.`);
            return {
              success: ok,
              error: ok ? undefined : 'Invalid or expired OTP. Enter 123456 in this demo.',
            };
          }}
          onResend={() => setStatus('Dispatched fresh 6-digit OTP (30s cooldown started).')}
          onBack={() => setStatus('onBack() triggered — returning to Sign In.')}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Showcases the standalone exported `<OTPAuthentication />` component in light `skeuomorphic` mode with `IBM Plex Serif` typography, a multi-stop emerald `brandColor` gradient, unified `primaryColor` accents, clipboard paste auto-fill, arrow/backspace traversal, and `autoSubmit` (enter `123456` to pass).',
      },
      source: {
        code: `import React from 'react';
import { OTPAuthentication, Icon } from '@emeraldemperaur/mito-ui';

export const TwoFactorScreen = () => (
  <OTPAuthentication
    design="skeuomorphic"
    darkMode={false}
    backgroundColor="#f1f5f9"
    primaryColor="#006b3c"
    buttonTextColor="#ffffff"
    brandTitle="Mito UI"
    brandColor="linear-gradient(90deg, #004d25 0%, #008000 55%, #059669 100%)"
    title="OTP Authentication"
    subtitle="Enter the 6-digit verification code sent to your email."
    submitLabel="Verify & Continue"
    verifyingText="Checking Code..."
    resendPromptText="Didn't receive an OTP?"
    resendBtnText="Resend Code"
    backBtnText="← Return to Login"
    length={6}
    autoSubmit
    resendCooldown={30}
    fontFamily="'IBM Plex Serif', Georgia, serif"
    logo={<Icon name="rocket" width="48" height="48" color="#008000" />}
    logoPosition="top"
    onVerify={async (code) => {
      const ok = code === '123456';
      return { success: ok, error: ok ? undefined : 'Invalid or expired code' };
    }}
    onResend={() => console.log('OTP resent')}
    onBack={() => history.back()}
  />
);`,
      },
    },
  },
};