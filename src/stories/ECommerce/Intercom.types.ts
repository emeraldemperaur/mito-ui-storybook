import type React from "react";
import type { ReactNode } from "react";

/**
 * @type IntercomDesignVariant
 * @description Enterprise architectural design variants governing surface depth, bevels, borders, and macOS scrollbar tracks.
 */
export type IntercomDesignVariant = "material" | "outline" | "neumorphic" | "skeuomorphic";

/**
 * @type IntercomMode
 * @description Operational footprint of the `Intercom` component.
 * - `'intercom'`: Full smart-building, hospitality, or office console with directory, notifications, audio pager, QR sharing, and dialpad.
 * - `'dialpad'`: Streamlined standalone numeric/DTMF dialpad with digital readout, backspace/clear, and call controls.
 */
export type IntercomMode = "intercom" | "dialpad";

/**
 * @type IntercomLayout
 * @description Structural layout configurations tailored to hospitality, smart-home, and enterprise environments.
 * - `'console'`: Widescreen two-pane split pairing the directory/notifications/active-call pane on the left with the dialpad on the right.
 * - `'handset'`: Vertical stacked station with collapsible top directory/notifications drawer, center dialpad, and bottom control dock.
 * - `'kiosk'`: Smart-apartment / hotel lobby directory-first layout featuring prominent unit/resident cards and quick-buzz triggers.
 * - `'compact'`: Low-profile softphone widget suited for floating workspace docks or smart-room tablets.
 */
export type IntercomLayout = "console" | "handset" | "kiosk" | "compact";

/**
 * @type IntercomHoverEffect
 * @description Kinetic hover lift and shadow expansion presets matching `Card.tsx`.
 */
export type IntercomHoverEffect = "subtle" | "medium" | "pronounced";

/**
 * @type IntercomProviderType
 * @description Supported VoIP, smart-building access control, and audio paging backends.
 */
export type IntercomProviderType =
  | "custom"
  | "twilio"
  | "butterflymx"
  | "sip-webrtc"
  | "livekit"
  | "http-pager"
  | "email-pager";

/**
 * @type IntercomCallStatus
 * @description Lifecycle states of an outbound or inbound intercom call session.
 */
export type IntercomCallStatus = "idle" | "dialing" | "ringing" | "connected" | "ended";

/**
 * @type IntercomDtmfKey
 * @description Standard 16-key ITU-T Q.23 DTMF keypad symbols (`0–9`, `*`, `#`, and extended `A–D`).
 */
export type IntercomDtmfKey =
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "*"
  | "0"
  | "#"
  | "A"
  | "B"
  | "C"
  | "D";

/**
 * @type IntercomQRTarget
 * @description Contact or access channel encoded into the scannable SVG QR code.
 */
export type IntercomQRTarget =
  | "vcard"
  | "phone"
  | "email"
  | "instagram"
  | "facebook"
  | "linkedin"
  | "custom";

/**
 * @interface IntercomContact
 * @description Schema item representing a resident, concierge desk, office extension, or smart-zone in `contactsBook`.
 */
