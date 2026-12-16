// Part 11.3: walks a fresh demo account through the real flow on a
// deployed instance and saves 9 named screenshots at 390x844 (iPhone
// width) into docs/screenshots/. Needs a live BASE_URL — this sandbox
// can't reach the deployed app, so this only runs for real after deploy:
//
//   BASE_URL=https://your-deploy.vercel.app npx tsx scripts/screenshots.ts
//
import { chromium } from "playwright";
import { mkdirSync } from "fs";
import path from "path";

const BASE_URL = process.env.BASE_URL;
if (!BASE_URL) {
  console.error("Set BASE_URL to the deployed app's URL, e.g. https://thalilens.vercel.app");
  process.exit(1);
}

const OUT_DIR = path.join(process.cwd(), "docs", "screenshots");

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });

  await page.goto(BASE_URL!);
  await page.screenshot({ path: path.join(OUT_DIR, "01-landing.png") });

  await page.getByRole("button", { name: /try the demo/i }).click();
  await page.waitForURL("**/setup");
  await page.screenshot({ path: path.join(OUT_DIR, "02-setup-age.png") });

  // Age band, then goal — both are chip taps per app/setup/SetupForm.tsx.
  // Goal chips only render after an age band is picked, and they're
  // appended after the age chips in the DOM, so each tap needs its own
  // name — a second button().first() just re-clicks the age chip.
  await page.getByRole("button", { name: "18 to 30" }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT_DIR, "03-setup-goal.png") });
  await page.getByRole("button", { name: "Eat better" }).click();

  await page.waitForURL("**/today**");
  await page.screenshot({ path: path.join(OUT_DIR, "04-today.png") });

  await page.goto(`${BASE_URL}/today?tour=1`);
  await page.screenshot({ path: path.join(OUT_DIR, "05-tour.png") });

  await page.goto(`${BASE_URL}/log/breakfast`);
  await page.screenshot({ path: path.join(OUT_DIR, "06-snap.png") });

  // Tap the first sample-meal thumbnail if one rendered.
  const sample = page.getByRole("button", { name: /thali|dal|poha|paratha|protein/i }).first();
  if (await sample.isVisible().catch(() => false)) {
    await sample.click();
    await page.waitForTimeout(4000); // real model call

    // The model sometimes asks one clarifying question (e.g. how much oil)
    // before giving the final estimate — answer it so 07 is always the
    // estimate screen, not a mid-flow question.
    const unsure = page.getByRole("button", { name: "I'm not sure" });
    if (await unsure.isVisible().catch(() => false)) {
      await unsure.click();
      await page.waitForTimeout(4000); // real model call, second pass
    }

    await page.screenshot({ path: path.join(OUT_DIR, "07-estimate.png") });
    // The Part 8 disclosure (components/HowThisWorks.tsx), not the Part 5
    // "What am I seeing?" panel button — those are two different things.
    await page.getByText("How this works", { exact: true }).click();
    await page.screenshot({ path: path.join(OUT_DIR, "08-how-this-works.png") });
  }

  await page.goto(`${BASE_URL}/report`);
  await page.screenshot({ path: path.join(OUT_DIR, "09-report.png") });

  await browser.close();
  console.log(`Saved screenshots to ${OUT_DIR}`);
}

main();
