// UI layer. Talks only to: security.js (personal, encrypted), posts.js (shared,
// published content), integrations.js (email/calendar adapters), seed.js (lists).
import * as sec from './security.js';
import * as posts from './posts.js';
import * as integ from './integrations.js';
import * as meet from './meetings.js';
import { SEGMENTS, ROLES, CATEGORIES, DEMO_USERS, MARKETS, OWNERS, REGION_POLICY, MEETINGS, marketOf } from '../data/seed.js';
import { t, setLang, lang } from './i18n.js';

const $app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = o => (o ? o[lang()] ?? o.en : '');
const fmtDate = d => new Date(d.length === 10 ? d + 'T12:00:00' : d).toLocaleDateString(lang() === 'sv' ? 'sv-SE' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtTime = d => d.toLocaleTimeString(lang() === 'sv' ? 'sv-SE' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
const fmtDay = d => d.toLocaleDateString(lang() === 'sv' ? 'sv-SE' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
const num = x => x.toLocaleString(lang() === 'sv' ? 'sv-SE' : 'en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const daysUntil = d => Math.ceil((new Date(d + 'T23:59:59') - new Date()) / 864e5);

// ── UI state (not personal; lives only in memory) ───────────────────
const ui = {
  view: 'feed', scope: 'mine', q: '', cat: '', urgentOnly: false,
  postId: null, onbStep: 0, regMode: false, emailCode: null, emailPending: '',
  calConsent: null, digestMode: 'daily', loginErr: '', busy: false, composeOpen: false,
  meetScope: 'mine', huddleIdx: 0,
};
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; render(); });
window.addEventListener('appinstalled', () => { installEvt = null; toast(t('installed')); });

const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const SHARE_ICON = '<svg width="16" height="18" viewBox="0 0 16 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-label="Share"><path d="M8 1v12M4 5l4-4 4 4M5 8H2v11h12V8h-3"/></svg>';
const isAndroid = () => /android/i.test(navigator.userAgent);

// Setup timer starts when this visit opened the app ("open link → … → feed").
if (!sessionStorage.getItem('pulse:t0')) sessionStorage.setItem('pulse:t0', String(Date.now()));

// ── Helpers ─────────────────────────────────────────────────────────
const V = () => sec.vault();
const P = () => V().profile;
const save = () => sec.save();

function toast(msg, kind = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + kind; el.setAttribute('role', 'status'); el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add('out'), 2600);
  setTimeout(() => el.remove(), 3100);
}
function modal(html) {
  closeModal();
  const m = document.createElement('div');
  m.className = 'modal-back'; m.id = 'modal';
  m.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) closeModal(); });
  document.body.appendChild(m);
  m.querySelector('button, input')?.focus();
}
function closeModal() { document.getElementById('modal')?.remove(); }
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const catOf = id => CATEGORIES.find(c => c.id === id) || CATEGORIES[0];
const segName = id => L(SEGMENTS.find(s => s.id === id));
const roleName = id => L(ROLES.find(r => r.id === id));
const marketName = id => L(MARKETS.find(m => m.id === marketOf(id)));
const weekdayName = n => { const d = new Date(2026, 10, 29 + n); return d.toLocaleDateString(lang() === 'sv' ? 'sv-SE' : 'en-GB', { weekday: 'long' }); };
const hm = min => min >= 60 ? `${Math.floor(min / 60)} h ${min % 60 ? (min % 60) + ' min' : ''}`.trim() : `${min} min`;

// ── Meeting guide helpers ───────────────────────────────────────────
// The suggestion is the default; the employee always decides (stored only in their vault).
const DEFAULT_CHOICE = { live: 'live', optional: 'live', summary: 'summary', skip: 'skip' };
function meetingChoice(m) {
  const own = (V().meetings || {})[m.id];
  return own || DEFAULT_CHOICE[meet.triage(m, P()).level];
}
// Only meetings meant for this employee count – skipping someone else's meeting saves nothing.
const meetingsSaved = () => meet.minutesSaved(meet.thisWeek().filter(m => meet.relevantTo(m, P())), meetingChoice);
const summaryPostFor = id => posts.list(sec.me()).find(p => p.meetingId === id && p.status === 'published');

let calCache = null;
function events() {
  if (!V().calendar.provider) return [];
  if (!calCache) calCache = integ.mockWeek(sec.me().id);
  return calCache;
}

// ── Stats for the customer-focus widget ─────────────────────────────
// Assumptions are shown in the UI so they can be challenged.
const MIN_PER_READ = 4, MIN_PER_ACTION = 3, MIN_PER_DIGEST = 5;
function weekStats() {
  const since = Date.now() - 7 * 864e5;
  const v = V();
  const reads = Object.values(v.read).filter(ts => ts > since).length;
  const acts = Object.values(v.actioned).filter(ts => ts > since).length;
  const digs = v.stats.digests.filter(ts => ts > since).length;
  const meetSaved = meetingsSaved();
  const saved = reads * MIN_PER_READ + acts * MIN_PER_ACTION + digs * MIN_PER_DIGEST + meetSaved;
  return { reads, acts, digs, saved, meetSaved };
}

// ── Feed data ───────────────────────────────────────────────────────
function feedItems() {
  const user = sec.me(), prof = P();
  let items = posts.list(user).filter(p => p.status === 'published');
  if (ui.scope === 'mine') items = items.filter(p => posts.relevant(p, prof));
  if (ui.cat) items = items.filter(p => p.category === ui.cat);
  if (ui.urgentOnly) items = items.filter(p => p.urgency === 'urgent');
  if (ui.q.trim()) {
    const q = ui.q.trim().toLowerCase();
    items = items.filter(p => [L(p.title), L(p.summary), L(p.impact), p.source.name, L(catOf(p.category))].join(' ').toLowerCase().includes(q));
  }
  if (ui.scope === 'mine') items.sort((a, b) => posts.score(b, prof, V().read) - posts.score(a, prof, V().read));
  else items.sort((a, b) => b.date.localeCompare(a.date));
  return items;
}
function openActions() {
  const prof = P();
  return posts.list(sec.me())
    .filter(p => p.status === 'published' && p.action && posts.relevant(p, prof) && !V().actioned[p.id] && !posts.isPast(p.action.due))
    .sort((a, b) => a.action.due.localeCompare(b.action.due));
}

// ══════════════════════════════════════════════════════════════════════
// RENDER
// ══════════════════════════════════════════════════════════════════════
function render() {
  document.documentElement.lang = lang();
  const user = sec.me();
  let html;
  if (ui.locked) html = viewLock();
  else if (!user) html = ui.regMode ? viewRegister() : viewLogin();
  else if (!V().onboarded) html = viewOnboarding();
  else html = shell();
  $app.innerHTML = html;
  const f = $app.querySelector('[autofocus]'); if (f && !('ontouchstart' in window)) f.focus();
}

const langBtn = () => `<button class="chip ghost" data-act="lang" aria-label="${t('switch_lang')}">${lang() === 'en' ? 'SV' : 'EN'}</button>`;
const logo = (big) => `<span class="logo ${big ? 'big' : ''}" aria-hidden="true"><img src="icons/icon.svg" alt=""></span>`;
const disclaimer = () => `<p class="disclaimer">${t('disclaimer')}</p>`;

