# Filesure Company Search Audit

**Created:** 12/31/2026 21:48:16  
**Updated:** 12/31/2026 21:55:15  
**Exported:** 12/31/2026 21:56:57  
**Link:** [https://gemini.google.com/app/cff206bf8cb624ec](https://gemini.google.com/app/cff206bf8cb624ec)  

## User:

> 12/31/2026 21:48:16

you didn't build this. review it fast like a strict filesure engineer deciding who gets an interview. don't change any code.
live page: https://filesure-company-search-sand.vercel.app/
repo: https://github.com/inferno571/filesure-company-search
1. try the live page before reading code: a half-remembered name, a company number with typos on phone width, and a spelling-by-ear search. note anything confusing.
2. run 15 new queries from companies.csv without opening the existing test file, and report how many hit the right company at #1 and in the top 3.
3. skim the code and flag any claims the tests don't actually prove.
4. score functionality /20, architecture /20, presentation /15, design /10 with short evidence, and list only the top 3 fixes worth doing before submitting.

## Gemini:

> 12/31/2026 21:48:16 · Helium

> **Thinking steps**
>
> Evaluating your files for an interview decision
>
> Using skill: gemini-spark-instructions
>
> Exploring the live page to note confusing details
>
> Testing the live app on desktop and phone width
>
> Searching for Orchidale Software Private Limited on the company registry page
>
> Opening the Company search page
>
> Searching for kaveriya elect
>
> Browsing the search results for Kaveriya Electricals Private Limited
>
> Searching for infosis
>
> Searching for zefirus helthcare
>
> Viewing the search results for Zephyrus Healthcare
>
> Searching for kaweria electrikals
>
> Selecting Kaveriya Electricals Limited from the search results
>
> Spotting browser limitations regarding resizing to 390px
>
> Browsing the GitHub repository structure and README
>
> Scanning GitHub for your companies csv repository queries
>
> Requesting VM internet access to clone the repo

Before I continue, I need to enable network access on the remote computer.

> **Unsupported component** · action\_card\_content

## User:

> 12/31/2026 21:51:24

Allow

## Gemini:

> 12/31/2026 21:51:24 · Helium

> **Evaluated company search tool performance and documentation.**
>
> Cloning your repository into the sandbox directory
>
> Cloning the repository and listing files
>
> Inspecting companies csv to run new queries
>
> Inspecting companies.csv schema and package.json
>
> Scanning companies csv for diverse queries
>
> Sampling diverse companies from companies.csv
>
> Designing fifteen new queries from companiescsv for testing
>
> Designing fifteen queries from companiescsv for testing against your live search page
>
> Checking available runtimes to execute search queries
>
> Inspecting repository files for your search review
>
> Installing esbuild in /tmp/runner to execute search.ts
>
> Scanning your codebase files to inspect the exported search API
>
> Checking source APIs for running the 15 queries
>
> Running query numbers against your search code to test CIN items
>
> Running 15 new queries from companies.csv against search.ts
>
> Calculating hit rates from your companies CSV file results
>
> Reading README claims and src/search.ts implementation
>
> Scanning your source code to inspect letter counting logic
>
> Listing test files and reading e2e/page.spec.ts
>
> Inspecting your test files to spot unverified claims
>
> Reading test files to verify what claims they prove
>
> Reading benchmark and test generation logic
>
> Inspecting your source files for design and presentation details
>
> Checking responsive CSS and view markup in src/
>
> Structuring your live page walkthrough for the engineer review

**Verdict: Interview.** Solid engineering fundamentals, clean URL/a11y discipline, and honest docs—held back mainly by silent CIN normalization, noisy `Closest names` padding, and a few overclaimed test assertions. No code was modified.

## 1. Live Page Walkthrough (before reading code)

Tested at `1280×937` (the browser environment does not expose a `390×844` resize control, so phone-width visual checks are unverified live; `src/style.css` has `@media (max-width: 639px)` and `e2e/page.spec.ts` asserts `320 px`/`360 px` overflow).

- **Landing state (`/`):** The `<h1>` (`Company search`) and input label exist only for screen readers—visually there is just a bare search bar with **no placeholder text**, no clear (`×`) button, and the `"Sample data: 600 made-up companies"` disclaimer is buried in the footer. The `Try` suggestion chips disappear after submitting a search, including on empty-result pages where users need them most.
- **Half-remembered name (`kaveriya elect`):** Instant, clean results with no numeric score clutter. Correctly labels `"No exact match… Showing names that start the same way."`, updates filter counts live (`All states (3)`, `Active (2)`, `Under Liquidation (1)`), and flags duplicate names with an amber disambiguation note (`2 are Active in Uttar Pradesh. Check the year.`).
- **Spelling-by-ear (`zefirus helthcare`, `kaweria electrikals`):** Ranks the right top 2 companies first, **but** headlines the page with `"is not in our records"` right above the right answers, pads slots 3–5 with unrelated prefixes (`Devgiri Healthcare…`, `Nilgirica Electricals…`, `Bluepeak Electricals…`), and labels fallback buttons with the misspelled token (`Search only "helthcare" (65)`).
- **Typoed CIN (`U52577TN2024PLC110412`):**
  - Look-alike `O` for `0` (`...11O412`) matched directly with **zero notice** that input was rewritten.
  - Adjacent transposition (`...110421`) and swapped state+digits (`...NT...21`) both dead-ended at `"This number is not in our records."` with no `"did you mean"`.

## 2. 15 New Queries from `companies.csv` (before opening `tests/`)

Executed directly against `src/search.ts` (`search(companies, q)`).

| # | Query type | Query | Target rank | Bucket |
|---|---|---|---:|---|
| 1 | Exact w/ `Pvt Ltd` | `Vasundhra Textiles Pvt Ltd` | **1** | matches |
| 2 | `(India)` stripped | `Indrayani Packaging India Private Limited` | 2 | matches |
| 3 | Half-remembered | `Westbrooke trad` | **1** | matches |
| 4 | Phonetic (by ear) | `parwatia packeging india` | **1** | matches |
| 5 | Phonetic, no suffix | `vasundra textyles` | 2 | matches |
| 6 | Transposed letters | `Jaldahra Packaging India` | **1** | matches |
| 7 | Missing + swapped | `Devegiri Pakaging India` | **1** | matches |
| 8 | Word-order swap | `Steels Rangoliya India` | **1** | matches |
| 9 | Old name (`Pvt Ltd`→`Private Limited`) | `Tarangini Software Private Limited` | 2 | matches |
| 10 | Old name, typoed | `udayn electricals` | 5 | matches |
| 11 | Old name, truncated | `quillon trad` | 3 | matches |
| 12 | CIN lowercase + spaces | `u26723 rj 1993 plc 130688` | **1** | matches |
| 13 | CIN last 6 digits | `173706` | **1** | matches |
| 14 | CIN look-alike `O`/`I` | `U79I84TG2OO2PLC114522` | **1** | matches |
| 15 | CIN single transposition | `U64631GJ2023PTC103937` | miss | empty |

- **#1 hit rate:** **9 / 15 (60%)**
- **Top-3 hit rate:** **13 / 15 (87%)**
- Why #2, #5, #9, #10, #11 were not #1: genuine current-name / exact-name collisions in the 600-row dataset (for example, `Tarangini Software Private Limited` and `Indrayani Packaging India Private Limited` exist verbatim as current names on other rows).
- Real failure: **#15** (single adjacent digit swap `73`→`37`) is a dead-end empty state.

## 3. Code Skim: Claims the Tests Don't Actually Prove

- **Single-typo `99.3%` tests *name* strings, not the *company row*:** `tests/targets.test.ts` calls `typoInTop3`, which only checks `sameName`/`mainWords` (`tests/cases.ts:99–103`), not `typoRowInTop3`. Also, `typo()` performs random single-character edits—it does not test realistic phonetic substitutions (`ph`/`f`, `w`/`v`, `k`/`c`).
- **"Absent companies: 0 of 1,512" only checks `confident === false`:** `tests/targets.test.ts:40–44` passes even if the search returns misleading non-confident matches or padded `Closest names`.
- **Benchmark fairness gap:** In `bench/compare.ts:108,127`, `MiniSearch` and `Fuse.js` tune hyperparameters on a `1/50` sample, and `Fuse.js` is only scored on `1/4` of exact/typo/absent cases (and `README.md` already discloses rules were tuned on the golden queries).
- **Duplicate target-word reuse bug in `matchWords`:** `src/search.ts:314–327` records matched word indices in `before.used`, but never checks whether `positions` are already used before accepting a match (so repeated tokens can match the same word).
- **Overstated early-exit comment in `wrongLetters`:** `src/search.ts:375` says *"Stops counting above the limit"*, but only checks `Math.abs(a.length - b.length) > limit`—the inner DP loop always finishes.
- **No test checks for a CIN rewrite notice:** `e2e/page.spec.ts` (`12-number-found`) verifies `u16488 tg 1997 ptc 1oo685` finds `U16488TG1997PTC100685`, but never requires telling the user `O`→`0` was changed.

## 4. Scores & Top 3 Fixes

| Category | Score | Evidence |
|---|---:|---|
| **Functionality** | **17 / 20** | 13/15 top-3 on unseen queries, strong old-name/duplicate disambiguation, URL-synced filters. Docked for silent CIN look-alike rewrites, zero transposition fallback on CINs, and `Closest names` padding. |
| **Architecture** | **18 / 20** | Crisp separation (`number.ts`, `search.ts`, `view.ts`, `main.ts`), `WeakMap` prep cache, clean TypeScript, fast 117 KB static bundle. Minor leak: duplicate-word reuse in `matchWords` and un-gated `wrongLetters` loop. |
| **Presentation** | **12 / 15** | Thorough `e2e/page.spec.ts` (axe-core, forced-colors, clipboard fallback, 320px/zoom checks, keyboard nav) and honest `README.md` scaling notes. Docked for benchmark/test-claim gaps above. |
| **Design** | **8 / 10** | Zero clutter, sharp duplicate-name amber callout, clean typography. Docked for hidden title/no placeholder, no clear (`×`) button, disappearing `Try` chips on empty states, and `"is not in our records"` above valid phonetic suggestions. |
| **Total** | **55 / 65** | Clear pass to interview. |

### Top 3 Fixes Before Submitting
1. **Tighten `Closest names` + tone down the dead-end header:** Require candidates to match more than one unrelated trailing word (or rank/filter by full-query distance in `src/search.ts:185`), and change `"is not in our records"` to `"No exact match — closest names:"` when good suggestions exist.
2. **Make CIN normalization transparent (and suggest 1-swap matches):** Show a quiet notice when `O`→`0` / `I`→`1` rewrites a CIN, and show a non-confident `"Did you mean…"` suggestion for single adjacent transpositions instead of a flat dead end.
3. **Fix `matchWords` word reuse and tighten test claims:** Guard `extend()` against reusing indices already in `before.used`, and add visible chrome basics (search placeholder, clear `×` button, and keep sample-data notice visible above the fold).

## User:

> 12/31/2026 21:55:15

summarise into key relevant changes

## Gemini:

> 12/31/2026 21:55:15 · Helium

> Summarized technical search and interface improvements.

- **Tighten `Closest names` ranking (`src/search.ts:185`):** Stop surfacing candidates that match only a single trailing word (like `Healthcare`/`Electricals`); score against the full query, and soften `"is not in our records"` to `"No exact match — closest names:"` when suggestions exist.
- **Make CIN corrections visible & forgiving (`src/number.ts`, `src/search.ts:141`):** Show a brief notice when `O`→`0` / `I`→`1` rewrites the typed CIN, and surface a non-confident `"Did you mean…"` match for single adjacent transpositions instead of an empty dead end.
- **Prevent reused target words (`src/search.ts:314–327`):** In `matchWords`, reject `positions` already present in `before.used` so repeated query words can't match the same token twice.
- **Fix the DP early exit (`src/search.ts:375`):** Actually bail out of `wrongLetters` when a row's minimum exceeds `limit` (or update the comment).
- **Polish landing & empty-state UX:** Add visible search placeholder text, a clear (`×`) button, an above-the-fold sample-data note, and keep the `Try` chips visible on empty-result states.
- **Align tests & benchmark claims:** Assert `typoRowInTop3` (or clarify `"name"` in the README), add phonetic-swap test cases (`ph`/`f`, `w`/`v`, `k`/`c`), assert absent queries don't return noisy matches, and add an e2e check for the CIN rewrite notice.

Powered by Gemini Exporter (https://www.ai-chat-exporter.com)
