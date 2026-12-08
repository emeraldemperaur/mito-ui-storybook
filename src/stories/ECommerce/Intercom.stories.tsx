import React, { useMemo, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import {
  Intercom,
  IntercomRoot,
  IntercomHeader,
  IntercomContacts,
  IntercomNotifications,
  IntercomDialPad,
  IntercomActiveCall,
  IntercomPager,
  IntercomQRCode,
  useIntercomContext,
  createSQLiteBridgeIntercomAdapter,
  type IntercomProps,
  type IntercomHandle,
  type IntercomContact,
  type IntercomNotification,
  type IntercomCallLogEntry,
  type IntercomCallStatus,
  type IntercomProviderType,
  type IntercomQRTarget,
  type SQLiteQueryDriver,
} from './Intercom';
import { Button } from '../Buttons/Button';
import '../../styles/fonts.scss';
import BlobLogo from '../Navigation/DripLogo';

// ---------------------------------------------------------------------------
// SYNTHESIZED PA VOICEMAIL AUDIO & LOBBY CAMERA FEED PRESETS
// Ensures voicemail <audio> playback and video intercom calls work offline
// without broken network endpoints or 404 console noise.
// ---------------------------------------------------------------------------
const createTwoToneChimeWavDataUri = (): string => {
  const sampleRate = 8000;
  const durationSec = 2.4;
  const numSamples = Math.floor(sampleRate * durationSec);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  // Classic hospitality two-note PA chime: E5 (659.25 Hz) -> C5 (523.25 Hz)
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const isFirstNote = t < 0.9;
    const localT = isFirstNote ? t : t - 0.9;
    const freq = isFirstNote ? 659.25 : 523.25;
    const decay = Math.exp(-localT * 3.2);
    const fundamental = Math.sin(2 * Math.PI * freq * localT) * 0.42;
    const harmonic = Math.sin(2 * Math.PI * freq * 2 * localT) * 0.14;
    const pcm = Math.max(-1, Math.min(1, (fundamental + harmonic) * decay));
    view.setInt16(44 + i * 2, pcm * 32767, true);
  }

  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return typeof btoa === 'function' ? `data:audio/wav;base64,${btoa(binary)}` : '';
};

const makeCameraHudSvgDataUri = (camLabel: string, zone: string, accent: string): string => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0b1324"/>
        <stop offset="100%" stop-color="#05070e"/>
      </linearGradient>
      <radialGradient id="lens" cx="50%" cy="48%" r="55%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.26"/>
        <stop offset="100%" stop-color="#05070e" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="640" height="400" fill="url(#bg)"/>
    <rect width="640" height="400" fill="url(#lens)"/>
    <g stroke="rgba(255,255,255,0.16)" stroke-width="1.5" fill="none">
      <path d="M36 68 V36 H68 M572 36 H604 V68 M36 332 V364 H68 M572 364 H604 V332"/>
      <circle cx="320" cy="190" r="64" stroke="${accent}" stroke-opacity="0.55" stroke-dasharray="8 6"/>
      <line x1="296" y1="190" x2="344" y2="190"/>
      <line x1="320" y1="166" x2="320" y2="214"/>
    </g>
    <circle cx="58" cy="54" r="6" fill="#ef4444"/>
    <text x="74" y="59" fill="#f8fafc" font-family="ui-monospace, monospace" font-weight="700" font-size="14" letter-spacing="2">REC • ${camLabel}</text>
    <text x="320" y="318" fill="#ffffff" font-family="system-ui, sans-serif" font-weight="700" font-size="22" text-anchor="middle" letter-spacing="2">${zone}</text>
    <text x="320" y="344" fill="rgba(255,255,255,0.68)" font-family="ui-monospace, monospace" font-size="13" text-anchor="middle" letter-spacing="2">1080P60 • RTSP / WEBRTC RELAY</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const LOBBY_VESTIBULE_CAM = makeCameraHudSvgDataUri('CAM-01', 'MAIN VESTIBULE • NORTH ENTRY', '#10b981');
const VALET_GATE_CAM = makeCameraHudSvgDataUri('CAM-04', 'VALET GATE B2 • LICENSE LPR', '#38bdf8');
const LOADING_BAY_MP4 = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';

const LIVE_VIDEO_CATALOG = {
  'Lobby Vestibule HUD Feed (SVG Stream)': LOBBY_VESTIBULE_CAM,
  'Valet Gate B2 LPR Feed (SVG Stream)': VALET_GATE_CAM,
  'HD Motion Video Stream (MP4)': LOADING_BAY_MP4,
  'None (Avatar Audio Call Only)': '',
} as const;

const CALL_STATUS_MAPPING: Record<string, IntercomCallStatus | undefined> = {
  'auto (uncontrolled)': undefined,
  idle: 'idle',
  dialing: 'dialing',
  ringing: 'ringing',
  connected: 'connected',
  ended: 'ended',
};

// ---------------------------------------------------------------------------
// DIRECTORY & NOTIFICATION FIXTURES
// ---------------------------------------------------------------------------
const VANGUARD_DIRECTORY_CONTACTS: IntercomContact[] = [
  {
    id: 'res-1',
    name: 'Carolyn Statingham',
    unit: 'PH 4B',
    role: 'Resident',
    phone: '+1 604-555-0144',
    email: 'carolyn@vanguardliving.ca',
    instagram: '@carolyn.statingham',
    avatarUrl: 'https://images.unsplash.com/photo-1553514029-1318c9127859?w=240&q=80',
    presence: 'online',
    canUnlockDoor: true,
    panelId: 'bmx-lobby-north',
    videoFeedUrl: LOBBY_VESTIBULE_CAM,
    favorite: true,
  },
  {
    id: 'desk-1',
    name: 'Concierge & Valet',
    unit: 'Lobby',
    role: '24/7 Desk',
    phone: '100',
    sipUri: 'sip:100@pbx.vanguard.local',
    email: 'concierge@vanguardliving.ca',
    presence: 'online',
    canUnlockDoor: true,
    panelId: 'bmx-valet-b2',
    videoFeedUrl: VALET_GATE_CAM,
  },
  {
    id: 'res-2',
    name: 'Giulia Moretti',
    unit: 'Suite 1802',
    role: 'Penthouse Studio',
    phone: '+39 02 5550 1842',
    email: 'giulia@atelierbellini.it',
    avatarUrl: 'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=240',
    presence: 'away',
    canUnlockDoor: true,
  },
  {
    id: 'res-3',
    name: 'Amara Okafor',
    unit: 'Suite 1204',
    role: 'Resident',
    phone: '+234 809 555 0192',
    email: 'amara@koracloud.ng',
    avatarUrl: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=240',
    presence: 'busy',
    canUnlockDoor: false,
  },
];

const buildSampleNotifications = (chimeAudioUri: string): IntercomNotification[] => [
  {
    id: 'msg-1',
    type: 'package',
    senderName: 'Parcel Locker #4',
    senderPhone: '100',
    message: 'Cold-storage grocery delivery arrived for PH 4B (PIN: 8841).',
    createdAt: '2026-12-06T17:40:00.000Z',
    read: false,
  },
  {
    id: 'vm-1',
    type: 'audio-page',
    senderName: 'Night Security • Ext 102',
    senderPhone: '102',
    message: 'Valet level B2 perimeter & gate relay inspection completed.',
    audioUrl: chimeAudioUri,
    createdAt: '2026-12-06T16:15:00.000Z',
    read: false,
  },
  {
    id: 'vis-1',
    type: 'visitor',
    senderName: 'North Vestibule Kiosk',
    senderPhone: '+1 604-555-0198',
    message: 'Courier requested elevator access to Floor 18.',
    createdAt: '2026-12-06T14:05:00.000Z',
    read: true,
  },
];

