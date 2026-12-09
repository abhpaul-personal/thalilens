# ThaliLens Alpha

The full spec is in SPEC.md. Read it before any work.

Rules:
- Build one step at a time (B1 to B5 in SPEC.md section 10). Stop at the end of each step and wait for my OK.
- Every step ends with a working deploy on Vercel and a short list of what to test on my iPhone.
- Never store meal photos anywhere. All AI calls go through lib/ai/estimate.ts only.
- Use the exact tester-facing wording given in SPEC.md, including the alpha and beta lines.
- Follow the look and feel in SPEC.md section 3b and the reference images in design/. Do not fall back to a default template look.
- Keep secrets in environment variables, never in code or git.
- If something in SPEC.md is unclear or conflicts, ask me instead of guessing.
- Every new table that stores tester data must have a tester_id column and must be added to the tester delete batch in lib/data.ts in the same step it is created.
- Run `npm test` at the end of every build step. It includes a schema-driven test that writes to every table with a tester_id column and confirms deleting a tester leaves no row behind anywhere.
- Follow the Navigation section of SPEC.md and design/navigation-mockup.html for any new screen. Testers never get a hamburger menu.
