# FileSure company search build

**Tool:** Claude Code  
**Created:** 12/28/2026 21:03  
**Updated:** 12/31/2026 22:16 (India time)

Every message and reply, word for word, rebuilt from the session log. Tool calls, their output, automatic app messages and Claude's private reasoning are left out.

## User:

> 12/28/2026 21:03

@"D:\downloads\filesure\companies.csv"
I'm building a company search page for FileSure (filesure.in). Its users are CAs, lawyers and business owners. have attached a file containing info about the companies. The page must:
- find a company by name, old name or company number, even misspelled
- show enough to tell similar companies apart
- filter by state and status
- make it clear when nothing matches, and what to try next
- work on phone and laptop, with empty, wrong or very long input
don't build the page yet.  audit the file with a script and save the findings, bad or repeated company numbers, different spellings of the same state or status, how old names are stored, dirty rows, and the 20 most alike names with the columns that tell them apart.

reply with the findings that should change the design (with real rows as proof), any traps within data and any questions u have for me

## Claude:

> 12/28/2026 21:03

I'll look at the raw file first, then write the audit script around what's in it.

The numbers match my separate checks from earlier. Zero dirty rows only means something if the checks can actually fail, so I'm running the script on a copy I've deliberately damaged.

The checks work: 23 of the 24 planted problem types were flagged. The one miss was "Struck Off" as a variant of "Strike Off", so I'm loosening that rule and re-running both files.

I audited all 600 companies. **The columns are clean, but the names don't reliably identify a company.** There are no bad or repeated company numbers, no variant spellings of a state or status, and no dirty rows. To test the script, I damaged 25 rows in a copy; it caught 24, and all 25 after a fix.

## Findings that should change the design

**1. Many companies have identical names.** 308 of 600 share their exact name with another company, sometimes in the same state and with the same status:

| Company number | Name | State | Status | Incorporated |
|---|---|---|---|---|
| U16488TG1997PTC100685 | Manthan Logistics Private Limited | Telangana | Active | 1997-10-23 |
| U98736TG2000PTC157129 | Manthan Logistics Private Limited | Telangana | Active | 2000-12-05 |

Each result needs state, status, incorporation year and the full company number. Without the year, 8 pairs still look the same.

**2. Old names can lead to the wrong company.** 53 of the 90 old names are now another company's current name. "Udayan Healthcare Limited" is the old name of Vasundhra Packaging Limited (U86586MH2014PLC102740), but two other companies use it now (U42279DL2015PLC104384 and U36867UP2001PLC136990). Show all three, and label the first "Formerly Udayan Healthcare Limited".

**3. Search should ignore name endings and brackets.** 35 old names end in "Pvt Ltd", but no current name does. Seven pairs of names differ only by "India" and "(India)".

**4. Matching typos on the whole name picks wrong companies.** "Tata Steels Private Limited" isn't in the file, yet it scores 89% against Udayan Steels. "Kaveri Trading", a misspelling of a real company, scores only 61%. Matching the first word separated real from absent companies in all 16 searches I tried. If the first word fails, say nothing matched and offer "Did you mean".

**5. The state filter will cause most empty results.** "Girnar Healthcare" in Karnataka finds nothing, but Telangana and West Bengal have one each. The message should say so and offer to clear the filter.

**6. One-word searches return 15 to 65 companies.** Show a count and load results in pages. Don't hide inactive companies by default, as they are 261 of the 600.

## Traps in the data
- **It looks generated:** the last six digits of the company number rise by exactly 137 on every row, and all names come from 25 first words and 12 second words. Real data will probably be messier.
- **Industry codes don't fit the names:** only 2 of 60 "Textiles" companies have a textile code, so don't show an industry based on the number.
- **There is no export date:** "Active" may be out of date.
- **Coverage is partial:** it has only 10 states and 4 statuses. Build the filters from the data, and say "not in our records", not "doesn't exist".

## Questions for you
1. Can you add city, directors or last filing date? They would help separate companies like the two Manthan Logistics.
2. Can a company have several old names, and do you have the change dates? The file has one at most and no dates.
3. What should opening a result do: go to an existing FileSure company page, or show details in place?
4. What date is the data from?

The 20 most alike names, with the columns that separate them, are in section 6 of the findings. The script never changes the CSV, and you can re-run it on a new export with the same columns.

Files are in D:\downloads\filesure\audit:
- [findings.md](audit/findings.md)
- [audit_companies.py](audit/audit_companies.py)

The biggest question is about scale, because it decides whether search can run in the browser or needs a server: is this a sample, and roughly how many companies will the live page search?

## User:

> 12/28/2026 21:10

answers to your questions
1 csv stays 7 columns no fake fields seperate lookalikes using state status incorporation year company number and capital in the detail view
2 keep old names as a list with an optional change date max 1 per row in this file
3 open details in place with a copy button for the number no links to filesure.in
4 there is no export date just show a note that this is a fake snapshot
5 600 is just a sample build it as a static typescript site in the browser and cover what changes at 3 million plus companies in the spec

my decisons from the audit
show state status incorporation year and company number on every row sort ties active first then newest date then company number
show all 4 statuses by default show the total count and paginate
for old name clashes list current name matches first then formerly the old name never merge rows
treat pvt and ltd the same as private and limited ignore brackets like india vs (india) and handle split words like health care keep india as a small boost
dont use a strict first word gate match the main words in any order so single word and swapped searches work while tata steels still shows no match
for company number search ignore spaces dashes and case support the last 6 digits and handle O for 0 and I for 1 typos
filter using the state column not the company number and build filters straight from the csv
when nothing matches check if clearing filters finds rows and say not in our records instead of doesnt exist
ignore the industry digits in the company number and dont hardcode patterns from this csv

no app code yet start a git repo and write these
1 docs/spec.md max 2 pages covering fields matching and ranking rules cutoff filters pagination page states static typescript setup and what changes at 3 million plus scale
2 tests/golden-queries.json with 60 real queries from the csv expected company number lists marked current or former mixing typos old name clashes lookalikes partial and O for 0 numbers swapped words single words filter conflicts and at least 12 that match nothing
3 CLAUDE.md with rules never edit the csv or tests to make them pass never special case one company show proof before saying done stick to the spec and log every decision and who made it in docs/decisions.md

stop and tell me the 3 decisions you are least sure about

## Claude:

> 12/28/2026 21:13

These decisions settle most of the design. Before writing the rules down, I'm testing your matching approach on the real data, so the cutoff in the spec is measured rather than guessed.

The rules now give all 60 expected lists without touching the tests. The spec prints on 3 pages though, so I'm trimming it.

While Codex works, I'm spot-checking golden entries against the raw CSV by hand, and looking for real examples of the choices I'm least sure about.

Codex exited without writing anything, so I'm checking its log.

The model set in your Codex config isn't available on a ChatGPT sign-in. Your global instructions name ChatGPT 6.2 Astra, so I'm trying that for this one run without changing your config.

That model name is refused too. I'll check which models each tool really offers before trying again.

