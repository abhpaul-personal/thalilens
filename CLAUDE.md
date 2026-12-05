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
