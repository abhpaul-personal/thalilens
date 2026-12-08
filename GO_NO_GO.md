# ThaliLens Alpha — Go or no-go checklist

Run this yourself on your iPhone (Safari) and one Android phone (Chrome), per SPEC.md section 11. One throwaway tester, **GO1**, is used for every tester-facing step; admin-side steps are done once from a laptop/desktop browser unless noted. Record Pass or Fail in each box; a note column is there for anything odd.

## Before you start

- Sign in to `/admin` **in the same browser you'll use as the tester** on each phone (a second tab is fine). The admin-only overrides used below (set-day card preview, report-after-21:30) only activate when the admin session cookie is present in that same browser — without it, the override query params are silently ignored, which is correct behaviour but will look like a bug if you forget this.
- Confirm you know the exact admin password and have Gmail open to check the digest.

## 1. Sign-up and access

| # | Step | Expected result | iPhone Safari | Android Chrome | Notes |
|---|---|---|---|---|---|
| 1.1 | Open `/join`, sign up with first name "GO1" | Redirected straight to your own personal link (`/t/<token>`), signed in immediately — no "create tester" step in between | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 1.2 | Open `/admin/signups` (A9) | GO1's row appears with status "added", today's date/time, and a **Link** button that copies the same personal link | [ ] Pass / [ ] Fail (single check) | | |
| 1.3 | On `/admin` (A1), find GO1 | Start date is tomorrow's date (today + 1), editable; "Include in results" defaults to **Included** (GO1 doesn't start with T0 and isn't DEMO1/2) | [ ] Pass / [ ] Fail (single check) | | |
| 1.4 | Close the browser fully, reopen, visit the link again | Still signed in as GO1, no need to re-enter anything | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 1.5 | Consent and setup screens | Complete in under a minute; alpha/beta subtitle visible under the welcome title | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 1.6 | Add to Home Screen | **Known gap:** SPEC.md section 1 calls for an in-app tip on day 1 with exact wording ("Tip: add ThaliLens to your home screen...") — this was never built in any step so far. Doing the OS-level Add to Home Screen manually (Safari: Share → Add to Home Screen; Chrome: menu → Add to Home screen) still works and the icon opens the app correctly | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | Flag if you want the in-app tip built before go-live |

## 2. A full day as a tester (GO1)

