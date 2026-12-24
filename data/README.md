# Sample program rules

**SAMPLE DATA — not for real loan decisions.**

`sample-program-rules.json` is the rules file the checker loads. The engine does not hard-code investor matrices. To try a different set:

1. Keep the repo private before adding real guideline numbers.
2. Copy a new JSON file that matches `schema/program-rules.schema.json`.
3. Point `src/engine/loadSampleRules.ts` at that file, or replace `sample-program-rules.json` in place.
4. Run `npm test` and then `npm run dev`.

Each program lists occupancy, purpose, doc type, property type, FICO, loan amount, DTI or DSCR, reserves, credit seasoning, geography, and an LTV/CLTV grid. Every grid and overlay carries a short citation: investor, program, source document, and page.

`notes` records library gaps and conflicts (for example FMC 7 superseded by FMC 15, and the FMC 15 short-term rental conflict) instead of guessing a single live rule.

Do not commit raw guideline PDFs, full-text conversions, or long verbatim excerpts. Numbers plus short citations only.
