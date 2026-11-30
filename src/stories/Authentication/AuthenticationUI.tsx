"use client";

import React, {
  useRef,
  useState,
  useEffect,
  useId,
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
 * @type AuthenticationDesignVariant
 * @description Strong string literal union representing the supported enterprise architectural design variants.
 */
export type AuthenticationDesignVariant = "material" | "outline" | "neumorphic" | "skeuomorphic";

/**
 * @type AuthenticationLayout
 * @description Controls the structural presentation of the authentication experience.
 * - `'chaimara'`: Executive split-screen showcase pairing the active form with a rich brand media panel.
 * - `'prometheus'`: Kinetic 3D sliding dual-panel card that glides horizontally between Sign In and Sign Up.
 * - `'card'`: Focused, single-column elevated card ideal for modals, drawers, or minimalist portals.
 */
export type AuthenticationLayout = "chaimara" | "prometheus" | "card";

/**
 * @type AuthenticationLogoPosition
 * @description Controls the placement of the injected `logo` relative to the form header block.
 */
export type AuthenticationLogoPosition = "top" | "bottom" | "left" | "right";

/**
 * @type AuthenticationProviderType
 * @description Built-in target backend authentication frameworks and protocols supported out of the box.
 */
export type AuthenticationProviderType =
  | "basic"
  | "firebase"
  | "cognito"
  | "vercel"
  | "aspnet-core"
  | "oauth2";

/**
 * @type BuiltInSocialProvider
 * @description Identifiers for built-in federated identity providers with pre-packaged vector icons.
 */
export type BuiltInSocialProvider =
  | "google"
  | "github"
  | "microsoft"
  | "apple"
  | "facebook"
  | "sso";

/**
 * @type SessionStorageStrategy
 * @description Dictates where authenticated session envelopes are persisted in the browser.
 */
export type SessionStorageStrategy = boolean | "localStorage" | "sessionStorage" | "cookie";

/**
 * @interface AuthFederationProvider
 * @description Configuration object defining a federated OAuth2, OIDC, or SAML identity button.
 */
export interface AuthFederationProvider {
  /** Unique provider identifier (e.g., `'google'`, `'github'`, `'microsoft'`, `'apple'`, `'facebook'`, `'sso'`, or a custom ID). */
  id: BuiltInSocialProvider | (string & {});
  /** Human-readable label displayed inside or as the accessible title of the federation button. */
  label: string;
  /** Optional custom ReactNode icon overriding the built-in vector mark for this provider. */
  icon?: ReactNode;
  /** Optional OAuth2/OIDC scopes requested specifically when authenticating via this provider. */
  scopes?: string[];
}

/**
 * @interface AuthPasswordPolicy
 * @description Declarative client-side password complexity rules enforced during Sign Up.
 */
export interface AuthPasswordPolicy {
  /** Minimum character length required for a valid password. @default 8 */
  minLength?: number;
  /** Requires at least one uppercase Latin character (`A-Z`). @default false */
  requireUppercase?: boolean;
  /** Requires at least one numeric digit (`0-9`). @default false */
  requireNumber?: boolean;
  /** Requires at least one non-alphanumeric symbol. @default false */
  requireSpecialChar?: boolean;
}

/**
 * @interface AuthCustomField
 * @description Defines an extensible custom input field appended to the Sign Up or Sign In form.
 */
export interface AuthCustomField {
  /** Unique form field key included in `AuthCredentials.customData`. */
  name: string;
  /** Accessible label and placeholder text rendered for the input. */
  label: string;
  /** Native HTML input type (e.g., `'text'`, `'tel'`, `'url'`). @default 'text' */
  type?: string;
  /** Marks the custom field as mandatory prior to submission. @default false */
  required?: boolean;
  /** Controls whether the field appears during `'signup'`, `'signin'`, or `'both'`. @default 'signup' */
  visibleIn?: "signup" | "signin" | "both";
  /** Optional HTML `autoComplete` token for browser autofill ergonomics. */
  autoComplete?: string;
}

/**
 * @interface AuthPKCEBundle
 * @description RFC 7636 Proof Key for Code Exchange cryptographic parameters generated via Web Crypto.
 */
export interface AuthPKCEBundle {
  /** Random cryptographic state string mitigating CSRF attacks during OAuth2 redirects. */
  state: string;
  /** High-entropy PKCE code verifier string retained for token exchange. */
  codeVerifier: string;
  /** Base64URL-encoded SHA-256 hash of `codeVerifier`. */
  codeChallenge: string;
  /** Challenge hashing algorithm identifier. Always `'S256'` when SubtleCrypto is available. */
  codeChallengeMethod: "S256" | "plain";
}

/**
 * @interface AuthSecurityMetadata
 * @description Framework-agnostic security context passed alongside user credentials to authentication handlers.
 */
export interface AuthSecurityMetadata {
  /** Target authentication framework strategy configured on the component. */
  authFramework: AuthenticationProviderType;
  /** Optional multi-tenant organization or user-pool identifier (Cognito, Entra ID, ASP.NET Core). */
  tenantId?: string;
  /** Optional anti-forgery / CSRF token (ASP.NET Core `__RequestVerificationToken`, Vercel Auth.js). */
  csrfToken?: string;
  /** Requested OAuth2 / OIDC permission scopes. */
  scopes?: string[];
  /** Custom identity or authorization claims attached to the authentication request. */
  claims?: Record<string, unknown>;
  /** Client-side HMAC-SHA256 password digest generated when `hashKey` is supplied. */
  passwordHash?: string;
  /** Generated RFC 7636 PKCE parameters when `pkce` is enabled. */
  pkce?: AuthPKCEBundle;
  /** Indicates whether the user opted into persistent session storage via the Remember Me toggle. */
  rememberMe: boolean;
  /** ISO-8601 timestamp recording when the authentication attempt was initiated. */
  timestamp: string;
}

/**
 * @interface AuthCredentials
 * @description Normalized credential payload emitted during Sign In, Sign Up, and OTP Verification flows.
 */
export interface AuthCredentials {
  /** Primary email address or username identifier entered by the user. */
  email: string;
  /** Alias of the primary identifier when `identifierType` is `'username'` or `'email-or-username'`. */
  username?: string;
  /** Raw password string (or empty string if `omitRawPasswordWhenHashed` is enabled with `hashKey`). */
  password?: string;
  /** Password confirmation string populated during Sign Up flows. */
  confirmPassword?: string;
  /** One-Time Passcode (OTP) or confirmation code entered during verification. */
  verificationCode?: string;
  /** Key-value dictionary containing values from any configured `customFields`. */
  customData?: Record<string, string>;
  /** Rich cryptographic, tenant, claim, and protocol metadata accompanying the request. */
  metadata?: AuthSecurityMetadata;
}

/**
 * @interface AuthResult
 * @description Standardized response contract returned by `onSignIn`, `onSignUp`, `onVerifyCode`, and `onFederatedAuth`.
 */
export interface AuthResult {
  /** Indicates whether the authentication or verification operation succeeded. */
  success: boolean;
  /** Signals that an additional OTP / confirmation code step is required to complete authentication. */
  requiresVerification?: boolean;
  /** Human-readable error message displayed in an accessible alert banner when `success` is `false`. */
  error?: string;
  /** Optional access, ID, or bearer token persisted if `persistSession` is enabled. */
  token?: string;
  /** Optional refresh token persisted alongside the session envelope. */
  refreshToken?: string;
  /** Optional expiration timestamp (Unix epoch ms or ISO-8601 string) for the persisted session. */
  expiresAt?: number | string;
  /** Optional authenticated user profile object stored in the session envelope. */
  user?: Record<string, unknown>;
  /** Optional server-issued claims merged with client `claims` in the persisted session. */
  claims?: Record<string, unknown>;
  /** Optional dynamic redirect path overriding `onPositivePath` upon completion. */
  redirectPath?: string;
}

/* -------------------------------------------------------------------------- */
/* CRYPTOGRAPHIC, CONTRAST & STORAGE UTILITIES (SSR-SAFE)                     */
/* -------------------------------------------------------------------------- */

const getReadableButtonText = (bgColor: string, fallback = "#ffffff"): string => {
  const trimmed = bgColor.trim();
  let r = 0;
  let g = 0;
  let b = 0;

  if (trimmed.startsWith("#")) {
    const hex = trimmed.slice(1);
    if (hex.length === 3) {
      r = parseInt(hex[0] + hex[0], 16);
      g = parseInt(hex[1] + hex[1], 16);
      b = parseInt(hex[2] + hex[2], 16);
    } else if (hex.length >= 6) {
      r = parseInt(hex.slice(0, 2), 16);
      g = parseInt(hex.slice(2, 4), 16);
      b = parseInt(hex.slice(4, 6), 16);
    } else {
      return fallback;
    }
  } else if (trimmed.startsWith("rgb")) {
    const parts = trimmed.match(/\d+/g);
    if (!parts || parts.length < 3) return fallback;
    r = Number(parts[0]);
    g = Number(parts[1]);
    b = Number(parts[2]);
  } else {
    return fallback;
  }

  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return fallback;
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 155 ? "#0a0a0c" : "#ffffff";
};

const toBase64Url = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const toHex = (buffer: ArrayBuffer): string =>
  Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

const computeClientPasswordHash = async (password: string, hashKey: string): Promise<string> => {
  if (typeof window === "undefined" || !window.crypto?.subtle) {
    return btoa(`${hashKey}:${password}`);
  }
  const enc = new TextEncoder();
  const cryptoKey = await window.crypto.subtle.importKey(
    "raw",
    enc.encode(hashKey),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await window.crypto.subtle.sign("HMAC", cryptoKey, enc.encode(password));
  return toHex(signature);
};

const encryptSessionString = async (plainText: string, passphrase: string): Promise<string> => {
  if (typeof window === "undefined" || !window.crypto?.subtle) {
    return btoa(encodeURIComponent(plainText));
  }
  const enc = new TextEncoder();
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const keyMaterial = await window.crypto.subtle.digest("SHA-256", enc.encode(passphrase));
  const aesKey = await window.crypto.subtle.importKey(
    "raw",
    keyMaterial,
    { name: "AES-GCM" },
    false,
    ["encrypt"]
  );
  const cipherBuffer = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    aesKey,
    enc.encode(plainText)
  );
  return `enc.v1.${toBase64Url(iv.buffer)}.${toBase64Url(cipherBuffer)}`;
};

const generatePKCEBundle = async (): Promise<AuthPKCEBundle> => {
  if (typeof window === "undefined" || !window.crypto?.getRandomValues) {
    const fallback = Math.random().toString(36).slice(2) + Date.now().toString(36);
    return {
      state: fallback,
      codeVerifier: fallback,
      codeChallenge: fallback,
      codeChallengeMethod: "plain",
    };
  }
  const stateBytes = window.crypto.getRandomValues(new Uint8Array(16));
  const verifierBytes = window.crypto.getRandomValues(new Uint8Array(32));
  const state = toBase64Url(stateBytes.buffer);
  const codeVerifier = toBase64Url(verifierBytes.buffer);

  if (window.crypto.subtle) {
    const digest = await window.crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(codeVerifier)
    );
    return {
      state,
      codeVerifier,
      codeChallenge: toBase64Url(digest),
      codeChallengeMethod: "S256",
    };
  }

  return {
    state,
    codeVerifier,
    codeChallenge: codeVerifier,
    codeChallengeMethod: "plain",
  };
};

const persistSessionEnvelope = async (
  strategy: SessionStorageStrategy,
  rememberMe: boolean,
  storageKey: string,
  envelope: Record<string, unknown>,
  encryptionKey?: string
): Promise<void> => {
  if (!strategy || typeof window === "undefined") return;
  const serialized = JSON.stringify(envelope);
  const payload = encryptionKey
    ? await encryptSessionString(serialized, encryptionKey)
    : serialized;

  const resolvedTarget =
    strategy === true ? (rememberMe ? "localStorage" : "sessionStorage") : strategy;

  try {
    if (resolvedTarget === "localStorage") {
      window.localStorage.setItem(storageKey, payload);
    } else if (resolvedTarget === "sessionStorage") {
      window.sessionStorage.setItem(storageKey, payload);
    } else if (resolvedTarget === "cookie" && typeof document !== "undefined") {
      const maxAge = rememberMe ? "; max-age=2592000" : "";
      document.cookie = `${encodeURIComponent(storageKey)}=${encodeURIComponent(payload)}; path=/; SameSite=Lax; Secure${maxAge}`;
    }
  } catch {
    // Fail gracefully in private browsing / quota-restricted sandboxes
  }
};

const NOISE_SVG = `url("data:image/svg+xml;utf8,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.04'/%3E%3C/svg%3E")`;

