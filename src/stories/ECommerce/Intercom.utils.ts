import type {
  IntercomAudioPagePayload,
  IntercomCallLogEntry,
  IntercomContact,
  IntercomDtmfKey,
  IntercomNotification,
  IntercomPersistedState,
  IntercomPersistenceAdapter,
  IntercomProviderConfig,
} from "./Intercom.types";

/* -------------------------------------------------------------------------- */
/* 1. ITU-T Q.23 WEB AUDIO API DTMF SYNTHESIZER & T9 DIRECTORY MATCHER        */
/* -------------------------------------------------------------------------- */

/**
 * @constant DTMF_FREQUENCIES
 * @description Standard ITU-T Q.23 dual-tone multi-frequency matrix (`[lowGroupHz, highGroupHz]`).
 */
export const DTMF_FREQUENCIES: Record<IntercomDtmfKey, [number, number]> = {
  "1": [697, 1209],
  "2": [697, 1336],
  "3": [697, 1477],
  A: [697, 1633],
  "4": [770, 1209],
  "5": [770, 1336],
  "6": [770, 1477],
  B: [770, 1633],
  "7": [852, 1209],
  "8": [852, 1336],
  "9": [852, 1477],
  C: [852, 1633],
  "*": [941, 1209],
  "0": [941, 1336],
  "#": [941, 1477],
  D: [941, 1633],
};

export const DIALPAD_KEYS: Array<{ key: IntercomDtmfKey; sub: string }> = [
  { key: "1", sub: "" },
  { key: "2", sub: "ABC" },
  { key: "3", sub: "DEF" },
  { key: "4", sub: "GHI" },
  { key: "5", sub: "JKL" },
  { key: "6", sub: "MNO" },
  { key: "7", sub: "PQRS" },
  { key: "8", sub: "TUV" },
  { key: "9", sub: "WXYZ" },
  { key: "*", sub: "," },
  { key: "0", sub: "+" },
  { key: "#", sub: "⏎" },
];

let sharedAudioCtx: AudioContext | null = null;

/**
 * @function playDtmfTone
 * @description Synthesizes an authentic dual-sine ITU-T Q.23 DTMF tone via Web Audio API with click-free envelope ramping.
 */
export const playDtmfTone = (
  key: IntercomDtmfKey,
  volume = 0.18,
  durationMs = 135
): [number, number] | null => {
  const pair = DTMF_FREQUENCIES[key];
  if (!pair || typeof window === "undefined") return pair || null;

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return pair;

  try {
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    if (sharedAudioCtx.state === "suspended") {
      void sharedAudioCtx.resume();
    }

    const now = sharedAudioCtx.currentTime;
    const durSec = Math.max(0.05, durationMs / 1000);
    const gainNode = sharedAudioCtx.createGain();
    const clampedGain = Math.min(0.5, Math.max(0.01, volume)) * 0.5;

    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.exponentialRampToValueAtTime(clampedGain, now + 0.012);
    gainNode.gain.setValueAtTime(clampedGain, now + durSec - 0.018);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
    gainNode.connect(sharedAudioCtx.destination);

    const oscLow = sharedAudioCtx.createOscillator();
    const oscHigh = sharedAudioCtx.createOscillator();
    oscLow.type = "sine";
    oscHigh.type = "sine";
    oscLow.frequency.setValueAtTime(pair[0], now);
    oscHigh.frequency.setValueAtTime(pair[1], now);

    oscLow.connect(gainNode);
    oscHigh.connect(gainNode);

    oscLow.start(now);
    oscHigh.start(now);
    oscLow.stop(now + durSec + 0.01);
    oscHigh.stop(now + durSec + 0.01);
  } catch {
    // Gracefully ignore restricted autoplay audio contexts
  }

  return pair;
};

const T9_CHAR_MAP: Record<string, string> = {
  a: "2", b: "2", c: "2",
  d: "3", e: "3", f: "3",
  g: "4", h: "4", i: "4",
  j: "5", k: "5", l: "5",
  m: "6", n: "6", o: "6",
  p: "7", q: "7", r: "7", s: "7",
  t: "8", u: "8", v: "8",
  w: "9", x: "9", y: "9", z: "9",
};