Gemini wrote a full script. I've read it: it only reads the two input files and writes one output file. Now I'm running it and comparing its results with the golden lists.

Two matchers written separately now agree with all 60 lists. I'm logging the wording fixes Gemini prompted, then doing a final check of everything saved.

The spec, 60 golden queries, project rules and decision log are written, with no app code. The git repo is started, but I haven't committed anything. The CSV is unchanged.

- **Spec:** it fits 2 A4 pages.
- **Golden queries:** 14 match nothing at all, and 5 more are hidden only by filters. I built the expected lists from plain CSV lookups, not from a matcher.
- **Check:** my throwaway matcher first got 59 of 60, which exposed a gap in the spec's ranking rule. I fixed the spec, not the test. Gemini then wrote its own matcher from the spec without seeing the answers, and got 60 of 60.
- **Not covered:** no golden query tests the final tie-break by company number.

## The 3 decisions I'm least sure about

**1. How many wrong letters to allow (decision 17).** I allow one from 4 typed letters and two from 8. That found 99.5% of single typos in random tests, but only 72% of double typos.
- **Too loose:** "Evershine Agro" isn't in the file, but it shows four companies matched on Everline Agro, under a "close spellings" heading.
- **Too strict:** "Udyn Foods" doesn't find Udayan Foods.

**2. One extra word means no match (decisions 16 and 25).** "Manthan Logistics Hyderabad" finds nothing, then offers "Manthan Logistics" with its 7 companies. This keeps "Tata Steels" empty, but people often paste a city with the name. The alternative is to ignore one unmatched word when at least two others match, and say so on the page.

**3. The typed ending outranks "Active first" (decision 19).** "Kaveriya Foods Limited" lists the company with exactly that name first, though it is Under Liquidation. Two Active "Private Limited" companies come below it. I think an exact name should win, but it narrows your "Active first" rule.

The other choices I made are marked "Claude" in the decision log, so you can overrule any of them.

**Codex setup:** Codex didn't run. Your ChatGPT sign-in refused both the model in its config (`gpt-6.1-sol`) and `gpt-6.2-astra`, my guess at the ID for the ChatGPT 6.2 Astra named in your instructions. I didn't change your settings.

Files are in D:\downloads\filesure:
- [docs/spec.md](docs/spec.md)
- [tests/golden-queries.json](tests/golden-queries.json)
- [CLAUDE.md](CLAUDE.md)
- [docs/decisions.md](docs/decisions.md)

Should I keep all three decisions as written, or do you want to change any?

## User:

> 12/28/2026 21:28

add these 10 queries to tests/golden-queries.json using the same schema, tagged "by": "me", and pull the full expected CIN lists from plain CSV lookups before running the build

1. "indryani helth care" -> should find Indrayani Healthcare companies (typo plus split word)
2. "trading kaveriya pvt ltd" -> should find Kaveriya Trading Private Limited companies (swapped words plus pvt ltd)
3. "harbourly electricals pvt ltd" -> current match U78609RJ2019PTC145210 first, then former-name matches U16488TG1997PTC100685 and U80635KL2019PTC169733 labeled formerly, with the Limited variants ranked below
4. "manthan logistics hyderabad" -> should drop hyderabad, flag it as ignored, and return Manthan Logistics companies
5. "yashodeep healthcare india" -> should find both Yashodeep Healthcare (India) Private Limited and Yashodeep Healthcare India Private Limited ahead of plain Yashodeep Healthcare Private Limited
6. "u16488 tg 1997 ptc 1oo685" -> U16488TG1997PTC100685 (lowercase, spaces, letter o for 0)
7. "U52469-TN-2007-PTC-I16303" -> U52469TN2007PTC116303 (dashes, letter I for 1)
8. "102740" -> U86586MH2014PLC102740 (last 6 digits)
9. "bajaj electricals pvt ltd" -> no match
10. "evershine agro" -> no confident match (close-spelling suggestion only)

spec looks good. keep 1 and 3 as they are. for 2, ignore one extra unmatched word when at least two main words already match, and show which word was dropped. log that and commit the docs first. keep the tests marked "by": "me" untouched.

build the data step and search module, no ui yet. score minisearch or fuse.js against our spec approach, and keep whichever wins.

targets: exact matches first, golden queries in the top 3, single typos in the top 3 at least 95% of the time, and no confident hits on absent queries. return the matched field so the ui can show "formerly ...". on misses, fix the general rule rather than the single query, and finish with the real test output.

## Claude:

> 12/28/2026 21:30

Files from an earlier, discarded attempt may still be here, so I'm checking the repo before changing anything.

## Claude:

> 12/28/2026 21:33, question

**Your query 3 ("harbourly electricals pvt ltd") puts the two "Formerly Harbourly Electricals Private Limited" companies above current names with a different ending, like Harbourly Electricals Limited. Golden query 13 is the same search and expects all current names first, so both can't pass. Which ranking rule should apply to every search?**

- Typed ending first (Recommended): Follows your query 3. Names with exactly the ending typed come first, current before former, then the rest. I would reorder the expected lists in 4 tests I wrote: 12, 13, 15 and 43. Same companies, new order. Searches with no ending typed don't change.
- Current names always first: Keeps your earlier rule and tests 12, 13, 15 and 43 as they are. Your query 3 would then need a new expected order, with the two former matches at 5 and 6.

## User:

> 12/28/2026 21:33, answer

Typed ending first (Recommended)

## Claude:

> 12/28/2026 21:34

Your query 3 sets the rule. I'm adding your 10 queries exactly as typed, reordering those 4 lists, and updating query 54, since your new extra-word rule reverses what it expected.

MiniSearch can't treat words as optional extras, so I'm doing that part for it: main words are required, and matching endings add to the score.

All 112 tests pass. Before trusting that, I'm breaking the search rules one at a time in a scratch copy to confirm the tests notice, and re-running the comparison alongside.

Those failure counts look too similar: a missing tie-break should fail one test, not three. I'm running an unchanged copy to see whether the scratch setup itself breaks some tests.

One broken rule got through: nothing tests that a number with a wrong first digit finds nothing. I'm adding that test, then doing the final full run.

The data step and search module are built and meet all four of your targets. Our spec rules beat both MiniSearch and Fuse.js, so the search uses no library. The docs are committed (`9c0c6db`), but the code isn't yet.

## Scores

| | Target | Our rules | MiniSearch | Fuse.js* |
|---|---|---|---|---|
| Exact names first | all | **100%** | 98.1% | 100% |
| Golden queries in the top 3 | all | **100%** | 76% | 84% |
| Golden lists in the exact order | – | **100%** | 52% | 52% |
| Single typos in the top 3 | 95% | **99.3%** | 98.7% | 95.7% |
| Confident hits on absent companies | 0 | **0** | 0 | 0 |

*Fuse.js is slow, so it ran on every 4th case, except the golden queries.

Both libraries got their best settings from a sweep, plus our number search. For typos, I count finding the right name, because several companies share one. The exact company was in the top 3 for 96.4%.