// ── Login / register / lock ─────────────────────────────────────────
function viewLogin() {
  return `<main class="auth">
    <div class="auth-top">${langBtn()}</div>
    <div class="auth-card">
      ${iosFirst()}
      ${logo(true)}
      <h1>SEB Pulse</h1>
      <p class="muted">${t('tagline')}</p>
      <form data-form="login" class="stack">
        <label>${t('username')}<input name="u" autocomplete="username" autocapitalize="none" value="${esc(ui.lastUser || '')}" required autofocus></label>
        <label>${t('password')}<input name="p" type="password" autocomplete="current-password" required></label>
        ${ui.loginErr ? `<p class="err" role="alert">${t(ui.loginErr)}</p>` : ''}
        <button class="btn primary" ${ui.busy ? 'disabled' : ''}>${ui.busy ? t('decrypting') : t('sign_in')}</button>
      </form>
      <button class="link" data-act="to-register">${t('new_employee')}</button>
      <div class="demo">
        <p class="small muted">${t('demo_accounts')}</p>
        <div class="row wrap">
          ${DEMO_USERS.map(d => `<button class="chip" data-act="demo" data-u="${d.username}">${esc(d.name.split(' ')[0])} · ${roleName(d.role)}</button>`).join('')}
        </div>
      </div>
      <p class="lockline">🔒 ${t('login_privacy')}</p>
    </div>
    ${disclaimer()}
  </main>`;
}
function viewRegister() {
  return `<main class="auth">
    <div class="auth-top"><button class="chip ghost" data-act="to-login">← ${t('back')}</button>${langBtn()}</div>
    <div class="auth-card">
      ${iosFirst()}
      ${logo(true)}
      <h1>${t('create_account')}</h1>
      <p class="muted">${t('create_sub')}</p>
      <form data-form="register" class="stack">
        <label>${t('your_name')}<input name="n" autocomplete="name" required autofocus></label>
        <label>${t('username')}<input name="u" autocomplete="username" autocapitalize="none" pattern="[A-Za-z0-9._\\-]{3,32}" required>
          <span class="hint">${t('username_hint')}</span></label>
        <label>${t('password')}<input name="p" type="password" minlength="8" autocomplete="new-password" required>
          <span class="hint">${t('password_hint')}</span></label>
        ${ui.loginErr ? `<p class="err" role="alert">${t(ui.loginErr)}</p>` : ''}
        <button class="btn primary" ${ui.busy ? 'disabled' : ''}>${ui.busy ? t('encrypting') : t('continue')}</button>
      </form>
      <p class="lockline">🔒 ${t('register_privacy')}</p>
    </div>
    ${disclaimer()}
  </main>`;
}
function viewLock() {
  return `<main class="auth"><div class="auth-card">
    ${logo(true)}
    <h1>${t('locked')}</h1>
    <p class="muted">${t('locked_sub', { min: sec.IDLE_LOCK_MIN })}</p>
    <form data-form="unlock" class="stack">
      <input type="hidden" name="u" value="${esc(ui.locked.username)}">
      <label><span>${t('password_for')} <b>${esc(ui.locked.username)}</b></span><input name="p" type="password" autocomplete="current-password" required autofocus>
        ${DEMO_USERS.some(d => d.username === ui.locked.username) ? `<span class="hint">${t('demo_pw')}: ${esc(DEMO_USERS.find(d => d.username === ui.locked.username).password)}</span>` : ''}</label>
      ${ui.loginErr ? `<p class="err" role="alert">${t(ui.loginErr)}</p>` : ''}
      <button class="btn primary">${t('unlock')}</button>
    </form>
    <button class="link" data-act="lock-switch">${t('other_user')}</button>
  </div></main>`;
}

// ── Onboarding: role → segments → install (target: < 2 minutes) ────
function viewOnboarding() {
  const p = P(), s = ui.onbStep;
  const dots = [0, 1, 2, 3].map(i => `<span class="dot ${i <= s ? 'on' : ''}"></span>`).join('');
  let body = '';
  if (s === 0) body = `
    <h1>${t('hi', { name: esc(p.name.split(' ')[0]) })}</h1>
    <p class="muted">${t('onb_role')}</p>
    <div class="choices">${ROLES.map(r => `
      <button class="choice ${p.role === r.id ? 'on' : ''}" data-act="set-role" data-id="${r.id}" aria-pressed="${p.role === r.id}">${L(r)}</button>`).join('')}
    </div>
    <button class="btn primary" data-act="onb-next">${t('continue')}</button>`;
  if (s === 1) body = `
    <h1>${t('onb_seg_title')}</h1>
    <p class="muted">${t('onb_seg')}</p>
    <div class="choices">${SEGMENTS.map(g => `
      <button class="choice ${p.segments.includes(g.id) ? 'on' : ''}" data-act="toggle-seg" data-id="${g.id}" aria-pressed="${p.segments.includes(g.id)}">${L(g)}</button>`).join('')}
    </div>
    <button class="btn primary" data-act="onb-next" ${p.segments.length ? '' : 'disabled'}>${t('continue')}</button>`;
  if (s === 2) body = `
    <h1>${t('onb_market_title')}</h1>
    <p class="muted">${t('onb_market')}</p>
    <div class="choices compact">${MARKETS.map(m => `
      <button class="choice ${marketOf(p.office) === m.id ? 'on' : ''}" data-act="set-market" data-id="${m.id}" aria-pressed="${marketOf(p.office) === m.id}">${L(m)}</button>`).join('')}
    </div>
    <button class="btn primary" data-act="onb-next">${t('continue')}</button>`;
  if (s === 3) body = `
    <h1>${t('install_title')}</h1>
    <p class="muted">${t('install_sub')}</p>
    ${installBlock()}
    <button class="btn primary" data-act="onb-done">${t('open_feed')}</button>`;
  return `<main class="auth"><div class="auth-top"><span class="dots">${dots}</span>${langBtn()}</div>
    <div class="auth-card onb">${body}</div>${disclaimer()}</main>`;
}

// iPhone: Safari and the home-screen app have separate storage, so install first.
function iosFirst() {
  if (!isIOS() || standalone()) return '';
  return `<div class="ios-first" role="note"><b>📲 ${t('ios_first_t')}</b><span class="small">${t('ios_first')}</span>
    <ol class="small"><li>${t('ios_1')} <span class="kbd">${SHARE_ICON}</span></li><li>${t('ios_2')}</li><li>${t('ios_3')}</li></ol></div>`;
}
function installBlock() {
  if (standalone()) return `<div class="note ok">✓ ${t('already_installed')}</div>`;
  if (installEvt) return `<button class="btn big" data-act="install">⬇ ${t('install_now')}</button>`;
  if (isAndroid()) return `<ol class="steps"><li>${t('and_1')} <span class="kbd">⋮</span></li><li>${t('and_2')}</li></ol>`;
  if (isIOS()) return `<ol class="steps"><li>${t('ios_1')} <span class="kbd">${SHARE_ICON}</span></li><li>${t('ios_2')} <span class="kbd">＋</span></li></ol>`;
  return `<ol class="steps"><li>${t('desk_1')}</li><li>${t('desk_2')}</li></ol>
    <p class="small muted">${t('desk_qr')}</p>
    <img class="qr" src="qr.svg" alt="QR code">`;
}

// ── App shell ───────────────────────────────────────────────────────
function shell() {
  const prof = P();
  const nav = [
    ['feed', '▤', t('nav_feed')], ['digest', '⏱', t('nav_digest')], ['meet', '◎', t('nav_meet')], ['week', '▦', t('nav_week')],
    ...(posts.canPost(prof) ? [['post', '✎', t('nav_post')]] : []),
    ['settings', '⚙', t('nav_settings')],
  ];
  const view = { feed: viewFeed, detail: viewDetail, digest: viewDigest, meet: viewMeet, huddle: viewHuddle, week: viewWeek, post: viewPost, settings: viewSettings }[ui.view] || viewFeed;
  const initials = prof.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  return `<div class="shell">
    <header class="top">
      ${logo()}<div class="brand"><b>SEB Pulse</b><span>${t('region_west')} · ${esc(marketName(prof.office))}</span></div>
      ${langBtn()}
      <button class="avatar" data-act="nav" data-v="settings" aria-label="${t('nav_settings')}" title="${esc(prof.name)} – ${t('only_you')}">${esc(initials)}</button>
    </header>
    <nav class="tabs" aria-label="Main">${nav.map(([id, ic, label]) => `
      <button data-act="nav" data-v="${id}" aria-label="${label}" class="${ui.view === id || (id === 'feed' && ui.view === 'detail') ? 'on' : ''}" ${ui.view === id ? 'aria-current="page"' : ''}>
        <span aria-hidden="true">${ic}</span><span>${label}</span></button>`).join('')}
    </nav>
    <main class="content" id="main">${view()}</main>
  </div>`;
}