export const nameToT9Digits = (text: string): string =>
  text
    .toLowerCase()
    .split("")
    .map((ch) => T9_CHAR_MAP[ch] || (/\d/.test(ch) ? ch : ""))
    .join("");

/**
 * @function filterContactsByQuery
 * @description Filters `IntercomContact[]` by phone digits, unit number, name, role, OR T9 numeric keypad spelling (e.g., `227` -> `"Carolyn"`).
 */
export const filterContactsByQuery = (
  contacts: IntercomContact[],
  rawQuery: string
): IntercomContact[] => {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return contacts;
  const cleanDigits = q.replace(/[^0-9*#+]/g, "");

  return contacts.filter((c) => {
    const phoneNorm = c.phone.toLowerCase();
    const phoneDigits = c.phone.replace(/[^0-9*#+]/g, "");
    if (phoneNorm.includes(q) || (cleanDigits && phoneDigits.includes(cleanDigits))) return true;
    if (c.name.toLowerCase().includes(q)) return true;
    if (c.unit && c.unit.toLowerCase().includes(q)) return true;
    if (c.role && c.role.toLowerCase().includes(q)) return true;
    if (cleanDigits.length >= 2 && nameToT9Digits(c.name).includes(cleanDigits)) return true;
    return false;
  });
};

/* -------------------------------------------------------------------------- */
/* 2. TURNKEY VOIP, BUTTERFLYMX & HTTP/EMAIL AUDIO PAGER ADAPTERS             */
/* -------------------------------------------------------------------------- */

/**
 * @function dispatchProviderCall
 * @description Executes an outbound call across Twilio Voice SDK/REST, ButterflyMX intercom panels, SIP/WebRTC clients, or custom webhooks.
 */
export const dispatchProviderCall = async (
  config: IntercomProviderConfig | undefined,
  target: string,
  contact?: IntercomContact
): Promise<void> => {
  if (!config || config.type === "custom") return;

  if (config.sdkClient?.connect) {
    const dialTarget =
      config.type === "sip-webrtc" && contact?.sipUri ? contact.sipUri : target;
    await config.sdkClient.connect(dialTarget, {
      To: dialTarget,
      Unit: contact?.unit || "",
      PanelId: contact?.panelId || "",
    });
    return;
  }

  if (config.endpoint && typeof fetch !== "undefined") {
    const res = await fetch(config.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(config.authToken ? { Authorization: `Bearer ${config.authToken}` } : {}),
        ...(config.headers || {}),
      },
      body: JSON.stringify({
        provider: config.type,
        action: "initiate_call",
        to: contact?.sipUri || target,
        contactId: contact?.id,
        unit: contact?.unit,
        panelId: contact?.panelId,
        timestamp: new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      throw new Error(`[${config.type.toUpperCase()}] Call initiation failed (${res.status})`);
    }
  }
};

/**
 * @function dispatchProviderDoorUnlock
 * @description Triggers a ButterflyMX or smart-relay door/gate unlock request.
 */
export const dispatchProviderDoorUnlock = async (
  config: IntercomProviderConfig | undefined,
  contact?: IntercomContact,
  pinOrDialInput?: string
): Promise<boolean> => {
  const url = config?.doorUnlockEndpoint || config?.endpoint;
  if (!url || typeof fetch === "undefined") return true;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(config?.authToken ? { Authorization: `Bearer ${config.authToken}` } : {}),
      ...(config?.headers || {}),
    },
    body: JSON.stringify({
      provider: config?.type || "butterflymx",
      action: "door_release",
      panelId: contact?.panelId || "main-entrance",
      unit: contact?.unit,
      pinCode: pinOrDialInput,
      timestamp: new Date().toISOString(),
    }),
  });
  return res.ok;
};

const blobToBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || "");
      resolve(result.includes(",") ? result.split(",")[1] : result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

/**
 * @function dispatchAudioPage
 * @description Dispatches a Push-to-Talk voice recording or selected audio file via HTTP `FormData` POST (`'http-pager'`)
 * or JSON/Email relay (`'email-pager'`) with automatic clip download + `mailto:` fallback when no backend endpoint is configured.
 */
export const dispatchAudioPage = async (
  config: IntercomProviderConfig | undefined,
  payload: IntercomAudioPagePayload,
  contactEmail?: string
): Promise<void> => {
  const recipient = contactEmail || config?.pagerRecipientEmail || "";
  const subject = config?.pagerSubject || `Intercom Audio Page → ${payload.target}`;

  if (config?.endpoint && typeof fetch !== "undefined") {
    if (config.type === "email-pager") {
      const audioBase64 = await blobToBase64(payload.audioBlob);
      const res = await fetch(config.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(config.authToken ? { Authorization: `Bearer ${config.authToken}` } : {}),
          ...(config.headers || {}),
        },
        body: JSON.stringify({
          to: recipient || payload.target,
          subject,
          note: payload.note || `Audio page dispatched to ${payload.target}`,
          filename: payload.filename,
          mimeType: payload.audioBlob.type || "audio/webm",
          audioBase64,
          timestamp: new Date().toISOString(),
        }),
      });
      if (!res.ok) throw new Error(`Email audio pager webhook failed (${res.status})`);
      return;
    }

    // Standard HTTP multipart FormData audio file pager
    const form = new FormData();
    form.append("target", payload.target);
    form.append("audio", payload.audioBlob, payload.filename);
    if (recipient) form.append("recipientEmail", recipient);
    if (payload.note) form.append("note", payload.note);

    const res = await fetch(config.endpoint, {
      method: "POST",
      headers: {
        ...(config.authToken ? { Authorization: `Bearer ${config.authToken}` } : {}),
        ...(config.headers || {}),
      },
      body: form,
    });
    if (!res.ok) throw new Error(`HTTP audio pager failed (${res.status})`);
    return;
  }

  // Client-only fallback for email-pager without a backend relay:
  // 1) Auto-download the recorded/selected audio clip locally
  // 2) Open a prefilled mailto: draft so the operator can drag-and-drop the clip
  if (
    config?.type === "email-pager" &&
    recipient &&
    typeof window !== "undefined" &&
    typeof document !== "undefined"
  ) {
    try {
      const blobUrl = URL.createObjectURL(payload.audioBlob);
      const downloadLink = document.createElement("a");
      downloadLink.href = blobUrl;
      downloadLink.download = payload.filename;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    } catch {
      // Ignore restricted blob download errors in sandboxed iframes
    }

    const mailUrl = `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(
      `Audio page (${payload.filename}) recorded for ${payload.target} — attach the downloaded audio clip to send.`
    )}`;
    window.open(mailUrl, "_blank", "noopener,noreferrer");
  }
};

