# ThaliLens Alpha: build spec for Claude Code

Version 0.14, 8 December 2026 (tester and admin can now delete a meal or move it to another slot, from the meal detail view and A3; deleting also removes its refills and spot checks and unlinks any dinner check). AI model: Claude Haiku 5.5. Owner: Abhijit Paul, Product Builder.

## 1. What this is

ThaliLens Alpha is a mobile-first web app, opened from a personal link, used by up to 40 adult testers who can join any time in December 2026 via a public sign-up page or an admin-created link. Each tester gets their own 7-day window starting from their own `start_date` — not one shared calendar week — so "day 3 of 7" always means that tester's own third day. Sign-ups run from 11 through 24 December so every tester's 7 days (plus a day-8 survey) finish by 1 January. It is not the real app. It exists to answer four questions:

1. Do people keep logging meals for a week? Pass mark: at least 60% of testers log photos on 5 of 7 days. This pass mark counts photo entries only (see T4's "describe it instead" path and each meal's `entry_type`); results and the nightly digest show a separate line for described-entry days per tester, not folded into this count.
2. Does one photo plus refills hold up for Indian meals served in rounds? Pass mark: on the dinner checks, the true value falls inside the estimated range for at least 60% of meals with refills.
3. Which meal slot drops off first? Pass mark: no slot logged on fewer than 40% of tester-days by day 7.
4. Will people really pay? Pass mark: at least 20% of testers pay a refundable ₹99 founding deposit.

Plus a founder admin area to watch the test, log meals for anyone who falls back to WhatsApp, and export results.

### Alpha and beta message (must appear in the app)

Testers must know this is a web preview and that real apps are coming. Use this exact copy:

- **Header badge on every tester screen:** `Alpha`
- **Welcome screen, under the title:** `ThaliLens Alpha is a web preview for a small group of testers. The iPhone and Android apps come in the beta phase in early 2027.`
- **Footer of every daily report and the About screen:** `ThaliLens Alpha · web preview. iPhone and Android apps are coming in the beta phase.`
- **Add to home screen tip (shown once, on day 1):** an amber card at the very top of Today, titled `Add ThaliLens to your home screen`, with a phone icon and a "Got it" button (no small X). Body text matches the tester's own phone: iPhone — `Tap the Share button, then Add to Home Screen. ThaliLens will open like an app.` (with the iOS share icon shown inline); Android — `Tap the menu (⋮), then Add to Home screen. ThaliLens will open like an app.`; any other device shows both lines. Shown on the tester's first `/today` visit after setup, and never shown again after that first visit regardless of whether "Got it" was tapped (tracked per tester via an event, not a new column). Never shown at all if ThaliLens is already opened from the home screen (standalone display mode). Admin can force a retest for one tester via `?resetTip=1` on their `/today` link (admin session only).

## 2. Stack and setup

- **Framework:** Next.js (App Router, TypeScript), deployed on Vercel.
- **Database:** Postgres through the Vercel Marketplace (Neon). Use a simple ORM such as Drizzle.
- **Photos:** never stored. Resize on the phone to a maximum of 1024 px on the long side, JPEG quality about 0.8, send to the API route, pass to the model, discard. Store only the numbers and item names returned.
- **Time zone:** everything in Asia/Kolkata (IST). A "day" runs from 00:00 to 23:59 IST.
- **Browsers to support:** Safari on iOS 16 and later, Chrome on Android 10 and later. Portrait phone layout first; desktop only needs to work for the admin area.
- **Environment variables:**
  - `MODEL_PROVIDER` = `anthropic`
  - `MODEL_ID` = `claude-haiku-5-5` (decided on 5 December; must stay changeable without code changes)
  - `ANTHROPIC_API_KEY` (paid API key)
  - `ADMIN_PASSWORD`
  - `UPI_ID`, `UPI_NAME` (for the founding deposit card)
  - `TEST_WINDOW_START=2026-12-11`, `TEST_WINDOW_END=2026-12-31`, `LATEST_START_DATE=2026-12-24` (no tester may start later than this, so their day-8 survey still falls by 1 January). Dinner-check days, the founding-offer day and the survey day are no longer fixed calendar dates — they're day 3, day 6 and day 8 of each tester's own window.
  - `REPORT_TIME=21:30`
  - `RESEND_API_KEY` (free Resend account, used only for the nightly digest)
  - `DIGEST_TO=abhpaul@gmail.com`
  - `CRON_SECRET` (random string; the digest endpoint rejects calls without it)

