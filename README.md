# Sixth Sense

Local dashboard for a mortgage brokerage that brokers non-QM and investor/DSCR loans. The home screen summarizes the current sample scenario: which modeled programs fit, where they fail, and the best max LTV available. Scenario, calculators, and the program library sit inside the same workspace. A scenario run still returns every modeled investor program as **Eligible** or **Not eligible**, with the failed rule, the numbers, and a citation (investor, program, source document, page).

**SAMPLE DATA — not for real loan decisions.** The rules in `data/sample-program-rules.json` are a representative subset for building and testing this checker.

This repository is public. Make it **private before any real guideline data** goes in. Do not commit raw investor PDFs, full-text guideline conversions, or long verbatim excerpts. The Aspire guides are marked confidential.

## Run locally

Requires Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

```bash
npm test
npm run build
```

## What the checker covers

The sample file models 13 programs:

- Aspire Expanded Full Doc and Alt Doc
- Aspire DSCR
- FMC 10 Full Doc, Alt Doc, and DSCR Investor
- FMC 15 Investor DSCR, Prime, and Portfolio Closed End Second
- FMC 16 NonQM Full Doc and DSCR
- NQM Funding MCAN Prime and Investor DSCR (matrices labeled FMC 4; attribution unconfirmed)

Rule types exercised: FICO/LTV grids by purpose and occupancy, loan-amount limits, DTI and DSCR minimums, property types, state and city exclusions, reserves, credit-event seasoning, mortgage lates, and doc-type overlays.

Built-in calculators for LTV/CLTV, DTI, and DSCR (gross rent ÷ PITIA) can feed the scenario form.

## Edit or swap the rules file

Program rules live in `data/sample-program-rules.json` and follow `schema/program-rules.schema.json`. The engine in `src/engine/` loads that file and does not hard-code matrix grids.

1. Edit `data/sample-program-rules.json`, or replace it with another file that matches the schema.
2. If the filename changes, update the import in `src/engine/loadSampleRules.ts`.
3. Keep `meta.sample` set to `true` until the repo is private and a licensed reviewer has approved the live matrices.
4. Run `npm test`.

`data/README.md` describes the file layout. Library gaps and conflicts (FMC 7 superseded by FMC 15, the FMC 15 short-term rental conflict, FMC 4 attribution) are stored as notes in the data rather than guessed.

## Architecture

- `src/engine/` — pure TypeScript rule engine, calculators, and unit tests
- `src/dashboard/` — dashboard summary derived from the rules file and engine results
- `src/ui/` — React dashboard, form, calculators, program library, and results
- `src/ui/theme.css` — color, font, radius, and shadow tokens. Dark is the default; light overrides live in the same file.
- `data/sample-program-rules.json` — sample rules
- `schema/program-rules.schema.json` — JSON Schema for the rules file

No borrower data is stored. Nothing is deployed from this repo.