const INITIAL_CALL_LOGS: IntercomCallLogEntry[] = [
  {
    id: 'seed-log-1',
    targetNumber: '100',
    contactName: 'Concierge & Valet',
    direction: 'outbound',
    durationSeconds: 42,
    timestamp: '2026-12-06T16:30:00.000Z',
  },
];

// ---------------------------------------------------------------------------
// IN-MEMORY SQLITE DRIVER FOR LIVE STORYBOOK SQLITE ADAPTER VERIFICATION
// ---------------------------------------------------------------------------
interface InMemorySQLiteSnapshot {
  kv: Record<string, { payload_json: string; updated_at: string }>;
  logs: Array<{
    id: string;
    namespace: string;
    target_number: string;
    contact_name: string | null;
    direction: string;
    duration_seconds: number;
    created_at: string;
  }>;
}

const createInMemorySQLiteDriver = (
  onMutate?: (snap: InMemorySQLiteSnapshot) => void
): { driver: SQLiteQueryDriver; getSnapshot: () => InMemorySQLiteSnapshot } => {
  const store: InMemorySQLiteSnapshot = { kv: {}, logs: [] };

  const driver: SQLiteQueryDriver = {
    execute(sql: string, params: unknown[] = []) {
      const normalized = sql.trim().toUpperCase();
      if (normalized.startsWith('SELECT PAYLOAD_JSON FROM INTERCOM_KV_STATE')) {
        const ns = String(params[0] ?? '');
        return store.kv[ns] ? [{ payload_json: store.kv[ns].payload_json }] : [];
      }
      if (normalized.startsWith('INSERT INTO INTERCOM_KV_STATE')) {
        const [ns, json, updatedAt] = params as [string, string, string];
        store.kv[ns] = { payload_json: json, updated_at: updatedAt };
        onMutate?.({ kv: { ...store.kv }, logs: [...store.logs] });
        return;
      }
      if (normalized.startsWith('INSERT OR REPLACE INTO INTERCOM_CALL_LOGS')) {
        const [id, ns, target_number, contact_name, direction, duration_seconds, created_at] =
          params as [string, string, string, string | null, string, number, string];
        store.logs = [
          { id, namespace: ns, target_number, contact_name, direction, duration_seconds, created_at },
          ...store.logs.filter((r) => r.id !== id),
        ];
        onMutate?.({ kv: { ...store.kv }, logs: [...store.logs] });
        return;
      }
      if (normalized.startsWith('DELETE FROM INTERCOM_KV_STATE')) {
        const ns = String(params[0] ?? '');
        delete store.kv[ns];
        onMutate?.({ kv: { ...store.kv }, logs: [...store.logs] });
        return;
      }
      if (normalized.startsWith('DELETE FROM INTERCOM_CALL_LOGS')) {
        const ns = String(params[0] ?? '');
        store.logs = store.logs.filter((r) => r.namespace !== ns);
        onMutate?.({ kv: { ...store.kv }, logs: [...store.logs] });
      }
    },
  };

  return { driver, getSnapshot: () => store };
};

// ---------------------------------------------------------------------------
// SHARED TELEMETRY BAR & CUSTOM COMPOUND CONTEXT BAR
// ---------------------------------------------------------------------------
const IntercomTelemetryBar: React.FC<{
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
      <strong style={{ color: darkMode ? '#10b981' : '#0d9488' }}>[Intercom Telemetry]:</strong>{' '}
      {status}
    </div>
    {actions && <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>{actions}</div>}
  </div>
);

/** Custom child reading `useIntercomContext()` inside `<Intercom.Root>` */
const SipTrunkStatusRibbon: React.FC<{ trunkLabel: string }> = ({ trunkLabel }) => {
  const { callStatus, dialInput, unreadCount, doorUnlocked } = useIntercomContext();
  return (
    <div
      style={{
        padding: '0.45rem 1.15rem',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        background: 'rgba(15, 23, 42, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '8px',
        fontSize: '0.7rem',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      }}
    >
      <span style={{ color: '#38bdf8' }}>● {trunkLabel}</span>
      <span>
        STATE: <strong>{callStatus.toUpperCase()}</strong> • DIAL:{' '}
        <strong>{dialInput || 'IDLE'}</strong> • UNREAD: <strong>{unreadCount}</strong> • RELAY:{' '}
        <strong style={{ color: doorUnlocked ? '#10b981' : 'inherit' }}>
          {doorUnlocked ? 'UNLOCKED' : 'LOCKED'}
        </strong>
      </span>
    </div>
  );
};

// ---------------------------------------------------------------------------
// STORYBOOK META (ALL 58 PROPS — CONCRETE DEFAULTS, ZERO UNION SUMMARIES)
// ---------------------------------------------------------------------------
export interface IntercomStoryProps extends IntercomProps {
  enableCustomLogo?: boolean;
  callStatusPreset?: string;
  customLiveVideoUrl?: string;
  enableCustomVideoSlot?: boolean;
  enableContactsPreset?: boolean;
  enableNotificationsPreset?: boolean;
  providerTypePreset?: IntercomProviderType;
  qrEnabled?: boolean;
  qrTarget?: IntercomQRTarget;
  qrAllowTargetSwitch?: boolean;
  qrSize?: number;
  qrCaption?: string;
  brandLightColor?: string;
  brandDarkColor?: string;
}