const renderBuiltInProviderIcon = (id: string): ReactNode => {
  switch (id.toLowerCase()) {
    case "google":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.1 14.6 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.2-.2-1.8H12z" />
        </svg>
      );
    case "github":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.05 1.53 1.05.9 1.57 2.35 1.12 2.92.85.09-.67.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.36 9.36 0 0112 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.81 0 .27.18.59.69.49A10.27 10.27 0 0022 12.26C22 6.58 17.52 2 12 2z" />
        </svg>
      );
    case "microsoft":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#F25022" d="M2 2h9.5v9.5H2z" />
          <path fill="#7FBA00" d="M12.5 2H22v9.5h-9.5z" />
          <path fill="#00A4EF" d="M2 12.5h9.5V22H2z" />
          <path fill="#FFB900" d="M12.5 12.5H22V22h-9.5z" />
        </svg>
      );
    case "apple":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M16.36 12.63c.02 2.54 2.23 3.39 2.25 3.4-.02.06-.35 1.2-1.15 2.38-.69 1.02-1.41 2.03-2.55 2.05-1.12.02-1.48-.66-2.76-.66-1.28 0-1.68.64-2.74.68-1.1.04-1.94-1.1-2.64-2.11-1.43-2.07-2.52-5.85-1.05-8.41.73-1.27 2.04-2.07 3.45-2.09 1.08-.02 2.1.73 2.76.73.66 0 1.9-.9 3.2-.77.54.02 2.08.22 3.06 1.66-.08.05-1.83 1.07-1.83 3.14zM14.27 4.78c.58-.71.98-1.69.87-2.68-.84.03-1.86.56-2.46 1.27-.54.62-1.01 1.62-.88 2.58.94.07 1.89-.46 2.47-1.17z" />
        </svg>
      );
    case "facebook":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="#1877F2" aria-hidden="true">
          <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
        </svg>
      );
    default:
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0110 0v4" />
        </svg>
      );
  }
};

/* -------------------------------------------------------------------------- */
/* REUSABLE ENTERPRISE OTP AUTHENTICATION COMPONENT                           */
/* -------------------------------------------------------------------------- */

/**
 * @interface OTPAuthenticationProps
 * @description Strongly-typed props configuring the standalone or embedded OTP Authentication UI.
 * Every prop is documented for optimal downstream MCP context-injection.
 */
export interface OTPAuthenticationProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange" | "title"> {
  /** Number of individual character cells rendered in the OTP grid. @default 6 */
  length?: number;
  /** Controlled OTP string value. Omit to operate in uncontrolled mode. */
  value?: string;
  /** Initial OTP string value when operating in uncontrolled mode. @default '' */
  defaultValue?: string;
  /** Callback fired whenever any OTP cell changes, receiving the concatenated code string. */
  onChange?: (code: string) => void;
  /** Async or sync verification handler invoked when the user submits or completes the OTP. */
  onVerify?: (code: string) => Promise<void | AuthResult> | void | AuthResult;
  /** Optional handler invoked when the user clicks the Resend OTP trigger. */
  onResend?: () => Promise<void> | void;
  /** Optional handler invoked to return to the previous Sign In / Sign Up screen. */
  onBack?: () => void;
  /** Automatically invokes `onVerify` as soon as all `length` cells are populated. @default false */
  autoSubmit?: boolean;
  /** Restricts cell entry strictly to numeric digits (`0-9`). Set to `false` to allow alphanumeric codes. @default true */
  numericOnly?: boolean;
  /** Cooldown duration in seconds enforced after clicking Resend before another OTP can be requested. @default 30 */
  resendCooldown?: number;
  /** Heading text displayed at the top of the OTP prompt. @default 'OTP Authentication' */
  title?: ReactNode;
  /** Contextual subtitle displayed beneath the OTP heading. @default 'Enter the 6 digit OTP sent to your email.' */
  subtitle?: ReactNode;
  /** Text rendered inside the primary verification submit button. @default 'Verify & Continue' */
  submitLabel?: ReactNode;
  /** Text rendered inside the primary submit button while verification is in progress. @default 'Verifying...' */
  verifyingText?: ReactNode;
  /** Prompt text displayed beside the resend action link. @default "Didn’t receive an OTP?" */
  resendPromptText?: ReactNode;
  /** Label rendered inside the resend OTP trigger button. @default 'Resend' */
  resendBtnText?: ReactNode;
  /** Label rendered inside the back navigation button when `onBack` is supplied. @default '← Back to Sign In' */
  backBtnText?: ReactNode;
  /** Optional error string displayed in an accessible alert banner above the OTP cells. */
  errorMessage?: string;
  /** External loading state disabling inputs and showing busy feedback on the submit button. @default false */
  isLoading?: boolean;
  /** Renders only the inner OTP form/card content without the full-screen `.mito-otp-screen` wrapper when embedded inside `AuthenticationUI`. @default false */
  embedded?: boolean;
  /** Optional full-bleed background image URL rendered behind the standalone OTP screen. */
  backgroundImage?: string;
  /** Optional brand title lockup displayed above the standalone OTP card (adapted from CodePen `.logotext`). */
  brandTitle?: ReactNode;
  /** CSS color or `linear-gradient(...)` string overriding the default `#cfe7fa -> #6393c1` gradient on `brandTitle`. */
  brandColor?: string;
  /** Custom ReactNode overriding the standalone brand title/logo header above the OTP card. */
  brandNode?: ReactNode;
  /** Optional ReactNode logo icon injected into the OTP header. */
  logo?: ReactNode;
  /** Explicit CSS width applied to the logo container (e.g., `'48px'`, `48`). */
  logoWidth?: string | number;
  /** Explicit CSS height applied to the logo container (e.g., `'48px'`, `48`). */
  logoHeight?: string | number;
  /** Placement of the injected `logo` relative to the OTP header (`'top'`, `'bottom'`, `'left'`, `'right'`). @default 'top' */
  logoPosition?: AuthenticationLogoPosition;
  /** Enterprise architectural design variant governing surface depth, borders, and tactile cells. @default 'material' */
  design?: AuthenticationDesignVariant;
  /** Toggles ultra-translucent Apotheosis frosted glassmorphism across the OTP card. @default false */
  trueGlass?: boolean;
  /** Explicit CSS `box-shadow` string overriding the default card shadow. */
  dropShadow?: string;
  /** Custom CSS font-family string applied to the OTP typography. @default '"Bodoni Moda Variable", -apple-system, sans-serif' */
  fontFamily?: string;
  /** Force dark mode rendering independent of global UI context. @default false */
  darkMode?: boolean;
  /** Dynamic light/dark brand accent color mapping. */
  darkModeColors?: { light: string; dark: string };
  /** Primary accent color override for focus rings and the primary action button in light mode. */
  primaryColor?: string;
  /** Primary accent color override specifically for dark mode contexts. */
  darkPrimaryColor?: string;
  /** Explicit submit button text color override in light mode (auto-contrasted when omitted). */
  buttonTextColor?: string;
  /** Explicit submit button text color override in dark mode (auto-contrasted when omitted). */
  darkButtonTextColor?: string;
  /** Explicit card/surface background color override for light mode contexts. */
  backgroundColor?: string;
  /** Explicit card/surface background color override specifically for dark mode contexts. */
  darkBackgroundColor?: string;
  /** Explicit primary text color override for light mode contexts. */
  textColor?: string;
  /** Explicit primary text color override specifically for dark mode contexts. */
  darkTextColor?: string;
  /** Explicit secondary/subtitle text color override for light mode contexts. */
  mutedTextColor?: string;
  /** Explicit secondary/subtitle text color override specifically for dark mode contexts. */
  darkMutedTextColor?: string;
  /** Explicit alert/error accent color override. @default '#ef4444' */
  errorColor?: string;
  /** Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic variants. @default 10 */
  elevation?: number;
  /** Shadow contrast multiplier for Neumorphic and Skeuomorphic surfaces. @default 1 */
  neuIntensity?: number;
  /** Global lighting angle dictating X/Y shadow offsets for 3D variants. @default 'top-left' */
  lightSource?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  /** Delegates root wrapper rendering to its immediate child via Radix Slot. @default false */
  asChild?: boolean;
}

/**
 * @component OTPAuthentication
 * @description Standalone and embeddable enterprise OTP verification component adapted from the MGM OTP UI.
 * Supports segmented character entry, clipboard paste auto-fill, keyboard arrow/backspace traversal,
 * resend cooldowns, custom `brandColor` accents, multi-variant 3D surfaces, and Apotheosis `trueGlass` styling.
 */
