# SEB Pulse – concept prototype

**Case question:** *How can SEB employees in Private Banking, Region West, stay up to date with company news and legal and societal developments – and still keep their focus on customers?*

**Answer in one line:** one installable app that pulls company, legal/regulatory and market news into a single feed. It ranks the feed for each employee's segment and role, turns every item into "what this means for you and your clients" plus a dated action, and squeezes the day's essentials into a 3-minute update timed to a gap between client meetings.

> Concept prototype for a university case. Not an SEB product and not affiliated with SEB. Internal items marked **Sample** are fictional. Regulatory and market items are real and were checked against the primary sources on 2 Dec 2026.

---

## Try it

| | |
|---|---|
| Live demo | see `DEMO.md` (link + QR code) |
| Demo logins | `anna` / `demo-anna` (Advisor, PWM + Advisory) · `erik` / `demo-erik` (Team lead, Family Office + PWM) · `sara` / `demo-sara` (Compliance) – or one tap on the login screen |
| Run locally | `python3 -m http.server 8765` in this folder → http://localhost:8765 |

No build step, no dependencies, no backend. Any static host works (GitHub Pages, Netlify, an SEB intranet web server).

## How the prototype maps to the case

| Case need | Feature |
|---|---|
| Everything in one place | One feed: **Company news, Legal & compliance, Market & societal, Internal affairs, Events**, each with source, date, category, urgency |
| Only what matters to *me* | Onboarding picks **role + segments**. "My feed" filters and ranks (segment match, role, urgency, open action, freshness, unread); "All news" shows everything |
| Understand fast | Every item: short summary + **"What this means for you and your clients"** |
| Don't miss obligations | **Action items** with deadline, *Mark done*, *Add to calendar* (real `.ics` download), urgency levels Info / Important / Urgent |
| Stay with customers | **3-minute update** (daily/weekly) fills a reading budget, most relevant first; **best time to read** = first free gap between client meetings in your calendar |
| Show the effect | **"Time back for clients"** widget: minutes saved, items read, actions done, urgent unread, open actions (assumptions shown under ⓘ) |
| Trusted content | **Post & approve**: only Communications, Compliance and team leads can post; **Draft → In review → Approved → Published**; Compliance/Comms approve |
| Reach people where they are | **Email**: type any address → provider detected (SEB Exchange / Outlook / Gmail / other) → 6-digit verification → choose daily digest, urgent alerts, weekly summary, newsletter scan |
| Plan the week | **Calendar** (Microsoft 365 / Google, mock OAuth consent): "Your week ahead" with client time per day, deadlines, free slots |
| Privacy first | See below |

## Architecture

```
index.html            app shell, strict Content-Security-Policy (no external code)
manifest.webmanifest  PWA: name, icons, theme colour, standalone display
sw.js                 service worker: caches the shell → instant start + offline
styles.css            SEB-style design tokens, mobile-first, desktop sidebar ≥ 900 px
data/seed.js          ALL mock data (segments, roles, categories, demo users, posts)
js/security.js        login, sessions, per-user AES-GCM vault, export/erase
js/posts.js           shared content: access rule, approval workflow, ranking
js/integrations.js    email + calendar adapters (mock; marks where real APIs go)
js/i18n.js            English / Swedish strings
js/app.js             UI only: views + event handling
```

Data and UI are kept apart: `app.js` never touches storage directly. Real sources plug in by replacing one module each:

| Mock today | Real deployment |
|---|---|
| `data/seed.js` posts | SEB intranet/CMS API + RSS/API feeds: Finansinspektionen, EUR-Lex, ESMA/EBA, Riksbank, Skatteverket; AI summaries generated server-side and reviewed by Compliance |
| `posts.js` localStorage | REST API + database with the same `visibleTo()` rule enforced on the server |
| `security.js` local accounts | SEB single sign-on (Entra ID / OIDC), roles from the HR/AD directory |
| `integrations.js` email | Microsoft Graph `sendMail` / SEB mail relay; Graph or Gmail API for opt-in newsletter scan |
| `integrations.js` calendar | Microsoft Graph `calendarView` / Google Calendar API, OAuth 2.0 + PKCE, least-privilege scopes |

## Data model – everything personal is user-scoped