export interface IntercomContact {
  /** Unique identifier for the contact or building unit. */
  id: string;
  /** Full display name of the resident, staff member, or zone (e.g., `'Carolyn Statingham'`, `'Front Desk'`). */
  name: string;
  /** Primary E.164 phone number, SIP extension, or unit dial code (e.g., `'+1 604-555-0142'` or `'1204'`). */
  phone: string;
  /** Optional avatar headshot URL rendered inside the contact row and active call screen. */
  avatarUrl?: string;
  /** Optional apartment unit, hotel suite, or office room badge (e.g., `'Suite 402'`, `'Lobby'`). */
  unit?: string;
  /** Optional job title, department, or hospitality role (e.g., `'Concierge'`, `'Building Manager'`). */
  role?: string;
  /** Optional SIP or WebRTC target URI (e.g., `'sip:402@pbx.building.local'`). */
  sipUri?: string;
  /** Optional email address used for email audio paging and QR vCard generation. */
  email?: string;
  /** Optional Instagram handle or URL for QR social sharing. */
  instagram?: string;
  /** Optional Facebook profile or page URL for QR social sharing. */
  facebook?: string;
  /** Optional LinkedIn profile URL for QR social sharing. */
  linkedin?: string;
  /** Live presence indicator dot (`'online'`, `'busy'`, `'away'`, or `'offline'`). */
  presence?: "online" | "busy" | "away" | "offline";
  /** Permits triggering smart-lock / ButterflyMX door release during calls with this contact/panel. @default false */
  canUnlockDoor?: boolean;
  /** Optional ButterflyMX / smart-intercom panel or device ID associated with this entry. */
  panelId?: string;
  /** Optional live camera image or HLS/MJPEG preview URL displayed during calls with this station. */
  videoFeedUrl?: string;
  /** Marks the contact as a pinned speed-dial favorite. @default false */
  favorite?: boolean;
}

/**
 * @interface IntercomContactsBookSchema
 * @description Structured JSON wrapper accepted by `contactsBook` (flat `IntercomContact[]` arrays are also accepted).
 */
export interface IntercomContactsBookSchema {
  /** Optional directory title (e.g., `'Resident Directory'`, `'Hotel Guest Services'`). */
  title?: string;
  /** Default country or PBX prefix prepended when dialing short codes (e.g., `'+1'`). */
  defaultPrefix?: string;
  /** Array of `IntercomContact` entries populating the directory. */
  contacts: IntercomContact[];
}

/**
 * @interface IntercomNotification
 * @description Schema item representing an intercom message, voicemail, audio page, package alert, or missed call.
 */
export interface IntercomNotification {
  /** Unique identifier for the message or alert. */
  id: string;
  /** Category of notification controlling badge iconography (`'message'`, `'voicemail'`, `'missed-call'`, `'package'`, `'visitor'`, `'audio-page'`). @default 'message' */
  type?: "message" | "voicemail" | "missed-call" | "package" | "visitor" | "audio-page";
  /** Display name of the sender, courier, or originating station. */
  senderName: string;
  /** Optional avatar image URL for the sender. */
  senderAvatar?: string;
  /** Originating phone number, extension, or apartment unit for 1-tap callback. */
  senderPhone?: string;
  /** Notification headline or text body. */
  message: string;
  /** ISO-8601 timestamp or `Date` object indicating when the event occurred. */
  createdAt: string | Date;
  /** Indicates whether the operator has read or acknowledged the item. @default false */
  read?: boolean;
  /** Optional playable audio URL for voicemails or HTTP/Email audio pages. */
  audioUrl?: string;
}

/**
 * @interface IntercomNotificationsSchema
 * @description Structured JSON wrapper accepted by `notifications` (flat `IntercomNotification[]` arrays are also accepted).
 */
export interface IntercomNotificationsSchema {
  /** Optional inbox heading (e.g., `'Lobby Alerts & Voicemail'`). */
  title?: string;
  /** Ordered array of `IntercomNotification` items. */
  items: IntercomNotification[];
}

/**
 * @interface IntercomCallLogEntry
 * @description Historical call or audio-page log entry persisted via `IntercomPersistenceAdapter`.
 */
export interface IntercomCallLogEntry {
  /** Unique log identifier. */
  id: string;
  /** Dialed number, extension, or zone target. */
  targetNumber: string;
  /** Matched contact name if found in `contactsBook`. */
  contactName?: string;
  /** Direction or modality of the interaction (`'outbound'`, `'inbound'`, `'missed'`, `'page'`, `'door-unlock'`). */
  direction: "outbound" | "inbound" | "missed" | "page" | "door-unlock";
  /** Call duration in seconds. */
  durationSeconds: number;
  /** ISO-8601 timestamp when the event was recorded. */
  timestamp: string;
}

/**
 * @interface IntercomPersistedState
 * @description Serializable state payload read and written by browser storage, IndexedDB, or SQLite persistence adapters.
 */
