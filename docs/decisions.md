# Decisions

"Owner" means the project owner decided it. "Claude" means Claude chose it and the owner can overrule it. Add new rows at the end; never delete one.

| # | Date | Decision | Why | Who |
|---|---|---|---|---|
| 1 | 2026-12-28 | Keep the CSV's 7 columns, with no made-up fields | Only show what the data has | Owner |
| 2 | 2026-12-28 | Show state, status, incorporation year and company number on every row; capital in details | Name, state, status and year together separate every company in this file | Owner |
| 3 | 2026-12-28 | Store old names as a list with an optional change date | This file has at most one each, but other data may have more | Owner |
| 4 | 2026-12-28 | Open details in place, with a Copy button for the number and no links to filesure.in | | Owner |
| 5 | 2026-12-28 | Show a note that this is a fake snapshot (replaced by 52) | The file has no export date | Owner |
| 6 | 2026-12-28 | Build a static TypeScript site that searches in the browser; cover 3 million+ companies in the spec only | 600 companies is just a sample | Owner |
| 7 | 2026-12-28 | Sort ties by Active first, then newest date, then company number | | Owner |
| 8 | 2026-12-28 | Show all 4 statuses by default, show the total, and use pages | | Owner |
| 9 | 2026-12-28 | For old-name clashes, list current names first, then "Formerly" the old name; never merge rows (partly replaced by 33) | 53 of 90 old names are now another company's name | Owner |
| 10 | 2026-12-28 | Treat Pvt and Ltd as Private and Limited, ignore brackets, handle split words, and use India only as a small boost | | Owner |
| 11 | 2026-12-28 | Match the main words in any order, not the first word first | Single-word and swapped searches must work, and "Tata Steels" must still find nothing | Owner |
| 12 | 2026-12-28 | In number searches, ignore spaces, dashes and case, accept the last 6 digits, and read O as 0 and I as 1 | | Owner |
| 13 | 2026-12-28 | Filter on the state column, and build filter options from the CSV | | Owner |
| 14 | 2026-12-28 | When nothing matches, check whether clearing filters helps, and say "not in our records" | The company may exist elsewhere | Owner |
| 15 | 2026-12-28 | Ignore the industry digits, and do not hardcode patterns from this CSV | The digits do not fit the names | Owner |
| 16 | 2026-12-28 | Every main word typed must match; there is no percentage score (partly replaced by 32) | On a whole-name score, "Tata Steels Private Limited" is 89% like Udayan Steels | Claude |
| 17 | 2026-12-28 | Allow 1 wrong letter from 4 letters typed and 2 from 8 | In random tests this found 99.5% of single typos and 72% of double typos. Allowing 2 from 6 letters found 92% of double typos, but doubled the wrong matches among 105 other words from 3 to 6 | Claude |
| 18 | 2026-12-28 | Rank exact words above partial or misspelled ones, even when the exact match is an old name | Refines decision 9: a precise old name beats a guess at a current one | Claude |
| 19 | 2026-12-28 | Rank names with the same ending as typed above others, before Active first | Someone who types "Limited" probably means the public company | Claude |
| 20 | 2026-12-28 | Never correct a wrong digit, and show no near numbers | It could show another company as if it were the right one | Claude |
| 21 | 2026-12-28 | Read "P Ltd" as Private Limited, and allow one typo in Private and Limited (partly replaced by 48) | Otherwise a typo there would block a correct name | Claude |
| 22 | 2026-12-28 | Also match two name words typed without a space | The reverse of the split-word rule | Claude |
| 23 | 2026-12-28 | Search on Enter or the button, not while typing (replaced by 50) | Avoids "not in our records" flashing on half-typed words | Claude |
| 24 | 2026-12-28 | An empty search lists every company | Lets the filters work alone | Claude |
| 25 | 2026-12-28 | When no name matches, offer the search minus one word, with its count (extended by 53) (used when decision 32 does not apply) | Gives a next step for searches like "Manthan Logistics Hyderabad" | Claude |
| 26 | 2026-12-28 | State is one choice, status is checkboxes, 20 results per page, and the web address keeps the search (partly replaced by 51) | Simple on a phone, and links can be shared | Claude |
| 27 | 2026-12-28 | Search only the first 200 characters and say so | The longest name here is 45 characters | Claude |
| 28 | 2026-12-28 | Use Vite, strict TypeScript, Vitest and Playwright, with no UI framework | One small page does not need more | Claude |
| 29 | 2026-12-28 | Build the golden lists by plain lookups in the CSV, not from a matcher | The tests must be able to disagree with the code | Claude |
| 30 | 2026-12-28 | Words are joined after Private, Limited and India are removed; a digit in either word rules out wrong letters; two typed words may match the same name word | Gemini, given only the spec, found these points unclear; the wording now settles them | Claude |
| 31 | 2026-12-28 | Keep decisions 17 (wrong letters allowed) and 19 (typed ending before Active first) | Reviewed after the first spec | Owner |
| 32 | 2026-12-28 | Ignore one extra unmatched word when at least two main words already match, and show which word was dropped | People paste a city with the name | Owner |
| 33 | 2026-12-28 | Rank the typed ending before current or former. With no ending typed, current names still come first | The owner's query 63 needs it, and it contradicted query 13; the owner chose this rule for every search | Owner |
| 34 | 2026-12-28 | Reorder the expected lists of golden queries 12, 13, 15 and 43 (same companies) | Follows decision 33; agreed before the change | Owner |
| 35 | 2026-12-28 | Golden query 54, "Manthan Logistics Hyderabad", now expects Manthan Logistics with "hyderabad" ignored, not an empty page | Follows decision 32 and the owner's query 64 | Owner |
| 36 | 2026-12-28 | Add golden queries 61 to 70, marked "by": "me"; they stay untouched | The owner's own searches | Owner |
| 37 | 2026-12-28 | The two matching words must be different words of the name, and a word is dropped only when no company matches them all | Otherwise "Tata Health Care" would list every Healthcare company | Claude |
| 38 | 2026-12-28 | Record query 70, "evershine agro", as its four close spellings with "confident": false | The owner asked for no confident match, only a close-spelling suggestion | Claude |
| 39 | 2026-12-28 | Search targets: exact matches first, golden queries in the top 3, at least 95% of single typos in the top 3, and no confident hits on absent companies | | Owner |
| 40 | 2026-12-28 | Score MiniSearch or Fuse.js against the spec's own rules and keep the winner; fix misses with general rules, never per query | | Owner |
| 41 | 2026-12-28 | Use our own rules in `src/search.ts`, not MiniSearch or Fuse.js | Golden queries in the top 3: ours 100%, MiniSearch 76%, Fuse.js 84%. Single typos: 99.3%, 98.7%, 95.7%. Whole golden list in order: 100%, 52%, 52%. MiniSearch was faster, but all three take under 5 ms | Claude, by the owner's rule in 40 |
| 42 | 2026-12-28 | A match is confident only when every main word typed is the same word in the name and none was left out (heading wording replaced by 54) | Before this, 308 of 1,512 absent companies looked confident, such as "Lotus Chemicals" for Lotusfield. Now none do. Results and order did not change | Claude |
| 43 | 2026-12-28 | Allow no typo in "India", and none in words of 3 letters or fewer | These cause the 19 typo misses out of 2,760, but allowing them would treat "Indra" as India and let short words match others | Claude |
| 44 | 2026-12-28 | When different extra words could be left out, show both groups, each marked with its own ignored word | "Manthan Logistics Trading" could mean either company; choosing one would be a guess | Claude |
| 45 | 2026-12-28 | The data step writes `public/companies.json`, which is not committed; `csv-parse` reads the CSV, and MiniSearch and Fuse.js stay as development-only packages for `npm run bench` | The CSV stays the only source, and the comparison can be repeated on real data | Claude |
| 46 | 2026-12-28 | Use mockup A. A shared name shows once per group of neighbouring results, each company keeps its own row in order, and the name is repeated if other results separate them. A note points out look-alikes with the same state and status | People can compare by reading down, without ticking anything. Mockup B, side by side, was not chosen | Owner |
| 47 | 2026-12-28 | Two typed words joined into one need fewer wrong letters than the shorter word has | "LG Steels" listed all 68 Steels companies, with "LG" counted as two typos | Claude, fixing a review finding the owner asked for |
| 48 | 2026-12-28 | A misspelled Private or Limited counts only after another word, with nothing but endings after it | "Primate Foods" was read as "Private Foods" and confidently listed 49 companies | Claude, fixing a review finding the owner asked for |
| 49 | 2026-12-28 | Judge confidence on the results left after filtering, and keep a current name over an equal old one when a word is left out | A filter could leave only close spellings that looked exact, and word order could turn a current match into "Formerly" | Claude, fixing review findings the owner asked for |
| 50 | 2026-12-28 | Show live results while typing. Claude's addition: an empty page or an ignored word waits for a pause of 0.8 seconds, Enter or the Search button | The owner asked for live results; the wait keeps the reason behind decision 23 | Owner, wait by Claude |
| 51 | 2026-12-28 | Show a count on every filter, list the active filters, and let each be removed on its own. Claude's addition: status boxes start unticked, which shows all four | With every box ticked, choosing one status would take three clicks and list three active filters | Owner, unticked start by Claude |
| 52 | 2026-12-28 | Page order: search box, one line on what to type, three examples (old name, typo, number), then results. No marketing, gradients, number tiles or decorative icons. The footer says the data is made up | | Owner |
| 53 | 2026-12-28 | When nothing matches, say "not in our records", show the closest names marked not exact, and suggest a next step | | Owner |
| 54 | 2026-12-28 | Closest names: up to 5 different names that miss the fewest typed letters, and only when one typed word is reasonably close. A result that only starts the same way gets its own wording, not "close spellings" | Without a limit, any nonsense would get five suggestions; "manth" is unfinished, not misspelled | Claude |
| 55 | 2026-12-28 | Pick the three examples from the loaded data by rule, not from names written in the code | Project rule 3, and they keep working with another file | Claude |
| 56 | 2026-12-28 | Follow filesure.in's fonts, colours and spacing (`docs/design.md`) without its logo. Use its dark purple for text and buttons | The owner wants the page to feel at home there. White on the lighter purple is too faint for small text | Owner, dark purple by Claude |
| 57 | 2026-12-28 | Add the open-source Geist fonts, served with the page, and axe-core for accessibility checks | No requests to other sites | Claude |
| 58 | 2026-12-28 | Find a full company number inside other text and search only for that. When a name has other digits beside it, such as a PIN code, leave the digits out, say so, and search for the name. Replaces the spec rule that any 5 or more digits are an incomplete number | "CIN: U16488TG1997PTC100685" and "Manthan Logistics Pvt Ltd, Hyderabad 500001" both got "Type all 21 characters" | Owner, exact limits by Claude |
| 59 | 2026-12-28 | A full number must start and end with a whole word, and a result found after leaving digits out is never confident | Cutting "…1006855" down to 21 characters could show the wrong company | Claude |
| 60 | 2026-12-28 | Drop "M/s" and "Messrs" from the start of searches and names, and keep decision 47 as it is. Claude's addition: "MS" without the slash stays a word | They only mean "the company". "MS" may be someone's initials | Owner, "MS" by Claude |
| 61 | 2026-12-28 | One or two letters or digits that match nothing say "Keep typing", not "not in our records". Claude's addition: 3 or 4 digits alone get the incomplete number message | A pause in the middle of a word is not a miss | Owner, digits by Claude |
| 62 | 2026-12-28 | Match a half-typed last word as the start of a name word, or of Private, Limited or India. Claude's limits: only the last word, name words first except right after Private, and it must not reuse a word that already matched | "manthan pri" said "not in our records". The limits keep "LG Steels" from matching other Steels companies | Owner, limits by Claude |
| 63 | 2026-12-28 | When copying is blocked, select the number and show how to copy it right below the button | Only screen readers were told | Owner |
| 64 | 2026-12-28 | In high contrast mode, show the Search button's outline and filled status dots. Claude's addition: also the search box's focus ring and the current page number | That mode removes the colours and shadows that showed them | Owner, focus ring and page number by Claude |
| 65 | 2026-12-28 | Shorten the hint to "Type a name, old name, number or its last 6 digits." | It took two lines at 360 px | Owner, wording by Claude |
| 66 | 2026-12-28 | Keep the marks that belong to letters, such as Hindi vowel signs, and remove only accents. Read digits of any script as 0 to 9 | "टाटा" was read as two letters and told to keep typing, and a number in Hindi digits found nothing | Claude, from the checks the owner asked for |
| 67 | 2026-12-28 | When a search is in another script and no name in the data is, say that the names are in English letters | "Check the spelling" is no help to someone typing in Hindi | Claude, from the checks the owner asked for |
| 68 | 2026-12-28 | Drop a word cut in half at 200 characters | The page said it ignored "ma", which nobody typed | Claude, from the checks the owner asked for |
| 69 | 2026-12-28 | Show filters and results together once the data has loaded, with "Loading companies…" on its own until then | "Loading" was pushed down the page. Lighthouse on mobile: performance 77 to 79 before, 99 to 100 after | Claude, from the checks the owner asked for |
| 70 | 2026-12-28 | Keep the last search, so each letter typed searches once instead of three times | The results and both filter counts each repeated it | Claude, from the checks the owner asked for |
| 71 | 2026-12-28 | Mark names and numbers as not for translation, and set how taps look and behave | A browser set to Hindi could translate a company's name. From the public Web Interface Guidelines | Claude, from the checks the owner asked for |
| 72 | 2026-12-28 | Do not follow these Web Interface Guidelines: Title Case, "&" for "and", no first person, example text inside the search box, open details in the address, a skip link, font preloading and theme colours | "Not in our records" is the owner's wording, the hint and examples already show what to type, the search box is already the first stop, and the rest would add little here | Claude, from the checks the owner asked for |
| 73 | 2026-12-28 | Make the date and number formats once, and skip the filter counts while the filter box is hidden | Both were repeated for every letter typed. On a processor slowed six times, a letter takes 67 ms instead of 124 ms, and a search with no match 36 ms instead of 99 ms | Claude, from the cleanup the owner asked for |
| 74 | 2026-12-28 | Keep our own small grouping function instead of the browser's `Map.groupBy` | It needs iOS 17.4 or newer, and the build still supports older iPhones | Claude, from the cleanup the owner asked for |
| 75 | 2026-12-31 | Request the company data as soon as the page opens, not after the script has run | With a 400 ms network delay, results showed after 525 ms instead of 933 ms in one test | Owner |
| 76 | 2026-12-31 | Host on Vercel from the public repo `filesure-company-search`, and run all tests in GitHub Actions on every push | Asked for by the owner | Owner |
| 77 | 2026-12-31 | Add a title, description, icon and link preview, and keep the site out of search engines | Asked for by the owner. `noindex` is on the page and in a header, so it also covers the data and image. There is no `robots.txt` block, because it would stop search engines from seeing `noindex` | Owner; header and `robots.txt` choice by Claude |
| 78 | 2026-12-31 | The title and preview say "Company search" and "Sample data", without FileSure's name or logo | A public page of made-up companies should not pass for the real service | Claude |
| 79 | 2026-12-31 | Every push to `main` updates the live page on Vercel | Asked for by the owner. Vercel does not wait for the GitHub tests; it stops only if the build fails | Owner |
| 80 | 2026-12-31 | Add a README of at most 400 words, with only measured numbers | Asked for by the owner. Sizes at 3 million companies are today's files scaled up: about 300 MB for the raw CSV, about 586 MB for the built data file | Owner |
