# Company search page build

**Created:** 12/28/2026 21:27:48  
**Updated:** 12/31/2026 21:39:44  
**Exported:** 12/31/2026 21:40:37  
**Link:** [https://claude.ai/chat/74e97429-7a0d-3ae4-ba12-4815757a01f9](https://claude.ai/chat/74e97429-7a0d-3ae4-ba12-4815757a01f9)  

## User:

> 12/28/2026 21:27:48

help me write short crisp prompts to an AI agent for this (multiple prompts that ensure elite quality checks everything) and suggest exact skills to use (preferably inbuilt but tell me to install some if its worth it) FileSure (filesure.in) holds the official records of every Indian company and LLP: master data, directors, financials, filings and the original MCA documents. A small team builds it with the best AI tools available.

There is one task.  There is an included file (companies.csv) that I will attach in first prompt.
The task: build a company search
People rarely type a company’s name the way it’s registered. Build a search page over our list of 600 made-up companies that finds the right one anyway. It should:

* Find companies by name, old name or company number, even with a spelling mistake
* Show enough to tell two similar companies apart
* Filter by state and status
* Make it clear when nothing matches, and what to try next. Then put the page online on any free host (GitHub Pages, Vercel, Netlify, …).

## Assistant:

> 12/28/2026 21:28:21

> Checking whether the suggested skills exist.
>
> - Checking whether the suggested skills exist.
> - **Done**

I'll check which installable skills are current and look at FileSure's site, then write the prompts.

> Choosing the stack and hosting for a static search page.
>
> - Searched the web
> - Searched the web
> - Searched the web
> - Read a page
> - Choosing the stack and hosting for a static search page.
> - **Done**

These are written for Claude Code, in the order to paste them. **Start a new session for prompt 6**, so the reviewer hasn't seen the build.

## Skills

| Skill | Status | Use |
|---|---|---|
| `frontend-design` | You already have it here | Prompt 4 |
| `/code-review`, `/verify` | Built into Claude Code | Prompts 5 and 6 |
| `codex-dispatch` | You already have it here | Prompt 6, a second model's opinion |
| `webapp-testing` (Anthropic) | **Install** | Real browser tests with Playwright |
| `web-design-guidelines` (Vercel) | **Install** | Accessibility and UX audit |

```
npx skills add https://github.com/anthropics/skills --skill webapp-testing
npx skills add https://github.com/vercel-labs/agent-skills --skill web-design-guidelines
```

Skip the rest; more skills would mostly add noise on a job this size. Type `/verify` yourself, because recent versions no longer let Claude start it.

## Prompts

**1. Study the data** (attach `companies.csv`)
```
We're building a company search page over the attached 600 made-up companies, for FileSure (Indian company records). People rarely type the registered name. The page must:
- find companies by name, old name or company number, even misspelled
- show enough to tell similar companies apart
- filter by state and status
- make "no match" clear and say what to try next
It will be hosted free as a static site.

Don't build yet. Profile the CSV with code: columns, blanks, duplicates, inconsistent values, number formats, old names, and near-identical companies. Show real rows. End with the 5 data facts that should shape the search. Never edit the original CSV.
```

**2. Write the tests first**
```
Before any search code, write 80+ test queries from the real data as query → expected company number. Cover: typos, missing or swapped words, joined or split words, Pvt/Private, Ltd/Limited, &/and, sound-alike spellings, old names, partial names, full, partial, lowercase and mistyped company numbers, lookalike companies, and 15 queries that should match nothing.

Where a query is truly ambiguous, expect a set, not one answer. Lock 25 away as a holdout and don't tune on them. Then propose the simplest stack and ranking approach, with trade-offs. Wait for my OK.
```

**3. Build the search engine**
```
Approved. Build the search as a pure, UI-free module with tests.

Rank: exact number > exact name > exact old name > prefix > fuzzy. Common words like "Private Limited" or "India" must barely affect the score. Return why each result matched. Weak matches must be labelled as guesses, never shown as confident hits.

Report top-1, top-3, false matches on no-match queries, and speed. Target: top-3 ≥ 95%, zero confident false matches, under 50 ms. Fix causes, never special-case a query. Run the holdout once, at the end, and report it honestly.
```

**4. Build the page**
```
Use the frontend-design skill. Build the page: clean, fast, data-dense, trustworthy. The search box is the hero.

- Results update as I type. Highlight the match and say why, e.g. "Formerly: X".
- Each result shows name, number, status, state, and whichever fields best separate lookalikes in this data.
- State and status filters with counts, clearable, saved in the URL.
- If filters hide a strong match, say so and offer one click to show it.
- No match: repeat the query, offer closest names, and give specific next steps.
- Design the empty, loading, error and weak-match states too.
- Works on mobile and by keyboard. State that the data is made up.
```

**5. Try to break it**
```
Use webapp-testing to test the running page in a real browser at 375px and 1440px. Screenshot every state and look at each one. Try: empty and one-letter input, 500 characters, symbols, <script>, Hindi text, pasted numbers with spaces, fast typing, filters with no results, back/forward, refresh, and shared URLs.

Then run web-design-guidelines on the UI. Fix every real issue, add a regression test for each, and rerun everything. Show evidence, not claims.
```
Then type `/verify`.

**6. Independent review** (new session)
```
You did not build this. Assume it has bugs. Read the brief below, then write 30 fresh queries a real accountant, lender or founder might type, without reading the existing tests. Run them on the page and report every wrong, missing or confusing result.

Run /code-review. Ask Codex, via codex-dispatch, to review the ranking logic separately. Give me one list ranked by user impact, with steps to reproduce. Don't fix anything until I choose.

Brief: [paste the four bullets from prompt 1]
```

**7. Ship it**
```
Fix the items I approved and rerun all tests. Deploy to [Vercel / GitHub Pages]. Ask before creating any account or making a repo public.

Then test the LIVE URL, not localhost: 10 key searches, filters, no-match, mobile, a shared link in a fresh browser, and no console errors.

Write a short README: live link, how matching works, measured results, known limits, and what you'd do next. Every number must come from a real run.
```

## What will make it stand out
- **Test it yourself:** before prompt 7, type 10 searches from memory and paste any failures back in.
- **Look at the real product:** FileSure's own search accepts a name, CIN, LLPIN, PAN or GSTIN, and its look is clean and data-dense. Match that feel without copying its branding.
- **Know your ranking logic:** be ready to explain why one result beats another, since that is the likeliest follow-up question.

If you attach `companies.csv` here, I can tailor prompts 2–4 to its actual columns and trickiest lookalikes.

Powered by Claude Exporter (https://www.ai-chat-exporter.net)