export interface IntercomPersistedState {
  /** Persisted directory contacts (including user-toggled favorites). */
  contacts?: IntercomContact[];
  /** Persisted notifications and read/unread states. */
  notifications?: IntercomNotification[];
  /** Chronological call and door-unlock audit history. */
  callHistory?: IntercomCallLogEntry[];
  /** Last dialed number or extension string. */
  lastDialed?: string;
}

/**
 * @interface IntercomPersistenceAdapter
 * @description Agnostic storage contract supporting `localStorage`, `IndexedDB`, Web/Native SQLite, or REST database backends.
 */
export interface IntercomPersistenceAdapter {
  /** Loads the persisted intercom state upon mount. */
  load: () => Promise<IntercomPersistedState | null> | IntercomPersistedState | null;
  /** Saves updated intercom state whenever contacts, notifications, or call logs mutate. */
  save: (state: IntercomPersistedState) => Promise<void> | void;
  /** Optional granular hook invoked specifically when a new call/unlock audit entry is appended. */
  appendCallLog?: (entry: IntercomCallLogEntry) => Promise<void> | void;
  /** Clears persisted intercom state from the backing store. */
  clear?: () => Promise<void> | void;
}

/**
 * @interface IntercomProviderConfig
 * @description Turnkey configuration for Twilio Voice, ButterflyMX, SIP/WebRTC, and HTTP/Email Audio File Pager systems.
 */
export interface IntercomProviderConfig {
  /** Active telephony, access-control, or paging provider (`'custom'`, `'twilio'`, `'butterflymx'`, `'sip-webrtc'`, `'livekit'`, `'http-pager'`, `'email-pager'`). @default 'custom' */
  type: IntercomProviderType;
  /** Primary webhook or REST API endpoint (e.g., Twilio TwiML/Voice endpoint, ButterflyMX proxy URL, or HTTP Pager upload URL). */
  endpoint?: string;
  /** Optional ButterflyMX or smart-lock door release endpoint (`POST`) invoked when the operator clicks Unlock Door. */
  doorUnlockEndpoint?: string;
  /** Optional bearer token or ephemeral auth header attached to provider API calls in memory. */
  authToken?: string;
  /** Custom HTTP headers merged into provider webhook requests. */
  headers?: Record<string, string>;
  /** Recipient email address when using `'email-pager'` mode (e.g., `'pa-system@smartoffice.local'`). */
  pagerRecipientEmail?: string;
  /** Subject line template used when dispatching `'email-pager'` audio announcements. @default 'Intercom Audio Page' */
  pagerSubject?: string;
  /** Optional external SDK bridge (e.g., an initialized `Twilio.Device` or `SIP.UserAgent` wrapper) for live WebRTC media streams. */
  sdkClient?: {
    connect?: (target: string, params?: Record<string, string>) => Promise<unknown> | unknown;
    disconnectAll?: () => Promise<void> | void;
    sendDigits?: (digits: string) => void;
    setMuted?: (muted: boolean) => void;
  };
}

/**
 * @interface IntercomQRCodeConfig
 * @description Configuration object for rendering scannable SVG QR codes for station or resident contact details.
 */
export interface IntercomQRCodeConfig {
  /** Enables QR code generation and the header/contact QR trigger. @default true */
  enabled?: boolean;
  /** Default encoded channel (`'vcard'`, `'phone'`, `'email'`, `'instagram'`, `'facebook'`, `'linkedin'`, or `'custom'`). @default 'vcard' */
  target?: IntercomQRTarget;
  /** Explicit raw string payload overriding automatic contact synthesis when `target === 'custom'`. */
  value?: string;
  /** Station or host profile encoded when no specific directory contact is selected. */
  stationProfile?: {
    name: string;
    phone?: string;
    email?: string;
    company?: string;
    instagram?: string;
    facebook?: string;
    linkedin?: string;
  };
  /** Allows visitors to switch QR targets (`Contact`, `Phone`, `Email`, `Instagram`, `Facebook`, `LinkedIn`) via pills. @default true */
  allowTargetSwitch?: boolean;
  /** Pixel dimension of the rendered SVG QR code. @default 152 */
  size?: number;
  /** Optional helper caption displayed beneath the QR code. */
  caption?: string;
}