### Model adapter (important)

All AI calls go through one module, `lib/ai/estimate.ts`, exposing two functions:

- `estimateMeal(imageBase64, note, testerContext) -> MealEstimate`
- `applyRefill(currentEstimate, refillText) -> MealEstimate`

The alpha uses Claude Haiku 5.5 through the Anthropic API, sending the photo as an image block. Read `MODEL_PROVIDER` and `MODEL_ID` from the environment so a later switch is a configuration change; only the Anthropic provider needs to be implemented now. Ask for JSON output matching the schema in section 8, validate it with zod, retry once on invalid JSON, time out after 25 seconds and show a friendly retry message. No other file may call a model API directly. Switching model must be a change of environment variables only.

## 3. Access

- **Testers:** the admin creates a tester and gets a personal link such as `https://<app>.vercel.app/t/<token>`, where the token is a random 22-character string. Opening the link sets a long-lived cookie, so the tester stays signed in. No passwords, no email, no phone OTP. If the link is shared, the admin can reset the token.
- **Admin:** `/admin`, protected by `ADMIN_PASSWORD` and a session cookie.

## 3b. Look and feel

Testers have already seen the ThaliLens intro note and demo videos, so the alpha must look like them. Reference screenshots are in `design/`: `reference-screens.png` shows all of them together, and there is one file per screen (setup, targets, estimate, question, refill, water-activity, report, trial). **Copy the look from these images, not the behaviour.** Where an image and this spec differ, the spec wins. For example, the alpha has no paywall screen (`trial.png` is for style only), and refills use the keyboard mic instead of a record button.

### Colours (CSS variables)

| Token | Hex | Use |
|---|---|---|
| `--bg` | `#FBF7EF` | page background (warm cream) |
| `--card` | `#FFFFFF` | cards |
| `--line` | `#EFE8D8` | card borders, dividers, empty bar tracks |
| `--ink` | `#1E2B24` | main text |
| `--ink-2` | `#4A5650` | secondary text |
| `--label` | `#6B5A2E` | small uppercase labels |
| `--green` | `#1F5C4A` | primary buttons, selected chips, numbers, bars |
| `--green-tint` | `#E6F0EC` | soft highlight backgrounds |
| `--amber` | `#F2B630` | Alpha badge, target bar, small highlights |
| `--amber-tint` | `#FBEBC0` | the one-question card |
| `--water` | `#7FB4C9` | water glasses |
| `--activity` | `#8FB3A5` | activity bar |
| `--alert` | `#B8452B` | errors and recording state only |

Light mode only for the alpha. No gradients, no shadows beyond a hairline border.

### Type
- Font: Inter, loaded with `next/font`. Weights 400, 600 and 700 only.
- Body 17 px, line height 1.4. Secondary text 15 px. Small uppercase labels 13 px, weight 700, letter spacing 0.08em, colour `--label` (for example LUNCH, END OF DAY).
- Screen titles 26 px, weight 700, letter spacing -0.5px.
- Key numbers (calorie range, targets) 34 to 40 px, weight 700, colour `--green`.

### Components
- **Card:** white, 1 px `--line` border, radius 20 px, padding 18 to 20 px.
- **Chip:** pill shape, 1.5 px `--green` border, green text, 10 px by 16 px padding; selected chips are filled `--green` with white text. Used for age band, goal, focus areas, answers, quick adds, activity types.
- **Primary button:** full width, pill shape, `--green` background, white 17 px bold text, at least 52 px tall, kept in the thumb zone at the bottom of the screen.
- **Bars:** 10 px tall, rounded ends, track `--line`, fill per the colour table.
- **Question card:** `--amber-tint` background, radius 20 px, question in bold, answer chips below.
- **Report tips block:** `--green` background, white text, label `FOR TOMORROW` in `#F6E7BF`.
- **Alpha badge:** small amber pill reading `Alpha` in the header.
- **Water:** a grid of 8 glass outlines (4 by 2) that fill with `--water`.
- **Icons:** lucide-react, outline style, 20 to 24 px.

### Layout
- Mobile first, single column, max width 480 px centred, 20 px side padding, respect iPhone safe areas.
- One primary action per screen. No tables on tester screens.
- Loading states show a calm message such as `Reading your plate...`, never a blank screen.
- Plain, friendly wording. No emojis in the interface.

### Admin area
Same colours and font, but it can be dense: tables and a desktop-friendly layout are fine.

