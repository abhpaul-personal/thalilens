# ThaliLens: build spec for Claude Code

Version 0.20, 16 December 2026 (the 7-day alpha test closed without reaching its pass marks — see section 14 — and the app was rebuilt as a permanent public portfolio demo: no more testers, sign-ups, payments, or multi-day commitment. Sections 1, 4's T0/T1/T8, and 5's removed admin screens below are kept for the record and marked **ARCHIVED** — they describe the discontinued alpha test, not what's live today. See section 14, "Portfolio demo," for what the app actually does now). AI model: Claude Haiku 5.5. Owner: Abhijit Paul, Product Builder.

## 1. What this is — **ARCHIVED, describes the discontinued alpha test, see section 14**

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
  - `DIGEST_TO=you@example.com`
  - `CRON_SECRET` (random string; the digest endpoint rejects calls without it)
  - `config/foods.json` is not an environment variable but is config in the same spirit — per-100g kcal/protein/carbs/fibre for common foods, each with a `source` (IFCT 2017 for Indian dishes, package-label values for packaged items), plus standard portion gram weights (katori, roti, slice, teaspoon, tablespoon, spoon of ghee or oil, glass). See section 6b.

### Model adapter (important)

All AI calls go through one module, `lib/ai/estimate.ts`:

- `estimateMeal(imageBase64, note, testerContext) -> {estimate, breakdown}`
- `estimateMealFromDescription(description, note, testerContext) -> {estimate, breakdown}`
- `applyRefill(existingBreakdown, existingConfidence, refillText) -> {estimate, breakdown}`

The model's job is recognition only — see section 6b for why and how the resulting numbers are calculated instead of guessed. The alpha uses Claude Haiku 5.5 through the Anthropic API, sending the photo as an image block. Read `MODEL_PROVIDER` and `MODEL_ID` from the environment so a later switch is a configuration change; only the Anthropic provider needs to be implemented now. Ask for structured output via forced tool use, validate it with zod, retry once on invalid output, time out after 25 seconds and show a friendly retry message. No other file may call a model API directly. Switching model must be a change of environment variables only.

Meals logged before this change (`estimate_method = "model"`) have no breakdown to recalculate from, so their refills keep working the old way, through `applyRefillLegacy(currentEstimate, refillText) -> LegacyMealEstimate`, which re-estimates the whole meal the way the model always used to. New meals never use this.

## 3. Access

- **Testers:** the admin creates a tester and gets a personal link such as `https://<app>.vercel.app/t/<token>`, where the token is a random 22-character string. Opening the link sets a long-lived cookie, so the tester stays signed in. No passwords, no email, no phone OTP. If the link is shared, the admin can reset the token.
- **Admin:** `/admin`, protected by `ADMIN_PASSWORD` and a session cookie.

## 3b. Look and feel

Testers have already seen the ThaliLens intro note and demo videos, so the alpha must look like them. Reference screenshots are in `design/`: `reference-screens.png` shows all of them together, and there is one file per screen (setup, targets, estimate, question, refill, water-activity, report, trial). **Copy the look from these images, not the behaviour.** Where an image and this spec differ, the spec wins. For example, the alpha has no paywall screen (`trial.png` is for style only), and refills use the keyboard mic instead of a record button.

`design/navigation-mockup.html` is the approved reference for the tester bottom/top bar and the admin sidebar/phone bar — see section "Navigation" below. It uses a Tabler icon webfont for its own rendering only; the real app always uses lucide-react, per the Components list below.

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

### Logo

Kit in `design/logo/`. `thalilens-icon-color.svg` (inlined as `components/ui/Logo.tsx`) sits next to the "ThaliLens" wordmark in the wide-screen top bar, the admin sidebar header, `/join` and the welcome screen. `thalilens-icon-mono-solid.svg` is the solid one-colour version, for anywhere only a single colour is allowed. `thalilens-logo-sketch-bw.svg` / `thalilens-icon-sketch-bw.svg` are the black-and-white sketch versions, for print and documents, not the app. Never stretched (always square, fixed aspect) or recoloured — the colour version keeps its own palette even on a dark background. Minimum size 24 px; below that use the icon mark alone, never the wordmark.

### Admin area
Same colours and font, but it can be dense: tables and a desktop-friendly layout are fine.

## 3c. Navigation

Reference: `design/navigation-mockup.html` (layout, labels, colours and states — icons are lucide-react in the real app, not that file's webfont).

**Testers.** Under 768 px: a bottom bar, always visible while scrolling, four items with icon and label — `Today` (the Today screen), `Snap` (a raised round `--green` button in the middle, opens the snap flow full screen), `Week` (the weekly calendar and reports, i.e. T7), `Me` (profile and settings, i.e. T9). 768 px and up: a slim top bar instead — `ThaliLens` on the left, `Today`/`Week`/`Me`, and a `Snap a meal` button on the right. Same behaviour and badges either way. Tap targets at least 48 px, labels always shown, the active item in green with a bolder label. No hamburger menus for testers, ever.

- **Snap's slot suggestion:** pre-selected from the time, IST — Breakfast before 11:00, Lunch 11:00 to 16:00, Evening snack 16:00 to 19:00, Dinner after 19:00. A slot the tester has already skipped today, or that isn't one of their usual meals, is never suggested — the next usual, not-yet-skipped slot is picked instead, walking forward through B/L/S/D/Dr. Shows `Suggested from the time: <slot>` with a `Change meal` option to switch to another usual slot. A meal-card's own Snap/Skip buttons on Today are an explicit choice and never show this banner.
- **Week's badge:** an amber dot on `Week` once that day's report unlocks (`REPORT_TIME` or `Finish my day`), clearing once the tester opens the report for that day (`day_status.report_viewed_at`).
- **Hidden on focused flows:** consent, setup, `/setup/targets`, the snap and estimate flow (T4), the one question, and the meal detail page (T5) all hide the bar and show a back arrow at the top instead.
- iPhone: respects `env(safe-area-inset-bottom)` so the bar never clashes with Safari's own bottom toolbar or the home indicator — test both in Safari and opened from the home screen icon.
- The future iPhone and Android apps reuse the same four-item bottom bar.

**Admin.** 768 px and up: a left sidebar, `ThaliLens admin` at the top, three groups — Daily (Board, Sign-ups, Tester reports), Checks (Dinner checks, Deposits, Spot checks), Overview (Results, Testers, Requests). The active item gets a `--green-tint` background and green text. Amber badges count only things needing action — new sign-ups (status `new`), dinner checks waiting for confirmation, deposits claimed but not confirmed, open `Delete my data` requests — and never show at zero. Under 768 px: a bottom bar with Board, Sign-ups, Reports and More; `More` opens a list of the remaining screens with their own badges, and its own badge is their total.

- **A10 Spot checks** and **A11 Requests** are their own pages (spot checks across every tester with an accuracy summary; delete requests with links to each tester's A3) rather than being folded into another screen.

## 4. Tester screens

Keep every screen to one clear job, large tap targets (at least 48 px), text at least 17 px, and one primary button.

### T0 Sign-up (`/join`, public, no admin needed) — see also A9 — **ARCHIVED, see section 14**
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

### T1 Welcome and consent (first visit only) — **ARCHIVED, see section 14**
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
- First name (prefilled from the sign-up or from admin, editable).
- Age band: 18 to 30, 30 to 40, 40 to 50, 50 to 60, 60+ — only asked here if the tester's sign-up doesn't already have one. If it does, a locked line shows instead: `Age band: 40 to 50 · Change` (tap `Change` to edit). `testers.age_band` is the single source of truth for age band everywhere (A9, A3, the Today missing-info card, T2, targets) — if T2 asks and the tester answers, that answer is saved there too, so the Today card never asks again for the same thing.
- Sex: woman, man, prefer not to say.
- Weight in kg, optional, with the hint `Helps estimate activity calories. You can skip this.`
- Goal: Eat better, Lose a little, Build strength.
- Focus areas, multi-select: More protein, Less sugar, Less salt, More fibre. Small note: `Focus areas guide your tips. ThaliLens does not diagnose or treat any condition.`
- My usual meals, multi-select chips (Breakfast, Lunch, Evening snack, Dinner, Drinks), default all five selected: `Which meals do you normally have? The rest are hidden from Today by default.`
- Next screen shows daily targets (calories, protein, fibre, water) from `config/targets.json` with the line `Based on ICMR-NIN guidance for Indians. Your targets can be changed by the ThaliLens team.` Button `Start logging`.

### T3 Today home
- Header: date, `Alpha` badge, day counter `Day 3 of 7`.
- A `Today` / `Yesterday` switch at the top, only shown while the late-logging window is open (see "Late logging" below). Yesterday shows yesterday's slots with the same Snap, Describe and Skip actions; a `Fasting today` button only shows for today.
- Meal slot cards for the tester's own usual meals (default all five: Breakfast, Lunch, Evening snack, Dinner, Drinks — see "My usual meals" below); slots outside them are hidden with a small `Show all meals` link. Each shows logged (with calorie range, `late` if logged in the next day's window), `Skipped` with its reason and an `Undo`, or `+ Snap` and `Skip` side by side. More than one entry per slot is allowed.
- `Fasting today`: a one-tap button at the top. Marks the day as fasting and skips every one of the tester's usual slots not yet logged; anything already logged still counts. Once set, shows `Fasting day noted` instead of the button.
- Water card with a glass counter and a bar against target.
- Activity card with today's entries.
- Report card: before 21:30 shows `Your report is ready at 9:30 PM`, plus a `Finish my day` button that unlocks it early. After 21:30 shows `See today's report`.
- Set-day cards appear at the top on their dates (section 4, T8).
- Before the tester's own `start_date`: a banner `Your 7 days start on <date>. You can try a photo now to get used to it.` Entries before a tester's own start date are marked as practice and excluded from results.

**Late logging.** A tester can add, edit, skip or delete entries for the previous day until the next day's `REPORT_TIME` (21:30 IST) — after that the previous day is closed, and no day older than yesterday can ever be touched. Every entry made for yesterday through this window is stored with `is_late = true` and `hours_late` (hours past that day's own 21:30). Photos for a late entry may come from the gallery, same as any entry. Yesterday's report updates immediately and shows `Updated with a late entry`.

**Skip a meal.** Each meal slot card has a `Skip` action next to Snap, with one-tap optional reasons: `Didn't eat`, `Fasting`, `I usually don't have this meal`, `Ate but can't recall`. A skipped slot shows as `Skipped` on Today, never as missing, and can be undone. Logging a meal for an already-skipped slot clears the skip automatically.

**My usual meals.** Set in T2 setup and editable in T9 About: which of the five slots the tester normally has (default all five, so most testers never need to change anything). Slots outside a tester's usual meals are hidden from Today by default and never count as missed anywhere (Today, reports, board, digest, results).

**Your week card.** Just below the header, a card showing the tester's 7 days from `start_date` as 7 tiles in one row (also shown on T7, section 4). Each tile: weekday, date, and one of — calories for that day (about X, rounded to 50), `Fast` on a fasting day, or `Today` for the current day. Under the number, one dot per usual meal slot in B/L/S/D/Dr order (only usual slots): filled green `#0F6E56` logged, amber `#BA7517` added late, a short grey dash skipped, hollow missed, dashed not yet (today only). Future days are greyed out and not tappable. Tapping a tile selects it and shows calories and protein against target, one line on meals (for example `Dinner added late` or `Fasting day noted`), and an `Open report` button — for today, `Report locked until 9:30 PM` plus `Finish my day` until the report unlocks. Header: `Your week`, `Day N of 7`, and the date range; a tester with days before `start_date` (practice) gets a `‹ Practice days` link showing those the same way. After day 7 the title becomes `Your 7 days` and a `See your week summary` button opens a page with average calories and protein, best and weakest meal slot, and days logged.

**Navigation.** Today sits behind the `Today` tab of the bottom/top bar (section 3c); the bar's `Snap` button is the main way into T4, pre-selecting a slot from the time of day.

### T4 Snap and estimate
- Choose slot — preselected from the card tapped on Today, or from the time of day when opened via the nav bar's `Snap` button (section 3c), with a `Suggested from the time: <slot>` banner and `Change meal` option in that case only — then open the camera with a file input (`accept="image/*" capture="environment"`), also allowing a pick from the gallery (a separate control with no `capture` attribute, so mobile browsers offer the photo library rather than forcing the camera).
- Optional note field: `Anything the photo can't show? For example, cooked in ghee.`
- `Can't take a photo? Describe it instead`: for a meal that can't be photographed (already finished, a drink, etc.), a typed description replaces the photo and goes through the same confidence routing below, using a text-only model call. Each meal stores an `entry_type` of `photo` or `described`; described entries show on Today exactly like photo entries, with no visual difference.
- Show a progress state while the model runs.
- Estimate card shows: detected items with portions, calorie range (low to high) and best estimate, protein, carbs and fibre ranges, `How sure` as a percentage with a bar, and a per-item breakdown (item, grams, kcal) below the items list — see section 6b.
- Confidence routing, computed by the app from the model's confidence value:
  - 0.85 and above: logged straight away, with an `Edit` link.
  - 0.60 to 0.85: one question card from the model, with 2 to 4 answer chips and an `I'm not sure` chip. Answering updates only that one item's grams and totals, calculated in the app — no model call (section 6b). `I'm not sure` keeps the wider range.
  - Below 0.60: show the model's top three guesses for the main dish, plus `Type the dish`. Picking one re-runs recognition once (this is a new identification, not a calorie guess).
- Never more than one question per meal, and a question is only asked when a different answer would actually change the grams.
- Below the card: `Was this about right?` with `Yes` and `Not quite`. `Not quite` opens a simple edit of items and portions and counts as a correction.

### T5 Refills (meal stays open for 60 minutes)
- Tapping a logged meal on Today opens its meal detail view: items, calorie range, `How sure`, refills so far, then the refill controls below.
- The meal card shows `Meal open, add more food for 60 min` with a countdown.
- Quick chips: `+1 roti`, `+1 katori`, `+1 spoon ghee`, `+1 bowl curd`, `+1 glass chaas`.
- Text box: `Had more? Type or speak it.` Hint under it: `Tap the mic on your keyboard to speak, in English or Hindi.` Example placeholder: `2 more rotis with ghee, 1 bowl curd`.
- Each refill maps the added food to `food_id` and grams the same way a fresh meal does, then recalculates (section 6b) and never asks a question. The meal's `initial_estimate` (the estimate exactly as first logged, photo or described) is written once and never overwritten, so photo-only accuracy can be compared against photo-plus-refills later. Each `refills` row stores the calorie range and best estimate both before and after that refill.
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
- Available after 21:30 IST or after `Finish my day`. Computed by rules, no model call needed. A tester may view their own earlier report days back to their own `start_date` via `?date=`, never a future date and never another tester's — or back into their own practice days, where any exist.
- The same "Your week" card as T3 sits above the report, so a tester can jump straight to another day from here. `‹ Previous day` and `Next day ›` buttons below the header move one day at a time, bounded the same way (never past, never future), with practice days marked `Practice`.
- At 21:30, if today's dinner is neither logged nor skipped, the report leads with `Dinner not logged yet. Add it or mark it skipped?` (both actions offered) instead of the summary below.
- Lines:
  - `Eaten: about X kcal` (sum of best estimates, rounded to 50), with the range below.
  - `Right for you: about Y kcal`.
  - `Burned in activity: about Z kcal`, shown beside the target, never added to it.
  - Protein, fibre and water against targets.
  - Meals logged today by slot, marked `late` where `is_late`.
  - Skipped meals, each with its reason.
- `For tomorrow`: two or three tips from `config/tips.json` rules, for example:
  - Protein below 80% of target: suggest adding a katori of dal, curd, paneer or an egg to one meal.
  - Fibre below 70%: suggest a fruit and a katori of salad or sabzi.
  - Water below 75%: suggest two more glasses, earlier in the day.
  - No activity for 2 days: suggest a 20-minute walk after a meal.
  - Calories above target by more than 15%: suggest one roti or one serving less at the biggest meal, and adding salad.
  - All targets met: a short well-done line.
  - A meal marked `Ate but can't recall`: adds a note that the day's totals may be a little low.
  - **Fasting day:** no calorie, protein or fibre tips at all, and never anything suggesting eating more — only a gentle water line (if low) and `Fasting day noted`.
  - Never suggest extra exercise to make up for food, never suggest skipping meals, and never go below the safe floor in `config/targets.json`.
- Footer: `Estimates for general wellness, not medical advice. Check with a doctor before making medical decisions.` plus the alpha and beta line.
- A `Share` button that copies a plain-text version (for testers who want to send it to family).

### T8 Set-day cards — **ARCHIVED, see section 14**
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

### T9 About (the nav bar's `Me` tab)
- Name and age band, what ThaliLens Alpha is, the alpha and beta line, how estimates work (ICMR-NIN targets, Indian Food Composition Tables, confidence), a "My usual meals" card (same chips as T2 setup, editable any time), read-only daily targets, an always-visible add-to-home-screen help card, a contact line to message Abhijit on WhatsApp, and `Delete my data` which sends a request to the admin.
- "Sends a request to the admin" is a note on the tester's own events, surfaced as a "Data deletion requests" card on A1 — not a new table, since an event (already tester-scoped and in the delete batch) is enough to record a request and its handling.

## 5. Admin screens — **ARCHIVED navigation, see section 14**

The grouped sidebar/bottom-bar navigation described below (and in section 3c) is gone — the public demo's admin nav is just three flat links: Demo accounts (`/admin`), Spot checks, Results (section 14). Every page below still exists, still works, and is still reachable by its direct URL; only the navigation changed. A1 (create/manage a tester, pause, delete) moved verbatim to the unlinked `/admin/testers`; `/admin` itself now shows the public demo's own tester list instead (section 14).

Navigated via the sidebar (768 px and up) or bottom bar plus `More` (under 768 px) described in section 3c, grouped Daily (A2 Board, A9 Sign-ups, A7 Tester reports), Checks (A4 Dinner checks, A5 Deposits, A10 Spot checks), Overview (A6 Results, A1 Testers, A11 Requests).

- **A1 Testers:** create a tester (code like T07, first name, optional age band, optional start date), copy their link, reset the token. `start_date` defaults to the day after the link is created (clamped into `[TEST_WINDOW_START, LATEST_START_DATE]`) and is editable any time — editing it immediately shifts that tester's day counter, practice boundary, report range and set-day card dates.
  - **Include in results:** a per-tester toggle feeding A6. Demo testers and any code starting with `T0` (Abhijit's own internal test accounts) default to excluded; every other tester, including self-signups, defaults to included. Editable any time.
  - **Pause / Resume:** pausing keeps all the tester's data but their link shows `Your ThaliLens test is paused. Message Abhijit on WhatsApp if this is a mistake.` instead of the app. Resume undoes it immediately.
  - **Delete:** permanently removes the tester and all their data in every table (consents, meals, refills, water, activities, day status, dinner checks, deposits, survey answers, events) in one database transaction, so nothing is left half-removed. Before deleting, shows exactly what will be removed and requires typing the tester's code (for example T07) to confirm. After deleting, the tester's link stops working and they disappear from the board and results.
  - Pause and Delete are visually separate from Copy link and Reset link, and Delete is in `--alert` red (#B8452B) so it can't be tapped by mistake.
- **A2 Board:** grid of testers by calendar date by slot, showing each tester's own day number for that date and four states per slot — `Logged`, `Logged late`, `Skipped` (with its reason), `Missed` — plus `not yet` for today and practice/blank before `start_date`. A slot outside the tester's own usual meals shows blank, never missed. A `Fasting` marker shows next to a tester's name on a day they marked fasting. Water and activity sent or not; report viewed or not. Filter by date.
- **A3 Tester detail:** all meals with items, ranges, confidence, the question asked and answer, refills, corrections, a Delete and a Move-to-another-slot action per meal (same effect as T5's, for fixing duplicates or a WhatsApp-fallback meal logged in the wrong slot). Meals logged with the table method (section 6b) show a per-item breakdown (item, grams, kcal, flagged `unverified` where it applies) next to the spot-check box. `Log for this tester` lets the admin add a meal (upload photo, note), refills, water and activity on the tester's behalf; such entries are marked `logged by admin`.
  - **Interim (B3, replaced by this once built):** a minimal read-only page at `/admin/debug/[testerCode]/[date]` showing that day's meals (with both `initial_estimate` and the current, possibly-refilled values), refills, `water_ml`, activities, and the `water_not_sent`/`activity_not_sent` flags.
- **A4 Dinner checks:** for each check, the tester's true counts beside the estimate, and an `inside range` yes or no that the admin confirms.
- **A5 Deposits:** offered, claimed paid, confirmed received, refund requested, refunded on. "Confirmed received" is the admin's own attestation after checking their own UPI app for a matching ₹99 credit (the app has no payment gateway, so there's no automatic verification) — an optional free-text field lets them note what they matched it against (a UTR, a payer name) for their own record.
- **A6 Results:** the four pass marks computed per tester over that tester's own 7 days (not one shared calendar week), with live values (pass mark 1 counts photo entries only, per section 1), slot drop-off chart by day, correction rate, refill usage, deposit rate, a separate line for described-entry days per tester, and CSV export of every table. Shows which testers have finished their 7 days, are still in progress, or haven't started yet. Respects each tester's "include in results" toggle (A1); a link switches between the default (demo/T0x excluded) and every tester.
  - **Pass mark 1 (logging habit):** days with at least one same-day photo entry, out of 7 — a day the tester marked fasting is excused and comes out of the 7-day count entirely. A second figure, including late entries, is shown only for comparison.
  - **Pass mark 3 (meal drop-off):** uses only each tester's own usual meal slots; a skipped slot is excused from the rate, not counted as missed. Shows the skip-reason breakdown per slot.
  - Also shown: late entries per tester and per slot, and fasting days per tester.
- **A7 Tester reports:** pick a date, see every tester's daily report exactly as the tester saw it (same component, same tips, same wording), with a marker if the tester has not opened it yet, plus the same "Your week" calendar per tester (tapping a tile re-filters the page to that date) and `‹ Previous day` / `Next day ›` buttons next to the date filter. Lets the founder check tips and numbers before testers notice problems.
- **A8 Nightly digest email:** one email to `DIGEST_TO` every night from `TEST_WINDOW_START` (11 December) through one day past `TEST_WINDOW_END` (so through 1 January), covering every tester's own day-8 survey nudge however late they joined.
  - **Trigger:** a Vercel Cron job calling `/api/cron/digest` with `CRON_SECRET`, checked only via the `Authorization: Bearer` header, never a query parameter. Schedule `0 16 * * *` (UTC), which is 21:30 IST; on the Vercel Hobby plan the job can run any time within that hour, so it arrives between 21:30 and 22:30 IST. The endpoint must not send twice for the same date (store sent dates in `digest_log`), and exits without sending outside the window above.
  - **Sending:** Resend, from its default sender address, to `DIGEST_TO` only. Plain, readable HTML email; no tracking pixels.
  - **Subject:** `ThaliLens Alpha, <date>: X of Y testers logged today` — there's no single "day N of 7" any more since every tester has their own window; each per-tester line below shows that tester's own day number instead.
  - **Content, in this order:**
    1. Test so far: testers active today, testers on track for 5 of 7 days (photo entries only, per section 1), today's weakest meal slot, deposits so far (from 16 December), new sign-ups today, and a separate line for described-entry days per tester.
    2. Nudge list: testers with nothing logged today, and testers quiet for two days in a row, with their first name and code — never a tester who marked the day fasting or skipped every one of their usual slots.
    3. One line per tester, with their own day number: meals logged by slot (B, L, S, D, Dr), refills used, water and activity sent or not, corrections, report opened or not. A tester past their own day 7 drops out of this list entirely.
    4. Problems: estimates that failed or timed out, and entries flagged as likely typos.
    5. Link to A7 for the day's reports and to A2 for the board.
  - **Admin preview:** a `Send test digest now` button in the admin area for any chosen date, sending to `DIGEST_TO` only.
- **A9 Sign-ups:** every `/join` submission, newest first: when they joined, their code, first name, WhatsApp number (shown as a tap-to-chat link to `https://wa.me/91<number>`, or flagged if missing), city (optional), age band (flagged if missing), phone, home food (optional), 7-day availability (optional), source (how they heard, who shared it with them if given, and the `?src=` tag if any), a status (`new`, `contacted`, `added`, `declined`), a Link action (re-shows the tester's already-created link, for whenever the admin needs to resend it), an Edit details action (see below), and the same Pause/Delete as A1. City, home food and availability are optional at `/join`; WhatsApp number, age band, phone type and consent stay required. Since `/join` creates the tester and signs them in immediately (T0), every row starts `added` — the status is the admin's own follow-up tracking (for example "I've messaged them to check in"), not a gate on access, and there is no separate "create tester" step here.
  - **`/join` funnel counter:** an anonymous header above the table showing page views, form started (first field touched) and submitted, for a chosen day, plus the same three counts broken down by `?src=` tag. No personal data and no new cookies — just the existing `events` table (already tester-less-capable and in the delete batch by construction, since `tester_id` is nullable there).
  - **`?src=`:** an optional query parameter on `/join` — letters, numbers and dashes, max 20 characters; anything else is dropped. Stored on the signup and tagged on that tester's three funnel events.
- **A10 Spot checks:** every spot check across every tester, newest alongside an accuracy summary (the share whose reference figure falls inside that meal's estimated range), with a link to each tester's A3.
- **A11 Requests:** the `Delete my data` requests card moved out of A1 onto its own page — testers with an unhandled request from T9, a link to their A3 detail (for the actual delete, which still requires typing their code), and a `Dismiss` button for requests the admin has handled another way.
- **Edit details (A9 and A3):** opens a small form with every sign-up/tester field — first name, WhatsApp number, city, age band, phone, home food, availability, how they heard, who shared it, start date — using the same option sets and WhatsApp validation as `/join`, but nothing is required: an admin can save with only the fields they actually know filled in. Saving writes to the same `testers` and `signups` rows that `/join` and the Today missing-info card use (so once WhatsApp number and age band are both filled in this way, that card stops showing for that tester), stamps `signups.admin_edited_at`, and shows "Edited by admin on [date]" under the row so tester-entered details can be told apart from admin-entered ones. A tester created directly in A1 has no sign-up row yet — the first admin edit creates one.

## 6. Data model (minimum)

- `testers` (id, code, first_name, token, age_band, sex, weight_kg, goal, focus_areas, targets json, status, start_date — this tester's own day 1, include_in_results bool, usual_slots json nullable — this tester's own meal slots, null means all five, created_at) — `age_band` here is the single source of truth (section 6b's T2 note); `signups` no longer has its own copy.
- `consents` (tester_id, text_version, agreed_at)
- `meals` (id, tester_id, date, slot, entry_type photo or described, initial_estimate json — the estimate as first logged, never overwritten, items json, kcal_low, kcal_high, kcal_best, protein, carbs, fibre ranges, confidence, confidence_reasons, question, answer, picked_option, corrected bool, logged_by, is_practice, is_late bool — logged for a previous day through the late-logging window, hours_late nullable — hours past that day's own `REPORT_TIME`, only set when `is_late`, opened_at, closed_at, estimate_method — `"model"` (legacy, the whole meal guessed by the model) or `"table"` (calculated from `config/foods.json`, section 6b), breakdown json nullable — the per-item food_id/grams/kcal detail behind a `"table"` estimate, null for `"model"` meals)
- `refills` (tester_id, meal_id, text, kcal_low/high/best before and after, is_late, created_at)
- `activities` (tester_id, date, type, minutes, intensity, steps, kcal_burned, is_rough)
- `day_status` (tester_id, date, finished_early bool, report_viewed_at, water_not_sent, activity_not_sent, water_ml — a running total for the day, not a separate log table, is_fasting bool — set by the one-tap "Fasting today")
- `dinner_checks` (tester_id, date, meal_id nullable — see T8, counts json, text, inside_range nullable until the admin confirms in A4)
- `deposits` (tester_id, offered_at, status, claimed_at, declined_at, confirmed_at, refund_requested_at, refunded_at, reference nullable — the admin's own note on what they matched in their UPI app) — one row per tester, created the first time the founding-offer card renders
- `survey_responses` (tester_id, answers json, submitted_at)
- `signups` (tester_id, first_name, whatsapp_number, city, phone_type, home_food, availability, how_heard, referred_by, src nullable — the validated `?src=` tag, if any, contact_consent, admin_edited_at, status, created_at) — one row per `/join` submission, for A9. All the new fields are nullable in the database (pre-existing rows like `J01` predate them); at `/join` itself, WhatsApp number, age band, phone type and consent are required, while city, home food and availability are optional. `admin_edited_at` is set whenever the Edit details form (A9/A3) is saved. No `age_band` column here — see `testers.age_band` above.
- `skipped_meals` (id, tester_id, date, slot, reason, created_at; unique on tester_id/date/slot) — one row per skipped slot per day; logging a meal for the same slot deletes it.
- `spot_checks` (tester_id, meal_id, reference_kcal, source, created_at) — an admin-entered known calorie figure, checked against both the current and the initial estimate
- `events` (tester_id nullable, name, props json, at) for screen views and taps; `tester_id` is nullable so pre-sign-up events (the `/join` funnel counter) can be recorded with no tester yet to attach them to.
- `digest_log` (date, sent_at, status) — not tester-scoped, so not part of the tester delete batch

## 6b. Estimation method

**Why this exists.** A spot check on 8 December showed the model inventing calories: given 3 slices of white bread plus about 45 g of peanut butter, it correctly identified the items and the grams, but returned 650 to 850 kcal (best 740) for a meal that is actually about 505 kcal by the package-label values. It was guessing at a number it had no way to calculate, not misreading the plate.

**Who does what.** The model's only job is recognition: for each item on the plate, which food (a `food_id` from `config/foods.json`, or `"unknown"` plus a name when nothing on the list is a reasonable match), and roughly how much, as a grams range (low, best, high). The model never states a calorie or macro number for a known food. The app calculates calories and macros for each item from `config/foods.json` and sums them — this is `lib/nutrition.ts`, the only place that does this arithmetic. An `"unknown"` item falls back to the model's own rough guess for that one item only, flagged `unverified` in the breakdown and counted in the confidence (below).

**Ranges and confidence.** Each item's kcal/protein/carbs/fibre range comes from running its grams-low and grams-high through the food's per-100g rates, then summed across items for the meal's range — the same method used for the best estimate, just at the low and high grams. When the cooking style suggests oil or ghee that might not be visible in a photo (fried, ghee, oil, tadka, butter, sautéed, roasted), the high end of that item's kcal gets a flat widening of about one teaspoon's worth (45 kcal), on top of the grams-high figure. Any `unverified` item (an `"unknown"` food_id) adds a line to `confidence_reasons` and caps the meal's overall confidence at 0.75, however confident the model was about the items themselves.

**The one-question rule.** If confidence is below 0.85, the model may ask exactly one question, about exactly one item, whose answer only changes that item's grams (for example "How much peanut butter per slice?" with options Thin / Normal / Thick, each carrying its own grams range). The model only asks when a different answer would actually lead to different grams — if every plausible answer is the same weight, it asks nothing. Answering is deterministic: the app recalculates just that one item from the chosen option's grams and re-sums the meal, with no second model call, so an answer can never change the model's read of the rest of the plate.

**Refills.** A refill is recognised the same way a fresh meal is — food_id and grams for just the added food, no calories from the model — then merged into the existing per-item breakdown (added to a matching item by `food_id`, or appended as a new one) and recalculated. Never a full re-estimate of the whole meal.

**Unknown items and `estimate_method`.** Meals logged before this change keep their original numbers exactly as they were (`initial_estimate` is never touched) and are marked `estimate_method = "model"` — their refills keep using the old whole-meal re-estimate, since they have no per-item breakdown to recalculate from. New meals are marked `estimate_method = "table"` and carry a `breakdown` (per food_id/grams/kcal) alongside the usual totals, so the two methods' accuracy can be compared later.

**Worked example (the spot check above).** 3 slices of white bread (about 90 g) plus 45 g of peanut butter comes to about 504 kcal by `config/foods.json`'s package-label values — bread_white at 265 kcal/100g, peanut_butter at 588 kcal/100g — against the 650-850 kcal (best 740) the model had been inventing for the same plate.

## 7. Prompts

### Meal photo prompt (system plus user) — recognition only, see section 6b

You are recognising food in a photo of an Indian home meal, for a nutrition app. Look at this meal photo and the tester's note. You never estimate, calculate, or state calories, kcal, protein, carbs or fibre yourself — another part of the system looks those up from a food table and calculates them from the grams you give. Your only job is recognising what's on the plate and roughly how much of it there is. For each item, give a `food_id` from the food list if it matches, or exactly `"unknown"` plus your own rough fallback calories for just that one item if nothing matches. For every item also give a portion label, a grams range (low, best, high), and cooking style where visible or likely. Give an overall confidence score from 0 to 1 based only on how sure you are of the items and their grams. If confidence is below 0.85, you may ask exactly one question about exactly one item, whose answer changes only that item's grams, with 2 to 4 options each carrying their own grams — only if a different answer would actually change the grams. If confidence is below 0.60, also give your top three guesses for the main dish.

### Refill prompt — recognition only

You are recognising ONLY the extra food described in a refill note — not the whole meal, just what was added. Same recognition rules as above. A refill never asks a question and never gives top guesses.

### Legacy refill prompt (meals with `estimate_method = "model"` only)

This is a refill for the same meal. Current estimate: <JSON>. Refill: "<text>". Match each item to dishes already identified where possible, add the new portions, and return the updated JSON for the whole meal. Do not ask a question. Set `question` to null.

## 8. Estimate JSON schema

The model's own recognition output (no calories):

```json
{
  "items": [
    {
      "food_id": "dal_tadka",
      "name": "dal tadka",
      "portion_label": "1 katori",
      "grams_low": 140,
      "grams_best": 150,
      "grams_high": 160,
      "cooking": "tempered with ghee"
    }
  ],
  "confidence": 0.78,
  "confidence_reasons": ["oil level not visible"],
  "question": {"text": "How much oil went in?", "item_index": 0, "options": [{"label": "Low", "grams_low": 140, "grams_best": 145, "grams_high": 150}]},
  "top_guesses": null
}
```

The stored/displayed shape, after the app calculates calories and macros from `config/foods.json` (`lib/nutrition.ts`'s `buildEstimate`) — this is what's saved on `meals` and what the tester and admin screens render:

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
  "question": {"text": "How much oil went in?", "itemIndex": 0, "options": [{"label": "Low", "gramsLow": 140, "gramsBest": 145, "gramsHigh": 150}]},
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
- `Send test digest now` delivers the digest to you@example.com with correct numbers, and the cron endpoint refuses calls without `CRON_SECRET`.
- Set-day cards can be previewed by the admin with a date override.
- Two testers with different start dates each see their own correct day number, practice boundary and report range; the board and digest show each at their own day; `/join` signs a new tester straight in with the right default start date.
- No photo is stored anywhere (check the database, logs and storage).
- Alpha and beta copy visible on the welcome screen, header and report footer.
- Each T8 card can be previewed via the admin-only override; the founding offer's UPI button and copy-to-clipboard fallback both work; "I've paid" and "Not for me" each record correctly and A5 shows the right status through to refunded.
- A "delete my data" request from T9 shows up on A1, and deleting a tester there (typed-code confirmation) removes every row in every tester-linked table.
- A6 shows correct, different numbers with demo testers included vs excluded, and every CSV export opens cleanly in a spreadsheet app.
- 3 slices of white bread (90 g) plus 45 g of peanut butter comes out at about 505 kcal, range roughly 430 to 600 — not the 650 to 850 kcal the model used to invent for the same plate.
- 2 rotis plus 1 katori dal plus 1 katori rice plus 1 tsp ghee comes out within the values implied by `config/foods.json` for those items and grams.
- Answering a peanut-butter portion question with "Thick" raises the meal's total, with no second model call.
- A tester whose sign-up already has an age band is never asked for it again in T2; one answered there also stops the Today missing-info card from asking.
- Logging yesterday's dinner this morning works and shows `is_late`/`hours_late` correctly; the window closes at 21:30 and a stale link to yesterday then falls back to today.
- Skipping a slot with each of the four reasons shows `Skipped` on Today (never missing) and can be undone; logging a meal afterwards clears the skip.
- `Fasting today` skips every not-yet-logged usual slot, shows `Fasting day noted`, and suppresses calorie/protein/fibre tips (water and the fasting line only) on that day's report.
- Setting usual meals to Lunch and Dinner only hides the other three slots on Today (with `Show all meals` still reachable) and they never count as missed on the board, digest or results.
- At 21:30 with dinner neither logged nor skipped, the report leads with the prompt before the summary.
- The board and digest show the four slot states correctly, and the digest's nudge list skips a fasting or all-skipped tester.
- `/join?src=test` records a page view with that `src`, a signup with `signups.src = "test"`, and the funnel counter (overall and per-src) in A9 matches.
- The week calendar on Today and the report page shows the right dot for a logged, late, skipped and fasting day, using the admin date override to check more than one day at once; a tester with practice days can open `‹ Practice days` and see those too.
- Previous/next day on the report page never goes past today or before the tester's earliest practice day, and marks practice days `Practice`.
- After a tester's day 7, the card title becomes `Your 7 days` and `See your week summary` shows correct averages, best/weakest slot and days logged.
- A7 shows the same week calendar per tester, and its previous/next day buttons move the whole page's date filter.
- The tester bottom bar (under 768 px) and top bar (768 px and up) both work in Safari and opened from the home screen icon, with safe-area padding so the bottom bar never clashes with Safari's toolbar or the home indicator.
- Snap suggests the right slot at four different times of day, skipping an already-skipped or non-usual slot — check with the admin date/time override — and shows `Suggested from the time` with `Change meal` only when opened from the nav bar, never from a meal card's own Snap button.
- The amber dot on `Week` appears once today's report unlocks and clears once the tester opens it.
- The bar is hidden, with a back arrow instead, on consent, setup, `/setup/targets`, the snap/estimate flow and the meal detail page.
- The admin sidebar (768 px and up) and phone bottom bar plus `More` (under 768 px) show the right badge counts, and no badge at zero.

## 12. Reminders (beta and real app, not in the alpha)

The alpha has no reminder system of its own — it relies on the 21:30 report prompt (T7, Part C) and on Abhijit's own manual WhatsApp broadcasts to nudge testers. The real app and the beta should add:

- In-app push notifications on iPhone and Android, plus WhatsApp notifications through the WhatsApp Business Platform, with explicit opt-in for each channel.
- A dinner reminder if dinner isn't logged or skipped by a time the user picks (default 21:00).
- An optional morning nudge.
- Quiet days and fasting days are respected — no reminder fires on either.
- Users choose the channel(s) and times, and can switch either off at any time.
- Opt-in consent for each channel is recorded, for DPDP compliance.

## 13. Out of scope for the alpha

Native apps, push notifications, payments inside the app, WhatsApp integration, kids mode, Hindi interface, trends beyond today, barcode scanning, wearable sync.

## 14. Portfolio demo (what's actually live today)

The 7-day alpha test (sections 1, 4's T0/T1/T8, parts of 5) didn't get traction — testers didn't keep logging meals for a week — and was closed rather than continued. ThaliLens is now a permanent public portfolio demo: a B2C AI product case study anyone can try in one to two minutes, with no real users, no WhatsApp collection, no payments, and no multi-day commitment.

- **Landing page (`/`):** logo, pitch, subtitle, three feature blocks, three routes — Try the demo, watch the 60-second video, read the case study (`NEXT_PUBLIC_CASE_STUDY_URL`, hidden if unset) — a "What happened" section, a "How it was built" section, and a footer with a LinkedIn link and the line `Demo only. Not medical advice. Photos are never stored.`
- **Demo accounts:** "Try the demo" creates a tester with code `DEMO-xxxxxx` (the prefix, not a schema flag, is what the 7-day cleanup cron keys off) and `start_date = today − 4 days`, reusing the existing week-calendar machinery unchanged so a 5-tile seeded week renders correctly with zero other code changes. Setup is two taps (age band, then goal) via `app/setup/SetupForm.tsx`; `lib/demoSeed.ts` then seeds 5 days of realistic meals built from the real food table (no model call) in a deliberate mix — fully logged, a late dinner, a skipped snack, a full fasting day, and today partially logged. The daily report is always unlocked (no 9:30pm wait — there's no one left for that cutoff to mean anything for). "Reset demo" and "Delete my demo data" (`/about`) are immediate and self-serve; a daily cron (`/api/cron/demo-cleanup`) deletes any `DEMO-%` tester older than 7 days regardless. A first-visit notice states the 7-day deletion and no-photo-storage facts up front.
- **Laptop presentation (`components/ui/Screen.tsx`, ≥768px):** a 390×780 phone-frame plus a "What you're seeing" side panel, with path-based (and a shared `?how=1` override) text matching what's on the phone; under 768px, the same text is reachable via a "What am I seeing?" bottom sheet. Admin routes are excluded from this treatment.
- **Sample meals:** 5 real, EXIF-stripped sample photos (`public/samples/`, `lib/samples.ts`) tappable in Snap, running the real estimator (`lib/ai/estimate.ts`) and caching each result 24h in `sample_estimate_cache` (not tester-scoped, same precedent as `digest_log`) so repeat taps are instant and never re-call the model.
- **Guided tour:** a lightweight, query-param-driven overlay (`components/GuidedTour.tsx`) offered once after setup, walking Today → Snap → Week in under a minute, Skip/Next throughout, ending with a case-study link.
- **"How this works" (`components/HowThisWorks.tsx`):** a collapsed-by-default section on the estimate and meal-detail screens — per-item grams/kcal/source, the confidence and its reasons, and the question asked (with the answer picked), if any.
- **Cost and abuse limits (`/api/estimate`):** 15 real model calls per tester per day, 300 per day globally, 20 per day per IP, each over-limit call returning `Demo limit reached for today, try a sample meal`. Cached sample taps never call this route, so they keep working past any cap.
- **Admin:** trimmed to three nav links — Demo accounts (`/admin`, a simple overview with a manual delete), Spot checks, Results. Every other admin page from section 5 (board, sign-ups, dinner checks, deposits, requests, tester detail, reports) still exists and works, just unlinked, reachable by direct URL.
- **AI evidence:** `docs/AI_DECISIONS.md` (grounded in the real code — why recognition is split from calorie math, confidence thresholds, photo handling), `docs/EVAL.md` (a runbook, and once run against the live deploy, results, for the 5 sample estimates' run-to-run consistency), `docs/screenshots/` (via `scripts/screenshots.ts`, a Playwright script run against the live deploy).

## 15. Outcome

The alpha test's real, anonymized, aggregate-only usage data is in `docs/CASE_STUDY_DATA.md`. No per-tester rows, names, or contact details — sign-ups by source, active-testers-by-day, meal counts by entry type, average confidence, question-asked rate, refills, skips/fasting counts, corrections, and report-view rate, with AI cost per estimate noted as "not tracked" where token usage was never logged.