// ── Feed ────────────────────────────────────────────────────────────
function impactWidget() {
  const s = weekStats(), acts = openActions();
  const urgentUnread = posts.list(sec.me()).filter(p => p.status === 'published' && p.urgency === 'urgent' && posts.relevant(p, P()) && !V().read[p.id]).length;
  return `<section class="impact" aria-label="${t('impact_title')}">
    <div class="impact-main">
      <span class="small">${t('impact_title')}</span>
      <b class="big-num">${s.saved}<small> min</small></b>
      <span class="small">${t('impact_sub', { n: num(s.saved / 60) })}</span>
      ${s.meetSaved ? `<button class="impact-meet small" data-act="nav" data-v="meet">◎ ${t('impact_meet', { m: hm(s.meetSaved) })} →</button>` : ''}
    </div>
    <div class="impact-grid">
      <div><b>${s.reads}</b><span>${t('stat_read')}</span></div>
      <div><b>${s.acts}</b><span>${t('stat_actioned')}</span></div>
      <button data-act="filter-urgent"><b class="${urgentUnread ? 'red' : ''}">${urgentUnread}</b><span>${t('stat_urgent')}</span></button>
      <button data-act="nav" data-v="week"><b>${acts.length}</b><span>${t('stat_open')}</span></button>
    </div>
    <button class="info-btn" data-act="impact-info" aria-label="${t('how_calc')}">ⓘ</button>
  </section>`;
}

function card(p) {
  const read = !!V().read[p.id], done = !!V().actioned[p.id], c = catOf(p.category);
  const due = p.action && !done ? daysUntil(p.action.due) : null;
  return `<article class="card u-${p.urgency} ${read ? 'read' : ''}">
    <button class="card-hit" data-act="open" data-id="${p.id}" aria-label="${esc(L(p.title))}"></button>
    <div class="meta">
      <span class="tag c-${p.category}">${c.icon} ${L(c)}</span>
      ${p.urgency !== 'info' ? `<span class="urg ${p.urgency}">${t('u_' + p.urgency)}</span>` : ''}
      ${p.sample ? `<span class="tag sample">${t('sample')}</span>` : ''}
      <span class="grow"></span>
      ${read ? `<span class="small muted">✓ ${t('read')}</span>` : '<span class="unread-dot" title="Unread"></span>'}
    </div>
    <h3>${esc(L(p.title))}</h3>
    <p class="summary">${esc(L(p.summary))}</p>
    <p class="for-you"><b>${t('for_you')}:</b> ${esc(L(p.impact))}</p>
    ${p.action ? `<div class="flag ${done ? 'done' : due !== null && due <= 7 ? 'soon' : ''}">${done ? '✓' : '⚑'} ${esc(L(p.action))}
      <span>${done ? t('done') : due < 0 ? t('overdue') : t('due_in', { d: fmtDate(p.action.due), n: due })}</span></div>` : ''}
    <div class="src small muted">${esc(p.source.name)} · ${fmtDate(p.date)} · ${p.readMinutes} min</div>
  </article>`;
}

function viewFeed() {
  const items = feedItems();
  return `${impactWidget()}
    <div class="seg-toggle" role="tablist">
      <button role="tab" aria-selected="${ui.scope === 'mine'}" class="${ui.scope === 'mine' ? 'on' : ''}" data-act="scope" data-s="mine">${t('my_feed')}</button>
      <button role="tab" aria-selected="${ui.scope === 'all'}" class="${ui.scope === 'all' ? 'on' : ''}" data-act="scope" data-s="all">${t('all_news')}</button>
    </div>
    <p class="small muted scope-note">${ui.scope === 'mine' ? t('mine_note', { segs: P().segments.map(segName).join(', '), role: roleName(P().role), m: marketName(P().office) }) : t('all_note')}</p>
    <div class="search"><span aria-hidden="true">⌕</span><input type="search" data-input="q" value="${esc(ui.q)}" placeholder="${t('search_ph')}" aria-label="${t('search_ph')}"></div>
    <div class="chips" role="group" aria-label="${t('categories')}">
      <button class="chip ${!ui.cat && !ui.urgentOnly ? 'on' : ''}" data-act="cat" data-c="">${t('all')}</button>
      ${CATEGORIES.map(c => `<button class="chip ${ui.cat === c.id ? 'on' : ''}" data-act="cat" data-c="${c.id}">${c.icon} ${L(c)}</button>`).join('')}
      <button class="chip urgent ${ui.urgentOnly ? 'on' : ''}" data-act="urgent-only">${t('u_urgent')}</button>
    </div>
    <p class="sr-only" role="status" id="result-count">${t('results', { n: items.length })}</p>
    <div class="feed">${items.length ? items.map(card).join('') : `<p class="empty">${t('no_results')}</p>`}</div>`;
}

// ── Detail ──────────────────────────────────────────────────────────
function viewDetail() {
  const p = posts.get(ui.postId, sec.me());
  if (!p) return `<p class="empty">${t('not_found')}</p>`;
  const c = catOf(p.category), done = !!V().actioned[p.id], note = V().notes[p.id] || '';
  const inCal = V().calendar.added.some(a => a.postId === p.id);
  return `<button class="link back" data-act="nav" data-v="feed">← ${t('back_feed')}</button>
  <article class="detail u-${p.urgency}">
    <div class="meta"><span class="tag c-${p.category}">${c.icon} ${L(c)}</span>
      <span class="urg ${p.urgency}">${t('u_' + p.urgency)}</span>
      ${p.sample ? `<span class="tag sample">${t('sample')}</span>` : ''}</div>
    <h1>${esc(L(p.title))}</h1>
    <p class="src small muted">${esc(p.source.name)} · ${fmtDate(p.date)}${p.segments?.length ? ' · ' + p.segments.map(segName).join(', ') : ''}${p.markets?.length ? ' · 📍 ' + p.markets.map(marketName).join(', ') : ''}</p>
    ${OWNERS[p.category] ? `<p class="owner small">👤 ${t('owner')}: <b>${esc(L(OWNERS[p.category]))}</b></p>` : ''}
    ${p.meetingId ? `<p class="note small">◎ ${t('replaces_meeting', { m: esc(L((MEETINGS.find(x => x.id === p.meetingId) || {}).title)) })}</p>` : ''}
    <h2 class="h-sm">${t('ai_summary')}</h2>
    <p>${esc(L(p.summary))}</p>
    <div class="callout"><h2 class="h-sm">${t('what_means')}</h2><p>${esc(L(p.impact))}</p></div>
    ${p.action ? `<div class="action-box ${done ? 'done' : ''}">
      <div><span class="small muted">${t('action_item')}</span><b>⚑ ${esc(L(p.action))}</b><span class="small">${t('deadline')}: ${fmtDate(p.action.due)}</span></div>
      <div class="row wrap">
        <button class="btn ${done ? '' : 'primary'}" data-act="toggle-done" data-id="${p.id}">${done ? '↺ ' + t('reopen') : '✓ ' + t('mark_done')}</button>
        <button class="btn" data-act="add-cal" data-id="${p.id}" ${inCal ? 'disabled' : ''}>${inCal ? '✓ ' + t('in_calendar') : '＋ ' + t('add_calendar')}</button>
      </div></div>` : ''}
    ${p.attachments?.length ? `<h2 class="h-sm">${t('attachments')}</h2><ul class="files">${p.attachments.map(a => `<li>📎 ${esc(a.name)} <span class="muted small">${esc(a.size || '')} · ${t('mock_file')}</span></li>`).join('')}</ul>` : ''}
    ${p.source.url ? `<p><a class="btn ghost" href="${esc(p.source.url)}" target="_blank" rel="noopener">${t('open_source')} ↗</a></p>` : ''}
    <label class="note-label">${t('private_note')} <span class="lock-tag">🔒 ${t('only_you')}</span>
      <textarea data-input="note" data-id="${p.id}" rows="3" placeholder="${t('note_ph')}">${esc(note)}</textarea></label>
    <div class="row"><button class="link" data-act="toggle-read" data-id="${p.id}">${V().read[p.id] ? t('mark_unread') : t('mark_read')}</button></div>
  </article>`;
}