/* -------------------------------------------------------------------------- */
/* 3. BROWSER STORAGE, INDEXEDDB & SQLITE DATABASE PERSISTENCE HELPERS        */
/* -------------------------------------------------------------------------- */

/**
 * @constant INTERCOM_SQLITE_SCHEMA_SQL
 * @description Ready-to-execute SQLite DDL schema for persisting Intercom contacts, notifications, and call/access audit logs
 * in Electron (`better-sqlite3`), Capacitor/Expo SQLite, Turso/libSQL, Cloudflare D1, or WASM `sql.js`.
 */
export const INTERCOM_SQLITE_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS intercom_kv_state (
  namespace TEXT PRIMARY KEY,
  payload_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS intercom_call_logs (
  id TEXT PRIMARY KEY,
  namespace TEXT NOT NULL,
  target_number TEXT NOT NULL,
  contact_name TEXT,
  direction TEXT NOT NULL,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
`.trim();

/**
 * @interface SQLiteQueryDriver
 * @description Minimal SQLite driver contract compatible with `better-sqlite3`, `@libsql/client`, `sql.js`, and Expo/Capacitor SQLite wrappers.
 */
export interface SQLiteQueryDriver {
  /** Executes a parameterized SQL statement (`?` placeholders) returning rows when applicable. */
  execute: (
    sql: string,
    params?: unknown[]
  ) => Promise<Array<Record<string, unknown>> | void> | Array<Record<string, unknown>> | void;
}

/**
 * @function createSQLiteBridgeIntercomAdapter
 * @description Creates an `IntercomPersistenceAdapter` backed by any SQLite / libSQL / D1 driver.
 */
export const createSQLiteBridgeIntercomAdapter = (
  driver: SQLiteQueryDriver,
  namespace = "default_intercom"
): IntercomPersistenceAdapter => {
  let initialized = false;
  const ensureTables = async () => {
    if (initialized) return;
    for (const stmt of INTERCOM_SQLITE_SCHEMA_SQL.split(";").map((s) => s.trim()).filter(Boolean)) {
      await driver.execute(`${stmt};`);
    }
    initialized = true;
  };

  return {
    async load() {
      await ensureTables();
      const rows = await driver.execute(
        "SELECT payload_json FROM intercom_kv_state WHERE namespace = ? LIMIT 1;",
        [namespace]
      );
      if (Array.isArray(rows) && rows[0]?.payload_json) {
        return JSON.parse(String(rows[0].payload_json)) as IntercomPersistedState;
      }
      return null;
    },
    async save(state) {
      await ensureTables();
      await driver.execute(
        `INSERT INTO intercom_kv_state (namespace, payload_json, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(namespace) DO UPDATE SET payload_json = excluded.payload_json, updated_at = excluded.updated_at;`,
        [namespace, JSON.stringify(state), new Date().toISOString()]
      );
    },
    async appendCallLog(entry: IntercomCallLogEntry) {
      await ensureTables();
      await driver.execute(
        `INSERT OR REPLACE INTO intercom_call_logs
         (id, namespace, target_number, contact_name, direction, duration_seconds, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [
          entry.id,
          namespace,
          entry.targetNumber,
          entry.contactName || null,
          entry.direction,
          entry.durationSeconds,
          entry.timestamp,
        ]
      );
    },
    async clear() {
      await ensureTables();
      await driver.execute("DELETE FROM intercom_kv_state WHERE namespace = ?;", [namespace]);
      await driver.execute("DELETE FROM intercom_call_logs WHERE namespace = ?;", [namespace]);
    },
  };
};

