// Email + calendar adapters. All MOCK – each function marks where the real
// API call (Microsoft Graph, Gmail API, Google Calendar API, SEB Exchange)
// would go. Everything returned here is written only to the user's own
// encrypted vault, never to shared storage.

// ── Email ────────────────────────────────────────────────────────────
export function detectProvider(address) {
  const d = String(address).split('@')[1]?.toLowerCase() || '';
  if (/(^|\.)seb\.(se|net|com)$/.test(d)) return { id: 'seb', name: 'SEB work mail (Exchange)' };
  if (/outlook|hotmail|live|msn|office365|microsoft/.test(d)) return { id: 'outlook', name: 'Outlook / Microsoft 365' };
  if (/gmail|googlemail/.test(d)) return { id: 'gmail', name: 'Gmail' };
  return { id: 'imap', name: 'Email (' + d + ')' };
}
export const validEmail = a => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(a).trim());

// Real: POST /api/email/verify → server sends a code to the address.
export function sendVerificationCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

// Builds the digest that would be emailed. In the prototype the user can open
// it in their own mail app (mailto) – nothing goes through a server.
export function digestMail(address, items, t, lang) {
  const lines = items.map((p, i) =>
    `${i + 1}. [${p.urgency.toUpperCase()}] ${p.title[lang]}\n   ${p.impact[lang]}` +
    (p.action ? `\n   → ${p.action[lang]} (${p.action.due})` : ''));
  const subject = t('mail_subject');
  const body = `${t('mail_intro')}\n\n${lines.join('\n\n')}\n\n— SEB Pulse (concept prototype)`;
  return `mailto:${encodeURIComponent(address)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// Real: Graph /me/messages filtered on newsletter senders the user approved.
export const SCANNABLE = [
  { from: 'nyhetsbrev@fi.se', label: 'FI newsletter' },
  { from: 'news@esma.europa.eu', label: 'ESMA updates' },
];

// ── Calendar ─────────────────────────────────────────────────────────
export const CAL_PROVIDERS = [
  { id: 'm365',   name: 'Outlook / Microsoft 365', scopes: ['Calendars.ReadWrite (own calendar only)', 'Free/busy times'] },
  { id: 'google', name: 'Google Calendar',         scopes: ['calendar.events (own calendar only)', 'Free/busy times'] },
];

const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const at = (d, h, m) => { const x = new Date(d); x.setHours(h, m, 0, 0); return x; };

// Deterministic mock week per user (so it looks the same every reload).
// Real: GET /me/calendarView?startDateTime=…&endDateTime=…
export function mockWeek(userId, from = new Date()) {
  let seed = [...userId].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7);
  const rnd = () => (seed = seed * 1664525 + 1013904223 >>> 0) / 2 ** 32;
  const clients = [
    { en: 'Client meeting – Family A.', sv: 'Kundmöte – familjen A.' }, { en: 'Client meeting – Dr. B.', sv: 'Kundmöte – dr B.' },
    { en: 'Portfolio review – C. AB', sv: 'Portföljgenomgång – C. AB' }, { en: 'Client call – D. family', sv: 'Kundsamtal – familjen D.' },
    { en: 'Client lunch – E.', sv: 'Kundlunch – E.' }, { en: 'Onboarding – new client F.', sv: 'Onboarding – ny kund F.' }];
  const internal = [{ en: 'Team stand-up', sv: 'Teammöte' }, { en: 'Credit committee', sv: 'Kreditkommitté' }, { en: 'Investment strategy update', sv: 'Genomgång investeringsstrategi' }];
  const out = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(from); day.setDate(day.getDate() + i);
    const dow = day.getDay();
    if (dow === 0 || dow === 6) continue;
    out.push({ title: internal[0], start: at(day, 8, 30), end: at(day, 8, 45), kind: 'internal' });
    const slots = [[9, 0], [10, 30], [13, 0], [14, 30], [16, 0]];
    for (const [h, m] of slots) {
      if (dow === 2 && h < 10) continue; // Tuesday 08:30–10:00 is the proposed internal info window
      if (rnd() < 0.68) {
        const len = rnd() < 0.5 ? 60 : 75;
        const s = at(day, h, m);
        out.push({ title: clients[Math.floor(rnd() * clients.length)], start: s, end: new Date(+s + len * 60e3), kind: 'client' });
      }
    }
    if (dow === 3) out.push({ title: internal[1], start: at(day, 12, 0), end: at(day, 12, 45), kind: 'internal' });
    if (dow === 5) out.push({ title: internal[2], start: at(day, 11, 45), end: at(day, 12, 30), kind: 'internal' });
  }
  return out.sort((a, b) => a.start - b.start);
}

// Gaps between meetings on a given day, 08:00–17:30, at least `min` minutes.
export function gaps(events, day = new Date(), min = 10) {
  const dayStart = at(day, 8, 0), dayEnd = at(day, 17, 30);
  const today = events.filter(e => ymd(e.start) === ymd(day)).sort((a, b) => a.start - b.start);
  const out = [];
  let cursor = new Date(Math.max(+dayStart, +new Date()));
  for (const e of today) {
    if (e.end <= cursor) continue;
    if ((e.start - cursor) / 60e3 >= min) out.push({ start: new Date(cursor), end: new Date(e.start) });
    cursor = new Date(Math.max(+cursor, +e.end));
  }
  if ((dayEnd - cursor) / 60e3 >= min) out.push({ start: new Date(cursor), end: dayEnd });
  return out;
}

// Next good digest slot: first gap ≥ 10 min today, else tomorrow morning.
export function bestDigestSlot(events) {
  for (let i = 0; i < 3; i++) {
    const d = new Date(); d.setDate(d.getDate() + i);
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    const g = gaps(events, d, 10)[0];
    if (g) return g;
  }
  return null;
}

// .ics file so an action-item deadline can go into ANY calendar for real.
export function ics(title, due, desc = '') {
  const d = due.replace(/-/g, '');
  const next = new Date(due + 'T00:00:00'); next.setDate(next.getDate() + 1);
  const esc = s => s.replace(/[,;\\]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SEB Pulse concept//EN', 'BEGIN:VEVENT',
    `UID:${Date.now()}@seb-pulse.prototype`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${ymd(next).replace(/-/g, '')}`,
    `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(desc)}`,
    'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