export const OTPAuthentication = React.forwardRef<HTMLDivElement, OTPAuthenticationProps>(
  (
    {
      length = 6,
      value: controlledValue,
      defaultValue = "",
      onChange,
      onVerify,
      onResend,
      onBack,
      autoSubmit = false,
      numericOnly = true,
      resendCooldown = 30,
      title = "OTP Authentication",
      subtitle = `Enter the ${length} digit OTP sent to your email.`,
      submitLabel = "Verify & Continue",
      verifyingText = "Verifying...",
      resendPromptText = "Didn’t receive an OTP?",
      resendBtnText = "Resend",
      backBtnText = "← Back to Sign In",
      errorMessage,
      isLoading: externalLoading = false,
      embedded = false,
      backgroundImage,
      brandTitle,
      brandColor,
      brandNode,
      logo,
      logoWidth,
      logoHeight,
      logoPosition = "top",
      design = "material",
      trueGlass = false,
      dropShadow,
      fontFamily = '"Bodoni Moda Variable", -apple-system, sans-serif',
      darkMode = false,
      darkModeColors,
      primaryColor,
      darkPrimaryColor,
      buttonTextColor,
      darkButtonTextColor,
      backgroundColor,
      darkBackgroundColor,
      textColor,
      darkTextColor,
      mutedTextColor,
      darkMutedTextColor,
      errorColor = "#ef4444",
      elevation = 10,
      neuIntensity = 1,
      lightSource = "top-left",
      asChild = false,
      className = "",
      style,
      ...props
    },
    ref
  ): JSX.Element => {
    const rootRef = useRef<HTMLDivElement | null>(null);
    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
    const autoSubmittedCodeRef = useRef<string>("");

    const safeLength = Math.max(4, Math.min(8, length));
    const [internalCode, setInternalCode] = useState<string>(defaultValue.slice(0, safeLength));
    const [internalError, setInternalError] = useState<string>("");
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [cooldown, setCooldown] = useState<number>(0);
    const [neuVars, setNeuVars] = useState<CSSProperties>({});

    const globalContext = useGlobalUIContext();
    const codeValue = controlledValue !== undefined ? controlledValue : internalCode;
    const isBusy = externalLoading || submitting;
    const activeError = errorMessage || internalError;

    const resolvedAccent = darkMode
      ? darkPrimaryColor ||
        primaryColor ||
        darkModeColors?.dark ||
        globalContext.themeColors?.dark ||
        "#38bdf8"
      : primaryColor ||
        darkModeColors?.light ||
        globalContext.themeColors?.light ||
        "#019d9a";

    const resolvedBtnText = darkMode
      ? darkButtonTextColor || buttonTextColor || getReadableButtonText(resolvedAccent, "#0a0a0c")
      : buttonTextColor || getReadableButtonText(resolvedAccent, "#ffffff");

    const resolvedBg = darkMode
      ? darkBackgroundColor || backgroundColor || "#121318"
      : backgroundColor || "#ffffff";

    const resolvedText = darkMode
      ? darkTextColor || textColor || "#f8fafc"
      : textColor || "#101828";

    const resolvedMuted = darkMode
      ? darkMutedTextColor || mutedTextColor || "rgba(255, 255, 255, 0.62)"
      : mutedTextColor || "#667085";

    const resolvedBrandGradient =
      brandColor || "linear-gradient(90deg, #cfe7fa 0%, #6393c1 100%)";

    // Resend countdown timer
    useEffect(() => {
      if (cooldown <= 0) return;
      const timer = setInterval(() => {
        setCooldown((prev) => Math.max(0, prev - 1));
      }, 1000);
      return () => clearInterval(timer);
    }, [cooldown]);

    // Ambient-aware Neumorphic & Skeuomorphic surface calculation
    useEffect(() => {
      if ((design === "neumorphic" || design === "skeuomorphic") && rootRef.current) {
        const explicitBg = darkMode ? darkBackgroundColor || backgroundColor : backgroundColor;
        const envBg =
          explicitBg ||
          (!darkMode && typeof document !== "undefined"
            ? getNearestParentBackground(rootRef.current.parentElement || document.body)
            : undefined) ||
          resolvedBg;

        const x = lightSource.includes("left") ? elevation : -elevation;
        const y = lightSource.includes("top") ? elevation : -elevation;
        const blur = elevation * 2;

        setNeuVars({
          "--mito-otp-env-bg": envBg,
          "--mito-otp-shadow-dark": adjustColor(envBg, -22 * neuIntensity),
          "--mito-otp-shadow-light": adjustColor(envBg, 22 * neuIntensity),
          "--mito-otp-x": `${x}px`,
          "--mito-otp-y": `${y}px`,
          "--mito-otp-blur": `${blur}px`,
        } as CSSProperties);
      } else {
        setNeuVars({});
      }
    }, [
      design,
      elevation,
      lightSource,
      neuIntensity,
      backgroundColor,
      darkBackgroundColor,
      darkMode,
      resolvedBg,
    ]);

    const digits = Array.from({ length: safeLength }, (_, idx) => codeValue[idx] || "");

    const updateCode = useCallback(
      (nextDigits: string[]) => {
        const joined = nextDigits.join("").slice(0, safeLength);
        if (controlledValue === undefined) {
          setInternalCode(joined);
        }
        setInternalError("");
        onChange?.(joined);
      },
      [controlledValue, onChange, safeLength]
    );

    const executeVerify = useCallback(
      async (targetCode: string) => {
        if (!onVerify || targetCode.length < safeLength || isBusy) return;
        setSubmitting(true);
        setInternalError("");
        try {
          const res = await onVerify(targetCode);
          if (res && typeof res === "object" && !res.success && res.error) {
            setInternalError(res.error);
          }
        } catch (err: unknown) {
          setInternalError(err instanceof Error ? err.message : "Verification failed.");
        } finally {
          setSubmitting(false);
        }
      },
      [onVerify, safeLength, isBusy]
    );

    useEffect(() => {
      if (
        autoSubmit &&
        codeValue.length === safeLength &&
        autoSubmittedCodeRef.current !== codeValue
      ) {
        autoSubmittedCodeRef.current = codeValue;
        void executeVerify(codeValue);
      } else if (codeValue.length < safeLength) {
        autoSubmittedCodeRef.current = "";
      }
    }, [autoSubmit, codeValue, safeLength, executeVerify]);

    const sanitizeChar = (raw: string): string => {
      const cleaned = numericOnly ? raw.replace(/[^0-9]/g, "") : raw.replace(/[^a-zA-Z0-9]/g, "");
      return cleaned.slice(-1).toUpperCase();
    };

    const handleCellChange = (idx: number, rawVal: string) => {
      if (!rawVal) {
        const next = [...digits];
        next[idx] = "";
        updateCode(next);
        return;
      }
      const ch = sanitizeChar(rawVal);
      if (!ch) return;
      const next = [...digits];
      next[idx] = ch;
      updateCode(next);
      if (idx < safeLength - 1) {
        inputRefs.current[idx + 1]?.focus();
      }
    };

    const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Backspace") {
        if (digits[idx]) {
          const next = [...digits];
          next[idx] = "";
          updateCode(next);
        } else if (idx > 0) {
          const next = [...digits];
          next[idx - 1] = "";
          updateCode(next);
          inputRefs.current[idx - 1]?.focus();
        }
        e.preventDefault();
      } else if (e.key === "ArrowLeft" && idx > 0) {
        inputRefs.current[idx - 1]?.focus();
        e.preventDefault();
      } else if (e.key === "ArrowRight" && idx < safeLength - 1) {
        inputRefs.current[idx + 1]?.focus();
        e.preventDefault();
      } else if (e.key === "Enter" && codeValue.length === safeLength) {
        e.preventDefault();
        void executeVerify(codeValue);
      }
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
      e.preventDefault();
      const pasted = e.clipboardData.getData("text");
      const filtered = (
        numericOnly ? pasted.replace(/[^0-9]/g, "") : pasted.replace(/[^a-zA-Z0-9]/g, "")
      )
        .toUpperCase()
        .slice(0, safeLength);
      if (!filtered) return;
      const next = Array.from({ length: safeLength }, (_, i) => filtered[i] || "");
      updateCode(next);
      const focusIdx = Math.min(filtered.length, safeLength - 1);
      inputRefs.current[focusIdx]?.focus();
    };

    const handleResendClick = async () => {
      if (!onResend || cooldown > 0 || isBusy) return;
      setCooldown(resendCooldown);
      await onResend();
    };

    const resolvedLogoW = typeof logoWidth === "number" ? `${logoWidth}px` : logoWidth;
    const resolvedLogoH = typeof logoHeight === "number" ? `${logoHeight}px` : logoHeight;

    const cssVars = {
      "--mito-otp-font": fontFamily,
      "--mito-otp-bg": resolvedBg,
      "--mito-otp-text": resolvedText,
      "--mito-otp-muted": resolvedMuted,
      "--mito-otp-accent": resolvedAccent,
      "--mito-otp-btn-text": resolvedBtnText,
      "--mito-otp-brand-color": resolvedBrandGradient,
      "--mito-otp-error": errorColor,
      "--mito-otp-border": darkMode ? "rgba(255, 255, 255, 0.12)" : "#d9d9d9",
      "--mito-otp-glass-bg": darkMode ? "rgba(255, 255, 255, 0.03)" : "rgba(255, 255, 255, 0.05)",
      "--mito-otp-glass-border": darkMode ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)",
      ...(dropShadow ? { "--mito-otp-custom-shadow": dropShadow } : {}),
      ...neuVars,
    } as CSSProperties;

    const Comp = asChild ? Slot : "div";

    const renderLogoSlot = () =>
      logo ? (
        <div
          className="mito-otp-logo-slot"
          style={{ width: resolvedLogoW, height: resolvedLogoH }}
        >
          {logo}
        </div>
      ) : null;

    const innerCard = (
      <div
        className={`mito-otp-card mito-otp-design-${design} ${trueGlass ? "mito-otp-glass-card" : ""}`}
      >
        {trueGlass && <div className="mito-otp-noise" aria-hidden="true" />}

        <div className={`mito-otp-header mito-otp-logo-pos-${logoPosition}`}>
          {(logoPosition === "top" || logoPosition === "left") && renderLogoSlot()}
          <div className="mito-otp-title-wrap">
            {title && <h5 className="mito-otp-title">{title}</h5>}
            {subtitle && <p className="mito-otp-subtitle">{subtitle}</p>}
          </div>
          {(logoPosition === "bottom" || logoPosition === "right") && renderLogoSlot()}
        </div>

        {activeError && (
          <div className="mito-otp-error" role="alert">
            {activeError}
          </div>
        )}

        <div className="mito-otp-grid" role="group" aria-label="One-Time Passcode">
          {digits.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              type="text"
              inputMode={numericOnly ? "numeric" : "text"}
              autoComplete={idx === 0 ? "one-time-code" : "off"}
              maxLength={1}
              value={digit}
              disabled={isBusy}
              aria-label={`Digit ${idx + 1} of ${safeLength}`}
              aria-invalid={Boolean(activeError)}
              className={`mito-otp-cell ${digit ? "is-filled" : ""}`}
              onChange={(e) => handleCellChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              onPaste={handlePaste}
              onFocus={(e) => e.currentTarget.select()}
            />
          ))}
        </div>

        <button
          type="button"
          className="mito-otp-submit-btn"
          disabled={isBusy || codeValue.length < safeLength}
          aria-busy={isBusy}
          onClick={() => void executeVerify(codeValue)}
        >
          {isBusy ? verifyingText : submitLabel}
        </button>

        {(onResend || onBack) && (
          <div className="mito-otp-footer">
            {onResend && (
              <p className="mito-otp-resend-text">
                {resendPromptText}{" "}
                <button
                  type="button"
                  className="mito-otp-link-btn"
                  disabled={cooldown > 0 || isBusy}
                  onClick={() => void handleResendClick()}
                >
                  {cooldown > 0 ? `${resendBtnText} (${cooldown}s)` : resendBtnText}
                </button>
              </p>
            )}
            {onBack && (
              <button
                type="button"
                className="mito-otp-back-btn"
                disabled={isBusy}
                onClick={onBack}
              >
                {backBtnText}
              </button>
            )}
          </div>
        )}
      </div>
    );

    return (
      <Comp
        ref={(node: HTMLDivElement | null) => {
          rootRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
        }}
        className={`mito-otp-root ${embedded ? "mito-otp-embedded" : "mito-otp-screen"} ${
          darkMode ? "mito-otp-dark" : ""
        } ${trueGlass ? "mito-otp-glass" : ""} ${className}`}
        style={{ ...cssVars, ...style }}
        {...props}
      >
        <style
          dangerouslySetInnerHTML={{
            __html: `
          .mito-otp-root, .mito-otp-root *, .mito-otp-root *::before, .mito-otp-root *::after {
            box-sizing: border-box;
          }
          .mito-otp-root {
            font-family: var(--mito-otp-font);
            color: var(--mito-otp-text);
            width: 100%;
          }
          .mito-otp-screen {
            position: relative;
            min-height: 100vh;
            min-height: 100dvh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 1.5rem;
            background-color: var(--mito-otp-bg);
            overflow-x: clip;
            isolation: isolate;
          }
          .mito-otp-bg-img {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            object-fit: cover;
            z-index: -1;
          }
          .mito-otp-brand-banner {
            margin-bottom: 1.25rem;
            text-align: center;
          }
          .mito-otp-brand-gradient {
            margin: 0;
            font-size: clamp(1.5rem, 3vw, 2.15rem);
            font-weight: 700;
            background: var(--mito-otp-brand-color);
            -webkit-background-clip: text;
            background-clip: text;
            -webkit-text-fill-color: transparent;
            color: transparent;
          }
          .mito-otp-card {
            position: relative;
            width: 100%;
            max-width: 540px;
            padding: 2.25rem 2rem;
            border-radius: 20px;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 1.35rem;
            overflow: hidden;
          }
          .mito-otp-embedded .mito-otp-card {
            padding: 0.5rem 0;
            max-width: 100%;
            background: transparent !important;
            border: none !important;
            box-shadow: none !important;
            backdrop-filter: none !important;
          }
          .mito-otp-design-material {
            background-color: var(--mito-otp-bg);
            box-shadow: var(--mito-otp-custom-shadow, 0 14px 34px rgba(0, 0, 0, 0.1));
          }
          .mito-otp-dark .mito-otp-design-material {
            box-shadow: var(--mito-otp-custom-shadow, 0 18px 42px rgba(0, 0, 0, 0.52));
          }
          .mito-otp-design-outline {
            background-color: var(--mito-otp-bg);
            border: 1.5px solid var(--mito-otp-border);
            box-shadow: var(--mito-otp-custom-shadow, none);
          }
          .mito-otp-design-neumorphic {
            background-color: var(--mito-otp-env-bg);
            background-image: linear-gradient(145deg, rgba(255,255,255,0.14) 0%, transparent 50%, rgba(0,0,0,0.04) 100%);
            border-radius: 26px;
            box-shadow: var(
              --mito-otp-custom-shadow,
              var(--mito-otp-x, 10px) var(--mito-otp-y, 10px) var(--mito-otp-blur, 20px) var(--mito-otp-shadow-dark, rgba(0,0,0,0.18)),
              calc(var(--mito-otp-x, 10px) * -1) calc(var(--mito-otp-y, 10px) * -1) var(--mito-otp-blur, 20px) var(--mito-otp-shadow-light, rgba(255,255,255,0.75))
            );
          }
          .mito-otp-design-skeuomorphic {
            background-color: var(--mito-otp-env-bg);
            background-image: linear-gradient(180deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.12) 22%, rgba(0,0,0,0.03) 70%, rgba(0,0,0,0.14) 100%);
            border: 1px solid rgba(0,0,0,0.18);
            border-top: 1px solid rgba(255,255,255,0.85);
            box-shadow: var(
              --mito-otp-custom-shadow,
              inset 0 2px 2px rgba(255,255,255,0.8),
              0 18px 36px rgba(0,0,0,0.22)
            );
          }
          .mito-otp-dark .mito-otp-design-skeuomorphic {
            background-image: linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 22%, rgba(0,0,0,0.22) 70%, rgba(0,0,0,0.48) 100%);
            border: 1px solid rgba(0,0,0,0.65);
            border-top: 1px solid rgba(255,255,255,0.18);
            box-shadow: var(
              --mito-otp-custom-shadow,
              inset 0 1px 1px rgba(255,255,255,0.18),
              0 22px 44px rgba(0,0,0,0.65)
            );
          }
          .mito-otp-glass-card {
            background: var(--mito-otp-glass-bg) !important;
            background-image: none !important;
            backdrop-filter: blur(24px);
            -webkit-backdrop-filter: blur(24px);
            border: 1px solid var(--mito-otp-glass-border) !important;
            box-shadow: var(--mito-otp-custom-shadow, 0 20px 40px rgba(0,0,0,0.16), inset 0 1px 1px rgba(255,255,255,0.08)) !important;
          }
          .mito-otp-noise {
            position: absolute;
            inset: 0;
            pointer-events: none;
            background: ${NOISE_SVG};
            mix-blend-mode: overlay;
          }
          .mito-otp-header {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.85rem;
            width: 100%;
          }
          .mito-otp-logo-pos-top, .mito-otp-logo-pos-bottom {
            flex-direction: column;
            text-align: center;
          }
          .mito-otp-logo-pos-left, .mito-otp-logo-pos-right {
            flex-direction: row;
            text-align: left;
          }
          .mito-otp-logo-slot {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .mito-otp-logo-slot img, .mito-otp-logo-slot svg {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
          }
          .mito-otp-title {
            margin: 0;
            font-size: clamp(1.45rem, 2.5vw, 1.95rem);
            font-weight: 700;
            line-height: 1.25;
            color: var(--mito-otp-text);
          }
          .mito-otp-subtitle {
            margin: 0.35rem 0 0 0;
            font-size: 0.9rem;
            color: var(--mito-otp-muted);
          }
          .mito-otp-error {
            width: 100%;
            padding: 0.65rem 0.9rem;
            border-radius: 10px;
            font-size: 0.85rem;
            background: color-mix(in srgb, var(--mito-otp-error) 12%, transparent);
            border: 1px solid color-mix(in srgb, var(--mito-otp-error) 36%, transparent);
            color: var(--mito-otp-error);
            text-align: center;
          }
          .mito-otp-grid {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: clamp(0.35rem, 1.5vw, 0.65rem);
            width: 100%;
            margin: 0.35rem 0;
          }
          .mito-otp-cell {
            width: clamp(2.45rem, 11vw, 3.45rem);
            height: clamp(2.85rem, 12vw, 3.65rem);
            font-family: inherit;
            font-size: clamp(1.25rem, 4vw, 1.75rem);
            font-weight: 700;
            text-align: center;
            color: var(--mito-otp-text);
            background: rgba(128, 128, 128, 0.04);
            border: 1.5px solid var(--mito-otp-border);
            border-radius: 12px;
            outline: none;
            transition: border-color 0.2s ease, box-shadow 0.2s ease, transform 0.15s ease;
          }
          .mito-otp-design-neumorphic:not(.mito-otp-glass-card) .mito-otp-cell {
            background: var(--mito-otp-env-bg);
            border: none;
            box-shadow: inset 3px 3px 6px var(--mito-otp-shadow-dark, rgba(0,0,0,0.18)),
                        inset -3px -3px 6px var(--mito-otp-shadow-light, rgba(255,255,255,0.75));
          }
          .mito-otp-design-skeuomorphic:not(.mito-otp-glass-card) .mito-otp-cell {
            background: rgba(0, 0, 0, 0.04);
            box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.16), 0 1px 0 rgba(255, 255, 255, 0.65);
          }
          .mito-otp-dark .mito-otp-design-skeuomorphic:not(.mito-otp-glass-card) .mito-otp-cell {
            background: rgba(0, 0, 0, 0.35);
            box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.65), 0 1px 0 rgba(255, 255, 255, 0.1);
          }
          .mito-otp-cell:focus {
            border-color: var(--mito-otp-accent);
            box-shadow: 0 0 0 3px color-mix(in srgb, var(--mito-otp-accent) 22%, transparent);
            transform: translateY(-1px);
          }
          .mito-otp-cell.is-filled {
            border-color: var(--mito-otp-accent);
          }
          .mito-otp-submit-btn {
            width: 100%;
            max-width: 380px;
            padding: 0.8rem 1.5rem;
            border-radius: 9999px;
            border: 1px solid var(--mito-otp-accent);
            background-color: var(--mito-otp-accent);
            color: var(--mito-otp-btn-text);
            font-family: inherit;
            font-size: 0.975rem;
            font-weight: 600;
            cursor: pointer;
            transition: transform 0.2s ease, opacity 0.2s ease, box-shadow 0.2s ease;
          }
          .mito-otp-submit-btn:hover:not(:disabled) {
            transform: translateY(-1px);
            box-shadow: 0 8px 20px color-mix(in srgb, var(--mito-otp-accent) 32%, transparent);
          }
          .mito-otp-submit-btn:disabled {
            opacity: 0.55;
            cursor: not-allowed;
          }
          .mito-otp-footer {
            width: 100%;
            padding-top: 1rem;
            border-top: 1px solid var(--mito-otp-border);
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 0.5rem;
            text-align: center;
          }
          .mito-otp-resend-text {
            margin: 0;
            font-size: 0.875rem;
            color: var(--mito-otp-muted);
          }
          .mito-otp-link-btn, .mito-otp-back-btn {
            background: none;
            border: none;
            padding: 0;
            font-family: inherit;
            font-size: 0.875rem;
            font-weight: 600;
            color: var(--mito-otp-accent);
            cursor: pointer;
          }
          .mito-otp-link-btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }
          .mito-otp-back-btn {
            color: var(--mito-otp-muted);
            font-weight: 500;
          }
        `,
          }}
        />

        {!embedded && backgroundImage && (
          <img src={backgroundImage} alt="" aria-hidden="true" className="mito-otp-bg-img" />
        )}

        {!embedded && (brandNode || brandTitle) && (
          <div className="mito-otp-brand-banner">
            {brandNode || <h1 className="mito-otp-brand-gradient">{brandTitle}</h1>}
          </div>
        )}

        {innerCard}
      </Comp>
    );
  }
);
OTPAuthentication.displayName = "OTPAuthentication";

