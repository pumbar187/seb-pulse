// Meeting guide: which internal meetings should THIS employee attend live,
// which can be replaced by a 3-minute written summary, and which are not for them.
//
// The rule follows media richness theory (Daft & Lengel, 1986): rich channels
// (live, two-way meetings) are needed for ambiguous topics, discussion and decisions;
// one-way, routine information travels just as well through a lean channel
// (a short written summary), which frees time for clients.
import { MEETINGS, REGION_POLICY } from '../data/seed.js';

const toMin = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const at = (day, min) => { const d = new Date(day); d.setHours(0, 0, 0, 0); d.setMinutes(min); return d; };

// Next occurrence of every meeting within the coming 7 days (today included if not over).
export function thisWeek(now = new Date()) {
  const out = [];
  for (const m of MEETINGS) {
    for (let i = 0; i < 8; i++) {
      const day = new Date(now); day.setDate(now.getDate() + i);
      if (day.getDay() !== m.weekday) continue;
      const start = at(day, toMin(m.start));
      const end = new Date(+start + m.minutes * 60e3);
      if (end < now) continue;
      out.push({ ...m, startAt: start, endAt: end });
      break;
    }
  }
  return out.sort((a, b) => a.startAt - b.startAt);
}

export const relevantTo = (m, p) =>
  (!m.segments.length || m.segments.some(s => p.segments.includes(s))) &&
  (!m.roles.length || m.roles.includes(p.role));

// → { level: 'live' | 'optional' | 'summary' | 'skip', why: i18n key }
export function triage(m, p) {
  if (!relevantTo(m, p)) return { level: 'skip', why: 'why_skip' };
  if (m.mandatoryFor.includes(p.role)) return { level: 'live', why: 'why_mandatory' };
  if (m.oneWay) return { level: 'summary', why: 'why_oneway' };
  if (m.core) return { level: 'live', why: 'why_twoway' };
  return { level: 'optional', why: 'why_optional' };
}

export function inInfoWindow(m) {
  const w = REGION_POLICY.infoWindow;
  return m.weekday === w.weekday && toMin(m.start) >= toMin(w.start) && toMin(m.start) + m.minutes <= toMin(w.end);
}

// Client meetings (from the employee's own calendar) that overlap this meeting.
export const collisions = (m, events) =>
  events.filter(e => e.kind === 'client' && e.start < m.endAt && e.end > m.startAt);

// Minutes given back to clients this week if the employee follows their choices.
// A summary still costs ~3 minutes of reading.
export function minutesSaved(list, choiceOf) {
  let saved = 0;
  for (const m of list) {
    const c = choiceOf(m);
    if (c === 'summary') saved += Math.max(0, m.minutes - 3);
    if (c === 'skip') saved += m.minutes;
  }
  return saved;
}

export function infoWindowOn(day) {
  const w = REGION_POLICY.infoWindow;
  if (day.getDay() !== w.weekday) return null;
  return { start: at(day, toMin(w.start)), end: at(day, toMin(w.end)) };
}