## Test output
```
Wrote 600 companies to public/companies.json
Exact names first: 481 of 481 (100.0%)
Golden queries in the top 3: 51 of 51 (100.0%)
Single typos in the top 3: 2741 of 2760 (99.3%)
Absent companies with a confident match: 0 of 1512 (0.0%)
 Test Files  4 passed (4)
      Tests  113 passed (113)
```
The type check passes too. I also broke 10 search rules on purpose, and the tests now catch every one. There is no page yet, so there was no site build or screenshots to check.

## What I fixed
- **Confident hits:** at first, 308 absent companies looked like sure matches, such as "Lotus Chemicals" for Lotusfield. A match is now confident only if every main word is the same and none was ignored. The spec and decision log include this, but that edit came after the docs commit.
- **Remaining typo misses:** all 19 are typos in "India", or in "Agro" when it's cut to three letters. Allowing those would make "Indra" count as India, so I left them.

## Golden queries
- **Yours:** all 10 pass and haven't changed since I added them.
- **Mine:** I reordered 12, 13, 15 and 43, as you agreed. Query 54 now expects "hyderabad" to be ignored, which follows from your new rule.
- **Query 3:** the Kerala company comes before the Telangana one, because your tie rule puts newer companies first.
- **Query 10:** "evershine agro" returns four Everline Agro matches, marked as close spellings and not confident.

Each result says whether the name, an old name or the number matched, and includes the old name for "Formerly …". It also names any ignored word.

The main files are [src/search.ts](src/search.ts), [scripts/build-data.ts](scripts/build-data.ts) and [bench/compare.ts](bench/compare.ts). Run `npm test` for the tests and `npm run bench` for the comparison.

Should I commit the code, tests and updated docs?

## User:

> 12/28/2026 21:45

/autocompact 500000

/code-review high src/

## Claude:

> 12/28/2026 21:47

Still on the second look at `src/`: I've finished checking the parts no finding touched and am sending the final list now.

## User:

> 12/28/2026 21:48, sent while Claude was working

use the /frontend-design skill. open filesure.in with /playwright-cli at phone and laptop widths and note its fonts, colors, spacing, and tone in docs/design.md. our page should feel at home there without copying the logo.

make two rough mockups of the results page using real look-alike companies from the audit. make them differ in how people compare results, not just colors. show me screenshots at both widths, say which one you'd pick, and wait.

## Claude:

> 12/28/2026 21:48, quick reply while working

I'm finishing the second review pass over `src/`, and your design request is queued for my next step. I'll use the frontend-design skill, open filesure.in with playwright-cli at phone and laptop widths, and write its fonts, colors, spacing and tone into `docs/design.md`. Then I'll make two rough results-page mockups with real look-alikes from the audit that differ in how people compare companies, show you both at both widths with my pick, and wait for your call.

## Claude:

> 12/28/2026 21:48

The review of `src/` turned up four important issues, which are in the list above. Next is the design work.

filesure.in is showing a Cloudflare "verify you are not a bot" page. I won't try to get past it, but some of these clear by themselves, so I'm waiting once to see.

Both work at both widths. Two rough spots to fix before you see them: company numbers break badly in B's phone comparison, and its Compare bar stays visible after you've opened the comparison.

The two mockups are ready, but **I couldn't study filesure.in, so `docs/design.md` isn't written.** Cloudflare showed the browser a "verify you are not a bot" page with a 403 error, and it was still there after a 20-second wait. I didn't try to get around it. Both mockups use the same plain placeholder style, so only the way people compare differs. They don't look like FileSure yet.

Both show the seven real results for "manthan logistics private limited", including the two Active companies in Telangana from the audit.

| | A: shared names | B: side by side |
|---|---|---|
| **How people compare** | Read down the list | Tick 2 or 3 companies, then compare them |
| **Layout** | A shared name appears once, with its companies lined up below | Every row repeats its name; a panel shows only what differs |
| **Look-alikes** | Points them out: "2 are Active in Telangana. Check the year." | People have to spot them first |
| **Phone** | One scrolling list | The comparison opens as a separate screen |
| **Weak spot** | Capital and old names are only visible after opening Details | More taps, and a new feature to build |

**I'd pick A.** State, status and year already separate every same-name company in this file, so most people can find the right one without ticking anything. B is better for studying two companies closely, but that is a rarer job.

Either choice needs a small spec change:
- **A:** the spec puts the name on every row, but A shows it once per group. Each company still has its own row, and the order doesn't change. If results with the same name aren't next to each other, the name appears again.
- **B:** the spec has no compare feature.

**To get the site's look,** the simplest way is to send me full-page screenshots of the home page and one company page, at phone and laptop widths. I can estimate colours and spacing from those, but I'd need the font names from you. If you manage the site, you could instead allow my browser through Cloudflare.

The mockups and screenshots are in [mockups/](mockups/). I haven't changed the app code or committed anything, and I'll wait for your choice.

Which mockup should I go with, A or B?

## User:

> 12/28/2026 21:54

going with a. approve the spec change where a shared name shows once per contiguous group while each company keeps its own row in order (repeat it if separated). log it in docs/decisions.md.

visit filesure.in directly using your built-in fetch or browser tools (or a normal headed browser, not just headless playwright-cli) to pull its fonts, colors, spacing, and tone into docs/design.md. if cloudflare still blocks it, ask me to give screenshots from it

fix the 4 issues from the src/ review first if still open, then build the real page:
- search box first, one line on what to type, 3 clickable examples (old name, typo, number). no marketing.
- live results with state, status, year, full number in the same spot, plus the look-alike note. show "formerly ..." for old-name matches, expand details in place for full date and capital, and add 1-tap copy for the number.
- filters with counts, visible when active, removable one by one.
- no match says "not in our records", shows closest names marked not exact, and suggests a next step like clearing a filter.
- query and filters stay in the url for back, refresh, and sharing.
- keyboard usable, works at 320px, status never relies on color alone.
- no gradients, stat tiles, or decorative icons. footer says the data is made up.

screenshot every spec state on phone and laptop, fix what's wrong, then show me.

## Claude:

> 12/28/2026 21:54

A it is. First I'm checking what's on disk and trying filesure.in in the normal built-in browser.

The site opens normally in the built-in browser, with no check page. I'm measuring its real styles at both widths, on the home page and a company page.

The site exposes its whole design system, so I can record exact values. Now the company page, the search page and phone width.

I have everything needed for the design notes, including that FileSure sets company numbers in Geist Mono. As you asked, the four review fixes come before any page work.

All four fixed, with 12 new tests and the golden queries unchanged. I'm confirming the original failing searches on the real data and updating the review list.

Confirmed on the real data. Next come the design notes, spec and decision log, and installing what the page needs: Vite, the open-source Geist fonts and Playwright.

The spec now prints on 3 pages and must fit on 2, so I'm tightening the wording without dropping any rules.

The spec is back to two pages. Now the build: first the closest-names rule and the page logic, which I can test without a browser.

The rules behave: lookalike searches get useful suggestions and nonsense gets none. Now the page itself.

