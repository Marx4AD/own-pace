(function () {
  'use strict';

  // Crockford base32 has no I, L, O or U, so a code copied by hand has no look-alikes to confuse.
  const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const MAX_ENTRIES = 260;

  const utf8 = text => new TextEncoder().encode(text);
  const random = length => crypto.getRandomValues(new Uint8Array(length));
  const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const failure = error => ({ ok: false, error });

  function b64u(bytes) {
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  const unb64u = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), ch => ch.charCodeAt(0));

  // Odd weights share no factor with 32, so changing any one character changes the sum.
  const checkChar = values => ALPHABET[values.reduce((sum, v, i) => sum + (2 * i + 1) * v, 0) % 32];

  function newCode() {
    const values = Array.from(random(15), byte => byte & 31);
    return values.map(v => ALPHABET[v]).join('') + checkChar(values);
  }

  function normalizeCode(text) {
    // Phone keyboards offer several dash look-alikes, the kana long mark and the full-width hyphen among them.
    const code = String(text).normalize('NFKC').toUpperCase()
      .replace(/[\s\-\u2010-\u2015\u30fc\uff0d]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
    const values = [...code].map(ch => ALPHABET.indexOf(ch));
    if (values.length !== 16 || values.includes(-1)) return null;
    return checkChar(values.slice(0, 15)) === code[15] ? code : null;
  }

  const formatCode = code => code.match(/.{4}/g).join('-');
  const newDeviceId = () => b64u(random(16));

  async function derive(code) {
    const { subtle } = crypto;
    const password = await subtle.importKey('raw', utf8(code), 'PBKDF2', false, ['deriveBits']);
    const master = await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: utf8('own-pace/family-sync/v1'), iterations: 600000 }, password, 256);
    const ikm = await subtle.importKey('raw', master, 'HKDF', false, ['deriveBits']);
    const expand = async (info, bits) => new Uint8Array(await subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: utf8(info) }, ikm, bits));
    const familyId = b64u(await expand('own-pace/family-id', 128));
    const token = b64u(await expand('own-pace/write-token', 256));
    const key = await subtle.importKey('raw', await expand('own-pace/aes-key', 256), 'AES-GCM', false, ['encrypt', 'decrypt']);
    return Object.freeze({ familyId, token, key });
  }

  // The stretching takes a visible moment on a phone, so a page pays for it once per code.
  const derived = new Map();
  function deriveKeys(code) {
    if (!derived.has(code)) derived.set(code, derive(code));
    return derived.get(code);
  }

  // The additional data ties a row to its family and phone, so the server cannot pass it off as another one's.
  const gcm = (keys, deviceId, iv) => ({ name: 'AES-GCM', iv, additionalData: utf8(`own-pace/v1|${keys.familyId}|${deviceId}`), tagLength: 128 });

  async function seal(keys, deviceId, payload) {
    const iv = random(12);
    const sealed = await crypto.subtle.encrypt(gcm(keys, deviceId, iv), keys.key, utf8(JSON.stringify(payload)));
    return `OPS1.${b64u(iv)}.${b64u(new Uint8Array(sealed))}`;
  }

  async function unseal(keys, deviceId, data) {
    const parts = /^OPS1\.([\w-]{16})\.([\w-]+)$/.exec(data);
    if (!parts) throw new Error('not a sealed record');
    const plain = await crypto.subtle.decrypt(gcm(keys, deviceId, unb64u(parts[1])), keys.key, unb64u(parts[2]));
    return JSON.parse(new TextDecoder().decode(plain));
  }

  const stampOf = v => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
  // The newer edit wins. Equal stamps fall back to the JSON text, so every phone picks the same one.
  const beats = (a, aAt, b, bAt) => (aAt === bAt ? JSON.stringify(a) > JSON.stringify(b) : aAt > bAt);

  function dropBadStamp(entry) {
    if (!('updatedAt' in entry) || stampOf(entry.updatedAt)) return entry;
    const { updatedAt, ...rest } = entry;
    return rest;
  }

  function newest(payloads, field, stampField) {
    let best = null;
    for (const p of payloads) {
      if (p[field] === undefined) continue;
      const at = stampOf(p[stampField]);
      if (!best || beats(p[field], at, best.value, best.at)) best = { value: p[field], at };
    }
    return best;
  }

  function merge(...payloads) {
    const weeks = new Map();
    for (const p of payloads) {
      for (const raw of p.entries || []) {
        const entry = dropBadStamp(raw);
        const held = weeks.get(entry.week);
        if (!held || beats(entry, stampOf(entry.updatedAt), held, stampOf(held.updatedAt))) weeks.set(entry.week, entry);
      }
    }
    const merged = { v: 1, entries: [...weeks.values()].sort((a, b) => (a.week < b.week ? -1 : 1)).slice(-MAX_ENTRIES) };
    const forty = newest(payloads, 'forty', 'fortyAt');
    const school = newest(payloads, 'school', 'schoolAt');
    if (forty) merged.forty = forty.value;
    if (school) merged.school = school.value;
    if (forty && forty.at) merged.fortyAt = forty.at;
    if (school && school.at) merged.schoolAt = school.at;
    return merged;
  }

  async function call(url, request, { fetchImpl = fetch, timeoutMs = 20000 } = {}) {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), timeoutMs);
    let text;
    try {
      const res = await fetchImpl(url, {
        method: 'POST',
        // text/plain keeps this a simple request: Apps Script cannot answer a CORS preflight.
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(request),
        credentials: 'omit',
        redirect: 'follow',
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
        signal: abort.signal,
      });
      if (!res.ok) return failure('network');
      text = await res.text();
    } catch (_) {
      return failure('network');
    } finally {
      clearTimeout(timer);
    }
    try {
      const answer = JSON.parse(text);
      if (typeof answer?.ok === 'boolean') return answer;
    } catch (_) { /* not JSON */ }
    return failure('bad_response');
  }

  async function sync({ url, code, deviceId, payload, create, clean = p => p, fetchImpl, timeoutMs }) {
    const keys = await deriveKeys(code);
    const data = await seal(keys, deviceId, payload);
    const request = { v: 1, op: 'sync', familyId: keys.familyId, token: keys.token, deviceId, data, create: Boolean(create) };
    const answer = await call(url, request, { fetchImpl, timeoutMs });
    if (!answer.ok) return failure(answer.error);
    if (!Array.isArray(answer.devices)) return failure('bad_response');
    const rows = [];
    let skipped = 0;
    for (const row of answer.devices) {
      try {
        const record = clean(await unseal(keys, row.deviceId, row.data));
        if (!isObj(record)) throw new Error('not a record');
        // Merged on its own first, so a row of the wrong shape is skipped here instead of failing the whole sync.
        rows.push(merge(record));
      } catch (_) {
        skipped += 1;
      }
    }
    return { ok: true, payload: merge(payload, ...rows), others: answer.devices.length, skipped };
  }

  async function remove({ url, code, fetchImpl, timeoutMs }) {
    const keys = await deriveKeys(code);
    const answer = await call(url, { v: 1, op: 'delete', familyId: keys.familyId, token: keys.token }, { fetchImpl, timeoutMs });
    return answer.ok ? { ok: true } : failure(answer.error);
  }

  window.OP_SYNC = Object.freeze({ ALPHABET, newCode, normalizeCode, formatCode, newDeviceId, deriveKeys, seal, open: unseal, merge, call, sync, remove });
})();