```
SHARED (published content only)
  Post { id, category, urgency, date, source{name,url,kind}, title{en,sv}, summary{en,sv},
         impact{en,sv}, action?{en,sv,due}, segments[], roles[], attachments[],
         status: draft|review|approved|published, authorId?, author, history[] }
  Segment { id, en, sv }   Category { id, en, sv }   Role { id, canPost, canApprove }

REGISTRY (no personal data)
  SHA-256(username) → { userId (random), salt }

PER-USER VAULT  (one encrypted record per user; key = PBKDF2(password, salt))
  profile      { name, role, segments[], office, lang }
  read         { postId → timestamp }        ← read status
  actioned     { postId → timestamp }        ← action items done
  notes        { postId → text }             ← private notes
  email        { address, verified, prefs{daily, urgent, weekly, scan} }
  calendar     { provider, connectedAt, token, added[] }
  stats        { digests[], setupSeconds }
```

**Access rule** (`posts.visibleTo`): a post is visible to everyone only when `published`; drafts only to their author; posts in review/approved additionally to approvers. Shared posts hold no per-user activity: no read counts, likes or "seen by".

## Privacy & security layer (highest priority in the brief)

- **Individual login**, session of 8 h, **auto-lock after 15 min idle** (the vault key is dropped from memory).
- **Encryption at rest:** every user's personal data is one AES-GCM-256 record, with the key derived from their password (PBKDF2-SHA-256, 210,000 iterations, per-user salt). The key is *non-extractable* and kept only in memory/IndexedDB for the session. A wrong password simply fails to decrypt. Another employee, an admin or the app's shared code cannot read it. You can check this under *Settings → Privacy & security → See exactly what is stored about you*.
- **Data minimisation:** the registry stores a hash of the username, not the username itself. No analytics, no external scripts (enforced by CSP), no tracking.
- **No aggregation:** the time-saved widget is computed on the device from the user's own vault, and managers never see it.
- **Consent:** email is verified with a code; calendar access needs an explicit consent screen with least-privilege scopes (own calendar only).
- **GDPR rights in the app:** export my data (art. 15/20), erase my data (art. 17).
- **Information classification:** Internal. Shown in the app.

**Before any real deployment** this needs a review by SEB IT security, a GDPR assessment (legal basis, consent for email/calendar access, DPIA), Compliance approval for market-sensitive content, SEB SSO, server-side encryption and key management, logging under SEB policy, and penetration testing. The prototype's local-only storage shows the *design*; it is not a production security model (for example, a user who forgets their password loses their personal data by design).

## How PWA install works

1. The employee opens the link or scans the QR code (`DEMO.md`).
2. The browser sees `manifest.webmanifest` + a registered service worker + HTTPS, so the app is installable.
3. **Android / Chrome / Edge:** the app shows an *Install SEB Pulse* button (`beforeinstallprompt`), or menu ⋮ → *Install app*. **iPhone (Safari):** Share → *Add to Home Screen*. The onboarding detects the platform and shows the right 2 steps.
4. It then opens full-screen with its own icon. The service worker serves the shell from cache, so it starts instantly and already-loaded content works offline.

To publish an update, bump `VERSION` in `sw.js` so installed apps fetch the new files.

**First-use target under 2 minutes:** open link → create account (name, username, password) → role → segments → install → feed. The app times this from the first open and shows the result ("Set up in 0:58 – goal was under 2:00").

## Content sources (checked 2 Dec 2026)

- Riksbank, policy rate raised to 2.00 % (4 Nov 2026): riksbank.se press release
- Finansinspektionen news list (AMLA consultation 2 Dec; AML reporting 26 Nov; investment fraud survey 20 Nov; fixed-rate mortgages 20 Nov; active vs index funds 11 Nov; T+1 framework 22 Oct; consumer credit rules 13 Oct): fi.se/sv/publicerat/nyheter
- AMLR application 10 July 2027: Regulation (EU) 2024/1624, art. 90
- AI Act Digital Omnibus (high-risk Annex III moved to 2 Dec 2027): EU, in force 27 Jul 2026
- Retail Investment Strategy political agreement (Dec 2025), ESMA advice due 1 Oct 2027
- ISK 2027: government bond rate 2.88 % on 30 Nov 2026 → 3.88 % flat-rate return → 1.164 % tax, 300,000 SEK tax-free