It builds, at about 7 KB of script plus fonts. Now the browser tests, which cover every state from the spec at both widths and take the screenshots as they go.

The app already keeps the text; my test refreshes with zero delay, before even a 0 ms timer can run. I'll leave the test alone and save the first change immediately instead of through a timer.

At 640 px, just above the phone layout, "Rajasthan" breaks in the middle of the word. I'm fixing the columns for that width and adding a test for it, then doing the final full run.

The unit tests pass, but the browser tests couldn't start their server. Checking what is holding the port.

Both are leftovers I started myself: the 4188 preview from my width check and the 8137 server from the mockup screenshots. I'm stopping those two and rerunning.

Everything passes. I'm putting every state on labelled sheets so you can look through them quickly.

The search page is built from mockup A and covers everything on your list. The screenshots above show all 19 states on phone and laptop. Nothing from this round is committed yet.

To try it, run this and open the address it prints:

```powershell
npm run dev
```

## Test results
```
Golden queries in the top 3: 51 of 51 (100.0%)
Single typos in the top 3: 2741 of 2760 (99.3%)
Absent companies with a confident match: 0 of 1512 (0.0%)
Unit tests    141 passed (141)
Browser tests 60 passed, 2 skipped
```
The type check and build pass, and the golden queries and CSV are unchanged. The two skipped tests each run at only one screen size. The browser tests cover keyboard use, Back and refresh, copying, 320 px and automated accessibility checks. I only tested in Edge, not Safari, Firefox or a real phone.

## What changed
- **Review issues:** all four are fixed, each with new tests. For example, "LG Steels" no longer lists 68 Steels companies.
- **Side effect:** a name typed with two extra short words now shows "not in our records" with the closest names, instead of results.
- **filesure.in:** the home page opened in the built-in browser, and its fonts, colours, spacing and tone are in [docs/design.md](docs/design.md). Company pages still asked for a human check, so I didn't study them. If you want ours to match them too, send me a screenshot of one.
- **Fixed after looking at the screenshots:** a jumbled phone layout, a highlight covering text, a hint that took two lines, and state names splitting on small tablets.

## Choices to check
These are logged with your decisions in [docs/decisions.md](docs/decisions.md):
- **Live results:** I took this to mean results update as you type, which replaces the earlier "search on Enter" rule. "Not in our records" waits for a 0.8-second pause, so half-typed words don't trigger it.
- **Status boxes start unticked,** which shows all four. If they started ticked, picking one status would take three clicks.
- **Darker purple:** buttons and links use FileSure's darker purple, because white text on its main purple is too faint at small sizes.
- **The three examples** are picked from the data by a rule, so no company names are written into the code.

Should I commit the page, search code, tests and updated docs?

## User:

> 12/28/2026 22:10

/verify

## Claude:

> 12/28/2026 22:11

No verify recipe exists, so this is a cold start. Reading the address, then driving it with real keys and clicks in a visible-style browser session.

The main flow holds on the live page. Now trying to break it: awkward pasted text, slow typing, a blocked clipboard, going offline, and running the built site from a subfolder.

Evidence collected. I'm stopping the two servers I started and saving a short recipe so the next verification starts faster.

## Verification: company search page

**Verdict:** PASS. Everything you asked for works on the running page, but four awkward cases below give wrong or missing messages.

**Claim:** live search by name, old name, typo or number, with look-alike notes, removable filters, "not in our records" help, and searches kept in the address. It should work by keyboard, on phones and at 320 px.

**Method:** cold start, as there was no verify recipe. I ran `npm run dev` and used the page in Edge with real keys, clicks and taps. I also served the built `dist/` from a subfolder. The work is still uncommitted, on top of `9c0c6db`. The dev server's "failed" notice is only me stopping it afterwards.

### Steps
1. ✅ Clicked the three examples → a "Formerly Sahyadriya Infra…" result, "Showing close spellings", and exactly 1 company.
2. ✅ Typed "harbourly electricals pvt ltd" → results updated at each step. The current name came first, then two "Formerly" matches.
3. ✅ Tapped Copy and Details → `U80635KL2019PTC169733` was on the clipboard, and the full date and capital opened in place.
4. ✅ Added a state, then a status that hid everything → "No match in Telangana with status Under Liquidation. 7 match without filters", with buttons to remove each filter.
5. ✅ Refreshed, removed one filter, then went Back three times → each step came back correctly.
6. ✅ Phone with touch, and 320 px → tapping works, the keyboard closes after Enter, and nothing scrolls sideways.
7. 🔍 Pasted 120,000 characters → answered in 146 ms and said only the first 200 were searched.
8. 🔍 Blocked the data file → "Could not load the companies". Try again worked and kept the typed text.
9. 🔍 Went offline after loading → search still worked.
10. 🔍 Ran the built site from a subfolder → it worked, with no requests to other sites.
11. ⚠️ Pasted letterhead-style text, paused mid-word and blocked the clipboard → see the findings.

**Screenshots:** sent above.

### Findings
- ⚠️ **A full number with other text around it is rejected.** "CIN: U16488TG1997PTC100685" gets "Type all 21 characters", although all 21 are there. A name with a PIN code gets the same message.
- ⚠️ **"M/s Manthan Logistics" says "not in our records",** although Manthan Logistics is there. The right names do top the closest list. My "LG Steels" fix made this stricter.
- ⚠️ **Pausing mid-word gives a wrong message.** After about a second, "ma" and "manthan pri" both say "not in our records".
- ⚠️ **A blocked copy shows no visible message.** The number is selected, but only screen readers hear why.
- The one-line hint wraps to two lines at 360 px, a common Android width. It fits at 390 px.
- In high-contrast mode, every status dot looks hollow and the Search button loses its outline. The status words still show.

I changed no app code. I added a short recipe for next time in [.claude/skills/verify/SKILL.md](.claude/skills/verify/SKILL.md).

The first three need small changes to the spec's rules, so they are your call.

Should I fix the four ⚠️ findings and update the spec to match?

## User:

> 12/28/2026 22:14

yes, fix all 4 findings and update docs/spec.md and docs/decisions.md to match. keep the fixes general:

1. pasted cin / pin codes: detect a 21-char cin inside surrounding text (like "cin: ..."), and don't show "type all 21 characters" just because a name has a pin code or extra digits next to it.
2. "m/s manthan logistics": strip common business prefixes like m/s and messrs during normalization (same idea as pvt/ltd) rather than loosening the lg steels rule.
3. pausing mid-word: for 1-2 letters like "ma", ask them to keep typing instead of saying "not in our records". for a trailing partial word like "manthan pri", match it as a prefix (including legal words like private) so it doesn't flash a false no-match mid-sentence.
4. blocked copy: show a short visible fallback message near the button (like "couldn't copy — copy manually / ctrl+c") instead of only notifying screen readers.

also fix the high-contrast mode outline and status dots (forced-colors), and trim the hint if it easily fits on one line at 360px. add tests for each fix, re-check those cases, and commit.

