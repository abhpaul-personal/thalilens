import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { Card } from "@/components/ui/Card";
import { createDemoAccount } from "@/app/demoActions";

const CASE_STUDY_URL = process.env.NEXT_PUBLIC_CASE_STUDY_URL || "";

export default function Home() {
  return (
    <main className="min-h-dvh bg-bg text-ink">
      <div className="mx-auto max-w-[880px] px-6 py-12 flex flex-col gap-14">
        <section className="flex flex-col items-center text-center gap-4">
          <Logo size={56} />
          <h1 className="text-[32px] md:text-[40px] font-bold tracking-[-0.5px] max-w-[640px]">
            Honest calories and protein for Indian home food
          </h1>
          <p className="text-[17px] text-ink-2">A B2C AI product case study by Abhijit Paul</p>

          <div className="flex flex-col sm:flex-row gap-3 mt-4 w-full sm:w-auto items-center">
            <form action={createDemoAccount}>
              <button
                type="submit"
                className="rounded-full bg-green text-white text-[17px] font-bold px-8 py-4 min-h-[52px]"
              >
                Try the demo
              </button>
            </form>
            <a
              href="#video"
              className="rounded-full border-2 border-green text-green text-[15px] font-semibold px-6 py-3"
            >
              Watch the 60-second video
            </a>
            {CASE_STUDY_URL && (
              <a
                href={CASE_STUDY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[15px] text-green font-semibold underline"
              >
                Read the case study
              </a>
            )}
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <h2 className="text-[17px] font-semibold mb-2">Snap a plate</h2>
            <p className="text-[15px] text-ink-2">
              A photo estimate comes back with a range and how sure it is — not one fake-precise number.
            </p>
          </Card>
          <Card>
            <h2 className="text-[17px] font-semibold mb-2">Refills by voice</h2>
            <p className="text-[15px] text-ink-2">
              Indian meals come in rounds. Add more rotis or curd with a tap or by voice, no second photo.
            </p>
          </Card>
          <Card>
            <h2 className="text-[17px] font-semibold mb-2">A nightly report</h2>
            <p className="text-[15px] text-ink-2">
              Totals against your targets, activity shown beside the target, and two or three tips.
            </p>
          </Card>
        </section>

        <section id="video" className="flex flex-col gap-3">
          <h2 className="text-[22px] font-bold">Watch the 60-second video</h2>
          <video
            controls
            poster="/demo-poster.jpg"
            src="/demo-video.mp4"
            className="w-full rounded-[20px] border border-line"
          />
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-[22px] font-bold">What happened</h2>
          <p className="text-[15px] text-ink-2 max-w-[640px]">
            I ran a 7-day test in December 2026. Recruiting testers was hard, and none of the testers
            kept logging daily. I stopped the test, kept this demo, and wrote up what I learned.
          </p>
          {CASE_STUDY_URL && (
            <a href={CASE_STUDY_URL} target="_blank" rel="noopener noreferrer" className="text-[15px] text-green font-semibold underline self-start">
              Read the case study
            </a>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-[22px] font-bold">How it was built</h2>
          <ul className="list-disc pl-5 text-[15px] text-ink-2 flex flex-col gap-2 max-w-[640px]">
            <li>PRD first, milestone by milestone, built with Claude Code.</li>
            <li>Claude Haiku recognises food and amounts; a food table does the maths.</li>
            <li>Next.js on Vercel, with Neon Postgres.</li>
          </ul>
        </section>

        <footer className="flex flex-col items-center gap-2 text-center pt-8 border-t border-line">
          <p className="text-[15px] text-ink-2">
            Built by Abhijit Paul, Product Builder ·{" "}
            <a
              href="https://www.linkedin.com/in/abhpaul"
              target="_blank"
              rel="noopener noreferrer"
              className="text-green font-semibold underline"
            >
              LinkedIn
            </a>
          </p>
          <p className="text-[13px] text-ink-2">Demo only. Not medical advice. Photos are never stored.</p>
          <Link href="/admin" className="text-[12px] text-ink-2 underline">
            Admin
          </Link>
        </footer>
      </div>
    </main>
  );
}