/* -------------------------------------------------------------------------- */
/* MASTER AUTHENTICATION UI PROPS & COMPONENT                                 */
/* -------------------------------------------------------------------------- */

/**
 * @interface AuthenticationUIProps
 * @description Comprehensive prop contract for the Universal Enterprise AuthenticationUI component.
 * Every prop includes rich JSDoc context to guarantee deterministic downstream MCP context-injection.
 */
export interface AuthenticationUIProps extends React.HTMLAttributes<HTMLDivElement> {
  // --- LAYOUT & ARCHITECTURAL DESIGN ---
  /** Structural layout mode (`'chaimara'` split-screen, `'prometheus'` 3D sliding box, or `'card'` centered portal). @default 'chaimara' */
  layout?: AuthenticationLayout;
  /** Enterprise architectural design variant governing surface depth, borders, and tactile controls. @default 'neumorphic' */
  design?: AuthenticationDesignVariant;
  /** Backwards-compatible alias for `design`. When `design` is explicitly passed, `design` takes precedence. */
  variant?: AuthenticationDesignVariant;
  /** Toggles ultra-translucent Apotheosis frosted glassmorphism (with 24px blur, 1px glass rims, and fractal noise grain). @default false */
  trueGlass?: boolean;
  /** Explicit CSS `box-shadow` override applied to the primary authentication container. */
  dropShadow?: string;
  /** Custom CSS font-family string applied across all authentication typography. @default '"Bodoni Moda Variable", -apple-system, sans-serif' */
  fontFamily?: string;

  // --- THEME & COLOR OVERRIDES ---
  /** Force dark mode rendering independent of global UI context or OS preference. @default false */
  darkMode?: boolean;
  /** Dynamic light/dark mode brand accent color mapping overriding global context tokens. */
  darkModeColors?: { light: string; dark: string };
  /** Primary accent color override for buttons, focus rings, and active highlights in light mode. */
  primaryColor?: string;
  /** Primary accent color override specifically for dark mode contexts. */
  darkPrimaryColor?: string;
  /** Explicit primary submit button text color override in light mode (auto-contrasted when omitted). */
  buttonTextColor?: string;
  /** Explicit primary submit button text color override in dark mode (auto-contrasted when omitted). */
  darkButtonTextColor?: string;
  /** Explicit surface background color override for light mode contexts. */
  backgroundColor?: string;
  /** Explicit surface background color override specifically for dark mode contexts. */
  darkBackgroundColor?: string;
  /** Explicit primary text color override for light mode contexts. */
  textColor?: string;
  /** Explicit primary text color override specifically for dark mode contexts. */
  darkTextColor?: string;
  /** Explicit secondary/subtitle muted text color override for light mode contexts. */
  mutedTextColor?: string;
  /** Explicit secondary/subtitle muted text color override specifically for dark mode contexts. */
  darkMutedTextColor?: string;
  /** Explicit error alert banner and border color override. @default '#ef4444' */
  errorColor?: string;
  /** Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic shadow spread and offset. @default 12 */
  elevation?: number;
  /** Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity. @default 1 */
  neuIntensity?: number;
  /** Global lighting direction dictating X/Y shadow trajectories for Neumorphic and Skeuomorphic surfaces. @default 'top-left' */
  lightSource?: "top-left" | "top-right" | "bottom-left" | "bottom-right";

  // --- BRANDING & 4-WAY LOGO INJECTION ---
  /** Custom ReactNode that completely overrides the default `brandImage`, `brandLogo`, `brandTitle`, and `brandSubtitle` showcase section. */
  brandNode?: ReactNode;
  /** Background artwork URL displayed in the Chaimara split-screen brand panel. @default '/assets/default-bg.jpg' */
  brandImage?: string;
  /** Secondary image URL rendered inside the default brand showcase section. */
  brandLogo?: string;
  /** Primary brand headline rendered inside the brand showcase section. @default 'Chímaira' */
  brandTitle?: ReactNode;
  /** Secondary brand eyebrow or tagline rendered inside the brand showcase section. @default 'BUILT BY MITO UI' */
  brandSubtitle?: ReactNode;
  /** Text color override for the Chaimara brand showcase panel. @default '#ffffff' */
  brandPanelTextColor?: string;
  /** CSS background/gradient override for the Chaimara brand image overlay scrim. */
  brandOverlayColor?: string;
  /** ReactNode logo icon injected directly into the form header block. */
  logo?: ReactNode;
  /** Explicit CSS width applied to the injected `logo` container (e.g., `'44px'`, `44`). */
  logoWidth?: string | number;
  /** Explicit CSS height applied to the injected `logo` container (e.g., `'44px'`, `44`). */
  logoHeight?: string | number;
  /** Controls the placement of the injected `logo` relative to the form title (`'top'`, `'bottom'`, `'left'`, `'right'`). @default 'top' */
  logoPosition?: AuthenticationLogoPosition;

  // --- CUSTOMIZABLE HEADER, PROMPT, BUTTON & FORM MICROCOPY ---
  /** Custom heading text rendered in the form header during Sign In mode. @default 'Sign In' */
  signInText?: ReactNode;
  /** Custom heading text rendered in the form header during Sign Up mode. @default 'Create Account' */
  signUpText?: ReactNode;
  /** Convenience PascalCase alias for `signUpText`. When `signUpText` is provided, `signUpText` takes precedence. */
  SignUpText?: ReactNode;
  /** Custom subtitle rendered beneath the form title during Sign In mode. @default 'Authenticate to access your workspace.' */
  signInSubtitle?: ReactNode;
  /** Custom subtitle rendered beneath the form title during Sign Up mode. @default 'Enter your details to provision access.' */
  signUpSubtitle?: ReactNode;
  /** Prompt copy asking existing users if they already have an account (displayed when switching back to Sign In). @default 'Have an account?' */
  signInPrompt?: ReactNode;
  /** Prompt copy asking new users if they need an account (displayed when switching to Sign Up). @default 'Need an account?' */
  signUpPrompt?: ReactNode;
  /** Custom label for Sign In submit and mode-switch buttons. @default 'Sign In' */
  signInBtnText?: ReactNode;
  /** Custom label for Sign Up submit and mode-switch buttons. @default 'Sign Up' */
  signUpBtnText?: ReactNode;
  /** Custom text rendered on the submit button while an authentication request is processing. @default 'Processing...' */
  processingText?: ReactNode;
  /** Custom divider label displayed between federated social buttons and credential inputs. */
  dividerText?: ReactNode;
  /** Custom placeholder override for the primary email/username input field. */
  identifierPlaceholder?: string;
  /** Custom placeholder override for the password input field. @default 'Password' */
  passwordPlaceholder?: string;
  /** Custom placeholder override for the confirm password input field. @default 'Confirm Password' */
  confirmPasswordPlaceholder?: string;
  /** Custom label for the button revealing the password in plain text. @default 'Show' */
  showPasswordText?: ReactNode;
  /** Custom label for the button masking the password text. @default 'Hide' */
  hidePasswordText?: ReactNode;

  // --- SESSION & RECOVERY VISIBILITY / TEXT CONTROLS ---
  /** Renders the "Remember session" checkbox allowing users to toggle persistent vs. session-scoped storage. Set to `false` to hide. @default true */
  showRememberMe?: boolean;
  /** Custom label rendered beside the Remember Me checkbox. @default 'Remember session' */
  rememberSessionText?: ReactNode;
  /** Controls visibility of the Forgot Password button when `onForgotPassword` is provided (or standalone). Set to `false` to disable/hide. @default true */
  showForgotPassword?: boolean;
  /** Custom label rendered inside the Forgot Password trigger button. @default 'Forgot password?' */
  forgotPasswordText?: ReactNode;