## Claude:

> 12/28/2026 22:16

Starting with the golden queries these rules could touch, so the fixes don't break anything you've already agreed.

No agreed query conflicts with the new rules. Now the search rules.

Every reported case now behaves as you asked, and "LG Steels" still finds nothing. One type error is left to fix before I move on to the page.

The types pass. Next come tests for each fix, including a broad one that types real company names one letter at a time and checks that no point along the way says "not in our records".

Everything passes: 199 unit tests and 73 browser tests. Because the new tests passed first time, I'll break each new rule on purpose to check they'd catch it, and look at the new screenshots.

Ten of twelve were caught. The other two rules work, but my tests for them were too weak, so I'm strengthening those tests.

The page looks right. The laptop copy message wraps to two lines, so I'll shorten it. Then the spec and decision log.

The spec now runs to a third page, so I'll trim wording without dropping any rule.

Many paragraphs spill only a few words onto a last line, so small cuts there will bring it back to two pages.

Back to two pages. I'll make one sentence clearer and confirm the "Tata Health Care" example, then run every check again.

All checks pass. Now the original failing cases on the live page, using real typing, pasting and clicking, with laptop and touch phone sessions side by side.

High contrast now shows filled status dots and marks the current page. I'll stop my dev server and run the full checks on the final code.

The final code passes everything, and no private details are in the files to commit. Running `/verify` once more right before the commit.

The built page passes every case and probe. Committing now, on a new branch because this is on `main`, and leaving `.claude/` out as before.

All four findings are fixed, along with high contrast mode and the hint. Everything is committed as `a3469f1` on a new branch, `company-search-page`. That commit also holds the page, search code and tests, which weren't committed before.

| You type or do | Before | Now |
|---|---|---|
| `CIN: U16488TG1997PTC100685` | "Type all 21 characters" | Finds the company |
| `M/s Manthan Logistics Pvt Ltd, Hyderabad 500001` | "Type all 21 characters" | 7 companies, and says it ignored "hyderabad" and "500001" |
| `M/s Manthan Logistics` | "Not in our records" | 7 companies |
| Pause at `ma` | "Not in our records" | "Keep typing", and what to type |
| Pause at `manthan pri` | "Not in our records" | All 33 Manthan companies |
| Copy is blocked | No visible message | "Couldn't copy. Press Ctrl+C or ⌘C instead." below the button; phones say to press and hold the number |

"LG Steels" still finds nothing, as you wanted. In high contrast mode, the Search button has its outline back and Active dots are filled. The hint is now "Type a name, old name, number or its last 6 digits." and fits on one line at 360 px.

## Test results
```
Golden queries in the top 3: 51 of 51 (100.0%)
Single typos in the top 3: 2741 of 2760 (99.3%)
Absent companies with a confident match: 0 of 1512 (0.0%)
Unit tests    203 passed (203)
Browser tests 73 passed, 3 skipped
```
The type check and build pass, and the CSV and golden queries are unchanged. The skipped tests each run at only one screen size. I also repeated every case above on the built page, on laptop and phone sizes. I've still only tested in Edge.

## Small rules I added
These are in the decision log as rows 58 to 65:
- **Too-long numbers:** a number with an extra digit is never cut down to 21 characters, because that could show the wrong company.
- **"MS" without the slash** stays part of the name, since it could be someone's initials.
- **3 or 4 digits alone** get the "Type all 21 characters, or the last 6 digits" message.
- **High contrast:** the search box's focus ring and the current page number now show too.

I shortened some other wording in the spec to keep it to two pages. I left `.claude/` out of the commit, including the short verify recipe I added there.

Should I merge `company-search-page` into `main`?

## User:

> 12/28/2026 22:32

Merge into main

## User:

> 12/28/2026 22:32, sent while Claude was working

now try to break it. run the production build with playwright-cli and record every check in docs/qa.md as pass or fail. fix nothing until the whole list is finished.

- input: empty, spaces, one letter, "private limited", symbols, 5,000 characters, hindi, <img src=x onerror=alert(1)>, a number with o for 0, half a number, a valid number not in the list
- links: unknown state or status, broken characters in the url, back and refresh with filters on
- screens: 320 to 1920px wide, 200% zoom, the longest name in the file
- access and speed: keyboard only, axe, lighthouse on mobile

then fix the root causes, add a test for each fix, and run the list again. last, run the web-design-guidelines skill and tell me what you ignored and why.

## Claude:

> 12/28/2026 22:32, quick reply while working

Queued for my next step, after the merge into `main`: I'll run your whole list against the production build with playwright-cli and record each check as pass or fail in `docs/qa.md`, changing nothing until the list is finished. Then I'll fix the root causes, add a test for each fix, and run the full list again. I don't see a `web-design-guidelines` skill among the ones available to me so far, so I'll look for it when I get there and tell you if it's missing; if it's there, I'll run it last and list what I ignored and why.

## Claude:

> 12/28/2026 22:32

The merge is done: `main` is now at `a3469f1`, with nothing lost and the CSV and golden queries unchanged. Next, your list, starting with the production build and the tools it needs.

All pass. As before, I'll undo each fix in turn to prove its test really catches the bug.

Every fix has a test that fails without it. Now the whole list again on the new production build, with the same checks and expectations.

Better, but the slowest letters are still slow. Let me see which ones, and whether the time goes on searching or drawing.

Now the final run: all checks on the final build, with the two late checks on both builds. Timing and Lighthouse then run alone, so nothing disturbs them.

All 76 so far pass on the final build, and the old build fails both late checks as expected. Now axe, then timing and Lighthouse alone.

Everything passes on the final build. Writing up `docs/qa.md`, and looking at the fixed screens myself.

The fixes show clearly, but the zoom pair at the top was captured wrongly: the screenshot reset my zoom setting. I'll retake that pair, then stop my servers.

88 of 88 on the final code. Last steps: the final unit run, a fresh "after" picture, and stopping my servers.

The number and "Amalgamated" now fit. Looking closely, though, my dot sits about 2 px low and tight against the word, so I'll line it up and rerun the browser tests and every screen check.

`company-search-page` is merged into `main`, and your list is done: the old build passed 70 of 88 checks, and the fixed one passes all 88. Every result is in [docs/qa.md](docs/qa.md). The fixes are on a new branch, `qa-fixes`, and not committed yet.

## What broke, now fixed
- **Hindi:** "टाटा" was told to keep typing, Hindi digits found nothing, and the advice was only "check the spelling". Hindi digits now work, and the page says the names are in English letters.
- **Small tablets and 200% zoom:** the last digit of every company number dropped to a second line, and the status dot sat above "Amalgamated".
- **Loading:** the page jumped as the filters appeared. Lighthouse mobile performance went from 77–79 to 99.
- **Page numbers:** the current page number vanished under the mouse, white on near-white.
- **Keyboard:** "Try again" lost your place.
- **Very long searches:** the page said it ignored "ma", a word nobody typed.
- **Browser translation:** it could have changed company names, so names and numbers are now marked to stay as written.