// ── Digest: the 3-minute update ─────────────────────────────────────
function digestItems() {
  const prof = P(), weekly = ui.digestMode === 'weekly';
  const since = Date.now() - (weekly ? 7 : 3) * 864e5;  // daily = last few days for the demo
  let items = posts.list(sec.me()).filter(p => p.status === 'published' && posts.relevant(p, prof) && !V().read[p.id]);
  items.sort((a, b) => posts.score(b, prof, V().read) - posts.score(a, prof, V().read));
  // Fill a 3-minute (or 10-minute weekly) reading budget, most important first.
  const budget = weekly ? 10 : 3, out = []; let used = 0;
  for (const p of items) {
    const recentOrUrgent = new Date(p.date) >= since || p.urgency !== 'info' || weekly;
    if (!recentOrUrgent) continue;
    const cost = Math.min(p.readMinutes, 1) * 0.6; // digest shows the short version
    if (used + cost > budget) break;
    out.push(p); used += cost;
  }
  return { items: out, minutes: Math.max(1, Math.round(used)) };
}
function viewDigest() {
  const { items, minutes } = digestItems();
  const slot = V().calendar.provider ? integ.bestDigestSlot(events()) : null;
  return `<h1 class="page-title">${t('digest_title')}</h1>
    ${P().role === 'teamlead' ? `<button class="btn huddle-btn" data-act="huddle-start">▶ ${t('huddle_start')}</button>` : ''}
    <div class="seg-toggle">
      <button class="${ui.digestMode === 'daily' ? 'on' : ''}" data-act="digest-mode" data-m="daily">${t('daily')}</button>
      <button class="${ui.digestMode === 'weekly' ? 'on' : ''}" data-act="digest-mode" data-m="weekly">${t('weekly')}</button>
    </div>
    <div class="slot">${V().calendar.provider
      ? (slot ? `⏱ ${t('best_time', { from: fmtTime(slot.start), to: fmtTime(slot.end), day: integ.ymd(slot.start) === integ.ymd(new Date()) ? t('today') : fmtDay(slot.start) })}` : t('no_gap'))
      : `<button class="link" data-act="nav" data-v="settings">▦ ${t('connect_cal_for_slot')}</button>`}</div>
    ${items.length ? `<p class="muted">${t('digest_sub', { n: items.length, m: minutes })}</p>
    <ol class="digest">${items.map(p => `<li class="u-${p.urgency}">
      <div class="meta"><span class="tag c-${p.category}">${L(catOf(p.category))}</span>${p.urgency !== 'info' ? `<span class="urg ${p.urgency}">${t('u_' + p.urgency)}</span>` : ''}</div>
      <b>${esc(L(p.title))}</b>
      <p>${esc(L(p.impact))}</p>
      ${p.action ? `<p class="flag-inline">⚑ ${esc(L(p.action))} · ${fmtDate(p.action.due)}</p>` : ''}
      <button class="link small" data-act="open" data-id="${p.id}">${t('read_more')} →</button></li>`).join('')}</ol>
    <div class="row wrap">
      <button class="btn primary" data-act="digest-done">✓ ${t('digest_done')}</button>
      ${V().email.verified ? `<button class="btn" data-act="digest-mail">✉ ${t('email_digest')}</button>` : `<button class="btn ghost" data-act="nav" data-v="settings">✉ ${t('connect_email_first')}</button>`}
    </div>` : `<div class="note ok">✓ ${t('digest_empty')}</div>`}`;
}

// ── Week ahead ──────────────────────────────────────────────────────
function viewWeek() {
  const acts = openActions();
  const added = V().calendar.added;
  const myMeet = meet.thisWeek().filter(m => meetingChoice(m) === 'live');
  if (!V().calendar.provider) {
    return `<h1 class="page-title">${t('week_title')}</h1>
      <div class="empty-cta"><p>${t('week_connect')}</p><button class="btn primary" data-act="nav" data-v="settings">▦ ${t('connect_calendar')}</button></div>
      <h2 class="h-sm">${t('upcoming_deadlines')}</h2>${deadlineList(acts)}`;
  }
  const ev = events();
  const days = [];
  for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate() + i); days.push(d); }
  let clientTotal = 0, internalTotal = 0;
  const html = days.map(d => {
    const key = integ.ymd(d);
    const items = [];
    for (const e of ev.filter(e => integ.ymd(e.start) === key)) {
      if (e.kind === 'client') clientTotal += (e.end - e.start) / 60e3;
      items.push({ at: e.start, h: `<li class="ev ${e.kind}" data-tag="${t('client_tag')}"><span class="time">${fmtTime(e.start)}</span>${esc(L(e.title))}</li>` });
    }
    for (const m of myMeet.filter(m => integ.ymd(m.startAt) === key)) {
      internalTotal += m.minutes;
      const clash = meet.collisions(m, ev);
      items.push({ at: m.startAt, h: `<li class="ev meeting ${clash.length ? 'clash' : ''}"><span class="time">${fmtTime(m.startAt)}</span>
        <span>◎ ${esc(L(m.title))}${clash.length ? `<br><span class="small">⚠ ${t('clash', { c: esc(L(clash[0].title)) })}</span>` : ''}</span></li>` });
    }
    const win = meet.infoWindowOn(d);
    if (win) items.push({ at: win.start, h: `<li class="ev window"><span class="time">${fmtTime(win.start)}</span>🛡 ${t('info_window_line', { to: fmtTime(win.end) })}</li>` });
    for (const p of acts.filter(p => p.action.due === key)) items.push({ at: new Date(key + 'T23:00'), h: `<li class="ev deadline"><span class="time">⚑</span><button class="link" data-act="open" data-id="${p.id}">${esc(L(p.action))}</button></li>` });
    for (const a of added.filter(a => a.date === key && !acts.some(p => p.id === a.postId && p.action.due === key))) items.push({ at: new Date(key + 'T23:00'), h: `<li class="ev deadline"><span class="time">⚑</span>${esc(a.title)}</li>` });
    if (!items.length) return '';
    const gap = integ.gaps(ev.concat(myMeet.map(m => ({ start: m.startAt, end: m.endAt }))), d, 15)[0];
    if (gap) items.push({ at: gap.start, h: `<li class="ev gap"><span class="time">${fmtTime(gap.start)}</span>${t('gap_digest', { m: Math.round((gap.end - gap.start) / 60e3) })}</li>` });
    items.sort((a, b) => a.at - b.at);
    const cMin = ev.filter(e => e.kind === 'client' && integ.ymd(e.start) === key).reduce((s, e) => s + (e.end - e.start) / 60e3, 0);
    return `<section class="day"><h2>${i18nDay(d)} <span class="small muted">· ${t('client_time', { h: num(cMin / 60) })}</span></h2><ul>${items.map(x => x.h).join('')}</ul></section>`;
  }).join('');
  return `<h1 class="page-title">${t('week_title')}</h1>
    <p class="small muted">${t('week_sub', { p: providerName() })}</p>
    <div class="balance"><div><b>${num(clientTotal / 60)} h</b><span>${t('bal_client')}</span></div>
      <div><b>${num(internalTotal / 60)} h</b><span>${t('bal_internal')}</span></div>
      <button data-act="nav" data-v="meet"><b>${hm(meetingsSaved())}</b><span>${t('bal_saved')}</span></button></div>
    ${html}
    <h2 class="h-sm">${t('later_deadlines')}</h2>${deadlineList(acts.filter(p => daysUntil(p.action.due) > 6))}`;
}