Run this whole block once on each phone (it's fine to log extra meals — GO1 is deleted afterward).

| # | Step | Expected result | iPhone Safari | Android Chrome | Notes |
|---|---|---|---|---|---|
| 2.1 | Snap a meal photo from the camera | Estimate returns in under 15 seconds on mobile data | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 2.2 | Snap a meal photo from the gallery | Same, works from a saved photo too | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 2.3 | Take a deliberately blurry or mixed-plate photo | The one-question card appears with 2-4 answer chips; answering re-runs the estimate | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 2.4 | Take a very unclear photo (if you can trigger confidence < 0.60) | Top-three guesses picker appears | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 2.5 | Refill a meal by typing a chip/text note (e.g. "1 more roti") | Same meal updates with new totals, asks nothing further | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 2.6 | Refill a meal using the keyboard mic (voice-to-text) | Dictated text fills the refill box and submits the same way | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 2.7 | Log water (tap glasses up/down) | Updates immediately, running total shown | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 2.8 | Log an activity | Calories burned shown, flagged "rough" if no weight on file | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 2.9 | Try to view the report before 21:30 | Shows "Not ready yet" | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 2.10 | As admin, open the same link with `?testAfter2130=1` (report page) | Report unlocks early for this admin-overridden view only | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 2.11 | View the unlocked report | Tips block, targets, alpha/beta footer all correct | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 2.12 | Tap Share on the report | Native share sheet opens with report content | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |

## 3. Admin-side and cross-cutting

| # | Step | Expected result | Result | Notes |
|---|---|---|---|---|
| 3.1 | As admin, on GO1's tester detail (A3), use "Log for this tester" to add a WhatsApp-fallback meal | Meal saves, marked "logged by admin" | [ ] Pass / [ ] Fail | |
| 3.2 | Open GO1's report for that date | The admin-logged meal appears exactly as a normal entry | [ ] Pass / [ ] Fail | |
| 3.3 | On GO1's own link, append `?previewDay=3` (or 6) to `/today` | Dinner check card appears; submit it and confirm it saves | [ ] Pass / [ ] Fail | |
| 3.4 | Same, `?previewDay=6` | Founding offer card appears: UPI button, UPI ID + Copy button, "I've paid" / "Not for me" | [ ] Pass / [ ] Fail | |
| 3.5 | Tap "Reserve with ₹99 by UPI", send **₹1** to yourself instead | UPI app opens with the right payee; after sending, tap "I've paid" | [ ] Pass / [ ] Fail | |
| 3.6 | On `/admin/deposits` (A5) | GO1 shows "claimed"; click "Confirm received" → "confirmed"; "Mark refund requested" → "refund requested"; "Mark refunded" → "refunded" with today's date | [ ] Pass / [ ] Fail | |
| 3.7 | Same, `?previewDay=8` | Survey card appears with all 5 questions; Send stays disabled until every required answer is picked | [ ] Pass / [ ] Fail | |
| 3.8 | On `/admin/board`, click "Send test digest now" | Email arrives in Gmail within a minute or two, subject starts `TEST:`, numbers look right, GO1's line shows the right day | [ ] Pass / [ ] Fail | |
| 3.9 | On `/admin` (A1), pause GO1 | GO1's link now shows the paused message instead of the app | [ ] Pass / [ ] Fail | |
| 3.10 | Resume GO1 | Access returns immediately, no data lost | [ ] Pass / [ ] Fail | |
| 3.11 | On GO1's link, open About (T9) and tap "Delete my data" | Confirmation message shown; GO1 then appears in a "Data deletion requests" card on `/admin` | [ ] Pass / [ ] Fail | |
| 3.12 | Dismiss that request from `/admin` | Card entry disappears (tester not deleted) | [ ] Pass / [ ] Fail | |
| 3.13 | Check the database, Vercel logs, and any storage for a stored meal photo | No photo found anywhere — only items/numbers in `meals` | [ ] Pass / [ ] Fail | |
| 3.14 | Alpha/beta wording: welcome screen, header badge, report footer, About screen | Matches SPEC.md section 1 exactly on all four | [ ] Pass / [ ] Fail | |

## 4. Environment variables — Production (Vercel)

Read-only check, names only (no values exposed here or anywhere):

**Present and in use:**
`ADMIN_PASSWORD`, `ANTHROPIC_API_KEY`, `MODEL_ID`, `RESEND_API_KEY`, `DIGEST_TO`, `CRON_SECRET`, `UPI_ID`, `UPI_NAME` (the last two were added a few minutes before this check — confirm the production app was redeployed after adding them, so the running instance actually has them), plus the Neon/Postgres and AWS variables Vercel manages itself.

**Missing (code falls back to a hardcoded default that happens to match the spec, so nothing is broken today, but they're not actually set):**
- `MODEL_PROVIDER` — code defaults to `"anthropic"` if unset.
- `TEST_WINDOW_START`, `TEST_WINDOW_END`, `LATEST_START_DATE` — code defaults to `2026-12-11` / `2026-12-31` / `2026-12-24` if unset, which are the correct values, but setting them explicitly removes the risk of a silent mismatch later.
- `REPORT_TIME` — listed in SPEC.md, but no code actually reads this env var; the 21:30 unlock time is hardcoded in `lib/date.ts`. Either add the env var and wire it up, or drop it from SPEC.md's env var list to match reality.

**Stale (set but unused — safe to remove):**
- `TEST_START`, `TEST_END` — these don't match any variable name the code reads (`TEST_WINDOW_START`/`TEST_WINDOW_END` do). Likely left over from before B6's rename. Harmless since nothing reads them, but worth deleting to avoid confusion later.

**Can't verify from here (value hidden):**
- `MODEL_ID` — confirm it's actually `claude-haiku-5-5`, not a placeholder.

## 5. Cleanup

Do this after every step above has a result, pass or fail:

1. Delete **GO1** (A1 → Delete, type the code to confirm).
2. Delete **TDUMMY** if it still exists.
3. Delete **T01**, or confirm you no longer need it — it's your own early internal test account.
4. For **DEMO1** and **DEMO2**: either delete them outright, or just confirm both still show "Excluded" under Results on `/admin` (they default to excluded and nothing in this checklist changes that) — no action needed if you're keeping them as a demo for later.
5. Re-check `/admin/results` afterward — the counts should reflect only your real testers.