/**
 * @function createBrowserStorageIntercomAdapter
 * @description Creates an SSR-safe `localStorage` or `sessionStorage` persistence adapter for `Intercom`.
 */
export const createBrowserStorageIntercomAdapter = (
  storageKey = "mito_intercom_state",
  kind: "local" | "session" = "local"
): IntercomPersistenceAdapter => {
  const getStore = (): Storage | null => {
    if (typeof window === "undefined") return null;
    return kind === "session" ? window.sessionStorage : window.localStorage;
  };

  return {
    load() {
      try {
        const raw = getStore()?.getItem(storageKey);
        return raw ? (JSON.parse(raw) as IntercomPersistedState) : null;
      } catch {
        return null;
      }
    },
    save(state) {
      try {
        getStore()?.setItem(storageKey, JSON.stringify(state));
      } catch {
        // Ignore storage quota exceptions
      }
    },
    clear() {
      try {
        getStore()?.removeItem(storageKey);
      } catch {
        // Ignore
      }
    },
  };
};

/**
 * @function createIndexedDBIntercomAdapter
 * @description Creates an asynchronous browser `IndexedDB` persistence adapter suited for large call logs and directories.
 */
export const createIndexedDBIntercomAdapter = (
  dbName = "MitoIntercomDB",
  recordKey = "primary"
): IntercomPersistenceAdapter => {
  const storeName = "intercom_state";
  const openDb = (): Promise<IDBDatabase> =>
    new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
        reject(new Error("IndexedDB unavailable"));
        return;
      }
      const req = indexedDB.open(dbName, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(storeName)) {
          req.result.createObjectStore(storeName);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });

  return {
    async load() {
      try {
        const db = await openDb();
        return await new Promise<IntercomPersistedState | null>((resolve) => {
          const tx = db.transaction(storeName, "readonly");
          const getReq = tx.objectStore(storeName).get(recordKey);
          getReq.onsuccess = () => resolve((getReq.result as IntercomPersistedState) || null);
          getReq.onerror = () => resolve(null);
        });
      } catch {
        return null;
      }
    },
    async save(state) {
      try {
        const db = await openDb();
        await new Promise<void>((resolve) => {
          const tx = db.transaction(storeName, "readwrite");
          tx.objectStore(storeName).put(state, recordKey);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        });
      } catch {
        // Ignore private-browsing IDB blocks
      }
    },
  };
};

