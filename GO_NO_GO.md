# ThaliLens Alpha — Go or no-go checklist

Run this yourself on your iPhone (Safari) and one Android phone (Chrome), per SPEC.md section 11. One throwaway tester, **GO1**, is used for every tester-facing step; admin-side steps are done once from a laptop/desktop browser unless noted. Record Pass or Fail in each box; a note column is there for anything odd.

## Before you start

- Sign in to `/admin` **in the same browser you'll use as the tester** on each phone (a second tab is fine). The admin-only overrides used below (set-day card preview, report-after-21:30) only activate when the admin session cookie is present in that same browser — without it, the override query params are silently ignored, which is correct behaviour but will look like a bug if you forget this.
- Confirm you know the exact admin password and have Gmail open to check the digest.

## 1. Sign-up and access

| # | Step | Expected result | iPhone Safari | Android Chrome | Notes |
|---|---|---|---|---|---|
| 1.1 | Open `/join`, sign up with first name "GO1" | Taken to the `/join/done` thank-you page: your personal link shown with a Copy button, and the exact text "This is your personal ThaliLens link. Save it or add ThaliLens to your home screen. Abhijit will also send it to you on WhatsApp." | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 1.2 | Tap Copy on that page, then tap "Open ThaliLens" | Link copies correctly; the button signs you in (via `/t/<token>`) and continues straight to consent — no "create tester" step, no waiting on anyone | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 1.3 | Open `/admin/signups` (A9) | GO1's row appears with status "added", today's date/time, a **Link** button that re-copies the same personal link, and Pause/Delete | [ ] Pass / [ ] Fail (single check) | | |
| 1.4 | On `/admin` (A1), find GO1 | Start date is tomorrow's date (today + 1), editable; "Include in results" defaults to **Included** (GO1 doesn't start with T0 and isn't DEMO1/2) | [ ] Pass / [ ] Fail (single check) | | |
| 1.5 | Close the browser fully, reopen, visit the link again | Still signed in as GO1, no need to re-enter anything | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 1.6 | Consent and setup screens | Complete in under a minute; alpha/beta subtitle visible under the welcome title | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 1.7 | First visit to `/today` after setup | An amber card appears at the very top, above everything else, titled "Add ThaliLens to your home screen" with a phone icon. iPhone shows "Tap the Share button [icon], then Add to Home Screen..."; Android shows "Tap the menu (⋮), then Add to Home screen...". A "Got it" button dismisses it (no small X) | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 1.8 | Reload `/today` (whether or not you tapped "Got it") | Tip does not reappear | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 1.9 | Actually add ThaliLens to your home screen | Safari: Share → Add to Home Screen; Chrome: menu → Add to Home screen — icon opens the app correctly, and the tip never appears again once opened from the home screen | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 1.9b | To retest 1.7, as admin append `?resetTip=1` once to that tester's `/today` link | Tip reappears on that load | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |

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

## 4. Navigation

Reference: `design/navigation-mockup.html` and SPEC.md section 3c.