  // --- UNIVERSAL AUTH FRAMEWORKS, FEDERATION & OTP FLOW ---
  /** Target backend authentication framework semantics (`'basic'`, `'firebase'`, `'cognito'`, `'vercel'`, `'aspnet-core'`, `'oauth2'`). @default 'basic' */
  authFramework?: AuthenticationProviderType;
  /** Controls whether the primary identifier input accepts `'email'`, `'username'`, or `'email-or-username'`. @default 'email' */
  identifierType?: "email" | "username" | "email-or-username";
  /** Initial form mode when mounted (`'signin'`, `'signup'`, or `'otp'`). @default 'signin' */
  defaultMode?: "signin" | "signup" | "otp";
  /** Launches directly into or enables the segmented enterprise OTP Authentication prompt flow. @default false */
  otpAuthentication?: boolean;
  /** Number of segmented character cells displayed during OTP verification. @default 6 */
  otpLength?: number;
  /** Automatically submits the OTP verification request once all `otpLength` cells are filled. @default false */
  autoSubmitOTP?: boolean;
  /** Cooldown in seconds before the user can trigger another OTP resend. @default 30 */
  otpResendCooldown?: number;
  /** Optional brand accent color or gradient forwarded to the embedded/standalone `OTPAuthentication` header. */
  otpBrandColor?: string;
  /** Enforces an OTP verification step after a successful Sign In when `res.requiresVerification` is true. @default false */
  signInVerificationCode?: boolean;
  /** Enforces an OTP verification step after a successful Sign Up when `res.requiresVerification` is true. @default true */
  signUpVerificationCode?: boolean;
  /** Array of federated OAuth2/OIDC/Social providers (e.g., Google, GitHub, Microsoft, Apple, Facebook, SSO) rendered as tactile buttons. */
  providers?: AuthFederationProvider[];
  /** Additional declarative fields appended to the form (e.g., Full Name, Organization, Invite Code). */
  customFields?: AuthCustomField[];
  /** Client-side password complexity rules enforced during Sign Up. */
  passwordPolicy?: AuthPasswordPolicy;

  // --- SECURITY, CRYPTOGRAPHY & SESSION PERSISTENCE DX PROPS ---
  /** Optional HMAC-SHA256 secret/salt key used to compute `metadata.passwordHash` via Web Crypto prior to invoking auth callbacks. */
  hashKey?: string;
  /** When `true` alongside `hashKey`, clears the plaintext `password` field in `AuthCredentials` so only `metadata.passwordHash` is emitted. @default false */
  omitRawPasswordWhenHashed?: boolean;
  /** Optional passphrase used to AES-GCM encrypt persisted session tokens/envelopes in browser storage via Web Crypto. */
  encryptionKey?: string;
  /** Custom JWT, OIDC, or ASP.NET Core identity claims attached to `AuthSecurityMetadata` and persisted session state. */
  claims?: Record<string, unknown>;
  /** Multi-tenant identifier forwarded in `AuthSecurityMetadata` (e.g., Cognito User Pool, Azure Entra Tenant, ASP.NET Tenant). */
  tenantId?: string;
  /** OAuth2 / OIDC permission scopes requested during authentication (e.g., `['openid', 'profile', 'email']`). */
  scopes?: string[];
  /** Anti-forgery / CSRF token injected as a hidden input and attached to `AuthSecurityMetadata` (ideal for ASP.NET Core & Vercel Auth.js). */
  csrfToken?: string;
  /** Automatically generates RFC 7636 OAuth2 PKCE (`codeVerifier`, `codeChallenge` S256, `state`) via Web Crypto and attaches it to `metadata.pkce`. @default false */
  pkce?: boolean;
  /** Persists authenticated session envelopes to `'localStorage'`, `'sessionStorage'`, `'cookie'`, or auto-selects via Remember Me when `true`. @default false */
  persistSession?: SessionStorageStrategy;
  /** Browser storage key name used when `persistSession` is active. @default 'mito_auth_session' */
  storageKey?: string;

  // --- AUTHENTICATION LIFECYCLE HANDLERS ---
  /** Handler invoked on Sign In submission. Returns an `AuthResult` (or Promise). */
  onSignIn?: (credentials: AuthCredentials) => Promise<AuthResult> | AuthResult;
  /** Handler invoked on Sign Up submission. Returns an `AuthResult` (or Promise). */
  onSignUp?: (credentials: AuthCredentials) => Promise<AuthResult> | AuthResult;
  /** Handler invoked when submitting the segmented OTP verification code. Returns an `AuthResult` (or Promise). */
  onVerifyCode?: (credentials: AuthCredentials) => Promise<AuthResult> | AuthResult;
  /** Handler invoked when a federated provider button (Google, GitHub, Microsoft, etc.) is clicked. */
  onFederatedAuth?: (
    provider: AuthFederationProvider,
    metadata: AuthSecurityMetadata
  ) => Promise<AuthResult | void> | AuthResult | void;
  /** Handler invoked when requesting a fresh OTP code. */
  onResendCode?: (identifier: string) => Promise<void> | void;
  /** Handler invoked when the user clicks the Forgot Password trigger. */
  onForgotPassword?: (identifier: string) => Promise<void> | void;

  // --- CONDITIONAL GATE RESOLUTION & ROUTER-AGNOSTIC NAVIGATION ---
  /** Forces or signals positive gate resolution, rendering `onPositiveNode` (priority) or redirecting to `onPositivePath`. */
  onPositive?: boolean;
  /** Destination URL or route path navigated to upon positive resolution when `onPositiveNode` is not provided. */
  onPositivePath?: string;
  /** ReactNode rendered upon positive resolution. Takes strict priority over `onPositivePath` when both are provided. */
  onPositiveNode?: ReactNode;
  /** Forces or signals negative gate resolution, rendering `onNegativeNode` (priority) or redirecting to `onNegativePath`. */
  onNegative?: boolean;
  /** Destination URL or route path navigated to upon negative resolution when `onNegativeNode` is not provided. */
  onNegativePath?: string;
  /** ReactNode rendered upon negative resolution. Takes strict priority over `onNegativePath` when both are provided.', */
  onNegativeNode?: ReactNode;
  /** Optional router-agnostic navigation callback (e.g., React Router `navigate` or Next.js `router.push`). Falls back to `window.location.assign`. */
  onRedirect?: (path: string) => void;
  /** Optional custom router link primitive (e.g., React Router `Link` or Next.js `Link`) for auxiliary navigation links. */
  linkComponent?: React.ElementType;
  /** Delegates root element rendering to its immediate child via Radix Slot. @default false */
  asChild?: boolean;
}

/**
 * @interface AuthenticationSubComponentProps
 * @description Shared props for exported composite sub-components enabling deep layout extensibility.
 */
export interface AuthenticationSubComponentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Delegates rendering to the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
 * @component AuthenticationUI
 * @description Enterprise-grade, framework-agnostic authentication orchestrator supporting Chaimara split-screen,
 * Prometheus 3D sliding dual-panel, and Card layouts, segmented OTP verification, social federation, Web Crypto
 * PKCE/HMAC/AES session persistence, and priority-driven `onPositive`/`onNegative` gate resolution.
 */
