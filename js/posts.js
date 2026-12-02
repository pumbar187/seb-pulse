// Shared content: news posts. This is the ONLY data that is shared between
// employees, and only once a post is approved AND published.
// Drafts are visible to their author; posts in review are additionally visible
// to approvers (Compliance, Communications). No read counts, likes, or any
// other per-person activity is ever written here.

import { POSTS, ROLES, marketOf } from '../data/seed.js';

const KEY = 'pulse:shared:posts';
const SEED_VERSION = 5;

function load() {
  const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (raw && raw.v === SEED_VERSION) return raw.items;
  // (Re)seed but keep posts employees wrote on this device.
  const own = raw?.items?.filter(p => p.authorId) || [];
  const items = [...own, ...POSTS];
  localStorage.setItem(KEY, JSON.stringify({ v: SEED_VERSION, items }));
  return items;
}
const persist = items => localStorage.setItem(KEY, JSON.stringify({ v: SEED_VERSION, items }));

export const role = id => ROLES.find(r => r.id === id) || ROLES[0];
export const canPost = profile => role(profile.role).canPost;
export const canApprove = profile => role(profile.role).canApprove;

// The access rule, in one place.
export function visibleTo(post, user) {
  if (post.status === 'published') return true;
  if (post.authorId === user.id) return true;
  if (canApprove(user.vault.profile) && (post.status === 'review' || post.status === 'approved')) return true;
  return false;
}

export function list(user) { return load().filter(p => visibleTo(p, user)); }
export function get(id, user) { const p = load().find(p => p.id === id); return p && visibleTo(p, user) ? p : null; }

export function create(user, data) {
  if (!canPost(user.vault.profile)) throw new Error('not allowed');
  const items = load();
  const post = {
    id: 'p-' + Date.now().toString(36),
    status: 'draft',
    authorId: user.id,
    author: user.vault.profile.name,
    authorRole: user.vault.profile.role,
    date: new Date().toISOString().slice(0, 10),
    source: { name: 'SEB · ' + (user.vault.profile.office || 'Region West'), url: '', kind: 'internal' },
    readMinutes: 1,
    history: [{ status: 'draft', at: new Date().toISOString() }],
    ...data,
  };
  items.unshift(post);
  persist(items);
  return post;
}

function transition(user, id, to, allowed) {
  const items = load();
  const p = items.find(x => x.id === id);
  if (!p || !allowed(p)) throw new Error('not allowed');
  p.status = to;
  if (to === 'published') p.date = new Date().toISOString().slice(0, 10);
  p.history = [...(p.history || []), { status: to, at: new Date().toISOString() }];
  persist(items);
  return p;
}

export const submit  = (u, id) => transition(u, id, 'review',    p => p.authorId === u.id && p.status === 'draft');
export const approve = (u, id) => transition(u, id, 'approved',  p => canApprove(u.vault.profile) && p.status === 'review');
export const reject  = (u, id) => transition(u, id, 'draft',     p => canApprove(u.vault.profile) && p.status === 'review');
export const publish = (u, id) => transition(u, id, 'published', p => p.status === 'approved' && (p.authorId === u.id || canApprove(u.vault.profile)));
export function remove(u, id) {
  const items = load();
  const i = items.findIndex(p => p.id === id && p.authorId === u.id && p.status !== 'published');
  if (i < 0) throw new Error('not allowed');
  items.splice(i, 1);
  persist(items);
}

// ── Personalisation: rank by relevance to MY segments/role ───────────
const U = { info: 0, important: 1, urgent: 2 };
export function score(p, profile, readMap) {
  const segHit = (!p.segments?.length || p.segments.some(s => profile.segments.includes(s))) &&
    (!p.markets?.length || p.markets.includes(marketOf(profile.office)));
  const roleHit = !p.roles?.length || p.roles.includes(profile.role);
  const ageDays = (Date.now() - new Date(p.date)) / 864e5;
  let s = 0;
  s += segHit ? 40 : 0;
  s += roleHit ? 15 : 0;
  s += U[p.urgency] * 18;
  s += p.action && !isPast(p.action.due) ? 8 : 0;
  s -= Math.min(ageDays, 60) * 0.6;
  s -= readMap[p.id] ? 45 : 0;
  return s;
}
export const relevant = (p, profile) =>
  (!p.markets?.length || p.markets.includes(marketOf(profile.office))) &&
  (!p.segments?.length || p.segments.some(s => profile.segments.includes(s))) &&
  (!p.roles?.length || p.roles.includes(profile.role) || p.urgency === 'urgent');

export const isPast = d => d && new Date(d + 'T23:59:59') < new Date();
export const urgencyRank = u => U[u];