/**
 * @interface IntercomAudioPagePayload
 * @description Payload emitted when dispatching a recorded Push-to-Talk clip or uploaded audio file via the Pager bar.
 */
export interface IntercomAudioPagePayload {
  /** Target extension, zone name, email, or phone number (defaults to `'ALL_ZONES'` if dial screen is empty). */
  target: string;
  /** Recorded WebM/WAV audio `Blob` or user-selected audio `File`. */
  audioBlob: Blob | File;
  /** Filename attached to multipart `FormData` or email relay payloads. */
  filename: string;
  /** Duration of the audio clip in seconds (if known). */
  durationSeconds?: number;
  /** Optional text transcript or subject note accompanying the audio page. */
  note?: string;
}

/**
 * @interface IntercomHandle
 * @description Imperative ref API exposed by `Intercom` for external hardware buttons, kiosk controllers, and automation.
 */
export interface IntercomHandle {
  /** Initiates a call to the current dial-screen value or an explicit number/contact. */
  startCall: (targetNumberOrContact?: string | IntercomContact) => Promise<void>;
  /** Ends any active or dialing call session immediately. */
  endCall: () => Promise<void>;
  /** Appends a digit to the dial screen and plays its ITU-T Q.23 DTMF tone. */
  pressDigit: (key: IntercomDtmfKey) => void;
  /** Clears the dial screen input. */
  clearDialInput: () => void;
  /** Triggers the smart-lock / ButterflyMX door release workflow. */
  unlockDoor: (pinCode?: string) => Promise<boolean>;
  /** Opens or closes the scannable QR code modal/drawer, optionally targeting a specific contact. */
  toggleQRCode: (open?: boolean, contact?: IntercomContact) => void;
  /** Returns the current serializable `IntercomPersistedState` snapshot. */
  getPersistedState: () => IntercomPersistedState;
}

/**
 * @interface IntercomSubComponentProps
 * @description Shared container props for composite `Intercom` subcomponents.
 */
export interface IntercomSubComponentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Unique DOM identifier for deterministic querying and WCAG ARIA linking. */
  id?: string;
  /** Merges component props onto the immediate child element via Radix Slot. @default false */
  asChild?: boolean;
}

/**
 * @interface IntercomProps
 * @description Master prop contract for `Intercom` (and `Intercom.Root`).
 * Every prop is strictly typed and documented with rich JSDoc context for optimal downstream MCP context-injection.
 */