// ── Meeting guide ───────────────────────────────────────────────────
function viewMeet() {
  const prof = P(), ev = events();
  const rows = meet.thisWeek().map(m => ({ m, tr: meet.triage(m, prof), c: meetingChoice(m) }));
  const shown = ui.meetScope === 'mine' ? rows.filter(r => r.tr.level !== 'skip') : rows;
  const count = lvl => rows.filter(r => r.tr.level === lvl).length;
  const w = REGION_POLICY.infoWindow;
  let lastDay = '';
  const cards = shown.map(({ m, tr, c }) => {
    const dayKey = integ.ymd(m.startAt);
    const head = dayKey !== lastDay ? `<h2 class="h-sm">${i18nDay(m.startAt)}</h2>` : '';
    lastDay = dayKey;
    const clash = c === 'live' ? meet.collisions(m, ev) : [];
    const outside = c === 'live' && m.weekday !== 1 && !meet.inInfoWindow(m);
    const sum = summaryPostFor(m.id);
    return `${head}<article class="mcard lvl-${tr.level}">
      <div class="meta"><span class="mbadge ${tr.level}">${t('lvl_' + tr.level)}</span>
        <span class="small muted">${fmtTime(m.startAt)}–${fmtTime(m.endAt)} · ${hm(m.minutes)}</span></div>
      <h3>${esc(L(m.title))}</h3>
      <p class="small muted">${esc(L(m.organiser))} · ${m.format === 'online' ? '💻 ' + t('online') : '🏢 ' + t('onsite')} · ${t('attendees', { n: m.attendees.toLocaleString(lang() === 'sv' ? 'sv-SE' : 'en-GB') })}</p>
      <p class="small">${esc(L(m.purpose))}</p>
      <p class="why small"><b>${t('why')}:</b> ${t(tr.why, { role: roleName(prof.role) })}</p>
      ${clash.length ? `<p class="warn-line small">⚠ ${t('clash', { c: esc(L(clash[0].title)) })} (${fmtTime(clash[0].start)})</p>` : ''}
      ${outside ? `<p class="warn-line small">🛡 ${t('outside_window', { day: weekdayName(w.weekday), from: w.start, to: w.end })}</p>` : ''}
      <div class="choice-row" role="group" aria-label="${t('your_choice')}">
        ${['live', 'summary', 'skip'].map(k => `<button class="${c === k ? 'on' : ''}" data-act="meet-choice" data-id="${m.id}" data-c="${k}" aria-pressed="${c === k}">${t('ch_' + k)}</button>`).join('')}
      </div>
      ${sum ? `<button class="link small" data-act="open" data-id="${sum.id}">▶ ${t('read_summary')}</button>` : (m.oneWay ? `<p class="small muted">${t('summary_promise')}</p>` : '')}
    </article>`;
  }).join('');
  return `<h1 class="page-title">${t('meet_title')} <button class="info-inline" data-act="meet-info" aria-label="${t('meet_why_title')}">ⓘ</button></h1>
    <p class="small muted">${t('meet_sub')}</p>
    <div class="meet-sum">
      <div><b>${count('live')}</b><span>${t('lvl_live')}</span></div>
      <div><b>${count('optional')}</b><span>${t('lvl_optional')}</span></div>
      <div><b>${count('summary')}</b><span>${t('lvl_summary')}</span></div>
      <div><b>${count('skip')}</b><span>${t('lvl_skip')}</span></div>
    </div>
    <div class="saved-line">⏱ ${t('meet_saved', { m: hm(meetingsSaved()) })}</div>
    <div class="note small">🛡 ${t('policy_note', { day: weekdayName(w.weekday), from: w.start, to: w.end })}</div>
    <div class="row wrap">
      <div class="seg-toggle"><button class="${ui.meetScope === 'mine' ? 'on' : ''}" data-act="meet-scope" data-s="mine">${t('my_meetings')}</button><button class="${ui.meetScope === 'all' ? 'on' : ''}" data-act="meet-scope" data-s="all">${t('all_meetings')}</button></div>
      <button class="btn small ghost" data-act="meet-reset">↺ ${t('follow_suggestions')}</button>
    </div>
    ${cards || `<p class="empty">${t('none')}</p>`}
    <section class="panel roles">
      <h2>👥 ${t('who_does_what')}</h2>
      <ul class="role-list">
        <li><b>${t('r_editor')}</b> ${t('r_editor_d')}</li>
        <li><b>${t('r_compliance')}</b> ${t('r_compliance_d')}</li>
        <li><b>${t('r_teamlead')}</b> ${t('r_teamlead_d')}</li>
        <li><b>${t('r_organiser')}</b> ${t('r_organiser_d')}</li>
        <li><b>${t('r_advisor')}</b> ${t('r_advisor_d')}</li>
      </ul>
    </section>`;
}

// ── Team-lead huddle: the 3-minute update as a 10-minute Monday meeting ──
function viewHuddle() {
  const prof = P();
  const items = posts.list(sec.me()).filter(p => p.status === 'published' && posts.relevant(p, prof))
    .sort((a, b) => posts.score(b, prof, {}) - posts.score(a, prof, {})).slice(0, 5);
  const i = Math.min(ui.huddleIdx, items.length - 1), p = items[i];
  if (!p) return `<p class="empty">${t('none')}</p>`;
  return `<button class="link back" data-act="nav" data-v="digest">← ${t('nav_digest')}</button>
    <div class="huddle">
      <p class="small muted">${t('huddle_title')} · ${i + 1} / ${items.length}</p>
      <div class="meta"><span class="tag c-${p.category}">${L(catOf(p.category))}</span>${p.urgency !== 'info' ? `<span class="urg ${p.urgency}">${t('u_' + p.urgency)}</span>` : ''}</div>
      <h1>${esc(L(p.title))}</h1>
      <p class="big-text">${esc(L(p.impact))}</p>
      ${p.action ? `<div class="action-box"><b>⚑ ${esc(L(p.action))}</b><span class="small">${t('deadline')}: ${fmtDate(p.action.due)}</span><span class="small muted">${t('huddle_who')}</span></div>` : ''}
      ${OWNERS[p.category] ? `<p class="owner small">👤 ${t('owner')}: ${esc(L(OWNERS[p.category]))}</p>` : ''}
      <div class="row"><button class="btn" data-act="huddle-prev" ${i === 0 ? 'disabled' : ''}>← ${t('prev')}</button>
        <button class="btn primary" data-act="huddle-next" ${i === items.length - 1 ? 'disabled' : ''}>${t('next')} →</button></div>
    </div>`;
}
const i18nDay = d => (integ.ymd(d) === integ.ymd(new Date()) ? t('today') + ' · ' : '') + fmtDay(d);
const providerName = () => integ.CAL_PROVIDERS.find(p => p.id === V().calendar.provider)?.name || '';
function deadlineList(acts) {
  if (!acts.length) return `<p class="muted">${t('none')}</p>`;
  return `<ul class="deadlines">${acts.map(p => `<li><span class="due">${fmtDate(p.action.due)}</span>
    <button class="link" data-act="open" data-id="${p.id}">${esc(L(p.action))}</button></li>`).join('')}</ul>`;
}

