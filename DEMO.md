# SEB Pulse – demo script (≈ 6 minutes)

**Live link:** https://pumbar187.github.io/seb-pulse/ · QR code: `qr.svg` (put it on a slide)

Before presenting: open the link once on the presenting phone or laptop so it's cached. Then it also works without Wi-Fi.

## 1. "Under 2 minutes from link to app" (1:30)
1. Audience scans the QR code → login screen.
2. *New here? Create your account* → name, username, password → **Continue**.
   Point to the lock line: *"Your personal space is encrypted with your own password."*
3. Pick **Advisor** → pick **Private Wealth Management + Private Banking Advisory** → **Install in 2 taps** (Android: install button; iPhone: Share → Add to Home Screen).
4. The toast shows **"Set up in 0:xx – goal was under 2:00 ✓"**.

## 2. One feed instead of five places (1:30)
- **Time back for clients** widget at the top. Tap ⓘ to show the assumption.
- Toggle **My feed / All news**. My feed ranks urgent, role- and segment-relevant items first.
- Search "ISK" → the 2027 ISK tax item → **What this means for you and your clients** with a worked example → action **Flag year-end ISK review** → **Add deadline to calendar** (a real .ics file is downloaded).
- Category chip **Legal & compliance**: real items from FI, EUR-Lex and ESMA, each with its source link.

## 3. Stay with the customer (1:00)
- **Settings → Work calendar → Outlook / Microsoft 365** → consent screen (own calendar only) → Allow.
- **Week**: client hours per day, deadlines, and *"Free 30 min – good slot for your 3-minute update"*.
- **3-min**: *"Best time to read: today 12:45–13:00, between client meetings"*, then the top 5 items in about 3 minutes → **I'm up to date**.
- **Settings → Email**: type an address → simulated inbox shows the code → verify → choose *daily digest / urgent only / weekly*.

## 4. Trusted content: post & approve (1:00)
- Sign out → one tap **Erik · Team lead** → **Post** → new post → *Submit for approval* (stepper: Draft → **In review**).
- Sign out → **Anna**: the post is **not** visible yet.
- Sign out → **Sara · Compliance** → *Waiting for your approval* → Approve → Publish.
- Sign out → **Anna**: now it's in her feed.

## 5. Privacy (1:00)
- Anna's feed doesn't show the read ticks of the person who signed up in step 1 → **every employee has their own space**.
- **Settings → Privacy & security → See exactly what is stored about you**: the record is ciphertext.
- Export / erase my data (GDPR). Show the deployment note: IT security review, GDPR/DPIA, penetration test.

**Demo passwords:** anna / demo-anna · erik / demo-erik · sara / demo-sara

**Likely questions**
- *"Where do the AI summaries come from?"* In the prototype they're written by hand from the primary source. In production an LLM drafts them server-side, and Compliance approves them through the same workflow.
- *"Can managers see who read what?"* No. That's a design decision: read status never leaves the employee's encrypted space. A real deployment could add opt-in, anonymised totals only if the works council and DPO agree.
- *"Why not a native app?"* A PWA needs no app store and no MDM rollout, installs in 2 taps and updates instantly. It can later be wrapped for Intune if SEB IT requires it.