/* -------------------------------------------------------------------------- */
/* 4. ZERO-DEPENDENCY ISO/IEC 18004 SVG QR ENCODER & VCARD BUILDER            */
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

const rsEncode = (data: Uint8Array, ecCount: number): Uint8Array => {
  let gen = [1];
  for (let i = 0; i < ecCount; i++) {
    const next = new Array<number>(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= gfMul(gen[j], GF_EXP[i]);
    }
    gen = next;
  }
  const buf = new Uint8Array(data.length + ecCount);
  buf.set(data);
  for (let i = 0; i < data.length; i++) {
    const f = buf[i];
    if (f !== 0) {
      for (let j = 0; j < gen.length; j++) buf[i + j] ^= gfMul(gen[j], f);
    }
  }
  return buf.slice(data.length);
};

const QR_VERSIONS = [
  { size: 21, bytes: 19, blocks: 1, ec: 7, align: [] as number[] },
  { size: 25, bytes: 34, blocks: 1, ec: 10, align: [6, 18] },
  { size: 29, bytes: 55, blocks: 1, ec: 15, align: [6, 22] },
  { size: 33, bytes: 80, blocks: 1, ec: 20, align: [6, 26] },
  { size: 37, bytes: 108, blocks: 1, ec: 26, align: [6, 30] },
  { size: 41, bytes: 136, blocks: 2, ec: 18, align: [6, 34] },
];

export const generateIntercomQRMatrix = (rawText: string): boolean[][] => {
  const utf8 = new TextEncoder().encode(rawText.slice(0, 134));
  const spec = QR_VERSIONS.find((s) => utf8.length + 2 <= s.bytes) || QR_VERSIONS[QR_VERSIONS.length - 1];
  const data = utf8.slice(0, spec.bytes - 2);

  const bits: number[] = [];
  const push = (v: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((v >> i) & 1);
  };
  push(0b0100, 4);
  push(data.length, 8);
  for (let i = 0; i < data.length; i++) push(data[i], 8);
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

  const bLen = spec.bytes / spec.blocks;
  const dBlocks: Uint8Array[] = [];
  const eBlocks: Uint8Array[] = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = cw.slice(b * bLen, (b + 1) * bLen);
    dBlocks.push(slice);
    eBlocks.push(rsEncode(slice, spec.ec));
  }
  const finalCw: number[] = [];
  for (let i = 0; i < bLen; i++) for (let b = 0; b < spec.blocks; b++) finalCw.push(dBlocks[b][i]);
  for (let i = 0; i < spec.ec; i++) for (let b = 0; b < spec.blocks; b++) finalCw.push(eBlocks[b][i]);

  const n = spec.size;
  const mat: boolean[][] = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const used: boolean[][] = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const setMod = (r: number, c: number, dark: boolean) => {
    if (r >= 0 && r < n && c >= 0 && c < n) {
      mat[r][c] = dark;
      used[r][c] = true;
    }
  };

  const finder = (r0: number, c0: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const inside =
          dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setMod(r0 + dr, c0 + dc, inside);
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
          setMod(r + dr, c + dc, Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0));
        }
      }
    }
  }

  for (let i = 8; i < n - 8; i++) {
    setMod(6, i, i % 2 === 0);
    setMod(i, 6, i % 2 === 0);
  }
  setMod(n - 8, 8, true);

  const fmt = 0x77c4;
  for (let i = 0; i <= 5; i++) setMod(8, i, ((fmt >> (14 - i)) & 1) === 1);
  setMod(8, 7, ((fmt >> 8) & 1) === 1);
  setMod(8, 8, ((fmt >> 7) & 1) === 1);
  setMod(7, 8, ((fmt >> 6) & 1) === 1);
  for (let i = 0; i <= 5; i++) setMod(5 - i, 8, ((fmt >> (5 - i)) & 1) === 1);
  for (let i = 0; i <= 6; i++) setMod(n - 1 - i, 8, ((fmt >> (14 - i)) & 1) === 1);
  for (let i = 0; i <= 7; i++) setMod(8, n - 8 + i, ((fmt >> (7 - i)) & 1) === 1);

  let bitIdx = 0;
  const maxBits = finalCw.length * 8;
  let up = true;
  for (let col = n - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let s = 0; s < n; s++) {
      const r = up ? n - 1 - s : s;
      for (let dx = 0; dx < 2; dx++) {
        const c = col - dx;
        if (used[r][c]) continue;
        const bit = bitIdx < maxBits ? ((finalCw[bitIdx >> 3] >> (7 - (bitIdx++ & 7))) & 1) === 1 : false;
        mat[r][c] = (r + c) % 2 === 0 ? !bit : bit;
      }
    }
    up = !up;
  }
  return mat;
};