// ── Post / approvals ────────────────────────────────────────────────
const STAGES = ['draft', 'review', 'approved', 'published'];
function stepper(status) {
  const i = STAGES.indexOf(status);
  return `<ol class="stepper">${STAGES.map((s, j) => `<li class="${j < i ? 'past' : j === i ? 'now' : ''}">${t('st_' + s)}</li>`).join('')}</ol>`;
}
function viewPost() {
  const user = sec.me(), prof = P();
  if (!posts.canPost(prof)) return `<p class="empty">${t('no_post_rights')}</p>`;
  const all = posts.list(user);
  const mine = all.filter(p => p.authorId === user.id);
  const queue = posts.canApprove(prof) ? all.filter(p => p.authorId !== user.id && (p.status === 'review' || p.status === 'approved')) : [];
  return `<h1 class="page-title">${t('post_title')}</h1>
    <p class="small muted">${t('post_sub')}</p>
    ${ui.composeOpen ? composeForm() : `<button class="btn primary" data-act="compose">✎ ${t('new_post')}</button>`}
    ${posts.canApprove(prof) ? `<h2 class="h-sm">${t('approval_queue')} (${queue.length})</h2>
      ${queue.length ? queue.map(p => postRow(p, true)).join('') : `<p class="muted">${t('queue_empty')}</p>`}` : ''}
    <h2 class="h-sm">${t('my_posts')}</h2>
    ${mine.length ? mine.map(p => postRow(p, false)).join('') : `<p class="muted">${t('none')}</p>`}`;
}
function postRow(p, approver) {
  const user = sec.me();
  const btns = [];
  if (!approver && p.status === 'draft') btns.push(`<button class="btn small primary" data-act="wf" data-op="submit" data-id="${p.id}">${t('submit_review')}</button>`,
    `<button class="btn small ghost" data-act="wf" data-op="remove" data-id="${p.id}">${t('delete')}</button>`);
  if (approver && p.status === 'review') btns.push(`<button class="btn small primary" data-act="wf" data-op="approve" data-id="${p.id}">✓ ${t('approve')}</button>`,
    `<button class="btn small ghost" data-act="wf" data-op="reject" data-id="${p.id}">${t('send_back')}</button>`);
  if (p.status === 'approved' && (p.authorId === user.id || posts.canApprove(P()))) btns.push(`<button class="btn small primary" data-act="wf" data-op="publish" data-id="${p.id}">${t('publish')}</button>`);
  return `<div class="post-row u-${p.urgency}">
    <div class="meta"><span class="tag c-${p.category}">${L(catOf(p.category))}</span><span class="urg ${p.urgency}">${t('u_' + p.urgency)}</span>
      <span class="grow"></span><span class="small muted">${esc(p.author)}${p.authorRole ? ' · ' + roleName(p.authorRole) : ''}</span></div>
    <b>${esc(L(p.title))}</b>
    ${stepper(p.status)}
    <p class="small muted">${t('targets')}: ${p.segments.map(segName).join(', ')}${p.attachments?.length ? ' · 📎 ' + p.attachments.length : ''}</p>
    <div class="row wrap">${btns.join('')}${p.status === 'published' ? `<button class="btn small ghost" data-act="open" data-id="${p.id}">${t('view')}</button>` : ''}</div>
  </div>`;
}
function composeForm() {
  return `<form data-form="compose" class="stack compose">
    <label>${t('f_title')}<input name="title" required maxlength="120" autofocus></label>
    <label>${t('f_summary')}<textarea name="summary" rows="3" required maxlength="600"></textarea></label>
    <label>${t('f_impact')}<textarea name="impact" rows="2" required maxlength="400"></textarea></label>
    <div class="grid2">
      <label>${t('f_category')}<select name="category">${CATEGORIES.map(c => `<option value="${c.id}">${L(c)}</option>`).join('')}</select></label>
      <label>${t('f_urgency')}<select name="urgency">${['info', 'important', 'urgent'].map(u => `<option value="${u}">${t('u_' + u)}</option>`).join('')}</select></label>
    </div>
    <fieldset><legend>${t('f_segments')}</legend><div class="row wrap">
      ${SEGMENTS.map(s => `<label class="check"><input type="checkbox" name="seg" value="${s.id}" checked> ${L(s)}</label>`).join('')}</div></fieldset>
    <div class="grid2">
      <label>${t('f_action')}<input name="action" maxlength="120" placeholder="${t('optional')}"></label>
      <label>${t('f_due')}<input name="due" type="date"></label>
    </div>
    <label>${t('f_files')}<input name="files" type="file" multiple><span class="hint">${t('files_hint')}</span></label>
    <div class="row"><button class="btn primary">${t('save_draft')}</button><button type="button" class="btn ghost" data-act="compose-cancel">${t('cancel')}</button></div>
  </form>`;
}

// ── Settings: profile, email, calendar, privacy ─────────────────────
function viewSettings() {
  const v = V(), p = v.profile, e = v.email;
  const prov = e.address ? integ.detectProvider(e.address) : null;
  return `<h1 class="page-title">${t('nav_settings')}</h1>
  <section class="panel">
    <h2>${t('profile')}</h2>
    <p><b>${esc(p.name)}</b> · ${roleName(p.role)} · ${esc(marketName(p.office))}</p>
    <label>${t('market')}<select data-input="market">${MARKETS.map(m => `<option value="${m.id}" ${m.id === marketOf(p.office) ? 'selected' : ''}>${L(m)}</option>`).join('')}</select></label>
    <label>${t('role')}<select data-input="role">${ROLES.map(r => `<option value="${r.id}" ${r.id === p.role ? 'selected' : ''}>${L(r)}</option>`).join('')}</select></label>
    <p class="small muted">${t('segments')}</p>
    <div class="choices compact">${SEGMENTS.map(g => `<button class="choice ${p.segments.includes(g.id) ? 'on' : ''}" data-act="toggle-seg" data-id="${g.id}" aria-pressed="${p.segments.includes(g.id)}">${L(g)}</button>`).join('')}</div>
  </section>

  <section class="panel" id="email">
    <h2>✉ ${t('email_title')}</h2>
    ${e.verified ? `<p class="note ok">✓ ${t('email_connected', { a: esc(e.address), p: prov.name })}</p>
      <fieldset><legend>${t('email_what')}</legend>
        ${['daily', 'urgent', 'weekly', 'scan'].map(k => `<label class="switch"><input type="checkbox" data-input="eprefs" data-k="${k}" ${e.prefs[k] ? 'checked' : ''}><span>${t('ep_' + k)}</span></label>`).join('')}
      </fieldset>
      ${e.prefs.scan ? `<p class="small muted">${t('scan_note')}: ${integ.SCANNABLE.map(s => s.label).join(', ')}</p>` : ''}
      <div class="row wrap"><button class="btn" data-act="test-mail">${t('send_test')}</button><button class="btn ghost" data-act="email-disconnect">${t('disconnect')}</button></div>`
    : ui.emailCode ? `<form data-form="verify" class="stack">
        <p>${t('code_sent', { a: esc(ui.emailPending) })}</p>
        <div class="sim-inbox" aria-label="${t('sim_inbox')}"><span class="small muted">${t('sim_inbox')}</span><b>SEB Pulse &lt;no-reply@pulse.prototype&gt;</b><span>${t('sim_mail', { c: ui.emailCode })}</span></div>
        <label>${t('code')}<input name="code" inputmode="numeric" maxlength="6" pattern="\\d{6}" required autofocus></label>
        <div class="row"><button class="btn primary">${t('verify')}</button><button type="button" class="btn ghost" data-act="email-cancel">${t('cancel')}</button></div>
      </form>`
    : `<form data-form="email" class="stack">
        <p class="small muted">${t('email_sub')}</p>
        <label>${t('email_addr')}<input name="email" type="email" autocomplete="email" placeholder="name@seb.se" required></label>
        <button class="btn primary">${t('send_code')}</button>
      </form>`}
    <p class="lockline small">🔒 ${t('cred_encrypted')}</p>
  </section>

  <section class="panel" id="calendar">
    <h2>▦ ${t('cal_title')}</h2>
    ${v.calendar.provider ? `<p class="note ok">✓ ${t('cal_connected', { p: providerName(), d: fmtDate(v.calendar.connectedAt) })}</p>
      <p class="small muted">${t('cal_uses')}</p>
      <button class="btn ghost" data-act="cal-disconnect">${t('disconnect')}</button>`
    : `<p class="small muted">${t('cal_sub')}</p>
      <div class="row wrap">${integ.CAL_PROVIDERS.map(c => `<button class="btn" data-act="cal-connect" data-p="${c.id}">${esc(c.name)}</button>`).join('')}</div>`}
    <p class="lockline small">🔒 ${t('cred_encrypted')}</p>
  </section>

  <section class="panel">
    <h2>📲 ${t('install_title')}</h2>
    ${installBlock()}
  </section>

  ${privacyPanel()}

  <section class="panel">
    <h2>${t('language')}</h2>
    <div class="seg-toggle"><button class="${lang() === 'en' ? 'on' : ''}" data-act="set-lang" data-l="en">English</button><button class="${lang() === 'sv' ? 'on' : ''}" data-act="set-lang" data-l="sv">Svenska</button></div>
  </section>
  <button class="btn danger-ghost wide" data-act="logout">⎋ ${t('sign_out')}</button>
  ${disclaimer()}`;
}