const meta: Meta<IntercomStoryProps> = {
  title: 'E-Commerce/Intercom',
  component: Intercom as React.ComponentType<any>,
  subcomponents: {
    IntercomRoot: IntercomRoot as React.ComponentType<any>,
    IntercomHeader: IntercomHeader as React.ComponentType<any>,
    IntercomContacts: IntercomContacts as React.ComponentType<any>,
    IntercomNotifications: IntercomNotifications as React.ComponentType<any>,
    IntercomDialPad: IntercomDialPad as React.ComponentType<any>,
    IntercomActiveCall: IntercomActiveCall as React.ComponentType<any>,
    IntercomPager: IntercomPager as React.ComponentType<any>,
    IntercomQRCode: IntercomQRCode as React.ComponentType<any>,
  },
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      story: { inline: true },
      description: {
        component:
          'Enterprise-grade VoIP, Smart-Building & Hospitality Intercom Console featuring **2 modes** (`intercom`, `dialpad`), **4 layouts** (`console`, `handset`, `kiosk`, `compact`), **4 architectural design variants** (`material`, `outline`, `neumorphic`, `skeuomorphic`) + `trueGlass`, **ITU-T Q.23 Web Audio DTMF synthesis**, **T9 keypad directory search**, **ButterflyMX / Twilio / SIP-WebRTC / LiveKit / HTTP & Email Audio Pager** adapters, **localStorage / IndexedDB / SQLite** state persistence, scannable **vCard & Social SVG QR codes**, and full `<Intercom.Root>` compound extensibility.',
      },
    },
  },
  argTypes: {
    // 1. MODE, LAYOUT & STATION IDENTITY
    mode: {
      control: 'inline-radio',
      options: ['intercom', 'dialpad'],
      description:
        "Operational footprint: `'intercom'` (full console with directory, alerts, pager, and dialpad) or `'dialpad'` (standalone DTMF keypad).",
      table: {
        category: 'Mode, Layout & Identity',
        defaultValue: { summary: "'intercom'" },
        type: { summary: "'intercom' | 'dialpad'" },
      },
    },
    layout: {
      control: 'select',
      options: ['console', 'handset', 'kiosk', 'compact'],
      description:
        "Structural layout configuration (`'console'` 2-pane split, `'handset'` stacked station, `'kiosk'` lobby directory-wide split, `'compact'` softphone widget).",
      table: {
        category: 'Mode, Layout & Identity',
        defaultValue: { summary: "'console'" },
        type: { summary: "'console' | 'handset' | 'kiosk' | 'compact'" },
      },
    },
    stationTitle: {
      control: 'text',
      description: "Primary station or property header title (e.g., `'The Mito Residences'`).",
      table: {
        category: 'Mode, Layout & Identity',
        defaultValue: { summary: "'Smart Intercom'" },
        type: { summary: 'ReactNode' },
      },
    },
    stationSubtitle: {
      control: 'text',
      description: "Secondary station subtitle or panel badge (e.g., `'Main Lobby • Ext 100'`).",
      table: {
        category: 'Mode, Layout & Identity',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    logo: {
      control: false,
      description:
        'Optional brand or property logo `ReactNode` rendered inside `Intercom.Header`. Toggle **`logo (custom crest)`** below to test.',
      table: {
        category: 'Mode, Layout & Identity',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    enableCustomLogo: {
      name: 'logo (custom crest)',
      control: 'boolean',
      description: 'Virtual toggle injecting a custom `<Icon />` crest into the `logo` prop.',
      table: {
        category: 'Mode, Layout & Identity',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },

    // 2. DIALPAD, DTMF SYNTHESIS & CALL STATE
    dialValue: {
      control: false,
      description:
        'Controlled dial-screen string value. Omit to use `defaultDialValue` with built-in keypad & keyboard input.',
      table: {
        category: 'Dialpad, DTMF & Video Call',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    defaultDialValue: {
      control: 'text',
      description: 'Initial dial-screen string when operating in uncontrolled mode.',
      table: {
        category: 'Dialpad, DTMF & Video Call',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    maxDialLength: {
      control: { type: 'number', min: 4, max: 32, step: 1 },
      description: 'Maximum character length permitted in the digital dial readout.',
      table: {
        category: 'Dialpad, DTMF & Video Call',
        defaultValue: { summary: '18' },
        type: { summary: 'number' },
      },
    },
    enableDtmfTones: {
      control: 'boolean',
      description: 'Synthesizes ITU-T Q.23 dual-frequency Web Audio DTMF tones on keypad and keyboard presses.',
      table: {
        category: 'Dialpad, DTMF & Video Call',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    dtmfVolume: {
      control: { type: 'range', min: 0.02, max: 0.5, step: 0.02 },
      description: 'Output gain (`0` to `1`) for synthesized DTMF keypad tones.',
      table: {
        category: 'Dialpad, DTMF & Video Call',
        defaultValue: { summary: '0.18' },
        type: { summary: 'number' },
      },
    },
    enableKeyboardInput: {
      control: 'boolean',
      description:
        'Enables physical keyboard dialing (`0–9`, `*`, `#`, `Backspace`, `Enter` to call, `Escape` to hang up) when focused.',
      table: {
        category: 'Dialpad, DTMF & Video Call',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    callStatus: {
      control: false,
      description:
        "Controlled call lifecycle state (`'idle'`, `'dialing'`, `'ringing'`, `'connected'`, `'ended'`). Use **`callStatus (override)`** below to inspect states.",
      table: {
        category: 'Dialpad, DTMF & Video Call',
        defaultValue: { summary: 'undefined' },
        type: { summary: "'idle' | 'dialing' | 'ringing' | 'connected' | 'ended'" },
      },
    },
    callStatusPreset: {
      name: 'callStatus (override)',
      control: 'select',
      options: Object.keys(CALL_STATUS_MAPPING),
      description: 'Virtual selector to either let calls run naturally (`auto`) or force-preview `ActiveCall` states.',
      table: {
        category: 'Dialpad, DTMF & Video Call',
        defaultValue: { summary: "'auto (uncontrolled)'" },
        type: { summary: 'string' },
      },
    },
    liveVideoUrl: {
      control: 'select',
      options: Object.keys(LIVE_VIDEO_CATALOG),
      mapping: LIVE_VIDEO_CATALOG,
      description:
        'Default camera feed (`<video>` or `<img>` stream) displayed inside `Intercom.ActiveCall`. Paste a custom stream in **`liveVideoUrl (custom URL)`** below.',
      table: {
        category: 'Dialpad, DTMF & Video Call',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    customLiveVideoUrl: {
      name: 'liveVideoUrl (custom URL)',
      control: 'text',
      description: 'Optional external MP4/WebM/MJPEG URL overriding the `liveVideoUrl` preset.',
      table: {
        category: 'Dialpad, DTMF & Video Call',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    videoSlot: {
      control: false,
      description:
        'Custom `ReactNode` overriding the camera stage inside `Intercom.ActiveCall` (e.g., `<LiveKitVideo />` or `<TwilioParticipantTrack />`). Toggle **`videoSlot (WebRTC HUD)`** below.',
      table: {
        category: 'Dialpad, DTMF & Video Call',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'ReactNode' },
      },
    },
    enableCustomVideoSlot: {
      name: 'videoSlot (WebRTC HUD)',
      control: 'boolean',
      description: 'Virtual toggle mounting a custom multi-angle WebRTC camera widget into `videoSlot`.',
      table: {
        category: 'Dialpad, DTMF & Video Call',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },

    // 3. DIRECTORY, ALERTS, VOIP PROVIDERS & PAGER
    contactsBook: {
      control: false,
      description:
        'Resident, staff, or extension directory (`IntercomContact[]` or `IntercomContactsBookSchema`) with T9 search. Toggle **`contactsBook (preset)`** below.',
      table: {
        category: 'Directory, Alerts & Providers',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'IntercomContact[] | IntercomContactsBookSchema' },
      },
    },
    enableContactsPreset: {
      name: 'contactsBook (preset)',
      control: 'boolean',
      description: 'Virtual toggle populating `contactsBook` with residents and concierge desks.',
      table: {
        category: 'Directory, Alerts & Providers',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    notifications: {
      control: false,
      description:
        'Building alerts, package PINs, and playable audio voicemails (`IntercomNotification[]` or `IntercomNotificationsSchema`). Toggle **`notifications (preset)`** below.',
      table: {
        category: 'Directory, Alerts & Providers',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'IntercomNotification[] | IntercomNotificationsSchema' },
      },
    },
    enableNotificationsPreset: {
      name: 'notifications (preset)',
      control: 'boolean',
      description: 'Virtual toggle populating `notifications` with package alerts and playable PA audio clips.',
      table: {
        category: 'Directory, Alerts & Providers',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    providerConfig: {
      control: false,
      description:
        'Telephony, ButterflyMX door-release, SIP/WebRTC, or HTTP/Email Audio Pager config (`IntercomProviderConfig`). Switch **`providerConfig.type`** below.',
      table: {
        category: 'Directory, Alerts & Providers',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'IntercomProviderConfig' },
      },
    },
    providerTypePreset: {
      name: 'providerConfig.type',
      control: 'select',
      options: ['butterflymx', 'twilio', 'sip-webrtc', 'livekit', 'http-pager', 'email-pager', 'custom'],
      description: 'Virtual selector configuring `providerConfig.type` with an interactive mock SDK bridge.',
      table: {
        category: 'Directory, Alerts & Providers',
        defaultValue: { summary: "'butterflymx'" },
        type: {
          summary:
            "'custom' | 'twilio' | 'butterflymx' | 'sip-webrtc' | 'livekit' | 'http-pager' | 'email-pager'",
        },
      },
    },
    enableAudioPager: {
      control: 'boolean',
      description: "Displays the Push-to-Talk (`MediaRecorder`) & Audio-File Pager bar inside `'intercom'` mode.",
      table: {
        category: 'Directory, Alerts & Providers',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    enableDoorUnlock: {
      control: 'boolean',
      description: 'Displays the Smart-Lock / ButterflyMX **Unlock Door** (`🔑`) trigger button.',
      table: {
        category: 'Directory, Alerts & Providers',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },

    // 4. PERSISTENCE & QR CODE
    persistKey: {
      control: 'text',
      description:
        'Optional `localStorage` key enabling automatic browser persistence for call history and read alerts.',
      table: {
        category: 'Persistence & QR Code',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'string' },
      },
    },
    persistenceAdapter: {
      control: false,
      description:
        'Pluggable sync/async storage adapter (`createSQLiteBridgeIntercomAdapter`, `createIndexedDBIntercomAdapter`, or custom REST store).',
      table: {
        category: 'Persistence & QR Code',
        defaultValue: { summary: 'undefined' },
        type: { summary: 'IntercomPersistenceAdapter' },
      },
    },
    defaultCallHistory: {
      control: false,
      description: 'Initial `IntercomCallLogEntry[]` records hydrated before adapter load.',
      table: {
        category: 'Persistence & QR Code',
        defaultValue: { summary: '[]' },
        type: { summary: 'IntercomCallLogEntry[]' },
      },
    },
    qrCode: {
      control: false,
      description:
        'Scannable SVG QR code configuration (`boolean`, target string, or `IntercomQRCodeConfig`). Configure via `qrCode.*` controls below.',
      table: {
        category: 'Persistence & QR Code',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean | IntercomQRTarget | IntercomQRCodeConfig' },
      },
    },
    qrEnabled: {
      name: 'qrCode.enabled',
      control: 'boolean',
      description: 'Virtual toggle enabling header & per-resident QR triggers.',
      table: {
        category: 'Persistence & QR Code',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    qrTarget: {
      name: 'qrCode.target',
      control: 'select',
      options: ['vcard', 'phone', 'email', 'instagram', 'facebook', 'linkedin'],
      description: 'Default channel encoded into the scannable QR overlay.',
      table: {
        category: 'Persistence & QR Code',
        defaultValue: { summary: "'vcard'" },
        type: { summary: "'vcard' | 'phone' | 'email' | 'instagram' | 'facebook' | 'linkedin' | 'custom'" },
      },
    },
    qrAllowTargetSwitch: {
      name: 'qrCode.allowTargetSwitch',
      control: 'boolean',
      description: 'Allows switching QR targets (`Contact`, `Phone`, `Email`, `Social`) inside the QR modal.',
      table: {
        category: 'Persistence & QR Code',
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    qrSize: {
      name: 'qrCode.size',
      control: { type: 'range', min: 104, max: 220, step: 8 },
      description: 'Pixel width/height of the rendered SVG QR code.',
      table: {
        category: 'Persistence & QR Code',
        defaultValue: { summary: '152' },
        type: { summary: 'number' },
      },
    },
    qrCaption: {
      name: 'qrCode.caption',
      control: 'text',
      description: 'Optional custom caption beneath the QR frame.',
      table: {
        category: 'Persistence & QR Code',
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },

    // 5. TACTILE HOVER, DIMENSIONS & GEOMETRY
    tactile: {
      control: 'boolean',
      description: 'Enables physical hover elevation and variant-aware shadow expansion.',
      table: {
        category: 'Tactile & Geometry',
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    hoverEffect: {
      control: 'inline-radio',
      options: ['subtle', 'medium', 'pronounced'],
      description: 'Severity of the kinetic hover lift when `tactile` is `true`.',
      table: {
        category: 'Tactile & Geometry',
        defaultValue: { summary: "'medium'" },
        type: { summary: "'subtle' | 'medium' | 'pronounced'" },
      },
    },
    width: {
      control: 'text',
      description: "Explicit CSS width override (e.g., `'680px'`, `'100%'`, `400`). Leave empty for layout defaults.",
      table: {
        category: 'Tactile & Geometry',
        defaultValue: { summary: "'100%'" },
        type: { summary: 'string | number' },
      },
    },
    height: {
      control: 'text',
      description: "Explicit CSS height or min-height override (e.g., `'540px'`, `'auto'`).",
      table: {
        category: 'Tactile & Geometry',
        defaultValue: { summary: "'auto'" },
        type: { summary: 'string | number' },
      },
    },
    borderRadius: {
      control: 'text',
      description: "Outer frame CSS `border-radius` override (e.g., `'24px'`, `16`, `'0px'`).",
      table: {
        category: 'Tactile & Geometry',
        defaultValue: { summary: "'24px'" },
        type: { summary: 'string | number' },
      },
    },

    // 6. DESIGN VARIANTS, TRUEGLASS, THEME & 3D LIGHTING
    design: {
      control: 'select',
      options: ['material', 'outline', 'neumorphic', 'skeuomorphic'],
      description: 'Enterprise architectural design variant governing surfaces, keypad keys, and scrollbars.',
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
      description: 'Enables frosted glassmorphism (`backdrop-filter: blur(24px) saturate(1.7)`) + subtle noise texture.',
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
      description: 'Custom CSS `font-family` string applied across all `Intercom` typography.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: '"Rubik", "Inter", -apple-system, BlinkMacSystemFont, sans-serif' },
        type: { summary: 'string' },
      },
    },
    darkMode: {
      control: 'boolean',
      description: 'Forces dark mode rendering (`true` by default for hardware lobby panels).',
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
        defaultValue: { summary: "{ light: '#0d9488', dark: '#10b981' }" },
        type: { summary: '{ light: string; dark: string }' },
      },
    },
    brandLightColor: {
      name: 'darkModeColors.light',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.light`.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#0d9488'" },
        type: { summary: 'string' },
      },
    },
    brandDarkColor: {
      name: 'darkModeColors.dark',
      control: 'color',
      description: 'Virtual color picker mapped to `darkModeColors.dark`.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#10b981'" },
        type: { summary: 'string' },
      },
    },
    accentColor: {
      control: 'color',
      description: 'Primary accent color override (Call button, active keypad highlights, matched T9 digits) in light mode.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#10b981'" },
        type: { summary: 'string' },
      },
    },
    darkAccentColor: {
      control: 'color',
      description: 'Primary accent color override specifically for dark mode contexts.',
      table: {
        category: 'Design & Theming',
        defaultValue: { summary: "'#10b981'" },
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
        defaultValue: { summary: "'#1e293b'" },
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

    // 7. TELEPHONY, ACCESS & NOTIFICATION CALLBACKS
    onDialChange: {
      control: false,
      description: 'Fired whenever the dial-screen string changes.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(nextValue: string) => void' },
      },
    },
    onDtmfTone: {
      control: false,
      description: 'Fired when a DTMF digit is pressed, receiving `(key, [lowHz, highHz])`.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(key: IntercomDtmfKey, frequencies: [number, number]) => void' },
      },
    },
    onCallStart: {
      control: false,
      description: 'Invoked when placing a call to a number or directory contact.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(targetNumber: string, matchedContact?: IntercomContact) => Promise<void> | void' },
      },
    },
    onCallEnd: {
      control: false,
      description: 'Fired when an active or ringing call is terminated.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(durationSeconds: number, targetNumber: string) => void' },
      },
    },
    onDoorUnlock: {
      control: false,
      description: 'Fired when Unlock Door (`🔑`) is triggered. Return `false` to veto door release.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(contact?: IntercomContact, dialInput?: string) => Promise<boolean | void> | boolean | void' },
      },
    },
    onSendAudioPage: {
      control: false,
      description: 'Fired when a Push-to-Talk recording or uploaded audio file page is dispatched.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(payload: IntercomAudioPagePayload) => Promise<void> | void' },
      },
    },
    onNotificationRead: {
      control: false,
      description: 'Fired when an alert or voicemail item is marked read.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(notificationId: string, updatedList: IntercomNotification[]) => void' },
      },
    },
    onSyncState: {
      control: false,
      description: 'Fired whenever persisted state syncs to `persistKey` or `persistenceAdapter`.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(state: IntercomPersistedState) => void' },
      },
    },
    onError: {
      control: false,
      description: 'Fired when a provider webhook, microphone stream, or adapter encounters an error.',
      table: {
        category: 'Callbacks',
        defaultValue: { summary: 'undefined' },
        type: { summary: '(message: string) => void' },
      },
    },

    // 8. UNIVERSAL ATTRIBUTES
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
      description: 'Composite subcomponents (`Header`, `Contacts`, `Notifications`, `DialPad`, `ActiveCall`, `QRCode`) when using `<Intercom.Root>`.',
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
    mode: 'intercom',
    layout: 'console',
    design: 'skeuomorphic',
    variant: 'skeuomorphic',
    trueGlass: true,
    darkMode: true,
    tactile: true,
    hoverEffect: 'subtle',
    stationTitle: 'The Mito Residences',
    stationSubtitle: 'Main Lobby • ButterflyMX Panel',
    enableCustomLogo: true,
    defaultDialValue: '',
    maxDialLength: 18,
    enableDtmfTones: true,
    dtmfVolume: 0.18,
    enableKeyboardInput: true,
    callStatusPreset: 'auto (uncontrolled)',
    liveVideoUrl: 'Lobby Vestibule HUD Feed (SVG Stream)' as unknown as string,
    customLiveVideoUrl: '',
    enableCustomVideoSlot: false,
    enableContactsPreset: true,
    enableNotificationsPreset: true,
    providerTypePreset: 'butterflymx',
    enableAudioPager: true,
    enableDoorUnlock: true,
    persistKey: '',
    qrEnabled: true,
    qrTarget: 'vcard',
    qrAllowTargetSwitch: true,
    qrSize: 152,
    qrCaption: '',
    width: '',
    height: '',
    borderRadius: '24px',
    dropShadow: '',
    fontFamily: '"Rubik", "Inter", system-ui, -apple-system, sans-serif',
    brandLightColor: '#0d9488',
    brandDarkColor: '#10b981',
    accentColor: '',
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
type Story = StoryObj<IntercomStoryProps>;

// ---------------------------------------------------------------------------
// 1. INTERACTIVE PLAYGROUND (ALL 58 PROPS + DTMF HZ READOUT + IntercomHandle)
// ---------------------------------------------------------------------------
export const Playground: Story = {
  render: ({
    enableCustomLogo = true,
    callStatusPreset = 'auto (uncontrolled)',
    customLiveVideoUrl,
    enableCustomVideoSlot = false,
    enableContactsPreset = true,
    enableNotificationsPreset = true,
    providerTypePreset = 'butterflymx',
    qrEnabled = true,
    qrTarget = 'vcard',
    qrAllowTargetSwitch = true,
    qrSize = 152,
    qrCaption,
    brandLightColor,
    brandDarkColor,
    width,
    height,
    dropShadow,
    persistKey,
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
    const intercomRef = useRef<IntercomHandle>(null);
    const chimeUri = useMemo(() => createTwoToneChimeWavDataUri(), []);
    const sampleNotifs = useMemo(() => buildSampleNotifications(chimeUri), [chimeUri]);

    const [telemetry, setTelemetry] = useState(
      'Dial digits (try typing "227" for T9 match "Carolyn"), click a resident to start a video intercom call, or open "Alerts" to play PA voicemails!'
    );

    const isDark = Boolean(args.darkMode);
    const resolvedVideo =
      customLiveVideoUrl && customLiveVideoUrl.trim().length > 0
        ? customLiveVideoUrl.trim()
        : args.liveVideoUrl || undefined;

    return (
      <div
        style={{
          padding: '32px 24px',
          borderRadius: '24px',
          background: args.trueGlass
            ? isDark
              ? 'radial-gradient(circle at 18% 22%, rgba(16, 185, 129, 0.34) 0%, transparent 46%), radial-gradient(circle at 82% 78%, rgba(56, 189, 248, 0.28) 0%, transparent 48%), #070a12'
              : 'linear-gradient(135deg, #ccfbf1 0%, #f1f5f9 52%, #e0f2fe 100%)'
            : isDark
              ? darkBackgroundColor || '#090d16'
              : backgroundColor || '#e6ecf5',
        }}
      >
        <IntercomTelemetryBar
          darkMode={isDark}
          status={telemetry}
          actions={
            <>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#0d9488"
                darkBackgroundColor="#10b981"
                textColor="#ffffff"
                darkTextColor="#052e16"
                onClick={() => void intercomRef.current?.startCall(VANGUARD_DIRECTORY_CONTACTS[0])}
              >
                Ref: Call PH 4B
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#1e293b"
                darkBackgroundColor="#38bdf8"
                textColor="#ffffff"
                darkTextColor="#090d16"
                onClick={() => void intercomRef.current?.unlockDoor()}
              >
                Ref: Unlock Door
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#334155"
                darkBackgroundColor="#475569"
                textColor="#ffffff"
                darkTextColor="#f8fafc"
                onClick={() => intercomRef.current?.toggleQRCode(true)}
              >
                Ref: Station QR
              </Button>
              <Button
                variant="material"
                darkMode={isDark}
                backgroundColor="#0f172a"
                darkBackgroundColor="#1e293b"
                textColor="#ffffff"
                darkTextColor="#f8fafc"
                onClick={() => {
                  const snap = intercomRef.current?.getPersistedState();
                  setTelemetry(
                    `getPersistedState() → logs=${snap?.callHistory?.length ?? 0} • lastDialed="${snap?.lastDialed || 'none'}"`
                  );
                }}
              >
                Inspect State
              </Button>
            </>
          }
        />

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Intercom
            ref={intercomRef}
            {...args}
            id={id || undefined}
            className={className || undefined}
            logo={
              enableCustomLogo ? (
                <BlobLogo width="33" height="33" color="#10b981" />
              ) : undefined
            }
            callStatus={CALL_STATUS_MAPPING[callStatusPreset]}
            liveVideoUrl={resolvedVideo}
            videoSlot={
              enableCustomVideoSlot ? (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'radial-gradient(circle, #064e3b 0%, #05070c 100%)',
                    color: '#ecfdf5',
                    fontFamily: 'ui-monospace, monospace',
                    fontSize: '0.75rem',
                  }}
                >
                  <strong>LIVEKIT WEBRTC STREAM • 60FPS</strong>
                  <span style={{ opacity: 0.72 }}>Custom `videoSlot` Track Active</span>
                </div>
              ) : undefined
            }
            contactsBook={enableContactsPreset ? VANGUARD_DIRECTORY_CONTACTS : undefined}
            notifications={enableNotificationsPreset ? sampleNotifs : undefined}
            defaultCallHistory={INITIAL_CALL_LOGS}
            persistKey={persistKey || undefined}
            providerConfig={{
              type: providerTypePreset,
              sdkClient: {
                connect: async (target, meta) => {
                  setTelemetry(
                    `[${providerTypePreset.toUpperCase()} SDK] connect("${target}", unit="${meta?.Unit || 'N/A'}")`
                  );
                },
                disconnectAll: async () => {
                  setTelemetry(`[${providerTypePreset.toUpperCase()} SDK] disconnectAll()`);
                },
                sendDigits: (d) => {
                  setTelemetry(`[${providerTypePreset.toUpperCase()} SDK] sendDigits("${d}")`);
                },
              },
            }}
            qrCode={{
              enabled: qrEnabled,
              target: qrTarget,
              allowTargetSwitch: qrAllowTargetSwitch,
              size: qrSize,
              caption: qrCaption || undefined,
              stationProfile: {
                name: 'Mito Concierge Desk',
                phone: '+1 604-555-0100',
                email: 'concierge@mitoliving.ca',
                instagram: '@mitoliving',
                linkedin: 'https://linkedin.com/company/mitoliving',
              },
            }}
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
                ? { light: brandLightColor || '#0d9488', dark: brandDarkColor || '#10b981' }
                : undefined
            }
            onDtmfTone={(key, [low, high]) =>
              setTelemetry(`ITU-T Q.23 DTMF "${key}" → [${low}Hz + ${high}Hz]`)
            }
            onCallStart={(num, contact) =>
              setTelemetry(`onCallStart("${num}") → ${contact?.name || 'External Line'}`)
            }
            onCallEnd={(sec, num) => setTelemetry(`onCallEnd("${num}") • Duration: ${sec}s`)}
            onDoorUnlock={(contact) => {
              setTelemetry(
                `onDoorUnlock() → Released relay for ${contact?.panelId || 'main-entrance'}`
              );
              return true;
            }}
            onSendAudioPage={(payload) =>
              setTelemetry(
                `onSendAudioPage() → "${payload.filename}" (${payload.audioBlob.size} bytes) to ${payload.target}`
              )
            }
            onNotificationRead={(notifId) =>
              setTelemetry(`onNotificationRead("${notifId}") acknowledged`)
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
          'Full interactive console exposing all 58 `Intercom` props with live ITU-T Q.23 DTMF frequency telemetry, T9 directory search, camera feed switching, playable PA voicemail clips, and imperative `IntercomHandle` controls.',
      },
      source: {
        code: `import React, { useRef } from 'react';
import { Intercom, type IntercomHandle } from '@emeraldemperaur/mito-ui';

export const LobbyIntercomConsole = () => {
  const intercomRef = useRef<IntercomHandle>(null);

  return (
    <Intercom
      ref={intercomRef}
      mode="intercom"
      layout="console"
      design="skeuomorphic"
      trueGlass
      darkMode
      tactile
      hoverEffect="subtle"
      stationTitle="The Mito Residences"
      stationSubtitle="Main Lobby • ButterflyMX Panel"
      persistKey="mito_lobby_intercom"
      providerConfig={{
        type: 'butterflymx',
        endpoint: '/api/intercom/call',
        doorUnlockEndpoint: '/api/intercom/door-release',
      }}
      qrCode={{
        enabled: true,
        target: 'vcard',
        stationProfile: {
          name: 'Mito Concierge Desk',
          phone: '+1 604-555-0100',
          email: 'concierge@mitoliving.ca',
          instagram: '@mitoliving',
        },
      }}
      contactsBook={[
        {
          id: 'res-1',
          name: 'Carolyn Statingham',
          unit: 'PH 4B',
          role: 'Resident',
          phone: '+1 604-555-0144',
          presence: 'online',
          canUnlockDoor: true,
          videoFeedUrl: '/feeds/lobby-cam-01.mp4',
        },
      ]}
    />
  );
};`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 2. VARIANT: SKEUOMORPHIC + TRUEGLASS BUTTERFLYMX SMART LOBBY CONSOLE
// ---------------------------------------------------------------------------
export const SkeuomorphicButterflyMXLobbyConsole: Story = {
  name: 'Skeuomorphic TrueGlass + ButterflyMX Lobby Console',
  render: () => {
    const chimeUri = useMemo(() => createTwoToneChimeWavDataUri(), []);
    const notifications = useMemo(() => buildSampleNotifications(chimeUri), [chimeUri]);
    const [status, setStatus] = useState(
      'Click "Carolyn Statingham (PH 4B)" for live vestibule video + Door Release (`🔑`), or open "Alerts" to play Night Security audio!'
    );

    return (
      <div
        style={{
          padding: '32px 24px',
          borderRadius: '24px',
          background:
            'radial-gradient(circle at 20% 25%, rgba(16, 185, 129, 0.32) 0%, transparent 48%), linear-gradient(135deg, #070a12 0%, #0f172a 100%)',
        }}
      >
        <IntercomTelemetryBar darkMode status={status} />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Intercom
            mode="intercom"
            layout="console"
            design="skeuomorphic"
            trueGlass
            darkMode
            tactile
            hoverEffect="subtle"
            stationTitle="The Mito Residences"
            stationSubtitle="Main Lobby • ButterflyMX Panel"
            providerConfig={{
              type: 'butterflymx',
              sdkClient: {
                connect: async (target, params) => {
                  setStatus(
                    `ButterflyMX session established → panel="${params?.PanelId || 'lobby'}" • unit="${params?.Unit || target}"`
                  );
                },
              },
            }}
            qrCode={{
              enabled: true,
              target: 'vcard',
              allowTargetSwitch: true,
              stationProfile: {
                name: 'Mito Concierge Desk',
                phone: '+1 604-555-0100',
                email: 'concierge@mitoliving.ca',
                instagram: '@mitoliving',
              },
            }}
            contactsBook={VANGUARD_DIRECTORY_CONTACTS}
            notifications={notifications}
            onDoorUnlock={(contact) => {
              setStatus(
                `ButterflyMX Magnetic Strike Unlocked for ${contact?.unit || 'Main Vestibule'}!`
              );
              return true;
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
          'Smart-apartment & hospitality lobby console pairing `design="skeuomorphic"`, `trueGlass`, `layout="console"`, **ButterflyMX** access control, live camera preview inside `ActiveCall`, unread package/voicemail alerts, and per-resident QR contact cards.',
      },
      source: {
        code: `import React from 'react';
import { Intercom } from '@emeraldemperaur/mito-ui';

export const SmartBuildingLobbyConsole = () => (
  <Intercom
    mode="intercom"
    layout="console"
    design="skeuomorphic"
    trueGlass
    darkMode
    tactile
    hoverEffect="subtle"
    stationTitle="The Mito Residences"
    stationSubtitle="Main Lobby • ButterflyMX Panel"
    persistKey="vanguard_lobby_intercom"
    providerConfig={{
      type: 'butterflymx',
      endpoint: '/api/intercom/call',
      doorUnlockEndpoint: '/api/intercom/door-release',
    }}
    qrCode={{
      enabled: true,
      target: 'vcard',
      stationProfile: {
        name: 'Mito Concierge Desk',
        phone: '+1 604-555-0100',
        email: 'concierge@mitoliving.ca',
        instagram: '@mitoliving',
      },
    }}
    contactsBook={[
      {
        id: 'res-1',
        name: 'Carolyn Statingham',
        unit: 'PH 4B',
        role: 'Resident',
        phone: '+1 604-555-0144',
        presence: 'online',
        canUnlockDoor: true,
        videoFeedUrl: '/feeds/lobby-cam-01.mp4',
      },
      {
        id: 'desk-1',
        name: 'Concierge & Valet',
        unit: 'Lobby',
        phone: '100',
        presence: 'online',
        canUnlockDoor: true,
      },
    ]}
    notifications={[
      {
        id: 'msg-1',
        type: 'package',
        senderName: 'Parcel Locker #4',
        message: 'Cold-storage delivery arrived for PH 4B.',
        createdAt: '2026-12-06T17:40:00.000Z',
      },
    ]}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 3. VARIANT: NEUMORPHIC STANDALONE DTMF DIALPAD (`mode="dialpad"`)
// ---------------------------------------------------------------------------
export const NeumorphicStandaloneDialpad: Story = {
  name: 'Neumorphic + Standalone DTMF Dialpad',
  render: () => {
    const [isDark, setIsDark] = useState(false);
    const [status, setStatus] = useState(
      'Click keys or focus the dialpad and type `0–9`, `*`, `#` on your keyboard to synthesize ITU-T Q.23 dual-sine tones!'
    );

    return (
      <div
        style={{
          padding: '36px 24px',
          borderRadius: '24px',
          backgroundColor: isDark ? '#171b24' : '#e6ecf5',
          transition: 'background-color 0.3s ease',
        }}
      >
        <IntercomTelemetryBar
          darkMode={isDark}
          status={status}
          actions={
            <Button
              variant="material"
              darkMode={isDark}
              backgroundColor="#0d9488"
              darkBackgroundColor="#10b981"
              textColor="#ffffff"
              darkTextColor="#052e16"
              onClick={() => setIsDark((d) => !d)}
            >
              {isDark ? 'Switch to Porcelain Light' : 'Switch to Obsidian Dark'}
            </Button>
          }
        />

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Intercom
            mode="dialpad"
            design="neumorphic"
            darkMode={isDark}
            backgroundColor="#e6ecf5"
            darkBackgroundColor="#171b24"
            accentColor="#0d9488"
            darkAccentColor="#10b981"
            stationTitle="Direct Extension"
            stationSubtitle="PBX Trunk • ITU-T Q.23"
            enableDtmfTones
            enableDoorUnlock={false}
            onDtmfTone={(key, [lowHz, highHz]) =>
              setStatus(`DTMF Key "${key}" synthesized → ${lowHz} Hz + ${highHz} Hz`)
            }
            onCallStart={(num) => setStatus(`Dialing internal extension: ${num}`)}
            onCallEnd={(sec, num) => setStatus(`Extension ${num} disconnected (${sec}s)`)}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Streamlined `mode="dialpad"` + `design="neumorphic"` keypad featuring recessed digital readout shadows, sculpted extruded keys that invert on press, physical keyboard dialing, and hold-Backspace-to-clear.',
      },
      source: {
        code: `import React from 'react';
import { Intercom } from '@emeraldemperaur/mito-ui';

export const StandaloneExtensionDialpad = () => (
  <Intercom
    mode="dialpad"
    design="neumorphic"
    darkMode={false}
    stationTitle="Direct Extension"
    stationSubtitle="PBX Trunk • ITU-T Q.23"
    accentColor="#0d9488"
    enableDtmfTones
    enableDoorUnlock={false}
    onCallStart={(num) => console.log('Dialing extension:', num)}
  />
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 4. VARIANT: MATERIAL HANDSET + SQLITE PERSISTENCE & HTTP AUDIO PAGER
// ---------------------------------------------------------------------------
export const MaterialHandsetSQLiteAudioPager: Story = {
  name: 'Material Handset + SQLite Adapter & Audio Pager',
  render: () => {
    const [sqlState, setSqlState] = useState<InMemorySQLiteSnapshot>({ kv: {}, logs: [] });
    const [status, setStatus] = useState(
      'Place and end a call, mark an alert read, or upload an `↑ Audio File` page to watch `createSQLiteBridgeIntercomAdapter` write live SQLite rows!'
    );

    const sqliteAdapter = useMemo(() => {
      const { driver } = createInMemorySQLiteDriver((next) => setSqlState(next));
      return createSQLiteBridgeIntercomAdapter(driver, 'store_pa_01');
    }, []);

    return (
      <div style={{ padding: '28px 24px', backgroundColor: '#090d16', borderRadius: '24px' }}>
        <IntercomTelemetryBar darkMode status={status} />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
            gap: '24px',
            alignItems: 'start',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Intercom
              layout="handset"
              design="material"
              darkMode
              accentColor="#2563eb"
              darkAccentColor="#3b82f6"
              persistenceAdapter={sqliteAdapter}
              providerConfig={{
                type: 'http-pager',
                pagerRecipientEmail: 'store-floor@retail.local',
              }}
              stationTitle="Smart Store PA & VoIP"
              stationSubtitle="Zone Pager • SQLite Audit"
              enableAudioPager
              contactsBook={[
                {
                  id: 'z-1',
                  name: 'Sales Floor Zone A',
                  unit: 'ZONE-A',
                  phone: '201',
                  presence: 'online',
                },
                {
                  id: 'z-2',
                  name: 'Receiving & Cold Bay',
                  unit: 'BAY-02',
                  phone: '204',
                  presence: 'online',
                  videoFeedUrl: LOADING_BAY_MP4,
                },
              ]}
              notifications={[
                {
                  id: 'pa-1',
                  type: 'message',
                  senderName: 'Receiving Bay 02',
                  senderPhone: '204',
                  message: 'Pallet manifest #409 verified and staged.',
                  createdAt: '2026-12-06T17:10:00.000Z',
                },
              ]}
              onSendAudioPage={(payload) =>
                setStatus(
                  `Broadcasted "${payload.filename}" (${payload.audioBlob.size} B) to zone "${payload.target}"`
                )
              }
              onCallEnd={(sec, target) =>
                setStatus(`SQLite appendCallLog() committed ${sec}s outbound call to "${target}"`)
              }
            />
          </div>

          {/* Live SQLite Tables Inspector */}
          <div
            style={{
              padding: '18px',
              borderRadius: '18px',
              backgroundColor: '#0d131f',
              border: '1px solid rgba(255,255,255,0.12)',
              color: '#e2e8f0',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: '0.74rem',
            }}
          >
            <div style={{ color: '#38bdf8', fontWeight: 700, marginBottom: '10px' }}>
              SQLite Inspector (`namespace = &quot;store_pa_01&quot;`)
            </div>

            <div style={{ marginBottom: '12px', opacity: 0.85 }}>
              <strong>intercom_call_logs ({sqlState.logs.length} rows):</strong>
              {sqlState.logs.length === 0 ? (
                <div style={{ opacity: 0.6, marginTop: '4px' }}>
                  No rows yet — dial 201 or click a zone, then press &quot;End Call&quot;.
                </div>
              ) : (
                <pre
                  style={{
                    margin: '6px 0 0',
                    padding: '10px',
                    borderRadius: '10px',
                    background: '#050811',
                    overflowX: 'auto',
                  }}
                >
                  {JSON.stringify(sqlState.logs, null, 2)}
                </pre>
              )}
            </div>

            <div>
              <strong>intercom_kv_state:</strong>
              <pre
                style={{
                  margin: '6px 0 0',
                  padding: '10px',
                  borderRadius: '10px',
                  background: '#050811',
                  maxHeight: '220px',
                  overflow: 'auto',
                }}
              >
                {sqlState.kv.store_pa_01
                  ? JSON.stringify(JSON.parse(sqlState.kv.store_pa_01.payload_json), null, 2)
                  : '// Awaiting first state mutation (call end or notification read)'}
              </pre>
            </div>
          </div>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates `design="material"` + `layout="handset"` wired to `createSQLiteBridgeIntercomAdapter()` (compatible with `better-sqlite3`, `@libsql/client` / Turso, Cloudflare D1, `sql.js`, and Expo/Capacitor SQLite) alongside the Push-to-Talk & Audio-File Pager bar.',
      },
      source: {
        code: `import React from 'react';
import {
  Intercom,
  createSQLiteBridgeIntercomAdapter,
  type SQLiteQueryDriver,
} from '@emeraldemperaur/mito-ui';

export const SmartStorePagerHandset = ({ sqliteDriver }: { sqliteDriver: SQLiteQueryDriver }) => {
  const sqliteAdapter = createSQLiteBridgeIntercomAdapter(sqliteDriver, 'store_pa_01');

  return (
    <Intercom
      layout="handset"
      design="material"
      darkMode
      persistenceAdapter={sqliteAdapter}
      providerConfig={{
        type: 'http-pager',
        endpoint: '/api/pa-system/broadcast',
        pagerRecipientEmail: 'store-floor@retail.local',
      }}
      stationTitle="Smart Store PA & VoIP"
      stationSubtitle="Zone Pager • SQLite Audit"
      enableAudioPager
    />
  );
};`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 5. VARIANT: OUTLINE + COMPOUND KIOSK (<Intercom.Root> + TWILIO / SIP + LIVEKIT)
// ---------------------------------------------------------------------------
export const OutlineCompoundTwilioLiveKitKiosk: Story = {
  name: 'Outline + Compound Kiosk (Twilio SIP & LiveKit Slot)',
  render: () => {
    const [status, setStatus] = useState(
      'Composed via `<Intercom.Root design="outline" layout="kiosk">` with a `sip-webrtc` SDK client, custom `useIntercomContext()` ribbon, and LiveKit `videoSlot`!'
    );

    return (
      <div style={{ padding: '28px 24px', backgroundColor: '#090d16', borderRadius: '24px' }}>
        <IntercomTelemetryBar darkMode status={status} />

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Intercom.Root
            mode="intercom"
            layout="kiosk"
            design="outline"
            darkMode
            darkAccentColor="#38bdf8"
            tactile
            hoverEffect="subtle"
            stationTitle="Enterprise NOC Dispatch"
            stationSubtitle="Twilio Elastic SIP + LiveKit Room"
            contactsBook={VANGUARD_DIRECTORY_CONTACTS}
            qrCode="vcard"
            providerConfig={{
              type: 'sip-webrtc',
              sdkClient: {
                connect: async (uri) => setStatus(`SIP.UserAgent INVITE → ${uri}`),
                disconnectAll: async () => setStatus('SIP.UserAgent BYE → Session closed'),
                sendDigits: (d) => setStatus(`RFC 2833 RTP DTMF → "${d}"`),
              },
            }}
            videoSlot={
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  position: 'relative',
                  background: '#05070e',
                }}
              >
                <img
                  src={VALET_GATE_CAM}
                  alt="LiveKit remote participant track"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <span
                  style={{
                    position: 'absolute',
                    bottom: 8,
                    left: 10,
                    padding: '2px 8px',
                    borderRadius: '6px',
                    background: 'rgba(9, 13, 22, 0.78)',
                    border: '1px solid #38bdf8',
                    color: '#e0f2fe',
                    fontSize: '0.64rem',
                    fontFamily: 'ui-monospace, monospace',
                  }}
                >
                  LiveKit SFU • 28ms WebRTC
                </span>
              </div>
            }
          >
            <Intercom.Header />
            <SipTrunkStatusRibbon trunkLabel="TWILIO SIP TRUNK (WSS://PBX.VANGUARD.LOCAL)" />
            <div className="mito-ic-body">
              <div className="mito-ic-left-pane">
                <Intercom.Contacts />
              </div>
              <Intercom.DialPad />
            </div>
            <Intercom.ActiveCall />
            <Intercom.QRCode />
          </Intercom.Root>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates full compound composition (`<Intercom.Root>`, `<Intercom.Header />`, `<Intercom.Contacts />`, `<Intercom.DialPad />`, `<Intercom.ActiveCall />`, `<Intercom.QRCode />`) using `design="outline"` and `layout="kiosk"`, paired with a `sip-webrtc` / Twilio `sdkClient` bridge and a custom LiveKit `videoSlot`.',
      },
      source: {
        code: `import React from 'react';
import { Intercom, useIntercomContext } from '@emeraldemperaur/mito-ui';

const TrunkStatusRibbon = () => {
  const { callStatus, dialInput } = useIntercomContext();
  return (
    <div style={{ padding: '6px 16px', fontSize: '0.72rem' }}>
      SIP Trunk: {callStatus.toUpperCase()} • Buffer: {dialInput || 'Idle'}
    </div>
  );
};

export const CompoundSipKiosk = ({ sipClient, livekitTrack }: { sipClient: any; livekitTrack: React.ReactNode }) => (
  <Intercom.Root
    mode="intercom"
    layout="kiosk"
    design="outline"
    darkMode
    darkAccentColor="#38bdf8"
    stationTitle="Enterprise NOC Dispatch"
    providerConfig={{ type: 'sip-webrtc', sdkClient: sipClient }}
    videoSlot={livekitTrack}
    qrCode="vcard"
  >
    <Intercom.Header />
    <TrunkStatusRibbon />
    <div className="mito-ic-body">
      <div className="mito-ic-left-pane">
        <Intercom.Contacts />
      </div>
      <Intercom.DialPad />
    </div>
    <Intercom.ActiveCall />
    <Intercom.QRCode />
  </Intercom.Root>
);`,
      },
    },
  },
};

// ---------------------------------------------------------------------------
// 6. PLATFORMS: COMPACT WORKSPACE SOFTPHONE & EMAIL AUDIO PAGER
// ---------------------------------------------------------------------------
export const CompactSoftphoneAndEmailPager: Story = {
  name: 'Platforms: Twilio Softphone & Email Pager (Compact)',
  render: () => {
    const [status, setStatus] = useState(
      'Side-by-side `layout="compact"` widgets showcasing a Twilio Voice Desk Softphone and an Hospitality `email-pager` station.'
    );

    return (
      <div style={{ padding: '28px 24px', backgroundColor: '#f8fafc', borderRadius: '24px' }}>
        <IntercomTelemetryBar darkMode={false} status={status} />

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '28px',
          }}
        >
          {/* 1. Light Mode Twilio Desk Softphone */}
          <Intercom
            mode="intercom"
            layout="compact"
            design="material"
            darkMode={false}
            accentColor="#e11d48"
            stationTitle="Twilio Agent Softphone"
            stationSubtitle="Queue: VIP Concierge"
            enableDoorUnlock={false}
            enableAudioPager={false}
            contactsBook={VANGUARD_DIRECTORY_CONTACTS.slice(0, 2)}
            providerConfig={{
              type: 'twilio',
              sdkClient: {
                connect: async (to) => setStatus(`Twilio.Device.connect({ To: "${to}" })`),
                disconnectAll: async () => setStatus('Twilio.Device.disconnectAll()'),
              },
            }}
          />

          {/* 2. Dark Mode Email Audio Pager Relay */}
          <Intercom
            mode="intercom"
            layout="compact"
            design="skeuomorphic"
            darkMode
            darkBackgroundColor="#171b24"
            darkAccentColor="#f59e0b"
            stationTitle="Hospitality Night Pager"
            stationSubtitle="Email Audio Relay"
            enableDoorUnlock
            enableAudioPager
            contactsBook={[
              {
                id: 'hk-1',
                name: 'Housekeeping Lead',
                unit: 'FL-04',
                phone: '410',
                email: 'housekeeping@hotel.example',
                presence: 'online',
              },
              {
                id: 'eng-1',
                name: 'Facilities On-Call',
                unit: 'MECH',
                phone: '502',
                email: 'engineering@hotel.example',
                presence: 'away',
              },
            ]}
            providerConfig={{
              type: 'custom',
              pagerRecipientEmail: 'ops-dispatch@hotel.example',
              pagerSubject: 'Urgent Floor Audio Dispatch',
            }}
            onSendAudioPage={(p) =>
              setStatus(`Dispatched Base64 Email Audio Page "${p.filename}" → ${p.target}`)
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
          'Showcases `layout="compact"` for embedded CRM softphones (**Twilio Voice JS SDK**) and hospitality operations desks (**Email / Webhook Audio Pager**).',
      },
      source: {
        code: `import React from 'react';
import { Intercom } from '@emeraldemperaur/mito-ui';

export const TwilioWorkspaceSoftphone = ({ twilioDevice }: { twilioDevice: any }) => (
  <Intercom
    mode="intercom"
    layout="compact"
    design="material"
    darkMode={false}
    accentColor="#e11d48"
    stationTitle="Twilio Agent Softphone"
    stationSubtitle="Queue: VIP Concierge"
    enableDoorUnlock={false}
    enableAudioPager={false}
    providerConfig={{
      type: 'twilio',
      sdkClient: {
        connect: (target, params) => twilioDevice.connect({ params: { To: target, ...params } }),
        disconnectAll: () => twilioDevice.disconnectAll(),
      },
    }}
  />
);`,
      },
    },
  },
};