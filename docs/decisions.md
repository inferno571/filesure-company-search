# Decisions

"Owner" means the project owner decided it. "Claude" means Claude chose it and the owner can overrule it. Add new rows at the end; never delete one.

| # | Date | Decision | Why | Who |
|---|---|---|---|---|
| 1 | 2026-12-28 | Keep the CSV's 7 columns, with no made-up fields | Only show what the data has | Owner |
| 2 | 2026-12-28 | Show state, status, incorporation year and company number on every row; capital in details | Name, state, status and year together separate every company in this file | Owner |
| 3 | 2026-12-28 | Store old names as a list with an optional change date | This file has at most one each, but other data may have more | Owner |
| 4 | 2026-12-28 | Open details in place, with a Copy button for the number and no links to filesure.in | | Owner |
| 5 | 2026-12-28 | Show a note that this is a fake snapshot | The file has no export date | Owner |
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
| 21 | 2026-12-28 | Read "P Ltd" as Private Limited, and allow one typo in Private and Limited | Otherwise a typo there would block a correct name | Claude |
| 22 | 2026-12-28 | Also match two name words typed without a space | The reverse of the split-word rule | Claude |
| 23 | 2026-12-28 | Search on Enter or the button, not while typing | Avoids "not in our records" flashing on half-typed words | Claude |
| 24 | 2026-12-28 | An empty search lists every company | Lets the filters work alone | Claude |
| 25 | 2026-12-28 | When no name matches, offer the search minus one word, with its count (used when decision 32 does not apply) | Gives a next step for searches like "Manthan Logistics Hyderabad" | Claude |
| 26 | 2026-12-28 | State is one choice, status is checkboxes, 20 results per page, and the web address keeps the search | Simple on a phone, and links can be shared | Claude |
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