The script tag, broken links, Back and refresh, 320 to 1920 px, the longest name and axe had no other failures.

Each fix has a test. All 211 unit tests and 83 browser tests pass (5 skipped, as they run at one screen size only). The CSV, golden queries and existing test expectations are unchanged.

After a final 2 px alignment of the status dot, I reran the browser tests and the input, screen and axe checks, but not the link, keyboard or Lighthouse ones.

## Design guidelines
The `web-design-guidelines` skill isn't installed, so I **didn't run it**. I reviewed the page against Vercel's public Web Interface Guidelines, which I believe the skill is based on. That review found the page number and translation problems. To run the skill itself, add the audit-suite plugin from the card above; it's a community plugin.

What I ignored, and why:
- **Title Case, "&" for "and", no first person:** "not in our records" is your wording, and the page uses plain sentence case.
- **Example text inside the search box:** the hint and the three examples already do this.
- **Open details in the address:** your spec keeps only the search, filters and page there.
- **Skip link:** the search box is already the first stop.
- **Font preloading and theme colour:** little to gain, as the main content shows in about a second.
- **Animation, image, video, dark mode and drag rules:** the page has none of these.

## Not tested
I haven't tried Safari, Firefox, a real phone or a real screen reader. Lighthouse's SEO score is 91 only because the local test server has no proper `robots.txt`, so check that again on the real host.

Should I commit these fixes and merge `qa-fixes` into `main`?

## User:

> 12/28/2026 22:57

/code-review high src/

## Claude:

> 12/28/2026 22:57

Two outputs were cut short, so I'm reading those files in parts.

The review is done: both findings come from the uncommitted `qa-fixes` changes, so they should be fixed before those are committed.

Want me to fix both findings in `src/` and add a test for each?

## User:

> 12/28/2026 23:02

/simplify src/

## Claude:

> 12/28/2026 23:03

Four reviewers are now reading `src/`, one each for reuse, simplification, efficiency and whether fixes sit in the right place. Before they started, the type check was clean and all 211 unit tests passed. I'll apply the worthwhile changes when all four are back.

The reuse review is back with six suggestions. I'm waiting for the other three before changing anything, so that overlapping ideas become one edit.

Two of the four reviews are in, and they agree on several points. The simplification and efficiency reviews are still running, so I haven't changed anything yet.

Three of the four reviews are in. Only the efficiency review is left, and it's still taking its measurements.

All four reviews are in, and they agree on most points. I'm applying the cleanups that leave behaviour unchanged.

Everything applied cleanly, and the types and all 211 unit tests pass. Next I'm comparing the old and new code directly: search results first, then the built page step by step in a real browser.

Searches are identical in 44,472 comparisons. Now the page itself: the same steps on the old and new builds, at phone and laptop width side by side, comparing the HTML, focus, form state and pixels.

All 83 browser tests pass. The last pixel difference is rendering noise too, since old against old differs just as often. Last check is typing speed, measured alone so nothing skews it.

`src/` is cleaned up: typing is faster, there is less repeated code, and the page behaves the same as before. Nothing is committed yet.

## Speed
Typing blocks the page for about half as long as before. I timed both builds in turn on a processor slowed six times:

| | Before | After |
|---|---|---|
| One letter typed | 124 ms | 67 ms |
| Search with no match | 99 ms | 36 ms |

- **Dates and amounts:** the page rebuilt its date and number formats for every row on every letter. It now makes them once.
- **Filter counts:** they were worked out even while the filter box was hidden, and the search ran twice to get them. Both are fixed.

## Simpler code
- **One copy instead of two:** removing a filter, remembering word comparisons, Previous/Next, the `pvt`/`ltd` spellings, and the loading and summary styles.
- **Removed:** values that could be worked out from others, an unused class, and a style that never applied.
- **Try again:** it now uses the same loading switch as the rest of the page.

## Checks
- **Tests:** the type check and build are clean. All 211 unit tests and 83 browser tests pass (5 skipped, as they run at one screen size only). I edited no tests in this cleanup.
- **Old against new searches:** 44,472 comparisons, no differences.
- **Old against new page:** I ran 33 steps at phone and laptop width, in normal and high contrast. The only differences were timing and drawing noise, which also shows up when the old page is compared with itself.

## Left alone
- **The two review findings:** both are still open, because fixing them changes behaviour.
- **`Map.groupBy`:** this built-in could replace our small grouping function, but it needs iOS 17.4 or newer.
- **Smaller suggestions:** I skipped two that made the code no simpler or less safe.
- **Loading the company data earlier:** one line in `index.html` would do it. With a 400 ms network delay, one reviewer measured results showing after 525 ms instead of 933 ms. It's outside `src/`, so I didn't add it.

The speed changes and the `Map.groupBy` choice are rows 73 and 74 in [docs/decisions.md](docs/decisions.md).

Should I add that line to `index.html` so the company data loads earlier?

## User:

> 12/31/2026 21:33

yes, and 

put it online. host: vercel. public repo: filesure-company-search.

first, clone it into an empty folder and check that install, tests, and build work. check git history for secrets. set title, description, favicon, link preview, and noindex so search engines skip it. add github actions to run tests on every push. if i need to log in, tell me what to run; never ask for a password or token.

then test the live link in a clean browser at phone and laptop widths: 10 test searches, one shared link with filters, and no console errors. send me the link, the results, and two screenshots.

## Claude:

> 12/31/2026 21:33

I'll start with what decides the rest: whether you're logged in to GitHub and Vercel, what the git history holds, and what would become public.

Vercel is logged out, so you'll need to log in once at the end. I'm doing everything else first, starting with the page details, noindex, icon, preview image and the automatic tests.

The preview image looks right. Two things to fix: the spec has spilled onto a third page, and the link tags push the text-encoding line too far down the page head.

I'm writing the live-link check now and running it on the local built page first, from a subfolder. The same script will test the live site.

The built page passes everything, so I'm committing, then cloning into an empty folder and running install, tests and build there.

The fresh clone installs, builds and passes every test. Now I'm merging into `main` and publishing the repo.

The page isn't online yet, because Vercel needs you to log in. The code is public and tested: [inferno571/filesure-company-search](https://github.com/inferno571/filesure-company-search).

Run this, then finish logging in on the page it opens in your browser:

```powershell
npx --yes vercel@latest login
```

No password or token needs to come to me. If you don't have a Vercel account, create one there first.