export const buildIntercomVCard = (info: {
  name: string;
  phone?: string;
  email?: string;
  org?: string;
  note?: string;
}): string => {
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `FN:${info.name}`];
  if (info.org) lines.push(`ORG:${info.org}`);
  if (info.phone) lines.push(`TEL;TYPE=CELL:${info.phone}`);
  if (info.email) lines.push(`EMAIL:${info.email}`);
  if (info.note) lines.push(`NOTE:${info.note}`);
  lines.push("END:VCARD");
  return lines.join("\n");
};

export const normalizeSocialUrl = (raw: string, base: string): string => {
  const clean = raw.trim();
  return /^https?:\/\//i.test(clean) ? clean : `${base}${clean.replace(/^@/, "")}`;
};

export const formatCallTimer = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

export const normalizeNotificationsInput = (
  input?: IntercomNotification[] | { items: IntercomNotification[] }
): IntercomNotification[] => {
  if (!input) return [];
  return Array.isArray(input) ? input : input.items || [];
};

export const NOISE_SVG = `url("data:image/svg+xml;utf8,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E")`;

/**
 * Parses #hex or rgb/rgba() strings into relative luminance (0 = black, 1 = white)
 * so Vinci parent sampling never leaks a bright page background into a dark-mode gradient stage.
 */
export const parseColorLuminance = (color?: string | null): number | null => {
  if (!color) return null;
  const c = color.trim();
  let r = 0;
  let g = 0;
  let b = 0;

  if (c.startsWith("#")) {
    const hex = c.slice(1);
    if (hex.length === 3) {
      r = parseInt(hex[0] + hex[0], 16);
      g = parseInt(hex[1] + hex[1], 16);
      b = parseInt(hex[2] + hex[2], 16);
    } else if (hex.length >= 6) {
      r = parseInt(hex.slice(0, 2), 16);
      g = parseInt(hex.slice(2, 4), 16);
      b = parseInt(hex.slice(4, 6), 16);
    } else {
      return null;
    }
  } else if (c.startsWith("rgb")) {
    const parts = c.match(/[\d.]+/g);
    if (!parts || parts.length < 3) return null;
    if (parts.length >= 4 && Number(parts[3]) === 0) return null;
    r = Number(parts[0]);
    g = Number(parts[1]);
    b = Number(parts[2]);
  } else {
    return null;
  }

  if ([r, g, b].some((v) => Number.isNaN(v))) return null;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

export const resolveThemeSafeEnvBg = (
  sampled: string | null | undefined,
  fallbackSurface: string,
  darkMode: boolean
): string => {
  if (!sampled) return fallbackSurface;
  const lum = parseColorLuminance(sampled);
  if (lum === null) return fallbackSurface;
  if (darkMode && lum > 0.42) return fallbackSurface;
  if (!darkMode && lum < 0.48) return fallbackSurface;
  return sampled;
};

export const getInitials = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");