export interface IntercomProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title" | "onSelect" | "onError"> {
  /** Unique DOM identifier for the root `Intercom` container. */
  id?: string;

  // --- MODE, LAYOUT & STATION IDENTITY ---
  /** Operational mode: `'intercom'` (full console with directory, notifications, pager, and dialpad) or `'dialpad'` (standalone dialpad). @default 'intercom' */
  mode?: IntercomMode;
  /** Structural layout preset (`'console'`, `'handset'`, `'kiosk'`, or `'compact'`). @default 'console' */
  layout?: IntercomLayout;
  /** Station or building header title (e.g., `'The Vanguard Residences'`, `'Executive Lounge'`). @default 'Smart Intercom' */
  stationTitle?: ReactNode;
  /** Secondary station subtitle or extension badge (e.g., `'Lobby Panel • Ext 100'`). */
  stationSubtitle?: ReactNode;
  /** Optional brand or property logo ReactNode rendered in `Intercom.Header`. */
  logo?: ReactNode;

  // --- DIALPAD, DTMF & CALL STATE ---
  /** Controlled dial-screen string value. */
  dialValue?: string;
  /** Initial dial-screen string when operating in uncontrolled mode (e.g., `'+1'` or `''`). @default '' */
  defaultDialValue?: string;
  /** Maximum character length permitted in the dial screen. @default 18 */
  maxDialLength?: number;
  /** Enables authentic ITU-T Q.23 Web Audio API dual-frequency DTMF tones on keypad and keyboard presses. @default true */
  enableDtmfTones?: boolean;
  /** Output gain volume (`0` to `1`) for synthesized DTMF keypad tones. @default 0.18 */
  dtmfVolume?: number;
  /** Enables physical keyboard dialing (`0–9`, `*`, `#`, `Backspace`, `Enter` to call, `Escape` to hang up) when focused. @default true */
  enableKeyboardInput?: boolean;
  /** Controlled call lifecycle state (`'idle'`, `'dialing'`, `'ringing'`, `'connected'`, `'ended'`). */
  callStatus?: IntercomCallStatus;
  /** Optional live video/camera stream URL (`video` or `img` feed) displayed inside `Intercom.ActiveCall`. */
  liveVideoUrl?: string;
  /** Custom ReactNode overriding the video stream slot inside `Intercom.ActiveCall` (e.g., `<TwilioVideoTrack />` or `<LiveKitRoom />`). */
  videoSlot?: ReactNode;

  // --- DIRECTORY, NOTIFICATIONS, VOIP/ACCESS PROVIDERS & PAGER ---
  /** Resident, staff, or room directory (`IntercomContact[]` or `IntercomContactsBookSchema`) with avatar and T9 search support. */
  contactsBook?: IntercomContact[] | IntercomContactsBookSchema;
  /** Messages, voicemails, package alerts, and visitor notifications (`IntercomNotification[]` or `IntercomNotificationsSchema`). */
  notifications?: IntercomNotification[] | IntercomNotificationsSchema;
  /** Turnkey VoIP, ButterflyMX, SIP, or HTTP/Email Audio Pager configuration. */
  providerConfig?: IntercomProviderConfig;
  /** Displays the Push-to-Talk & Audio-File HTTP/Email Pager bar inside `'intercom'` mode. @default true */
  enableAudioPager?: boolean;
  /** Displays the Smart-Lock / ButterflyMX **Unlock Door** action button. @default true */
  enableDoorUnlock?: boolean;

  // --- PERSISTENCE & QR CODE ---
  /** Optional `localStorage` key enabling zero-config browser persistence for call history, read notifications, and favorites. */
  persistKey?: string;
  /** Custom async/sync persistence adapter (e.g., `createSQLiteBridgeIntercomAdapter`, `createIndexedDBIntercomAdapter`, or REST API). */
  persistenceAdapter?: IntercomPersistenceAdapter;
  /** Initial call history entries hydrated prior to adapter load. */
  defaultCallHistory?: IntercomCallLogEntry[];
  /** Scannable SVG QR code configuration (`true`, a target like `'vcard'`/`'phone'`/`'email'`/`'instagram'`/`'facebook'`/`'linkedin'`, or `IntercomQRCodeConfig`). @default false */
  qrCode?: boolean | IntercomQRTarget | IntercomQRCodeConfig;

  // --- TACTILE HOVER, DIMENSIONS & GEOMETRY ---
  /** Enables physical hover elevation and kinetic shadow transitions matching `Card.tsx`. @default false */
  tactile?: boolean;
  /** Severity of the kinetic hover lift when `tactile` is `true` (`'subtle'`, `'medium'`, or `'pronounced'`). @default 'medium' */
  hoverEffect?: IntercomHoverEffect;
  /** Explicit CSS width override (e.g., `'640px'`, `'100%'`, `380`). Defaults adapt per `mode` and `layout`. */
  width?: string | number;
  /** Explicit CSS height or min-height override (e.g., `'540px'`, `'auto'`, `640`). */
  height?: string | number;
  /** Explicit CSS `border-radius` override applied to the outer `Intercom` frame (e.g., `'26px'`, `16`). @default '24px' */
  borderRadius?: string | number;

  // --- MULTI-VARIANT DESIGN, THEME, COLORS & TRUEGLASS ---
  /** Enterprise architectural design variant (`'material'`, `'outline'`, `'neumorphic'`, `'skeuomorphic'`). @default 'material' */
  design?: IntercomDesignVariant;
  /** Backwards-compatible alias for `design`. When both are provided, `design` takes precedence. */
  variant?: IntercomDesignVariant;
  /** Enables hyper-realistic opaque-translucent frosted glassmorphism with backdrop blur and specular highlights. @default false */
  trueGlass?: boolean;
  /** Explicit CSS `box-shadow` override replacing the default variant resting shadow. */
  dropShadow?: string;
  /** Custom primary CSS `font-family` string applied across all `Intercom` typography. @default '"Rubik", "Inter", -apple-system, sans-serif' */
  fontFamily?: string;
  /** Forces dark mode rendering independent of global UI context or OS preference. @default true */
  darkMode?: boolean;
  /** Dynamic light/dark mode brand accent color mapping overriding global UI context tokens. */
  darkModeColors?: { light: string; dark: string };
  /** Primary accent color override (Call button, active keypad highlights, matched digits, presence accents) in light mode. @default '#10b981' */
  accentColor?: string;
  /** Primary accent color override specifically for dark mode contexts. */
  darkAccentColor?: string;
  /** Explicit surface background color override for light mode contexts. */
  backgroundColor?: string;
  /** Explicit surface background color override specifically for dark mode contexts. */
  darkBackgroundColor?: string;
  /** Explicit primary text color override for light mode contexts. */
  textColor?: string;
  /** Explicit primary text color override specifically for dark mode contexts. */
  darkTextColor?: string;
  /** Z-axis 3D extrusion distance in pixels for Neumorphic and Skeuomorphic shadow spread and offset. @default 8 */
  elevation?: number;
  /** Contrast multiplier for Neumorphic and Skeuomorphic shadow intensity. @default 1 */
  neuIntensity?: number;
  /** Global lighting angle dictating X/Y shadow trajectories for Neumorphic and Skeuomorphic surfaces. @default 'top-left' */
  lightSource?: "top-left" | "top-right" | "bottom-left" | "bottom-right";

  // --- TELEPHONY, ACCESS & NOTIFICATION CALLBACKS ---
  /** Fired whenever the dial-screen string changes. */
  onDialChange?: (nextValue: string) => void;
  /** Fired whenever a DTMF keypad digit is pressed, receiving the key and its `[lowHz, highHz]` frequency pair. */
  onDtmfTone?: (key: IntercomDtmfKey, frequencies: [number, number]) => void;
  /** Custom call handler invoked when placing a call (can return a cleanup/hangup callback or resolve when connected). */
  onCallStart?: (targetNumber: string, matchedContact?: IntercomContact) => Promise<void> | void;
  /** Fired when an active or ringing call is terminated. */
  onCallEnd?: (durationSeconds: number, targetNumber: string) => void;
  /** Fired when the Smart-Lock / ButterflyMX **Unlock Door** button is triggered. Return `false` to reject unlock. */
  onDoorUnlock?: (contact?: IntercomContact, dialInput?: string) => Promise<boolean | void> | boolean | void;
  /** Fired when an audio page (recorded Push-to-Talk clip or uploaded audio file) is dispatched. */
  onSendAudioPage?: (payload: IntercomAudioPagePayload) => Promise<void> | void;
  /** Fired when a notification is marked read or dismissed. */
  onNotificationRead?: (notificationId: string, updatedList: IntercomNotification[]) => void;
  /** Fired whenever persisted state syncs to the configured adapter. */
  onSyncState?: (state: IntercomPersistedState) => void;
  /** Fired when a provider, microphone, or persistence operation encounters an error. */
  onError?: (message: string) => void;
  /** Merges root wrapper DOM and attributes onto its immediate child via Radix Slot. @default false */
  asChild?: boolean;
}