## 4. Tester screens

Keep every screen to one clear job, large tap targets (at least 48 px), text at least 17 px, and one primary button.

### T0 Sign-up (`/join`, public, no admin needed) — see also A9
- Subtitle: `Your 7 days start whenever you join in December. A web link, nothing to install, about a minute per meal.`
- Fields, all required except "How did you hear about it?" and "Who shared it with you?":
  - First name
  - WhatsApp number — 10-digit Indian mobile, validated client- and server-side
  - City (free text)
  - Age band: 18 to 30, 30 to 40, 40 to 50, 50 to 60, 60+
  - Phone: iPhone, Android
  - How often do you eat home-cooked food?: Most meals, About half, Rarely
  - Can you log meals for 7 days in December?: Yes, Not sure
  - How did you hear about it? (optional): LinkedIn, WhatsApp group, A friend shared it, Other (free text when Other is picked)
  - Who shared it with you? (optional, free text)
  - Consent checkbox (required): `I'm happy for Abhijit to contact me on WhatsApp about this test. My details are used only for this test and deleted by 28 February 2027.`
- On submit, creates the tester with a self-signup code (`J01`, `J02`, ...) distinct from admin-assigned codes, sets their `start_date` to tomorrow (clamped into `[TEST_WINDOW_START, LATEST_START_DATE]`), and takes them to a thank-you page (`/join/done`) rather than straight into the app.
- Closes (shows a closed message instead of the form) once `today > LATEST_START_DATE` (24 December 23:59 IST) or 40 total sign-ups, whichever comes first, checked server-side on every submit.
- **Missing-info card (Today):** a tester whose sign-up predates these fields (for example `J01`, who joined before WhatsApp number and age band were collected) sees a card at the top of Today asking just for whatever's missing between WhatsApp number and age band, with a Save button; it disappears once both are filled in. Only shown to testers who have a sign-up row at all — a tester created directly by the admin (A1) never went through `/join` and never sees this card.
- **Thank-you page (`/join/done`):** shows the tester's own personal link with a Copy button and this exact text: `This is your personal ThaliLens link. Save it or add ThaliLens to your home screen. Abhijit will also send it to you on WhatsApp.` A button `Open ThaliLens` then opens their link (`/t/<token>`), which signs them in and continues straight to T1 consent — the tester is signed in immediately, there is no admin review step in between (A9 is a tracking log, not a gate; see A9 below).

### T1 Welcome and consent (first visit only)
- Title: `Welcome to ThaliLens Alpha`
- The alpha and beta line from section 1.
- Consent points, each on its own line:
  - `This is a 7-day test for adults. Your 7 days start from today (or your chosen start date).`
  - `Your meal photos are analysed and then deleted. Only the numbers are kept.`
  - `The numbers are estimates to help you notice patterns. They are not medical advice, a diagnosis or a diet plan.`
  - `Please keep faces out of photos.`
  - `You can stop anytime, and ask for your data to be deleted.`
- Checkbox `I am 18 or older and I agree` plus button `Start`. Store consent with timestamp and the consent text version.

### T2 Quick setup (first visit only)
- First name (prefilled from admin, editable).
- Age band: 18 to 30, 30 to 40, 40 to 50, 50 to 60, 60+.
- Sex: woman, man, prefer not to say.
- Weight in kg, optional, with the hint `Helps estimate activity calories. You can skip this.`
- Goal: Eat better, Lose a little, Build strength.
- Focus areas, multi-select: More protein, Less sugar, Less salt, More fibre. Small note: `Focus areas guide your tips. ThaliLens does not diagnose or treat any condition.`
- Next screen shows daily targets (calories, protein, fibre, water) from `config/targets.json` with the line `Based on ICMR-NIN guidance for Indians. Your targets can be changed by the ThaliLens team.` Button `Start logging`.

### T3 Today home
- Header: date, `Alpha` badge, day counter `Day 3 of 7`.
- Five meal slot cards: Breakfast, Lunch, Evening snack, Dinner, Drinks. Each shows logged (with calorie range) or a `+ Snap` button. More than one entry per slot is allowed.
- Water card with a glass counter and a bar against target.
- Activity card with today's entries.
- Report card: before 21:30 shows `Your report is ready at 9:30 PM`, plus a `Finish my day` button that unlocks it early. After 21:30 shows `See today's report`.
- Set-day cards appear at the top on their dates (section 4, T8).
- Before the tester's own `start_date`: a banner `Your 7 days start on <date>. You can try a photo now to get used to it.` Entries before a tester's own start date are marked as practice and excluded from results.