export const AuthenticationUI = React.forwardRef<HTMLDivElement, AuthenticationUIProps>(
  (
    {
      layout = "chaimara",
      design,
      variant,
      trueGlass = false,
      dropShadow,
      fontFamily = '"Bodoni Moda Variable", -apple-system, sans-serif',
      darkMode = false,
      darkModeColors,
      primaryColor,
      darkPrimaryColor,
      buttonTextColor,
      darkButtonTextColor,
      backgroundColor,
      darkBackgroundColor,
      textColor,
      darkTextColor,
      mutedTextColor,
      darkMutedTextColor,
      errorColor = "#ef4444",
      elevation = 12,
      neuIntensity = 1,
      lightSource = "top-left",
      brandNode,
      brandImage = "/assets/default-bg.jpg",
      brandLogo,
      brandTitle = "Chímaira",
      brandSubtitle = "BUILT BY MITO UI",
      brandPanelTextColor = "#ffffff",
      brandOverlayColor,
      logo,
      logoWidth,
      logoHeight,
      logoPosition = "top",
      signInText = "Sign In",
      signUpText,
      SignUpText,
      signInSubtitle = "Authenticate to access your workspace.",
      signUpSubtitle = "Enter your details to provision access.",
      signInPrompt = "Have an account?",
      signUpPrompt = "Need an account?",
      signInBtnText = "Sign In",
      signUpBtnText = "Sign Up",
      processingText = "Processing...",
      dividerText,
      identifierPlaceholder: customIdentifierPlaceholder,
      passwordPlaceholder = "Password",
      confirmPasswordPlaceholder = "Confirm Password",
      showPasswordText = "Show",
      hidePasswordText = "Hide",
      showRememberMe = true,
      rememberSessionText = "Remember session",
      showForgotPassword = true,
      forgotPasswordText = "Forgot password?",
      authFramework = "basic",
      identifierType = "email",
      defaultMode = "signin",
      otpAuthentication = false,
      otpLength = 6,
      autoSubmitOTP = false,
      otpResendCooldown = 30,
      otpBrandColor,
      signInVerificationCode = false,
      signUpVerificationCode = true,
      providers = [],
      customFields = [],
      passwordPolicy,
      hashKey,
      omitRawPasswordWhenHashed = false,
      encryptionKey,
      claims,
      tenantId,
      scopes,
      csrfToken,
      pkce = false,
      persistSession = false,
      storageKey = "mito_auth_session",
      onSignIn,
      onSignUp,
      onVerifyCode,
      onFederatedAuth,
      onResendCode,
      onForgotPassword,
      onPositive,
      onPositivePath,
      onPositiveNode,
      onNegative,
      onNegativePath,
      onNegativeNode,
      onRedirect,
      asChild = false,
      className = "",
      style,
      children,
      ...props
    },
    ref
  ): JSX.Element => {
    const resolvedDesign: AuthenticationDesignVariant = design || variant || "neumorphic";
    const resolvedSignUpHeading: ReactNode = signUpText ?? SignUpText ?? "Create Account";

    const rootRef = useRef<HTMLDivElement | null>(null);
    const hasRedirectedRef = useRef<boolean>(false);

    const identifierId = useId();
    const passwordId = useId();
    const confirmPasswordId = useId();
    const rememberId = useId();

    const [isSignUp, setIsSignUp] = useState<boolean>(defaultMode === "signup");
    const [isConfirming, setIsConfirming] = useState<boolean>(
      otpAuthentication || defaultMode === "otp"
    );
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [rememberMe, setRememberMe] = useState<boolean>(true);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [errorMsg, setErrorMsg] = useState<string>("");
    const [authSucceeded, setAuthSucceeded] = useState<boolean>(false);
    const [authFailed, setAuthFailed] = useState<boolean>(false);
    const [dynamicRedirectPath, setDynamicRedirectPath] = useState<string | undefined>(undefined);
    const [neuVars, setNeuVars] = useState<CSSProperties>({});

    const [formData, setFormData] = useState<AuthCredentials>({
      email: "",
      password: "",
      confirmPassword: "",
      verificationCode: "",
      customData: {},
    });

    useEffect(() => {
      if (otpAuthentication) setIsConfirming(true);
    }, [otpAuthentication]);

    const globalContext = useGlobalUIContext();
    const resolvedPrimary = darkMode
      ? darkPrimaryColor ||
        primaryColor ||
        darkModeColors?.dark ||
        globalContext.themeColors?.dark ||
        "#38bdf8"
      : primaryColor ||
        darkModeColors?.light ||
        globalContext.themeColors?.light ||
        "#0f172a";

    const resolvedBtnText = darkMode
      ? darkButtonTextColor || buttonTextColor || getReadableButtonText(resolvedPrimary, "#0a0a0c")
      : buttonTextColor || getReadableButtonText(resolvedPrimary, "#ffffff");

    const resolvedBg = darkMode
      ? darkBackgroundColor || backgroundColor || "#0d0e12"
      : backgroundColor || "#f8fafc";

    const resolvedCardBg = darkMode
      ? darkBackgroundColor || backgroundColor || "#15171e"
      : backgroundColor || "#ffffff";

    const resolvedText = darkMode
      ? darkTextColor || textColor || "#f8fafc"
      : textColor || "#0f172a";

    const resolvedMuted = darkMode
      ? darkMutedTextColor || mutedTextColor || "rgba(255, 255, 255, 0.6)"
      : mutedTextColor || "#64748b";

    // Ambient-aware Neumorphic & Skeuomorphic surface calculation (-22/+22 Mito UI standard)
    useEffect(() => {
      if (
        (resolvedDesign === "neumorphic" || resolvedDesign === "skeuomorphic") &&
        rootRef.current
      ) {
        const explicitBg = darkMode ? darkBackgroundColor || backgroundColor : backgroundColor;
        const envBg =
          explicitBg ||
          (!darkMode && typeof document !== "undefined"
            ? getNearestParentBackground(rootRef.current.parentElement || document.body)
            : undefined) ||
          resolvedCardBg;

        const x = lightSource.includes("left") ? elevation : -elevation;
        const y = lightSource.includes("top") ? elevation : -elevation;
        const blur = elevation * 2;

        setNeuVars({
          "--mito-auth-env-bg": envBg,
          "--mito-auth-shadow-dark": adjustColor(envBg, -22 * neuIntensity),
          "--mito-auth-shadow-light": adjustColor(envBg, 22 * neuIntensity),
          "--mito-auth-x": `${x}px`,
          "--mito-auth-y": `${y}px`,
          "--mito-auth-blur": `${blur}px`,
        } as CSSProperties);
      } else {
        setNeuVars({});
      }
    }, [
      resolvedDesign,
      elevation,
      lightSource,
      neuIntensity,
      backgroundColor,
      darkBackgroundColor,
      darkMode,
      resolvedCardBg,
    ]);

    const effectivePositive = Boolean(onPositive || authSucceeded);
    const effectiveNegative = Boolean(!effectivePositive && (onNegative || authFailed));

    // Router-agnostic conditional redirect resolution (Node > Path)
    useEffect(() => {
      if (hasRedirectedRef.current) return;

      let targetPath: string | undefined;
      if (effectivePositive && !onPositiveNode) {
        targetPath = dynamicRedirectPath || onPositivePath;
      } else if (effectiveNegative && !onNegativeNode) {
        targetPath = onNegativePath;
      }

      if (targetPath) {
        hasRedirectedRef.current = true;
        if (onRedirect) {
          onRedirect(targetPath);
        } else if (typeof window !== "undefined") {
          window.location.assign(targetPath);
        }
      }
    }, [
      effectivePositive,
      effectiveNegative,
      onPositiveNode,
      onPositivePath,
      onNegativeNode,
      onNegativePath,
      dynamicRedirectPath,
      onRedirect,
    ]);

    const validatePasswordPolicy = (pwd: string): string | null => {
      if (!passwordPolicy) return null;
      const min = passwordPolicy.minLength ?? 8;
      if (pwd.length < min) return `Password must be at least ${min} characters.`;
      if (passwordPolicy.requireUppercase && !/[A-Z]/.test(pwd)) {
        return "Password must include an uppercase letter.";
      }
      if (passwordPolicy.requireNumber && !/[0-9]/.test(pwd)) {
        return "Password must include a number.";
      }
      if (passwordPolicy.requireSpecialChar && !/[^A-Za-z0-9]/.test(pwd)) {
        return "Password must include a special character.";
      }
      return null;
    };

    const buildSecurityMetadata = async (rawPassword?: string): Promise<AuthSecurityMetadata> => {
      const passwordHash =
        hashKey && rawPassword ? await computeClientPasswordHash(rawPassword, hashKey) : undefined;
      const pkceBundle = pkce || authFramework === "oauth2" ? await generatePKCEBundle() : undefined;

      return {
        authFramework,
        tenantId,
        csrfToken,
        scopes,
        claims,
        passwordHash,
        pkce: pkceBundle,
        rememberMe: showRememberMe ? rememberMe : false,
        timestamp: new Date().toISOString(),
      };
    };

    const finalizeAuthResult = async (res: AuthResult, identifier: string, meta: AuthSecurityMetadata) => {
      if (res.success) {
        setAuthFailed(false);
        if (persistSession) {
          await persistSessionEnvelope(
            persistSession,
            showRememberMe ? rememberMe : false,
            storageKey,
            {
              identifier,
              framework: authFramework,
              tenantId,
              token: res.token,
              refreshToken: res.refreshToken,
              expiresAt: res.expiresAt,
              user: res.user,
              claims: { ...(claims || {}), ...(res.claims || {}) },
              authenticatedAt: meta.timestamp,
            },
            encryptionKey
          );
        }
        if (res.redirectPath) {
          setDynamicRedirectPath(res.redirectPath);
        }
        if (onPositiveNode || onPositivePath || res.redirectPath) {
          setAuthSucceeded(true);
        }
      } else {
        setErrorMsg(res.error || "Authentication failed.");
        if (onNegativeNode || onNegativePath) {
          setAuthFailed(true);
        }
      }
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setIsLoading(true);
      setErrorMsg("");

      try {
        const meta = await buildSecurityMetadata(formData.password);
        const payload: AuthCredentials = {
          ...formData,
          username: identifierType !== "email" ? formData.email : undefined,
          password: hashKey && omitRawPasswordWhenHashed ? "" : formData.password,
          metadata: meta,
        };

        if (isConfirming) {
          if (!onVerifyCode) {
            setAuthSucceeded(true);
            return;
          }
          const res = await onVerifyCode(payload);
          await finalizeAuthResult(res, formData.email, meta);
        } else if (isSignUp) {
          if (formData.password !== formData.confirmPassword) {
            setErrorMsg("Passwords do not match.");
            return;
          }
          const policyErr = validatePasswordPolicy(formData.password || "");
          if (policyErr) {
            setErrorMsg(policyErr);
            return;
          }
          if (!onSignUp) return;
          const res = await onSignUp(payload);
          if (res.success && signUpVerificationCode && res.requiresVerification) {
            setIsConfirming(true);
          } else {
            await finalizeAuthResult(res, formData.email, meta);
          }
        } else {
          if (!onSignIn) return;
          const res = await onSignIn(payload);
          if (res.success && (signInVerificationCode || otpAuthentication) && res.requiresVerification) {
            setIsConfirming(true);
          } else {
            await finalizeAuthResult(res, formData.email, meta);
          }
        }
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : "An unexpected authentication error occurred.");
      } finally {
        setIsLoading(false);
      }
    };

    const handleOTPVerify = async (otpCode: string): Promise<AuthResult> => {
      setIsLoading(true);
      setErrorMsg("");
      try {
        const meta = await buildSecurityMetadata(formData.password);
        const payload: AuthCredentials = {
          ...formData,
          verificationCode: otpCode,
          metadata: meta,
        };
        if (!onVerifyCode) {
          const fallbackRes: AuthResult = { success: true };
          await finalizeAuthResult(fallbackRes, formData.email, meta);
          return fallbackRes;
        }
        const res = await onVerifyCode(payload);
        await finalizeAuthResult(res, formData.email, meta);
        return res;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "OTP verification failed.";
        setErrorMsg(msg);
        return { success: false, error: msg };
      } finally {
        setIsLoading(false);
      }
    };

    const handleFederationClick = async (provider: AuthFederationProvider) => {
      if (!onFederatedAuth || isLoading) return;
      setIsLoading(true);
      setErrorMsg("");
      try {
        const baseMeta = await buildSecurityMetadata();
        const mergedMeta: AuthSecurityMetadata = {
          ...baseMeta,
          scopes: provider.scopes || scopes,
        };
        const res = await onFederatedAuth(provider, mergedMeta);
        if (res && typeof res === "object") {
          await finalizeAuthResult(res, provider.id, mergedMeta);
        }
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : `${provider.label} sign-in failed.`);
      } finally {
        setIsLoading(false);
      }
    };

    // Priority-driven Gate Node Resolution (Node > Path)
    if (effectivePositive && onPositiveNode) {
      return <>{onPositiveNode}</>;
    }
    if (effectiveNegative && onNegativeNode) {
      return <>{onNegativeNode}</>;
    }

    const resolvedLogoW = typeof logoWidth === "number" ? `${logoWidth}px` : logoWidth;
    const resolvedLogoH = typeof logoHeight === "number" ? `${logoHeight}px` : logoHeight;

    const identifierPlaceholder =
      customIdentifierPlaceholder ||
      (identifierType === "username"
        ? "Username"
        : identifierType === "email-or-username"
          ? "Email or Username"
          : "Email Address");

    const resolvedDividerText =
      dividerText ?? `or continue with ${identifierType === "username" ? "username" : "email"}`;

    const activeCustomFields = customFields.filter((f) => {
      const vis = f.visibleIn || "signup";
      return vis === "both" || (isSignUp ? vis === "signup" : vis === "signin");
    });

    const canShowForgot = !isSignUp && showForgotPassword && Boolean(onForgotPassword);
    const shouldRenderUtilityRow = showRememberMe || canShowForgot;

    const cssVariables = {
      "--mito-auth-font": fontFamily,
      "--mito-auth-bg": resolvedBg,
      "--mito-auth-card-bg": resolvedCardBg,
      "--mito-auth-text": resolvedText,
      "--mito-auth-muted": resolvedMuted,
      "--mito-auth-primary": resolvedPrimary,
      "--mito-auth-btn-text": resolvedBtnText,
      "--mito-auth-error": errorColor,
      "--mito-auth-brand-panel-text": brandPanelTextColor,
      "--mito-auth-brand-overlay":
        brandOverlayColor ||
        "linear-gradient(180deg, rgba(10,12,18,0.18) 0%, rgba(10,12,18,0.82) 100%)",
      "--mito-auth-border": darkMode ? "rgba(255, 255, 255, 0.12)" : "rgba(15, 23, 42, 0.12)",
      "--mito-auth-glass-bg": darkMode ? "rgba(255, 255, 255, 0.03)" : "rgba(255, 255, 255, 0.05)",
      "--mito-auth-glass-border": darkMode ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)",
      ...(dropShadow ? { "--mito-auth-custom-shadow": dropShadow } : {}),
      ...neuVars,
    } as CSSProperties;

    const renderLogoSlot = () =>
      logo ? (
        <div
          className="mito-auth-logo-slot"
          style={{ width: resolvedLogoW, height: resolvedLogoH }}
        >
          {logo}
        </div>
      ) : null;

    const renderBrandPanel = () => {
      if (brandNode) {
        return <AuthenticationBrand>{brandNode}</AuthenticationBrand>;
      }
      return (
        <AuthenticationBrand
          className="mito-auth-brand-showcase"
          style={brandImage ? { backgroundImage: `url(${brandImage})` } : undefined}
        >
          <div className="mito-auth-brand-overlay" />
          <div className="mito-auth-brand-inner">
            {brandSubtitle && <span className="mito-auth-brand-eyebrow">{brandSubtitle}</span>}
            {brandTitle && <h2 className="mito-auth-brand-heading">{brandTitle}</h2>}
            {brandLogo && <img src={brandLogo} alt="Brand mark" className="mito-auth-brand-img" />}
          </div>
        </AuthenticationBrand>
      );
    };

    const renderFormBody = () => {
      if (isConfirming) {
        return (
          <OTPAuthentication
            embedded
            length={otpLength}
            value={formData.verificationCode}
            onChange={(code) => {
              setFormData((prev) => ({ ...prev, verificationCode: code }));
              setErrorMsg("");
            }}
            onVerify={handleOTPVerify}
            onResend={onResendCode ? () => onResendCode(formData.email) : undefined}
            onBack={
              otpAuthentication && defaultMode === "otp"
                ? undefined
                : () => {
                    setIsConfirming(false);
                    setErrorMsg("");
                  }
            }
            autoSubmit={autoSubmitOTP}
            resendCooldown={otpResendCooldown}
            brandColor={otpBrandColor}
            errorMessage={errorMsg}
            errorColor={errorColor}
            isLoading={isLoading}
            logo={logo}
            logoWidth={logoWidth}
            logoHeight={logoHeight}
            logoPosition={logoPosition}
            design={resolvedDesign}
            trueGlass={trueGlass}
            fontFamily={fontFamily}
            darkMode={darkMode}
            primaryColor={resolvedPrimary}
            darkPrimaryColor={resolvedPrimary}
            buttonTextColor={resolvedBtnText}
            darkButtonTextColor={resolvedBtnText}
            backgroundColor={resolvedCardBg}
            darkBackgroundColor={resolvedCardBg}
            textColor={resolvedText}
            darkTextColor={resolvedText}
            mutedTextColor={resolvedMuted}
            darkMutedTextColor={resolvedMuted}
            elevation={elevation}
            neuIntensity={neuIntensity}
            lightSource={lightSource}
          />
        );
      }

      return (
        <form className="mito-auth-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
          {csrfToken && (
            <input type="hidden" name="__RequestVerificationToken" value={csrfToken} />
          )}

          <AuthenticationHeader className={`mito-auth-header mito-auth-logo-pos-${logoPosition}`}>
            {(logoPosition === "top" || logoPosition === "left") && renderLogoSlot()}
            <div className="mito-auth-heading-group">
              <h3 className="mito-auth-form-title">
                {isSignUp ? resolvedSignUpHeading : signInText}
              </h3>
              {(isSignUp ? signUpSubtitle : signInSubtitle) && (
                <p className="mito-auth-form-subtitle">
                  {isSignUp ? signUpSubtitle : signInSubtitle}
                </p>
              )}
            </div>
            {(logoPosition === "bottom" || logoPosition === "right") && renderLogoSlot()}
          </AuthenticationHeader>

          {errorMsg && (
            <div className="mito-auth-alert" role="alert">
              {errorMsg}
            </div>
          )}

          {providers.length > 0 && (
            <>
              <AuthenticationSocialBar className="mito-auth-social-grid">
                {providers.map((prov) => (
                  <button
                    key={prov.id}
                    type="button"
                    disabled={isLoading}
                    className="mito-auth-social-btn"
                    onClick={() => void handleFederationClick(prov)}
                  >
                    {prov.icon || renderBuiltInProviderIcon(prov.id)}
                    <span>{prov.label}</span>
                  </button>
                ))}
              </AuthenticationSocialBar>
              {resolvedDividerText && (
                <div className="mito-auth-divider">
                  <span>{resolvedDividerText}</span>
                </div>
              )}
            </>
          )}

          <div className="mito-auth-fields">
            <div className="mito-auth-field">
              <label htmlFor={identifierId} className="mito-auth-sr-only">
                {identifierPlaceholder}
              </label>
              <input
                id={identifierId}
                name="email"
                type={identifierType === "email" ? "email" : "text"}
                className="mito-auth-input"
                placeholder={identifierPlaceholder}
                value={formData.email}
                onChange={(e) => {
                  setFormData({ ...formData, email: e.target.value });
                  setErrorMsg("");
                }}
                required
                autoComplete="username"
              />
            </div>

            {activeCustomFields.map((cf) => (
              <div key={cf.name} className="mito-auth-field">
                <label htmlFor={`${identifierId}-${cf.name}`} className="mito-auth-sr-only">
                  {cf.label}
                </label>
                <input
                  id={`${identifierId}-${cf.name}`}
                  name={cf.name}
                  type={cf.type || "text"}
                  className="mito-auth-input"
                  placeholder={cf.label}
                  required={cf.required}
                  autoComplete={cf.autoComplete}
                  value={formData.customData?.[cf.name] || ""}
                  onChange={(e) => {
                    setFormData((prev) => ({
                      ...prev,
                      customData: { ...(prev.customData || {}), [cf.name]: e.target.value },
                    }));
                    setErrorMsg("");
                  }}
                />
              </div>
            ))}

            <div className="mito-auth-field mito-auth-password-field">
              <label htmlFor={passwordId} className="mito-auth-sr-only">
                {passwordPlaceholder}
              </label>
              <input
                id={passwordId}
                name="password"
                type={showPassword ? "text" : "password"}
                className="mito-auth-input mito-auth-input-pwd"
                placeholder={passwordPlaceholder}
                value={formData.password}
                onChange={(e) => {
                  setFormData({ ...formData, password: e.target.value });
                  setErrorMsg("");
                }}
                required
                autoComplete={isSignUp ? "new-password" : "current-password"}
              />
              <button
                type="button"
                className="mito-auth-pwd-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? hidePasswordText : showPasswordText}
              </button>
            </div>

            {isSignUp && (
              <div className="mito-auth-field">
                <label htmlFor={confirmPasswordId} className="mito-auth-sr-only">
                  {confirmPasswordPlaceholder}
                </label>
                <input
                  id={confirmPasswordId}
                  name="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  className="mito-auth-input"
                  placeholder={confirmPasswordPlaceholder}
                  value={formData.confirmPassword}
                  onChange={(e) => {
                    setFormData({ ...formData, confirmPassword: e.target.value });
                    setErrorMsg("");
                  }}
                  required
                  autoComplete="new-password"
                />
              </div>
            )}
          </div>

          {shouldRenderUtilityRow && (
            <div className="mito-auth-utility-row">
              {showRememberMe ? (
                <label htmlFor={rememberId} className="mito-auth-remember">
                  <input
                    id={rememberId}
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span>{rememberSessionText}</span>
                </label>
              ) : (
                <span />
              )}

              {canShowForgot && (
                <button
                  type="button"
                  className="mito-auth-text-link"
                  onClick={() => void onForgotPassword?.(formData.email)}
                >
                  {forgotPasswordText}
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            className="mito-auth-submit-btn"
            disabled={isLoading}
            aria-busy={isLoading}
          >
            {isLoading ? processingText : isSignUp ? signUpBtnText : signInBtnText}
          </button>

          {children}

          {layout !== "prometheus" && (
            <AuthenticationFooter className="mito-auth-footer">
              <span>{isSignUp ? signInPrompt : signUpPrompt}</span>
              <button
                type="button"
                className="mito-auth-text-link"
                onClick={() => {
                  setIsSignUp((prev) => !prev);
                  setErrorMsg("");
                }}
              >
                {isSignUp ? signInBtnText : signUpBtnText}
              </button>
            </AuthenticationFooter>
          )}
        </form>
      );
    };

    const Comp = asChild ? Slot : "div";

    return (
      <Comp
        ref={(node: HTMLDivElement | null) => {
          rootRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
        }}
        className={`mito-auth-root mito-auth-design-${resolvedDesign} ${
          darkMode ? "mito-auth-dark" : ""
        } ${trueGlass ? "mito-auth-glass" : ""} ${className}`}
        style={{ ...cssVariables, ...style }}
        {...props}
      >
        <style
          dangerouslySetInnerHTML={{
            __html: `
          .mito-auth-root, .mito-auth-root *, .mito-auth-root *::before, .mito-auth-root *::after {
            box-sizing: border-box;
          }
          .mito-auth-root {
            position: relative;
            width: 100%;
            min-height: 100vh;
            min-height: 100dvh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: clamp(1.25rem, 3vw, 2.75rem);
            background-color: var(--mito-auth-bg);
            color: var(--mito-auth-text);
            font-family: var(--mito-auth-font);
            overflow-x: clip;
            isolation: isolate;
          }
          .mito-auth-sr-only {
            position: absolute;
            width: 1px;
            height: 1px;
            padding: 0;
            margin: -1px;
            overflow: hidden;
            clip: rect(0, 0, 0, 0);
            border: 0;
          }
          .mito-auth-noise {
            position: absolute;
            inset: 0;
            pointer-events: none;
            background: ${NOISE_SVG};
            mix-blend-mode: overlay;
            z-index: 0;
          }

          /* --------------------------------------------- */
          /* MULTI-VARIANT SURFACE ENGINE                  */
          /* --------------------------------------------- */
          .mito-auth-surface {
            position: relative;
            background-color: var(--mito-auth-card-bg);
            border-radius: 24px;
            transition: box-shadow 0.3s ease, background-color 0.3s ease, border-color 0.3s ease;
          }
          .mito-auth-design-material .mito-auth-surface {
            border: 1px solid var(--mito-auth-border);
            box-shadow: var(--mito-auth-custom-shadow, 0 20px 48px rgba(0, 0, 0, 0.1));
          }
          .mito-auth-dark.mito-auth-design-material .mito-auth-surface {
            box-shadow: var(--mito-auth-custom-shadow, 0 24px 56px rgba(0, 0, 0, 0.55));
          }
          .mito-auth-design-outline .mito-auth-surface {
            border: 1.5px solid var(--mito-auth-border);
            box-shadow: var(--mito-auth-custom-shadow, none);
          }
          .mito-auth-design-neumorphic .mito-auth-surface {
            background-color: var(--mito-auth-env-bg);
            background-image: linear-gradient(145deg, rgba(255,255,255,0.15) 0%, transparent 50%, rgba(0,0,0,0.04) 100%);
            border: 1px solid rgba(255,255,255,0.22);
            box-shadow: var(
              --mito-auth-custom-shadow,
              var(--mito-auth-x, 12px) var(--mito-auth-y, 12px) var(--mito-auth-blur, 24px) var(--mito-auth-shadow-dark, rgba(0,0,0,0.18)),
              calc(var(--mito-auth-x, 12px) * -1) calc(var(--mito-auth-y, 12px) * -1) var(--mito-auth-blur, 24px) var(--mito-auth-shadow-light, rgba(255,255,255,0.75))
            );
          }
          .mito-auth-dark.mito-auth-design-neumorphic .mito-auth-surface {
            background-image: linear-gradient(145deg, rgba(255,255,255,0.04) 0%, transparent 50%, rgba(0,0,0,0.2) 100%);
            border: 1px solid rgba(255,255,255,0.06);
          }
          .mito-auth-design-skeuomorphic .mito-auth-surface {
            background-color: var(--mito-auth-env-bg);
            background-image: linear-gradient(180deg, rgba(255,255,255,0.46) 0%, rgba(255,255,255,0.12) 20%, rgba(0,0,0,0.02) 72%, rgba(0,0,0,0.14) 100%);
            border: 1px solid rgba(0,0,0,0.2);
            border-top: 1px solid rgba(255,255,255,0.85);
            box-shadow: var(
              --mito-auth-custom-shadow,
              inset 0 2px 2px rgba(255,255,255,0.85),
              0 22px 44px rgba(0,0,0,0.22),
              0 4px 12px rgba(0,0,0,0.12)
            );
          }
          .mito-auth-dark.mito-auth-design-skeuomorphic .mito-auth-surface {
            background-image: linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 22%, rgba(0,0,0,0.22) 72%, rgba(0,0,0,0.48) 100%);
            border: 1px solid rgba(0,0,0,0.65);
            border-top: 1px solid rgba(255,255,255,0.18);
            box-shadow: var(
              --mito-auth-custom-shadow,
              inset 0 1px 1px rgba(255,255,255,0.18),
              0 26px 52px rgba(0,0,0,0.65)
            );
          }

          /* Apotheosis TrueGlass Optics (Untouched) */
          .mito-auth-glass .mito-auth-surface {
            background: var(--mito-auth-glass-bg) !important;
            background-image: none !important;
            backdrop-filter: blur(24px);
            -webkit-backdrop-filter: blur(24px);
            border: 1px solid var(--mito-auth-glass-border) !important;
            box-shadow: var(
              --mito-auth-custom-shadow,
              0 24px 48px rgba(0, 0, 0, 0.16),
              inset 0 1px 1px rgba(255, 255, 255, 0.08)
            ) !important;
          }

          /* --------------------------------------------- */
          /* LAYOUT 1: CHAIMARA SPLIT-SCREEN               */
          /* --------------------------------------------- */
          .mito-auth-chaimara {
            width: 100%;
            max-width: 1040px;
            min-height: 600px;
            display: grid;
            grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
            overflow: hidden;
          }
          .mito-auth-chaimara-form-col {
            padding: clamp(1.75rem, 4vw, 3.25rem);
            display: flex;
            flex-direction: column;
            justify-content: center;
            z-index: 1;
          }
          .mito-auth-brand-showcase {
            position: relative;
            background-color: #0f172a;
            background-size: cover;
            background-position: center;
            display: flex;
            align-items: flex-end;
            padding: clamp(2rem, 4vw, 3.25rem);
            color: var(--mito-auth-brand-panel-text);
            overflow: hidden;
          }
          .mito-auth-brand-overlay {
            position: absolute;
            inset: 0;
            background: var(--mito-auth-brand-overlay);
          }
          .mito-auth-brand-inner {
            position: relative;
            z-index: 1;
            display: flex;
            flex-direction: column;
            gap: 0.65rem;
          }
          .mito-auth-brand-eyebrow {
            font-size: 0.72rem;
            font-weight: 700;
            letter-spacing: 0.18em;
            text-transform: uppercase;
            opacity: 0.8;
          }
          .mito-auth-brand-heading {
            margin: 0;
            font-size: clamp(2rem, 3.5vw, 2.85rem);
            font-weight: 700;
            letter-spacing: -0.02em;
            line-height: 1.15;
          }
          .mito-auth-brand-img {
            margin-top: 0.5rem;
            max-height: 44px;
            width: auto;
            object-fit: contain;
            align-self: flex-start;
          }

          /* --------------------------------------------- */
          /* LAYOUT 2: PROMETHEUS SLIDING DUAL-PANEL       */
          /* --------------------------------------------- */
          .mito-auth-prometheus-wrap {
            width: 100%;
            max-width: 960px;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 2.25rem;
          }
          .mito-auth-prometheus-banner {
            position: relative;
            z-index: 4;
            text-align: center;
            display: flex;
            flex-direction: column;
            gap: 0.35rem;
          }
          /* Single-cell overlapping CSS Grid ensures taller Sign Up forms expand in-flow and never cover the Brand Header */
          .mito-auth-prometheus-stage {
            position: relative;
            width: 100%;
            display: grid;
            grid-template-areas: "stage";
            align-items: center;
          }
          .mito-auth-prometheus-backdrop {
            grid-area: stage;
            width: 100%;
            min-height: 360px;
            border-radius: 24px;
            border: 1px solid var(--mito-auth-border);
            background: color-mix(in srgb, var(--mito-auth-card-bg) 72%, transparent);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            display: grid;
            grid-template-columns: 1fr 1fr;
            padding: 2.5rem;
            align-items: center;
            z-index: 1;
          }
          .mito-auth-prometheus-prompt {
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
            gap: 0.85rem;
          }
          .mito-auth-prometheus-prompt p {
            margin: 0;
            font-size: 1.1rem;
            font-weight: 600;
          }
          .mito-auth-prometheus-active-card {
            grid-area: stage;
            justify-self: start;
            width: 50%;
            margin-left: 4%;
            transform: translateX(0%);
            padding: 2.5rem 2.25rem;
            z-index: 3;
            transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
          }
          .mito-auth-prometheus-stage.is-signup .mito-auth-prometheus-active-card {
            transform: translateX(84%);
          }

          /* --------------------------------------------- */
          /* LAYOUT 3: CENTERED PORTAL CARD                */
          /* --------------------------------------------- */
          .mito-auth-card-solo {
            width: 100%;
            max-width: 480px;
            padding: clamp(1.75rem, 4vw, 2.75rem);
          }

          /* --------------------------------------------- */
          /* FORM CONTROLS, SOCIAL BAR & LOGO SLOTS        */
          /* --------------------------------------------- */
          .mito-auth-form {
            display: flex;
            flex-direction: column;
            gap: 1.1rem;
            width: 100%;
          }
          .mito-auth-header {
            display: flex;
            align-items: center;
            gap: 0.9rem;
          }
          .mito-auth-logo-pos-top, .mito-auth-logo-pos-bottom {
            flex-direction: column;
            align-items: flex-start;
          }
          .mito-auth-logo-pos-left {
            flex-direction: row;
          }
          .mito-auth-logo-pos-right {
            flex-direction: row;
            justify-content: space-between;
          }
          .mito-auth-logo-slot {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .mito-auth-logo-slot img, .mito-auth-logo-slot svg {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
          }
          .mito-auth-form-title {
            margin: 0;
            font-size: clamp(1.5rem, 2.4vw, 1.85rem);
            font-weight: 700;
            letter-spacing: -0.02em;
          }
          .mito-auth-form-subtitle {
            margin: 0.25rem 0 0 0;
            font-size: 0.875rem;
            color: var(--mito-auth-muted);
          }
          .mito-auth-alert {
            padding: 0.7rem 0.95rem;
            border-radius: 12px;
            font-size: 0.85rem;
            background: color-mix(in srgb, var(--mito-auth-error) 12%, transparent);
            border: 1px solid color-mix(in srgb, var(--mito-auth-error) 36%, transparent);
            color: var(--mito-auth-error);
          }
          .mito-auth-social-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(135px, 1fr));
            gap: 0.65rem;
          }
          .mito-auth-social-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 0.55rem;
            padding: 0.68rem 0.9rem;
            border-radius: 12px;
            border: 1px solid var(--mito-auth-border);
            background: rgba(128, 128, 128, 0.04);
            color: var(--mito-auth-text);
            font-family: inherit;
            font-size: 0.85rem;
            font-weight: 600;
            cursor: pointer;
            transition: transform 0.18s ease, background-color 0.18s ease, border-color 0.18s ease;
          }
          .mito-auth-social-btn:hover:not(:disabled) {
            transform: translateY(-1px);
            background: rgba(128, 128, 128, 0.09);
            border-color: var(--mito-auth-primary);
          }
          .mito-auth-divider {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            font-size: 0.75rem;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: var(--mito-auth-muted);
          }
          .mito-auth-divider::before, .mito-auth-divider::after {
            content: "";
            flex: 1;
            height: 1px;
            background: var(--mito-auth-border);
          }
          .mito-auth-fields {
            display: flex;
            flex-direction: column;
            gap: 0.85rem;
          }
          .mito-auth-field {
            position: relative;
            width: 100%;
          }
          .mito-auth-input {
            width: 100%;
            padding: 0.82rem 1rem;
            border-radius: 12px;
            border: 1.5px solid var(--mito-auth-border);
            background: rgba(128, 128, 128, 0.03);
            color: var(--mito-auth-text);
            font-family: inherit;
            font-size: 0.925rem;
            outline: none;
            transition: border-color 0.2s ease, box-shadow 0.2s ease;
          }
          .mito-auth-input-pwd {
            padding-right: 4.25rem;
          }
          .mito-auth-design-neumorphic:not(.mito-auth-glass) .mito-auth-input {
            background: var(--mito-auth-env-bg);
            border: none;
            box-shadow: inset 3px 3px 7px var(--mito-auth-shadow-dark, rgba(0,0,0,0.18)),
                        inset -3px -3px 7px var(--mito-auth-shadow-light, rgba(255,255,255,0.75));
          }
          .mito-auth-design-skeuomorphic:not(.mito-auth-glass) .mito-auth-input {
            background: rgba(0, 0, 0, 0.04);
            border: 1px solid rgba(0, 0, 0, 0.16);
            box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.14), 0 1px 0 rgba(255, 255, 255, 0.7);
          }
          .mito-auth-dark.mito-auth-design-skeuomorphic:not(.mito-auth-glass) .mito-auth-input {
            background: rgba(0, 0, 0, 0.35);
            border: 1px solid rgba(0, 0, 0, 0.6);
            box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.65), 0 1px 0 rgba(255, 255, 255, 0.08);
          }
          .mito-auth-input:focus {
            border-color: var(--mito-auth-primary);
            box-shadow: 0 0 0 3px color-mix(in srgb, var(--mito-auth-primary) 20%, transparent);
          }
          .mito-auth-pwd-toggle {
            position: absolute;
            right: 0.75rem;
            top: 50%;
            transform: translateY(-50%);
            background: none;
            border: none;
            color: var(--mito-auth-muted);
            font-family: inherit;
            font-size: 0.78rem;
            font-weight: 600;
            cursor: pointer;
            padding: 0.25rem 0.4rem;
          }
          .mito-auth-utility-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 0.75rem;
            font-size: 0.84rem;
          }
          .mito-auth-remember {
            display: inline-flex;
            align-items: center;
            gap: 0.45rem;
            color: var(--mito-auth-muted);
            cursor: pointer;
            user-select: none;
          }
          .mito-auth-remember input {
            accent-color: var(--mito-auth-primary);
          }
          .mito-auth-submit-btn, .mito-auth-ghost-btn {
            padding: 0.85rem 1.5rem;
            border-radius: 12px;
            font-family: inherit;
            font-size: 0.95rem;
            font-weight: 600;
            cursor: pointer;
            transition: transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
          }
          .mito-auth-submit-btn {
            width: 100%;
            border: 1px solid var(--mito-auth-primary);
            background-color: var(--mito-auth-primary);
            color: var(--mito-auth-btn-text);
          }
          .mito-auth-submit-btn:hover:not(:disabled) {
            transform: translateY(-1px);
            box-shadow: 0 10px 22px color-mix(in srgb, var(--mito-auth-primary) 28%, transparent);
          }
          .mito-auth-submit-btn:disabled {
            opacity: 0.55;
            cursor: not-allowed;
          }
          .mito-auth-ghost-btn {
            background: transparent;
            border: 1.5px solid var(--mito-auth-border);
            color: var(--mito-auth-text);
          }
          .mito-auth-ghost-btn:hover {
            border-color: var(--mito-auth-primary);
          }
          .mito-auth-text-link {
            background: none;
            border: none;
            padding: 0;
            font-family: inherit;
            font-size: 0.85rem;
            font-weight: 600;
            color: var(--mito-auth-primary);
            cursor: pointer;
          }
          .mito-auth-footer {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.45rem;
            padding-top: 0.65rem;
            border-top: 1px solid var(--mito-auth-border);
            font-size: 0.85rem;
            color: var(--mito-auth-muted);
          }

          /* --------------------------------------------- */
          /* RESPONSIVE MOBILE & TABLET BREAKPOINTS        */
          /* --------------------------------------------- */
          @media (max-width: 900px) {
            .mito-auth-chaimara {
              grid-template-columns: 1fr;
              max-width: 520px;
            }
            .mito-auth-brand-showcase {
              order: -1;
              min-height: 190px;
              padding: 1.75rem;
            }
            .mito-auth-prometheus-stage {
              display: flex;
              flex-direction: column;
              gap: 1rem;
            }
            .mito-auth-prometheus-backdrop {
              order: 2;
              min-height: auto;
              padding: 1.25rem;
              grid-template-columns: 1fr 1fr;
              gap: 1rem;
            }
            .mito-auth-prometheus-active-card,
            .mito-auth-prometheus-stage.is-signup .mito-auth-prometheus-active-card {
              width: 100%;
              margin-left: 0;
              transform: none;
              padding: 1.75rem 1.5rem;
            }
          }

          @media (max-width: 480px) {
            .mito-auth-prometheus-backdrop {
              grid-template-columns: 1fr;
            }
            .mito-auth-utility-row {
              flex-direction: column;
              align-items: flex-start;
            }
          }
        `,
          }}
        />

        {trueGlass && <div className="mito-auth-noise" aria-hidden="true" />}

        {layout === "chaimara" && (
          <AuthenticationCard className="mito-auth-surface mito-auth-chaimara">
            <AuthenticationForm className="mito-auth-chaimara-form-col">
              {renderFormBody()}
            </AuthenticationForm>
            {renderBrandPanel()}
          </AuthenticationCard>
        )}

        {layout === "prometheus" && (
          <div className="mito-auth-prometheus-wrap">
            {brandNode || (
              <div className="mito-auth-prometheus-banner">
                {brandSubtitle && <span className="mito-auth-brand-eyebrow">{brandSubtitle}</span>}
                {brandTitle && <h1 className="mito-auth-brand-heading">{brandTitle}</h1>}
              </div>
            )}

            <div className={`mito-auth-prometheus-stage ${isSignUp ? "is-signup" : "is-signin"}`}>
              <div className="mito-auth-prometheus-backdrop">
                <div className="mito-auth-prometheus-prompt">
                  <p>{signInPrompt}</p>
                  <button
                    type="button"
                    className="mito-auth-ghost-btn"
                    onClick={() => {
                      setIsSignUp(false);
                      setIsConfirming(false);
                      setErrorMsg("");
                    }}
                  >
                    {signInBtnText}
                  </button>
                </div>
                <div className="mito-auth-prometheus-prompt">
                  <p>{signUpPrompt}</p>
                  <button
                    type="button"
                    className="mito-auth-ghost-btn"
                    onClick={() => {
                      setIsSignUp(true);
                      setIsConfirming(false);
                      setErrorMsg("");
                    }}
                  >
                    {signUpBtnText}
                  </button>
                </div>
              </div>

              <AuthenticationCard className="mito-auth-surface mito-auth-prometheus-active-card">
                {renderFormBody()}
              </AuthenticationCard>
            </div>
          </div>
        )}

        {layout === "card" && (
          <AuthenticationCard className="mito-auth-surface mito-auth-card-solo">
            {renderFormBody()}
          </AuthenticationCard>
        )}
      </Comp>
    );
  }
);
AuthenticationUI.displayName = "AuthenticationUI";

/* -------------------------------------------------------------------------- */
/* EXPORTED COMPOSITE SUB-COMPONENTS FOR DEEP EXTENSIBILITY                   */
/* -------------------------------------------------------------------------- */

/**
 * @component AuthenticationCard
 * @description Composite surface wrapper for custom authentication card layouts.
 */
export const AuthenticationCard = React.forwardRef<HTMLDivElement, AuthenticationSubComponentProps>(
  ({ asChild, className = "", ...props }, ref) => {
    const Comp = asChild ? Slot : "div";
    return <Comp ref={ref} className={`mito-auth-card ${className}`.trim()} {...props} />;
  }
);
AuthenticationCard.displayName = "AuthenticationCard";

/**
 * @component AuthenticationBrand
 * @description Composite brand media container for custom split-screen or hero branding panels.
 */
export const AuthenticationBrand = React.forwardRef<
  HTMLDivElement,
  AuthenticationSubComponentProps
>(({ asChild, className = "", ...props }, ref) => {
  const Comp = asChild ? Slot : "div";
  return <Comp ref={ref} className={`mito-auth-brand ${className}`.trim()} {...props} />;
});
AuthenticationBrand.displayName = "AuthenticationBrand";

/**
 * @component AuthenticationHeader
 * @description Composite header slot housing the logo and title typography inside the form.
 */
export const AuthenticationHeader = React.forwardRef<
  HTMLDivElement,
  AuthenticationSubComponentProps
>(({ asChild, className = "", ...props }, ref) => {
  const Comp = asChild ? Slot : "div";
  return <Comp ref={ref} className={`mito-auth-header-slot ${className}`.trim()} {...props} />;
});
AuthenticationHeader.displayName = "AuthenticationHeader";

/**
 * @component AuthenticationForm
 * @description Composite form column container for custom field and action composition.
 */
export const AuthenticationForm = React.forwardRef<HTMLDivElement, AuthenticationSubComponentProps>(
  ({ asChild, className = "", ...props }, ref) => {
    const Comp = asChild ? Slot : "div";
    return <Comp ref={ref} className={`mito-auth-form-slot ${className}`.trim()} {...props} />;
  }
);
AuthenticationForm.displayName = "AuthenticationForm";

/**
 * @component AuthenticationSocialBar
 * @description Composite container housing federated OAuth2 / OIDC social login triggers.
 */
export const AuthenticationSocialBar = React.forwardRef<
  HTMLDivElement,
  AuthenticationSubComponentProps
>(({ asChild, className = "", ...props }, ref) => {
  const Comp = asChild ? Slot : "div";
  return <Comp ref={ref} className={`mito-auth-social-slot ${className}`.trim()} {...props} />;
});
AuthenticationSocialBar.displayName = "AuthenticationSocialBar";

/**
 * @component AuthenticationFooter
 * @description Composite footer container for mode toggles, legal notices, or custom SSO links.
 */
export const AuthenticationFooter = React.forwardRef<
  HTMLDivElement,
  AuthenticationSubComponentProps
>(({ asChild, className = "", ...props }, ref) => {
  const Comp = asChild ? Slot : "div";
  return <Comp ref={ref} className={`mito-auth-footer-slot ${className}`.trim()} {...props} />;
});
AuthenticationFooter.displayName = "AuthenticationFooter";