| # | Step | Expected result | iPhone Safari | Android Chrome | Notes |
|---|---|---|---|---|---|
| 4.1 | Open `/today` on a phone, both in Safari and from the home screen icon | A bottom bar with Today / Snap / Week / Me, Snap a raised green circle in the middle, labels always shown, safe-area padding so it never clashes with Safari's toolbar or the home indicator | [ ] Pass / [ ] Fail | [ ] Pass / [ ] Fail | |
| 4.2 | Resize to 768 px and above (or open on a laptop) | The bottom bar is replaced by a slim top bar: ThaliLens, Today, Week, Me, and a "Snap a meal" button on the right | [ ] Pass / [ ] Fail (single check) | | |
| 4.3 | As admin, use the date/time override to check Snap's suggestion before 11:00, 11:00-16:00, 16:00-19:00 and after 19:00 | Breakfast / Lunch / Evening snack / Dinner suggested respectively, each with "Suggested from the time" and a "Change meal" option | [ ] Pass / [ ] Fail | | |
| 4.4 | Skip today's suggested slot, then tap the nav bar's Snap button again | The suggestion skips to the next usual, not-yet-skipped slot instead | [ ] Pass / [ ] Fail | | |
| 4.5 | Tap "+ Snap" directly on a meal card on Today | Opens straight to that slot, with no "Suggested from the time" banner | [ ] Pass / [ ] Fail | | |
| 4.6 | Before today's report unlocks, then after (or after "Finish my day") | No dot on Week before unlock; an amber dot appears on Week once unlocked | [ ] Pass / [ ] Fail | | |
| 4.7 | Open the report after the dot appears | The dot clears | [ ] Pass / [ ] Fail | | |
| 4.8 | Open consent, setup, `/setup/targets`, the snap/estimate flow, and a meal's detail page | The nav bar is hidden on each; a back arrow appears at the top instead | [ ] Pass / [ ] Fail | | |
| 4.9 | On a laptop, open `/admin` | A left sidebar: "ThaliLens admin", then Daily (Board, Sign-ups, Tester reports), Checks (Dinner checks, Deposits, Spot checks), Overview (Results, Testers, Requests); the active item has a light green background | [ ] Pass / [ ] Fail (single check) | | |
| 4.10 | Create a new sign-up, a dinner check awaiting confirmation, a deposit claimed but not confirmed, and a delete request | Each shows an amber badge with the right count on its sidebar item, and no badge anywhere the count is zero | [ ] Pass / [ ] Fail (single check) | | |
| 4.11 | Open `/admin` on a phone | A bottom bar: Board, Sign-ups, Reports, More; More's own badge is the total of the others' badges; tapping More lists the remaining screens with their badges | [ ] Pass / [ ] Fail | | |
| 4.12 | Open `/admin/spot-checks` and `/admin/requests` | Each is its own page: spot checks across every tester with an accuracy summary; delete requests with links to each tester | [ ] Pass / [ ] Fail (single check) | | |

## 5. Environment variables — Production (Vercel)

As of this update, `REPORT_TIME` is now read by the code (`lib/date.ts`, default `21:30` if unset) — if you want a different report-unlock time, set it; otherwise no action needed there.

- [ ] Add `ADMIN_WHATSAPP_NUMBER` (your 10-digit number, no country code) — until it's set, the "Message Abhijit on WhatsApp" line on `/about` shows as plain text instead of a tappable link.

You said you'd tidy the rest yourself:
- [ ] Deleted `TEST_START` and `TEST_END` (stale — the code reads `TEST_WINDOW_START`/`TEST_WINDOW_END` instead, so these never did anything).
- [ ] Added `MODEL_PROVIDER=anthropic`.
- [ ] Confirmed `MODEL_ID=claude-haiku-5-5` (its value is hidden in the dashboard, so this needs a manual look).
- [ ] Redeployed after any of the above so the running instance picks them up.

Already present and unaffected by this round: `ADMIN_PASSWORD`, `ANTHROPIC_API_KEY`, `RESEND_API_KEY`, `DIGEST_TO`, `CRON_SECRET`, `UPI_ID`, `UPI_NAME`, plus the Neon/Postgres and AWS variables Vercel manages itself.

Still not actually set (code defaults match SPEC.md exactly, so nothing is broken, but they're not in Vercel): `TEST_WINDOW_START`, `TEST_WINDOW_END`, `LATEST_START_DATE`. Not required, but setting them explicitly removes the risk of a silent mismatch later — your call whether that's worth doing now.

## 6. Cleanup

Do this after every step above has a result, pass or fail:

1. Delete **GO1** (A1 → Delete, type the code to confirm).
2. Delete **TDUMMY** if it still exists.
3. Delete **T01**, or confirm you no longer need it — it's your own early internal test account.
4. For **DEMO1** and **DEMO2**: either delete them outright, or just confirm both still show "Excluded" under Results on `/admin` (they default to excluded and nothing in this checklist changes that) — no action needed if you're keeping them as a demo for later.
5. Re-check `/admin/results` afterward — the counts should reflect only your real testers.