### T4 Snap and estimate
- Choose slot (preselected from the card tapped), then open the camera with a file input (`accept="image/*" capture="environment"`), also allowing a pick from the gallery (a separate control with no `capture` attribute, so mobile browsers offer the photo library rather than forcing the camera).
- Optional note field: `Anything the photo can't show? For example, cooked in ghee.`
- `Can't take a photo? Describe it instead`: for a meal that can't be photographed (already finished, a drink, etc.), a typed description replaces the photo and goes through the same confidence routing below, using a text-only model call. Each meal stores an `entry_type` of `photo` or `described`; described entries show on Today exactly like photo entries, with no visual difference.
- Show a progress state while the model runs.
- Estimate card shows: detected items with portions, calorie range (low to high) and best estimate, protein, carbs and fibre ranges, and `How sure` as a percentage with a bar.
- Confidence routing, computed by the app from the model's confidence value:
  - 0.85 and above: logged straight away, with an `Edit` link.
  - 0.60 to 0.85: one question card from the model, with 2 to 4 answer chips and an `I'm not sure` chip. Answering re-runs the estimate once with the answer added. `I'm not sure` keeps the wider range.
  - Below 0.60: show the model's top three guesses for the main dish, plus `Type the dish`. Picking one re-runs the estimate once.
- Never more than one question per meal.
- Below the card: `Was this about right?` with `Yes` and `Not quite`. `Not quite` opens a simple edit of items and portions and counts as a correction.