## Done so far
- **Fresh clone:** install, build, all 211 unit tests and 85 browser tests pass (5 skipped, as they run at one screen size only).
- **Git history:** I searched every commit for keys, tokens, passwords and personal details, and found none. Commits show `bot@example.com`, not your email.
- **Page details:** I added a description, icon, link preview image and `noindex`, and kept the title "Company search". `noindex` is also set as a header, so it will cover the data file and image too.
- **Early loading:** the company data now starts loading as soon as the page opens.
- **GitHub Actions:** all tests run on every push, and the [first run passed](https://github.com/inferno571/filesure-company-search/actions/runs/52996487055).
- **Your 10 searches and shared link:** they pass on the built page on this computer, at phone and laptop widths with no console errors. The same script will test the live link.

## Good to know
- **Merged:** to publish, I committed the earlier fixes and cleanup and merged `qa-fixes` into `main`.
- **Everything in the repo is public:** that includes `companies.csv`, the spec, the decision log and the mockups. The `.claude` folder isn't.
- **No FileSure name on the page:** the title and preview say "Company search" and "Sample data", so made-up companies don't pass for the real service.
- **Still open:** the two code review findings are in the published code. Some pasted symbols, and some text over 200 characters, can give wrong results.

Once you're logged in, I'll deploy, test the live link, and send you the link, results and two screenshots.

Are you logged in to Vercel now?

## User:

> 12/31/2026 21:42

I'm logged in

## Claude:

> 12/31/2026 21:43

It's live. I'm testing the public address in clean, logged-out browsers, along with the headers and link preview.

The company search page is online at **https://filesure-company-search-sand.vercel.app**, and every check on the live link passed. Vercel chose that address; the `-sand` ending is theirs. The two screenshots are attached above.

## Live results
I tested in clean, logged-out Edge windows at phone (390 px) and laptop (1280 px) widths. Both widths gave the same results:

| Search | Result |
|---|---|
| `manthan logistics private limited` | 7 companies, with "Check the year" on look-alikes |
| `harbourly electricals pvt ltd` (old name) | 7 companies, showing "Formerly…" |
| `indryani helth care` (typos) | 5 companies, marked as close spellings |
| `falcon` | 22 companies whose names start the same way |
| `manthan logistics hyderabad` | 7 companies, "Ignored 'hyderabad'" |
| `U16488TG1997PTC100685` | 1 company |
| `100685` (last 6 digits) | The same company |
| `999999` | "This number is not in our records." |
| `bajaj electricals pvt ltd` | Not in our records, with closest names |
| `private limited` | "Add a word from the company's name." |

- **Shared link:** [Manthan, Active, in Telangana](https://filesure-company-search-sand.vercel.app/?q=manthan&state=Telangana&status=Active) opens with the search and both filters set. It shows 2 companies, which matches a count made straight from the data.
- **Console:** no errors, warnings or failed requests.
- **Search engines:** `noindex` is on the page, the data file and the images.
- **Link preview:** the title, text and image address are in place. I haven't tried it in WhatsApp, Slack or LinkedIn.

## Good to know
- **Updates aren't automatic yet:** pushing to [the GitHub repo](https://github.com/inferno571/filesure-company-search) runs the tests but doesn't update the live page.
- **Still open:** the two code review findings are live too. Some pasted symbols, and some text over 200 characters, can give wrong results.
- **Not tested:** Safari, Firefox or a real phone.

Should I connect the GitHub repo to Vercel, so every push to `main` updates the live page?

## User:

> 12/31/2026 21:43

Connect it

## Claude:

> 12/31/2026 21:43

Vercel says the repo is already connected; the deploy must have done that. I'm proving it with a real push: the decision log entry.

## User:

> 12/31/2026 21:45, sent while Claude was working

write README.md, 400 words max, for a filesure engineer with 3 minutes with live link and screenshot, 5 searches to try, how search works with real measured scores, why this setup and what changes at 3m+ companies, known limits, and how to run it. every number must come from actual test not made up.

## Claude:

> 12/31/2026 21:45, quick reply while working

Got it, the README is queued for my next step: 400 words at most, with the live link, a screenshot, five searches to try and the sections you listed. Every number will come from a real test run, and I'll rerun the scores so they match the current code.

## Claude:

> 12/31/2026 21:46

The scores are rerun and match. One thing I need to settle before writing: the spec says the file would be about 300 MB at 3 million companies, but the page's data scales to 586 MB.

The README is written, and pushes to `main` now update the live page on their own. The README isn't committed or pushed yet, so you can read it first: [README.md](README.md), 399 words.

## Vercel connection
The repo was already connected from the first deploy. I proved it by pushing one decision log entry: Vercel built it by itself, and the GitHub tests and all live checks passed. Vercel doesn't wait for the GitHub tests, so a push that fails them can still go live if it builds.

## Where the README's numbers come from
- **Search scores:** I reran `npm run bench` on the current code, and the README uses that output.

| | Ours | MiniSearch | Fuse.js |
|---|---|---|---|
| Exact name first | 100% of 481 | 98.1% | 100% |
| One typo, name in top 3 | 99.3% of 2,760 | 98.7% | 95.7% |
| Golden queries, best in top 3 | 100% of 50 | 76% | 84% |
| Missing company shown as sure | 0 of 1,512 | 0 | 0 |

- **Fairness notes:** the README says Fuse.js ran on a quarter of the cases, except golden queries. It also says our rules were tuned on the golden queries, so real searches will score lower.
- **Five searches:** I ran each one on the live link, and all show what the README says.
- **Speed and size:** a name search takes a median 0.7 ms on this laptop, and the data file is 117 KB.
- **3 million companies:** 586 MB is an estimate, today's data file scaled up. The spec's 300 MB is the CSV scaled the same way, so both are right.

The known limits include the two open code review findings in plain words, since an engineer could run into them.

Should I commit the README and screenshot and push them to `main`?

## User:

> 12/31/2026 21:51

yeah, commit the readme and screenshot and push to main. just make it clear in one line that about 300 mb is the raw csv scaled up and about 586 mb is the built data file so it doesn't clash with the spec.  keep the 2 open review findings in known limits. once it pushes, confirm vercel deployed and the live link loads clean.

## Claude:

> 12/31/2026 21:51

One word over, so nothing was committed yet. Trimming and going again.

Pushed, but GitHub shows no Vercel deployment for that commit after a minute. I'm asking Vercel directly.

Vercel deployed it; it reports through commit statuses, and I was looking in the wrong list. Last step: the live page, the README on GitHub, and the end of the test run.

The README and screenshot are on `main`, Vercel has deployed that push, and the live link loads clean.

- **Vercel:** commit `8b3b9ed` is built, marked Ready, and is the version now served at https://filesure-company-search-sand.vercel.app.
- **Live page:** all 28 checks pass at phone and laptop widths, with no console errors, warnings or failed requests. They include the 10 searches and the shared link with filters.
- **GitHub:** all tests pass on this push, and the README and its screenshot load from [the repo](https://github.com/inferno571/filesure-company-search).

The README now has this line, so it no longer clashes with the spec:

> Scaled up to 3 million companies, the raw CSV is about 300 MB and the built data file about 586 MB.

I trimmed a few words elsewhere to make room, so it's exactly 400 words. Both open review findings are still under "Known limits". I also logged the README and the two sizes as row 80 in [docs/decisions.md](docs/decisions.md).

## User:

> 12/31/2026 21:55

* Tighten `Closest names` ranking (`src/search.ts:185`): Stop surfacing candidates that match only a single trailing word (like `Healthcare`/`Electricals`); score against the full query, and soften `"is not in our records"` to `"No exact match — closest names:"` when suggestions exist.
* Make CIN corrections visible & forgiving (`src/number.ts`, `src/search.ts:141`): Show a brief notice when `O`→`0` / `I`→`1` rewrites the typed CIN, and surface a non-confident `"Did you mean…"` match for single adjacent transpositions instead of an empty dead end.
* Prevent reused target words (`src/search.ts:314–327`): In `matchWords`, reject `positions` already present in `before.used` so repeated query words can't match the same token twice.
* Fix the DP early exit (`src/search.ts:375`): Actually bail out of `wrongLetters` when a row's minimum exceeds `limit` (or update the comment).
* Polish landing & empty-state UX: Add visible search placeholder text, a clear (`×`) button, an above-the-fold sample-data note, and keep the `Try` chips visible on empty-result states.
* Align tests & benchmark claims: Assert `typoRowInTop3` (or clarify `"name"` in the README), add phonetic-swap test cases (`ph`/`f`, `w`/`v`, `k`/`c`), assert absent queries don't return noisy matches, and add an e2e check for the CIN rewrite notice.

## Claude:

> 12/31/2026 21:55

I'm checking each item against the spec, your golden queries and the existing tests before touching code, because a few of these reverse earlier rules.

The rules work and golden queries all pass, with one non-golden test conflict so far. Now the page.

Four existing tests assert behaviour you've now asked me to reverse. Your rule is that I ask before touching any test, so here they are, plus one rule the spec doesn't cover.

## Claude:

> 12/31/2026 22:02, question

**Four existing tests contradict your new instructions. May I update them as described below? No golden query changes, and no check gets looser.**

- Yes, update all four (Recommended): 1) Page test '10-not-found' expects closest names for 'bajaj electricals'; it would expect none, and the 'Search only electricals (56)' button stays. 2) '17-very-long' would expect 'No exact match — closest names:'. 3) The translation test would use a search that still has closest names. 4) The 200-character unit test repeats 'woodpecker toys' 20 times; it would use text without repeats and keep the same expected result.
- No, keep the tests: I undo the parts of the closest names, wording and repeated word changes that break them.

