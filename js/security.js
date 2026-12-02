// Security layer: mock authentication, sessions and a per-user ENCRYPTED vault.
//
// Every employee's personal data (profile, read status, notes, preferences,
// email + calendar connections, stats) lives in one vault record that is
// AES-GCM-256 encrypted with a key derived from that employee's password
// (PBKDF2-SHA-256, 210,000 iterations, per-user random salt).
// Nobody else – another employee, an admin, or this app's shared code – can
// read it without the password. The key is non-extractable and only lives in
// memory / IndexedDB for the length of the session.

const REG_KEY = 'pulse:users';                 // SHA-256(username) -> { id, salt } (no personal data, not even the username)
const VAULT_PREFIX = 'pulse:vault:';           // vault ciphertext per user id
const SESSION_HOURS = 8;
export const IDLE_LOCK_MIN = 15;

const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const rand = n => crypto.getRandomValues(new Uint8Array(n));

// ── IndexedDB (holds the non-extractable session key) ───────────────
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('pulse-session', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('s');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function idbOp(mode, fn) {
  const db = await idb();
  return new Promise((res, rej) => {
    const tx = db.transaction('s', mode);
    const req = fn(tx.objectStore('s'));
    tx.oncomplete = () => res(req?.result);
    tx.onerror = () => rej(tx.error);
  });
}

// ── Crypto ───────────────────────────────────────────────────────────
async function deriveKey(password, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 210000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function encrypt(key, obj) {
  const iv = rand(12);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)));
  return { v: 1, alg: 'AES-GCM-256', iv: b64(iv), ct: b64(ct) };
}
async function decrypt(key, rec) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(rec.iv) }, key, unb64(rec.ct));
  return JSON.parse(dec.decode(pt));
}

// ── Registry (non-personal: username → random id + salt) ────────────
const registry = () => JSON.parse(localStorage.getItem(REG_KEY) || '{}');
const saveRegistry = r => localStorage.setItem(REG_KEY, JSON.stringify(r));
const norm = u => String(u || '').trim().toLowerCase();
const uKey = async u => b64(await crypto.subtle.digest('SHA-256', enc.encode('pulse:' + norm(u))));

// ── Current session state (memory only) ─────────────────────────────
let current = null; // { id, username, key, vault }

export function newVault(profile) {
  return {
    profile: { name: '', role: 'advisor', segments: [], office: 'gbg', lang: 'en', ...profile },
    onboarded: false,
    read: {}, actioned: {}, notes: {}, saved: {}, meetings: {},
    email: { address: '', verified: false, prefs: { daily: true, urgent: true, weekly: false, scan: false } },
    calendar: { provider: '', connectedAt: null, added: [] },
    stats: { digests: [], opened: {} },
    createdAt: new Date().toISOString(),
  };
}

export async function register(username, password, profile) {
  username = norm(username);
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) throw new Error('err_username');
  if (String(password).length < 8) throw new Error('err_password');
  const reg = registry();
  const rk = await uKey(username);
  if (reg[rk]) throw new Error('err_exists');
  const id = 'u_' + b64(rand(9)).replace(/[+/=]/g, '');
  const salt = rand(16);
  reg[rk] = { id, salt: b64(salt) };
  const key = await deriveKey(password, salt);
  const vault = newVault(profile);
  localStorage.setItem(VAULT_PREFIX + id, JSON.stringify(await encrypt(key, vault)));
  saveRegistry(reg);
  return startSession(id, username, key, vault);
}

export async function login(username, password) {
  username = norm(username);
  const entry = registry()[await uKey(username)];
  if (!entry) throw new Error('err_login');
  const key = await deriveKey(password, unb64(entry.salt));
  const raw = localStorage.getItem(VAULT_PREFIX + entry.id);
  if (!raw) throw new Error('err_login');
  let vault;
  try { vault = await decrypt(key, JSON.parse(raw)); }
  catch { throw new Error('err_login'); } // wrong password = decryption fails
  return startSession(entry.id, username, key, vault);
}

async function startSession(id, username, key, vault) {
  current = { id, username, key, vault };
  const now = Date.now();
  await idbOp('readwrite', s => s.put({ id, username, key, expires: now + SESSION_HOURS * 3600e3, lastActive: now }, 'current'));
  return current;
}

// Resume after reload / reopening the installed app.
export async function resume() {
  let s;
  try { s = await idbOp('readonly', st => st.get('current')); } catch { return null; }
  if (!s) return null;
  const now = Date.now();
  if (now > s.expires) { await logout(); return { expired: true }; }
  if (now - s.lastActive > IDLE_LOCK_MIN * 60e3) return { locked: true, username: s.username };
  const raw = localStorage.getItem(VAULT_PREFIX + s.id);
  if (!raw) { await logout(); return null; }
  try {
    current = { id: s.id, username: s.username, key: s.key, vault: await decrypt(s.key, JSON.parse(raw)) };
    touch();
    return current;
  } catch { await logout(); return null; }
}

let lastTouch = 0;
export function touch() {
  if (!current || Date.now() - lastTouch < 30e3) return;
  lastTouch = Date.now();
  idbOp('readwrite', s => {
    const r = s.get('current');
    r.onsuccess = () => r.result && s.put({ ...r.result, lastActive: Date.now() }, 'current');
    return r;
  }).catch(() => {});
}

export async function sessionInfo() {
  try { return await idbOp('readonly', s => s.get('current')); } catch { return null; }
}

export const me = () => current;
export const vault = () => current?.vault;

// Every write to personal data goes through here: encrypted, user-scoped key.
let saving = Promise.resolve();
export function save() {
  if (!current) return Promise.resolve();
  const { id, key, vault: v } = current;
  saving = saving.then(async () => localStorage.setItem(VAULT_PREFIX + id, JSON.stringify(await encrypt(key, v))));
  return saving;
}

export async function logout() {
  current = null;
  try { await idbOp('readwrite', s => s.delete('current')); } catch {}
}

// GDPR: export and erase "my data".
export function exportMine() { return JSON.stringify(current?.vault ?? {}, null, 2); }
export async function eraseMine() {
  if (!current) return;
  const reg = registry();
  delete reg[await uKey(current.username)];
  saveRegistry(reg);
  localStorage.removeItem(VAULT_PREFIX + current.id);
  await logout();
}

// For the privacy screen: show what is actually stored for THIS user.
export function rawVaultPreview() {
  if (!current) return '';
  return localStorage.getItem(VAULT_PREFIX + current.id) || '';
}

// Demo accounts are created once per device.
export async function ensureDemoUsers(demo) {
  const reg = registry();
  for (const d of demo) {
    if (reg[await uKey(d.username)]) continue;
    await register(d.username, d.password, { name: d.name, role: d.role, segments: d.segments, office: d.office });
    current.vault.onboarded = true;
    await save();
    await logout();
  }
}