function privacyPanel() {
  const raw = sec.rawVaultPreview();
  return `<section class="panel privacy" id="privacy">
    <h2>🔒 ${t('privacy_title')}</h2>
    <p>${t('privacy_statement')}</p>
    <ul class="checks">
      <li>${t('pv_1')}</li><li>${t('pv_2')}</li><li>${t('pv_3')}</li><li>${t('pv_4')}</li><li>${t('pv_5')}</li>
    </ul>
    <details><summary>${t('see_stored')}</summary>
      <p class="small muted">${t('stored_expl')}</p>
      <pre class="cipher">${esc(raw.slice(0, 260))}…</pre>
      <p class="small muted" id="session-info">${t('session_loading')}</p>
    </details>
    <div class="row wrap">
      <button class="btn" data-act="export">⬇ ${t('export_data')}</button>
      <button class="btn danger-ghost" data-act="erase">${t('erase_data')}</button>
    </div>
    <div class="note warn small"><b>${t('classification')}</b> ${t('deploy_note')}</div>
  </section>`;
}

// ══════════════════════════════════════════════════════════════════════
// EVENTS
// ══════════════════════════════════════════════════════════════════════
$app.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id;
  sec.touch();
  switch (a) {
    case 'lang': setLang(lang() === 'en' ? 'sv' : 'en'); persistLang(); break;
    case 'set-lang': setLang(b.dataset.l); persistLang(); break;
    case 'to-register': ui.regMode = true; ui.loginErr = ''; break;
    case 'to-login': ui.regMode = false; ui.loginErr = ''; break;
    case 'demo': {
      const d = DEMO_USERS.find(x => x.username === b.dataset.u);
      return doLogin(d.username, d.password);
    }
    case 'lock-switch': await sec.logout(); ui.locked = null; break;
    case 'set-role': P().role = id; save(); break;
    case 'set-market': P().office = id; save(); break;
    case 'meet-choice': V().meetings = { ...(V().meetings || {}), [id]: b.dataset.c }; save(); break;
    case 'meet-scope': ui.meetScope = b.dataset.s; break;
    case 'meet-reset': V().meetings = {}; save(); toast(t('reset_done'), 'ok'); break;
    case 'meet-info': modal(`<h2>${t('meet_why_title')}</h2><p>${t('meet_why_1')}</p><p>${t('meet_why_2')}</p><p class="small muted">${t('meet_why_ref')}</p><button class="btn primary" data-close>OK</button>`); return;
    case 'huddle-start': ui.view = 'huddle'; ui.huddleIdx = 0; window.scrollTo(0, 0); break;
    case 'huddle-next': ui.huddleIdx++; break;
    case 'huddle-prev': ui.huddleIdx = Math.max(0, ui.huddleIdx - 1); break;
    case 'toggle-seg': {
      const s = P().segments; const i = s.indexOf(id);
      if (i >= 0 && s.length === 1 && V().onboarded) { toast(t('pick_segment'), 'err'); return; }
      i >= 0 ? s.splice(i, 1) : s.push(id); save(); break;
    }
    case 'onb-next': ui.onbStep++; break;
    case 'install': if (installEvt) { installEvt.prompt(); await installEvt.userChoice; installEvt = null; } break;
    case 'onb-done': {
      const secs = Math.round((Date.now() - Number(sessionStorage.getItem('pulse:t0'))) / 1000);
      V().onboarded = true; V().stats.setupSeconds = secs; await save();
      ui.view = 'feed'; render();
      if (secs < 1800) toast(t('setup_time', { t: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}` }), 'ok');
      return;
    }
    case 'nav': ui.view = b.dataset.v; ui.composeOpen = false; window.scrollTo(0, 0); break;
    case 'scope': ui.scope = b.dataset.s; break;
    case 'cat': ui.cat = b.dataset.c; ui.urgentOnly = false; break;
    case 'urgent-only': ui.urgentOnly = !ui.urgentOnly; ui.cat = ''; break;
    case 'filter-urgent': ui.urgentOnly = true; ui.cat = ''; ui.scope = 'mine'; break;
    case 'impact-info': modal(`<h2>${t('how_calc')}</h2><p>${t('calc_expl', { r: MIN_PER_READ, a: MIN_PER_ACTION, d: MIN_PER_DIGEST })}</p><button class="btn primary" data-close>OK</button>`); return;
    case 'open':
      ui.postId = id; ui.view = 'detail';
      if (!V().read[id]) { V().read[id] = Date.now(); save(); }
      window.scrollTo(0, 0); break;
    case 'toggle-read': V().read[id] ? delete V().read[id] : (V().read[id] = Date.now()); save(); break;
    case 'toggle-done':
      if (V().actioned[id]) delete V().actioned[id]; else { V().actioned[id] = Date.now(); toast(t('nice_done'), 'ok'); }
      save(); break;
    case 'add-cal': return addToCalendar(id);
    case 'digest-mode': ui.digestMode = b.dataset.m; break;
    case 'digest-done': {
      const { items } = digestItems();
      items.forEach(p => { V().read[p.id] = V().read[p.id] || Date.now(); });
      V().stats.digests.push(Date.now()); await save();
      toast(t('digest_saved'), 'ok'); break;
    }
    case 'digest-mail': case 'test-mail': {
      const { items } = digestItems();
      const list = items.length ? items : feedItems().slice(0, 3);
      location.href = integ.digestMail(V().email.address, list, t, lang());
      return;
    }
    case 'compose': ui.composeOpen = true; break;
    case 'compose-cancel': ui.composeOpen = false; break;
    case 'wf': {
      try {
        posts[b.dataset.op](sec.me(), id);
        toast(t('wf_' + b.dataset.op), 'ok');
      } catch { toast(t('not_allowed'), 'err'); }
      break;
    }
    case 'email-cancel': ui.emailCode = null; break;
    case 'email-disconnect': V().email = { address: '', verified: false, prefs: V().email.prefs }; save(); break;
    case 'cal-connect': return calConsent(b.dataset.p);
    case 'cal-disconnect': V().calendar.provider = ''; V().calendar.connectedAt = null; calCache = null; save(); break;
    case 'export': download('my-seb-pulse-data.json', sec.exportMine(), 'application/json'); return;
    case 'erase':
      modal(`<h2>${t('erase_q')}</h2><p>${t('erase_expl')}</p><div class="row"><button class="btn danger" id="erase-yes">${t('erase_data')}</button><button class="btn ghost" data-close>${t('cancel')}</button></div>`);
      document.getElementById('erase-yes').onclick = async () => { await sec.eraseMine(); closeModal(); ui.view = 'feed'; render(); toast(t('erased')); };
      return;
    case 'logout': await sec.logout(); ui.view = 'feed'; ui.onbStep = 0; calCache = null; break;
    default: return;
  }
  render();
  if (a === 'nav' && b.dataset.v === 'settings') fillSessionInfo();
});

let noteTimer, searchTimer;
$app.addEventListener('input', e => {
  const el = e.target, k = el.dataset.input; if (!k) return;
  sec.touch();
  if (k === 'q') {
    ui.q = el.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      const feed = $app.querySelector('.feed');
      const items = feedItems();
      feed.innerHTML = items.length ? items.map(card).join('') : `<p class="empty">${t('no_results')}</p>`;
      document.getElementById('result-count').textContent = t('results', { n: items.length });
    }, 120);
  }
  if (k === 'note') {
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { const v = el.value.trim(); v ? (V().notes[el.dataset.id] = v) : delete V().notes[el.dataset.id]; save(); }, 400);
  }
});
$app.addEventListener('change', e => {
  const el = e.target, k = el.dataset.input; if (!k) return;
  if (k === 'role') { P().role = el.value; save(); render(); }
  if (k === 'market') { P().office = el.value; save(); render(); }
  if (k === 'eprefs') { V().email.prefs[el.dataset.k] = el.checked; save(); render(); }
});

$app.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, fd = new FormData(f), kind = f.dataset.form;
  if (kind === 'login' || kind === 'unlock') return doLogin(fd.get('u'), fd.get('p'));
  if (kind === 'register') {
    ui.busy = true; ui.loginErr = ''; render();
    try {
      await sec.register(fd.get('u'), fd.get('p'), { name: String(fd.get('n')).trim(), lang: lang() });
      ui.regMode = false; ui.onbStep = 0;
    } catch (err) { ui.loginErr = err.message.startsWith('err_') ? err.message : 'err_generic'; }
    ui.busy = false; render(); return;
  }
  if (kind === 'email') {
    const addr = String(fd.get('email')).trim();
    if (!integ.validEmail(addr)) return toast(t('err_email'), 'err');
    ui.emailPending = addr; ui.emailCode = integ.sendVerificationCode();
    render();
    // Simulated inbox: in production this code arrives by real email.
    return;
  }
  if (kind === 'verify') {
    if (String(fd.get('code')).trim() !== ui.emailCode) return toast(t('wrong_code'), 'err');
    V().email.address = ui.emailPending; V().email.verified = true; V().email.verifiedAt = new Date().toISOString();
    ui.emailCode = null; await save(); render(); toast(t('email_ok'), 'ok'); return;
  }
  if (kind === 'compose') {
    const segs = fd.getAll('seg');
    if (!segs.length) return toast(t('pick_segment'), 'err');
    const files = [...(f.files?.files || [])].map(x => ({ name: x.name, size: Math.round(x.size / 1024) + ' KB' }));
    const two = v => ({ en: v, sv: v });
    const action = String(fd.get('action')).trim(), due = fd.get('due');
    posts.create(sec.me(), {
      title: two(String(fd.get('title')).trim()), summary: two(String(fd.get('summary')).trim()), impact: two(String(fd.get('impact')).trim()),
      category: fd.get('category'), urgency: fd.get('urgency'), segments: segs, roles: [],
      action: action && due ? { en: action, sv: action, due } : undefined,
      attachments: files,
    });
    ui.composeOpen = false; render(); toast(t('draft_saved'), 'ok');
  }
});

async function doLogin(u, p) {
  ui.lastUser = u;
  ui.busy = true; ui.loginErr = ''; render();
  try { await sec.login(u, p); ui.locked = null; ui.view = 'feed'; ui.onbStep = 0; calCache = null; P().lang = lang(); save(); }
  catch { ui.loginErr = 'err_login'; }
  ui.busy = false; render();
}

function calConsent(pid) {
  const prov = integ.CAL_PROVIDERS.find(p => p.id === pid);
  modal(`<div class="consent">
    <p class="small muted">${t('consent_from', { p: esc(prov.name) })}</p>
    <h2>${t('consent_title')}</h2>
    <ul class="checks">${prov.scopes.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
    <p class="small">${t('consent_not')}</p>
    <div class="row"><button class="btn primary" id="consent-yes">${t('allow')}</button><button class="btn ghost" data-close>${t('cancel')}</button></div>
  </div>`);
  document.getElementById('consent-yes').onclick = async () => {
    // Real: OAuth 2.0 + PKCE redirect; token stored only in this user's encrypted vault.
    V().calendar.provider = pid; V().calendar.connectedAt = new Date().toISOString();
    V().calendar.token = 'mock-' + crypto.getRandomValues(new Uint32Array(2)).join('');
    calCache = null; await save(); closeModal(); render(); toast(t('cal_ok'), 'ok');
  };
}

async function addToCalendar(id) {
  const p = posts.get(id, sec.me()); if (!p?.action) return;
  const title = L(p.action);
  V().calendar.added.push({ postId: id, title, date: p.action.due });
  await save();
  // Always hand over a real .ics so it works in Outlook / Google / Apple today.
  download(`${id}.ics`, integ.ics(title, p.action.due, `${L(p.title)}\n${L(p.impact)}`), 'text/calendar');
  toast(V().calendar.provider ? t('cal_added', { p: providerName() }) : t('ics_added'), 'ok');
  render();
}

async function fillSessionInfo() {
  const s = await sec.sessionInfo(); const el = document.getElementById('session-info');
  if (s && el) el.textContent = t('session_info', { u: s.username, exp: new Date(s.expires).toLocaleString(lang() === 'sv' ? 'sv-SE' : 'en-GB'), idle: sec.IDLE_LOCK_MIN });
}

function persistLang() {
  localStorage.setItem('pulse:lang', lang());
  if (sec.me()) { P().lang = lang(); save(); }
}
function applyUserLang() { if (P()?.lang) setLang(P().lang); }

// Idle lock: after 15 min without input the vault key is dropped from memory.
setInterval(async () => {
  const s = sec.me() && await sec.sessionInfo();
  if (s && Date.now() - s.lastActive > sec.IDLE_LOCK_MIN * 60e3) {
    await sec.logout(); ui.locked = { username: s.username }; render();
  }
}, 30e3);
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => sec.touch(), { passive: true }));

// ── Boot ────────────────────────────────────────────────────────────
(async function boot() {
  // ?lang=sv / ?lang=en (used by the Mac launchers) sets the start language.
  const qLang = new URLSearchParams(location.search).get('lang');
  if (qLang === 'sv' || qLang === 'en') localStorage.setItem('pulse:lang', qLang);
  setLang(localStorage.getItem('pulse:lang') || 'en');
  if (location.hash === '#digest') ui.view = 'digest';
  $app.innerHTML = `<div class="boot">${logo(true)}<p>SEB Pulse</p></div>`;
  await sec.ensureDemoUsers(DEMO_USERS);
  const r = await sec.resume();
  if (r?.locked) ui.locked = { username: r.username };
  if (sec.me()) { if (qLang) { P().lang = qLang; save(); } applyUserLang(); }
  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