**Sound-alike spellings: 'w'/'v' and 'k'/'c' already work as one wrong letter. 'ph' for 'f' counts as two, so 'Phoods' and 'Inphra' don't find Foods and Infra. What should the new tests expect?**

- Count ph/f as one wrong letter (Recommended): A small new matching rule, added to the spec and decision log. The tests then require all three pairs to work.
- Leave matching as it is: The tests cover w/v and k/c, and record that ph/f in short words finds nothing. The README lists it as a known limit.

## User:

> 12/31/2026 22:02, answer

Yes, update all four (Recommended)
Count ph/f as one wrong letter (Recommended)

## Claude:

> 12/31/2026 22:02

Both approved. Now the `ph`/`f` rule, those four test updates, and the new tests.

Two real signals. First, the exact company figure: 91.4% in my new test against the 96.4% the benchmark prints. I need to know whether I caused a drop or the two measure different things.

All 232 unit tests pass. Now the spec, decision log and README, then the full page run.

## User:

> 12/31/2026 22:06, sent while Claude was working

run tests and build, merge this branch to main, and push. confirm ci passes and the live vercel link loads clean, then we're done.

## Claude:

> 12/31/2026 22:06, quick reply while working

Got it: next I'll run the full tests and build, and if they pass, commit `search-polish`, merge it into `main` and push. Then I'll confirm that CI passes, Vercel has deployed that commit, and the live link loads clean on phone and laptop. If anything fails, I'll stop before pushing and tell you.

## Claude:

> 12/31/2026 22:07

The code is finished and passing; I'm only squeezing the spec back into your two-page limit before I merge.

One line over. Folding the last bullet into the first, then committing and merging.

Two pages again, with every rule still in it. Final tests, then merge and push.

Pushed. Now waiting for Vercel and CI on that exact commit, then testing the live page, including the new behaviour.

All six changes are merged into `main` and live at https://filesure-company-search-sand.vercel.app.

- **Tests and build:** all 232 unit tests and 99 browser tests pass (5 skipped, as they run at one screen size only).
- **CI:** [passed on this commit](https://github.com/inferno571/filesure-company-search/actions/runs/53001243752).
- **Live page:** Vercel is serving this commit. All 28 checks pass at phone and laptop widths, with no console errors.

## What changed
- **Closest names:** a name needs two close words to be listed. "Bajaj Electricals" now lists none, so it keeps "is not in our records" and still offers "Search only 'electricals'".
- **Company numbers:** the page says "Read O as 0". Two swapped neighbours in a full number bring up "Did you mean this one?", never a result. I left out the last six digits alone, where a near number proves little.
- **Repeated words:** each word of a name is used once, so "Manthan Manthan" finds nothing.
- **Early exit:** typo counting now stops early, with the same answers on 400,000 random pairs.
- **Page:** it has a placeholder, a clear button and a sample data note, and the examples stay on empty results.
- **Tests:** I changed only the four you approved, and added yours for sound-alikes, absent names, exact companies and the number notice. The CSV and golden queries are unchanged.

## A benchmark claim I corrected
The benchmark printed 96.4% for finding the exact company beside all 2,760 typos, but it covered only the 1,380 typed as full names. Over all 2,760 it is **91.4%**. Every miss shares its name with at least three other companies, so they can't all fit in the top 3. The README now says this.

It also says that 334 of the 1,512 absent companies still return near results. They are always labelled, never shown as sure.

## Still open
The two code review findings are still in the README's known limits: some pasted symbols, and some text over 200 characters, can give wrong results. Safari, Firefox and real phones are untested.

## User:

> 12/31/2026 22:16

@"D:\downloads\filesure_company_search_transcript.md" @"D:\downloads\Gemini-Filesure Company Search Audit-20261231-2156.md" @"D:\downloads\Claude-Company search page build-20261231-2140.md"
save each chat as a Markdown file (.md) in a folder named ai-chats in the repository

## Claude:

> 12/31/2026 22:16

The three chats are saved in `ai-chats/`, word for word. They aren't committed or pushed yet, because the repo is public.

| File | Chat |
|---|---|
| [1-claude-planning-prompts.md](ai-chats/1-claude-planning-prompts.md) | Planning the prompts with Claude |
| [2-claude-code-build.md](ai-chats/2-claude-code-build.md) | The build, in this session |
| [3-gemini-review.md](ai-chats/3-gemini-review.md) | Gemini's review, before today's fixes |

**The build chat is incomplete.** It has only your first two messages, then jumps to my last reply. Everything between is missing: the search module, code reviews, mockups, page, QA, cleanup and deployment. Anyone reading it would see a gap with no explanation. I can rebuild the full chat from this session's saved log, with your messages and my replies but no tool output.

**Private details:** I found no emails, phone numbers, passwords or keys. Two files include the links to your Claude and Gemini chats. Those normally open only for you, unless you've shared them.

Should I replace the build chat with the full version, then commit the folder and push it to `main`?