### T5 Refills (meal stays open for 60 minutes)
- Tapping a logged meal on Today opens its meal detail view: items, calorie range, `How sure`, refills so far, then the refill controls below.
- The meal card shows `Meal open, add more food for 60 min` with a countdown.
- Quick chips: `+1 roti`, `+1 katori`, `+1 spoon ghee`, `+1 bowl curd`, `+1 glass chaas`.
- Text box: `Had more? Type or speak it.` Hint under it: `Tap the mic on your keyboard to speak, in English or Hindi.` Example placeholder: `2 more rotis with ghee, 1 bowl curd`.
- Each refill calls `applyRefill`, updates the same meal and never asks a question. The meal's `initial_estimate` (the estimate exactly as first logged, photo or described) is written once and never overwritten, so photo-only accuracy can be compared against photo-plus-refills later. Each `refills` row stores the calorie range and best estimate both before and after that refill.
- After 60 minutes or `Done`, the meal closes. A late refill can still be added from the meal's detail view and is flagged as late.
- **Testing aid, not a tester feature:** the meal detail view accepts a "simulate minutes elapsed" override, but only takes effect when the request's browser also carries the admin session cookie (`tl_admin_session`) — otherwise it's ignored and real elapsed time is used. This exists solely so the 60-minute window can be tested without waiting.
- **Delete this meal:** a link at the bottom of the meal detail view. Confirming shows `Delete <slot label>, about <kcal_best> kcal? This can't be undone.` Deletes the meal and its refills; any spot check on that meal is deleted too (it can't exist without a meal); a dinner check that pointed at that meal is unlinked (its own answers stay). Today and the day's report reflect the deletion immediately. Logs a `meal_deleted` event (tester, date, slot, who deleted it) with no meal details, so A6 can show how often testers delete without storing why.
- **Move to another slot:** also from the meal detail view, for the most common mistake — a wrong slot. Moves the meal in place; everything else about it (items, calories, refills) stays the same.

### T6 Water and activity
- Water: plus and minus buttons, one glass = 250 ml, shows litres against target. Only plain water counts; a small note says `Tea, coffee, chaas and juice go under Drinks.`
- Activity: type chips (Walk, Brisk walk, Jog, Gym or strength, Yoga, Cycling, Sport, Housework, Other), minutes field, intensity toggle (Easy, Moderate, Hard). Optional steps field: steps / 100 = walking minutes.
- Calories burned = MET × weight in kg × hours. MET table in `config/met.json` (walk 3.5, brisk walk 4.3, jog 7.0, gym or strength 5.0, yoga 2.5, cycling 6.8, sport 6.0, housework 3.0, other 3.5; Easy multiplies by 0.8, Hard by 1.2). If weight is missing, use 60 kg for women, 70 kg for men and 65 kg otherwise, and label the result `rough`.
- Flag any day over 240 minutes as a likely typo.

### T7 Daily report
- Available after 21:30 IST or after `Finish my day`. Computed by rules, no model call needed. A tester may view their own earlier report days back to their own `start_date` via `?date=`, never a future date and never another tester's.
- Lines:
  - `Eaten: about X kcal` (sum of best estimates, rounded to 50), with the range below.
  - `Right for you: about Y kcal`.
  - `Burned in activity: about Z kcal`, shown beside the target, never added to it.
  - Protein, fibre and water against targets.
  - Meals logged today by slot.
- `For tomorrow`: two or three tips from `config/tips.json` rules, for example:
  - Protein below 80% of target: suggest adding a katori of dal, curd, paneer or an egg to one meal.
  - Fibre below 70%: suggest a fruit and a katori of salad or sabzi.
  - Water below 75%: suggest two more glasses, earlier in the day.
  - No activity for 2 days: suggest a 20-minute walk after a meal.
  - Calories above target by more than 15%: suggest one roti or one serving less at the biggest meal, and adding salad.
  - All targets met: a short well-done line.
  - Never suggest extra exercise to make up for food, never suggest skipping meals, and never go below the safe floor in `config/targets.json`.
- Footer: `Estimates for general wellness, not medical advice. Check with a doctor before making medical decisions.` plus the alpha and beta line.
- A `Share` button that copies a plain-text version (for testers who want to send it to family).

### T8 Set-day cards
- All three cards below trigger on a day relative to each tester's own `start_date` (day 3, day 6, day 8), not a fixed calendar date — so a tester who joins on 20 December gets their dinner checks on 22 and 25 December, not 13 and 16. The admin can still preview any of these cards for a tester via the existing admin-only date override, same mechanism as the refill and report testing aids.
- **Dinner check (day 3 and day 6 of the tester's own window):** after a dinner is logged, or after 21:00 if not, show `Quick check: what exactly did you have at dinner?` with number fields for rotis, katoris of dal, katoris of sabzi, katoris of rice, spoons of ghee or oil, and a free text box. Store it against that day's dinner. Per-unit kcal values live in `config/portions.json`, editable without a code change. If dinner was never logged at all, the check still fires at 21:00 and the counts are saved with no linked meal — A4 shows "no meal logged" instead of a range for that row.
- **Founding offer (day 6 of the tester's own window, shown once, can be dismissed):**
  - Text: `Thank you for testing ThaliLens this week. ThaliLens launches in 2027 at ₹1,199 a year. The first 500 members get ₹999 a year, locked for life. If you'd like a place, you can reserve it with ₹99. It counts towards your first year, and it is refunded in full whenever you ask, or automatically if the app isn't live by 30 June 2027. Completely optional.`
  - Button `Reserve with ₹99 by UPI` opens `upi://pay?pa=<UPI_ID>&pn=<UPI_NAME>&am=99&cu=INR&tn=ThaliLens%20founding%20deposit`.
  - Then `I've paid` (records a claim) or `Not for me` (records a decline). The admin confirms receipt.
  - No reminders or follow-ups about the offer.
- **Survey (day 8 of the tester's own window):** in-app, five questions:
  1. How useful was the daily report? (1 to 5)
  2. Which meal was hardest to log, and why? (slot picker plus text)
  3. Would you pay ₹999 a year for ThaliLens? (Yes, Maybe, No) and why (text)
  4. Did you use refills? Were they easy? (Yes easy, Yes but fiddly, No)
  5. What should we change first? (text)

### T9 About
- What ThaliLens Alpha is, the alpha and beta line, how estimates work (ICMR-NIN targets, Indian Food Composition Tables, confidence), a contact line to message Abhijit on WhatsApp, and `Delete my data` which sends a request to the admin.
- "Sends a request to the admin" is a note on the tester's own events, surfaced as a "Data deletion requests" card on A1 — not a new table, since an event (already tester-scoped and in the delete batch) is enough to record a request and its handling.

## 5. Admin screens

- **A1 Testers:** create a tester (code like T07, first name, optional age band, optional start date), copy their link, reset the token. `start_date` defaults to the day after the link is created (clamped into `[TEST_WINDOW_START, LATEST_START_DATE]`) and is editable any time — editing it immediately shifts that tester's day counter, practice boundary, report range and set-day card dates.
  - **Include in results:** a per-tester toggle feeding A6. Demo testers and any code starting with `T0` (Abhijit's own internal test accounts) default to excluded; every other tester, including self-signups, defaults to included. Editable any time.
  - **Data deletion requests:** a card above the table listing testers with an unhandled "delete my data" request from T9, with a link to their A3 detail (for the actual delete, which still requires typing their code) and a "Dismiss" button for requests the admin has handled another way.
  - **Pause / Resume:** pausing keeps all the tester's data but their link shows `Your ThaliLens test is paused. Message Abhijit on WhatsApp if this is a mistake.` instead of the app. Resume undoes it immediately.
  - **Delete:** permanently removes the tester and all their data in every table (consents, meals, refills, water, activities, day status, dinner checks, deposits, survey answers, events) in one database transaction, so nothing is left half-removed. Before deleting, shows exactly what will be removed and requires typing the tester's code (for example T07) to confirm. After deleting, the tester's link stops working and they disappear from the board and results.
  - Pause and Delete are visually separate from Copy link and Reset link, and Delete is in `--alert` red (#B8452B) so it can't be tapped by mistake.
- **A2 Board:** grid of testers by calendar date by slot, showing each tester's own day number for that date; a slot not yet logged on today's date reads "not yet", only a past date reads "missed", and a date before a tester's own `start_date` reads practice or blank; water and activity sent or not; report viewed or not. Filter by date.
- **A3 Tester detail:** all meals with items, ranges, confidence, the question asked and answer, refills, corrections, a Delete and a Move-to-another-slot action per meal (same effect as T5's, for fixing duplicates or a WhatsApp-fallback meal logged in the wrong slot). `Log for this tester` lets the admin add a meal (upload photo, note), refills, water and activity on the tester's behalf; such entries are marked `logged by admin`.
  - **Interim (B3, replaced by this once built):** a minimal read-only page at `/admin/debug/[testerCode]/[date]` showing that day's meals (with both `initial_estimate` and the current, possibly-refilled values), refills, `water_ml`, activities, and the `water_not_sent`/`activity_not_sent` flags.
- **A4 Dinner checks:** for each check, the tester's true counts beside the estimate, and an `inside range` yes or no that the admin confirms.
- **A5 Deposits:** offered, claimed paid, confirmed received, refund requested, refunded on. "Confirmed received" is the admin's own attestation after checking their own UPI app for a matching ₹99 credit (the app has no payment gateway, so there's no automatic verification) — an optional free-text field lets them note what they matched it against (a UTR, a payer name) for their own record.
- **A6 Results:** the four pass marks computed per tester over that tester's own 7 days (not one shared calendar week), with live values (pass mark 1 counts photo entries only, per section 1), slot drop-off chart by day, correction rate, refill usage, deposit rate, a separate line for described-entry days per tester, and CSV export of every table. Shows which testers have finished their 7 days, are still in progress, or haven't started yet. Respects each tester's "include in results" toggle (A1); a link switches between the default (demo/T0x excluded) and every tester.
- **A7 Tester reports:** pick a date, see every tester's daily report exactly as the tester saw it (same component, same tips, same wording), with a marker if the tester has not opened it yet. Lets the founder check tips and numbers before testers notice problems.
- **A8 Nightly digest email:** one email to `DIGEST_TO` every night from `TEST_WINDOW_START` (11 December) through one day past `TEST_WINDOW_END` (so through 1 January), covering every tester's own day-8 survey nudge however late they joined.
  - **Trigger:** a Vercel Cron job calling `/api/cron/digest` with `CRON_SECRET`, checked only via the `Authorization: Bearer` header, never a query parameter. Schedule `0 16 * * *` (UTC), which is 21:30 IST; on the Vercel Hobby plan the job can run any time within that hour, so it arrives between 21:30 and 22:30 IST. The endpoint must not send twice for the same date (store sent dates in `digest_log`), and exits without sending outside the window above.
  - **Sending:** Resend, from its default sender address, to `DIGEST_TO` only. Plain, readable HTML email; no tracking pixels.
  - **Subject:** `ThaliLens Alpha, <date>: X of Y testers logged today` — there's no single "day N of 7" any more since every tester has their own window; each per-tester line below shows that tester's own day number instead.
  - **Content, in this order:**
    1. Test so far: testers active today, testers on track for 5 of 7 days (photo entries only, per section 1), today's weakest meal slot, deposits so far (from 16 December), new sign-ups today, and a separate line for described-entry days per tester.
    2. Nudge list: testers with nothing logged today, and testers quiet for two days in a row, with their first name and code.
    3. One line per tester, with their own day number: meals logged by slot (B, L, S, D, Dr), refills used, water and activity sent or not, corrections, report opened or not. A tester past their own day 7 drops out of this list entirely.
    4. Problems: estimates that failed or timed out, and entries flagged as likely typos.
    5. Link to A7 for the day's reports and to A2 for the board.
  - **Admin preview:** a `Send test digest now` button in the admin area for any chosen date, sending to `DIGEST_TO` only.
- **A9 Sign-ups:** every `/join` submission, newest first: when they joined, their code, first name, WhatsApp number (shown as a tap-to-chat link to `https://wa.me/91<number>`, or flagged if missing), city, age band (flagged if missing), phone, home food, 7-day availability, source (how they heard, plus who shared it with them if given), a status (`new`, `contacted`, `added`, `declined`), a Link action (re-shows the tester's already-created link, for whenever the admin needs to resend it), an Edit details action (see below), and the same Pause/Delete as A1. Since `/join` creates the tester and signs them in immediately (T0), every row starts `added` — the status is the admin's own follow-up tracking (for example "I've messaged them to check in"), not a gate on access, and there is no separate "create tester" step here.
- **Edit details (A9 and A3):** opens a small form with every sign-up/tester field — first name, WhatsApp number, city, age band, phone, home food, availability, how they heard, who shared it, start date — using the same option sets and WhatsApp validation as `/join`, but nothing is required: an admin can save with only the fields they actually know filled in. Saving writes to the same `testers` and `signups` rows that `/join` and the Today missing-info card use (so once WhatsApp number and age band are both filled in this way, that card stops showing for that tester), stamps `signups.admin_edited_at`, and shows "Edited by admin on [date]" under the row so tester-entered details can be told apart from admin-entered ones. A tester created directly in A1 has no sign-up row yet — the first admin edit creates one.

## 6. Data model (minimum)

- `testers` (id, code, first_name, token, age_band, sex, weight_kg, goal, focus_areas, targets json, status, start_date — this tester's own day 1, include_in_results bool, created_at)
- `consents` (tester_id, text_version, agreed_at)
- `meals` (id, tester_id, date, slot, entry_type photo or described, initial_estimate json — the estimate as first logged, never overwritten, items json, kcal_low, kcal_high, kcal_best, protein, carbs, fibre ranges, confidence, confidence_reasons, question, answer, picked_option, corrected bool, logged_by, is_practice, opened_at, closed_at)
- `refills` (tester_id, meal_id, text, kcal_low/high/best before and after, is_late, created_at)
- `activities` (tester_id, date, type, minutes, intensity, steps, kcal_burned, is_rough)
- `day_status` (tester_id, date, finished_early bool, report_viewed_at, water_not_sent, activity_not_sent, water_ml — a running total for the day, not a separate log table)
- `dinner_checks` (tester_id, date, meal_id nullable — see T8, counts json, text, inside_range nullable until the admin confirms in A4)
- `deposits` (tester_id, offered_at, status, claimed_at, declined_at, confirmed_at, refund_requested_at, refunded_at, reference nullable — the admin's own note on what they matched in their UPI app) — one row per tester, created the first time the founding-offer card renders
- `survey_responses` (tester_id, answers json, submitted_at)
- `signups` (tester_id, first_name, age_band, whatsapp_number, city, phone_type, home_food, availability, how_heard, referred_by, contact_consent, admin_edited_at, status, created_at) — one row per `/join` submission, for A9. All the new fields are nullable in the database (pre-existing rows like `J01` predate them) but required at `/join` itself except `how_heard` and `referred_by`. `admin_edited_at` is set whenever the Edit details form (A9/A3) is saved.
- `spot_checks` (tester_id, meal_id, reference_kcal, source, created_at) — an admin-entered known calorie figure, checked against both the current and the initial estimate
- `events` (tester_id, name, props json, at) for screen views and taps
- `digest_log` (date, sent_at, status) — not tester-scoped, so not part of the tester delete batch

## 7. Prompts

### Meal photo prompt (system plus user)

You are a nutrition estimator for Indian home food. Look at this meal photo and the tester's note. List each food item with your best guess of the dish, the portion (katori, number of rotis, pieces or grams) and how it was likely cooked. For the whole plate, give calories as a low to high range and a best estimate, and grams of protein, carbohydrates and fibre, each as a range. Use values from the Indian Food Composition Tables (IFCT 2017) where possible. Give a confidence score from 0 to 1 based on visible factors only: whether each dish is recognisable, whether there is a reference for portion size, how much hidden oil or ghee is likely, and whether dishes are mixed. List what lowers confidence. If confidence is below 0.85, write the one question that would most improve the estimate, with 2 to 4 short answer options. If confidence is below 0.60, also give your top three guesses for the main dish. Reply only with JSON in the given schema.

### Refill prompt

This is a refill for the same meal. Current estimate: <JSON>. Refill: "<text>". Match each item to dishes already identified where possible, add the new portions, and return the updated JSON for the whole meal. Do not ask a question. Set `question` to null.

## 8. Estimate JSON schema

```json
{
  "items": [{"name": "dal tadka", "portion": "1 katori", "cooking": "tempered with ghee"}],
  "calories_range": [540, 660],
  "calories_best": 600,
  "protein_g_range": [18, 22],
  "carbs_g_range": [85, 100],
  "fibre_g_range": [9, 12],
  "confidence": 0.78,
  "confidence_reasons": ["oil level not visible"],
  "question": {"text": "How much oil went in?", "options": ["Low", "Normal", "High"]},
  "top_guesses": null
}
```

## 9. Privacy and safety

- Consent stored before any data is collected. Adults only.
- Photos are never written to disk, a database or blob storage, and are not logged.
- Paid Anthropic API key only.
- No analytics or ad scripts from third parties.
- All tester data deleted by 28 February 2027 unless the tester agrees to stay on as a beta tester.
- Wellness language only. No disease names, medicines or treatment advice anywhere in tips.

## 10. Build order (each step ends with a working deploy)

1. **B1, 6 December:** project, database, tester links, admin login, T1 consent, T2 setup, T3 home with empty cards, alpha and beta copy in place.
2. **B2, 7 December:** T4 snap and estimate through the model adapter with Claude Haiku 5.5, confidence routing, corrections.
3. **B3, 8 December:** T5 refills, T6 water and activity. Run the 20 home meals through the alpha itself as the accuracy check, and tune the prompt if needed.
4. **B4, 9 December:** T7 report and tips, A2 board, A3 tester detail with log for tester, A7 tester reports, A8 nightly digest email with Vercel Cron and Resend.
5. **B6, 8 December (small addition, ahead of B5):** rolling per-tester 7-day windows and the public `/join` sign-up page, replacing the single fixed test window everywhere a fixed date was used.
6. **B5, 8 December:** T8 set-day cards (dinner check, founding offer, survey), T9 About with delete-my-data, A4 to A6 (including CSV export and the include-in-results toggle), A9 sign-ups.
7. **Go or no-go, 10 December midday:** run the checklist below on Abhijit's iPhone and one Android phone. If it passes, send links with the welcome note. If not, start on WhatsApp on 11 December and move testers to the link on day 3.

## 11. Go or no-go checklist

- Link opens and keeps the tester signed in after closing the browser, on iPhone Safari and Android Chrome.
- Consent and setup complete in under a minute.
- Photo from camera and from gallery both work; an estimate returns in under 15 seconds on mobile data.
- The question and the top-three picker both appear and re-run correctly (test with a blurry or mixed plate).
- A refill updates the same meal and asks nothing.
- Water, activity and a report with tips work for a day with entries and for a day with none.
- Admin can log a meal for a tester, and it shows in their report.
- A7 shows each tester's report exactly as the tester sees it.
- `Send test digest now` delivers the digest to abhpaul@gmail.com with correct numbers, and the cron endpoint refuses calls without `CRON_SECRET`.
- Set-day cards can be previewed by the admin with a date override.
- Two testers with different start dates each see their own correct day number, practice boundary and report range; the board and digest show each at their own day; `/join` signs a new tester straight in with the right default start date.
- No photo is stored anywhere (check the database, logs and storage).
- Alpha and beta copy visible on the welcome screen, header and report footer.
- Each T8 card can be previewed via the admin-only override; the founding offer's UPI button and copy-to-clipboard fallback both work; "I've paid" and "Not for me" each record correctly and A5 shows the right status through to refunded.
- A "delete my data" request from T9 shows up on A1, and deleting a tester there (typed-code confirmation) removes every row in every tester-linked table.
- A6 shows correct, different numbers with demo testers included vs excluded, and every CSV export opens cleanly in a spreadsheet app.

## 12. Out of scope for the alpha

Native apps, push notifications, payments inside the app, WhatsApp integration, kids mode, Hindi interface, trends beyond today, barcode scanning, wearable sync.
