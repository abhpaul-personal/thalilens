# ThaliLens demo — test checklist

The 7-day alpha test's go/no-go checklist is retired along with the alpha itself (see `SPEC.md` section 14). This is the checklist for the public portfolio demo: can a recruiter try it on a laptop in 1-2 minutes, and does it hold up on a phone too. Record Pass or Fail; note anything odd.

## Laptop (desktop width, ≥768px)

| # | Step | Expected result | Pass/Fail | Notes |
|---|---|---|---|---|
| 1 | Open the landing page | Logo, pitch, subtitle, three feature blocks, "Try the demo" / "Watch the 60-second video" / "Read the case study" (hidden if `NEXT_PUBLIC_CASE_STUDY_URL` unset), "What happened", "How it was built", footer with LinkedIn + the "Demo only. Not medical advice. Photos are never stored." line | [ ] | |
| 2 | Click "Try the demo" | Two taps (age band, then goal) and you land on `/today` with a realistic 5-day week already visible on the week calendar | [ ] | |
| 3 | On `/today`, laptop width | A 390×780 phone frame on the left, a "What you're seeing" panel on the right whose text matches whatever screen is in the frame | [ ] | |
| 4 | Take the guided tour (offered once after setup) | Walks Today → Snap → Week with short Next/Skip cards, ends with a case-study link | [ ] | |
| 5 | Tap a "Try a sample meal" thumbnail in Snap | Returns a real estimate (items, grams, calorie/protein range, confidence) within a few seconds; tapping the same thumbnail again is near-instant (cached) | [ ] | |
| 6 | Expand "How this works" on that estimate | Shows grams/kcal/source per item, the confidence and its reasons, and the question asked (if any) | [ ] | |
| 7 | Open `/report` | Today's and the week's totals, no lock/wait message anywhere | [ ] | |
| 8 | On `/about`, tap "Reset demo", then "Delete my demo data" | Reset re-seeds the same 5-day week; Delete redirects to `/` and clears the tester cookie | [ ] | |
| 9 | Trigger the AI rate limit (15 real calls for one tester in a day, e.g. by uploading 16 distinct photos) | The 16th call returns "Demo limit reached for today, try a sample meal"; a sample-meal tap still works past that limit | [ ] | |
| 10 | Visit `/admin` (logged in) | Shows only three nav links: Demo accounts, Spot checks, Results — no sidebar groups, no badges | [ ] | |
| 11 | Visit `/admin/testers` directly | Still works (unlinked, not deleted) — the old tester-management table | [ ] | |

## iPhone (Safari) and Android (Chrome)

| # | Step | Expected result | iPhone | Android | Notes |
|---|---|---|---|---|---|
| 1 | Open the landing page | Renders full-width, no phone-frame chrome (that's laptop-only) | [ ] | [ ] | |
| 2 | "Try the demo" → two taps → tour | Same flow as laptop, no desktop-only UI leaking through | [ ] | [ ] | |
| 3 | Under 768px, tap "What am I seeing?" | Opens the same panel text in a bottom sheet | [ ] | [ ] | |
| 4 | Watch the 60-second video from the landing page | Plays inline with the poster image | [ ] | [ ] | |
| 5 | Follow "Read the case study" | Opens the link in `NEXT_PUBLIC_CASE_STUDY_URL` | [ ] | [ ] | |

## Infra checks (once, after deploy)

- [ ] `/api/cron/demo-cleanup` is scheduled in the Vercel dashboard and requires the `CRON_SECRET` bearer token.
- [ ] A `DEMO-%` tester older than 7 days is actually gone after the cron runs (check by hand once, or create one with a backdated `createdAt` for the test).
- [ ] `npm test` passes (the schema-driven delete-completeness test).
- [ ] CI is green on `main`.
