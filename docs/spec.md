# Company search: spec

A static page where CAs, lawyers and business owners find a company in `companies.csv` by name, old name or number, and tell similar ones apart. The footer always says "Sample data: 600 made-up companies, not a live register", with the count taken from the file. Nothing links to filesure.in. The look follows `docs/design.md`.

## 1. Fields

| Field | CSV column | Where |
|---|---|---|
| Company number | `company_number` | Every row, in full, with a Copy button |
| Name | `name` | Once per group (section 4), never cut short |
| Old names | `old_name` | "Formerly X" on the row if it matched; all in details, with any change date |
| State, status | `state`, `status` | Every row |
| Incorporated | `incorporated` | Year on every row, full date in details |
| Capital | `paid_up_capital_inr` | Details: ₹4,29,00,000 (₹4.29 crore) |

Old names are stored as a list of `{ name, changedOn? }`; this file has at most one each and no dates. Details open in place. Rows are never merged. If copying is blocked, select the number and say below the button how to copy it.

## 2. Matching

**Prepare searches and names the same way.** Lower case, remove accents, drop `M/s` or `Messrs` at the start, and turn anything that is not a letter or digit into a space. `pvt` becomes `private`, `ltd` becomes `limited`, and `p` right before either form of limited becomes `private`. One wrong letter is allowed in the full words `private` and `limited`, but only after another word and with only endings after it, so "Primate Foods" keeps its first word. Every word except `private`, `limited` and `india` is a **main word**. Digits of any script count as 0 to 9. Search only the first 200 characters, dropping a word cut in half, and say so.

**Name search.** Every main word typed must match a main word in the same name, in any order, or the company is not a result. Current and old names are checked separately. A typed word matches a name word that is the same (cost 0), starts with it (3 or more letters typed, cost 1), has one wrong letter (4 or more typed, cost 2) or two (8 or more typed, cost 3).

A wrong letter is one added, missing, changed or swapped with its neighbour. If either word has a digit, no wrong letters are allowed. On either side, two neighbouring main words may be joined to match one ("health care"). The joined word needs fewer wrong letters than its shorter word has, so "LG Steels" does not match "Steels". Two typed words may match one name word.

**Half-typed last word.** After another word, one or two letters may start a name word that no other typed word matched (cost 1). If still nothing matches, a last word that starts `private`, `pvt`, `limited`, `ltd` or `india` is read as that word ("manthan pri"). Right after `private`, reading it as `limited` comes first.

**One extra word.** When no company matches every main word typed, one word may be left out if the rest match at least two different main words of the name. So "Manthan Logistics Hyderabad" shows "Ignored 'hyderabad'", but "Tata Health Care" finds nothing.

**Closest names.** When no name matches, list up to 5 different names that miss the fewest typed letters, under the same filters. At least one typed word of 4 or more letters must have no more than 2 in 5 letters wrong. These are not results.

**Number search.** Ignore case, spaces, punctuation and a `CIN` label in front. It replaces the name search when the text has:

- **A full number, alone or inside other text:** 21 characters, as L or U, 5 digits, 2 letters, 4 digits, 3 letters, 6 digits. It starts and ends with a whole word, so a longer number is never cut to fit. Read `O` and `I` as `0` and `1` where a digit belongs, and the reverse for letters. Only an equal number matches. Say so when other text was not searched.
- **6 digits alone,** reading `O` and `I` the same way, with at least one real digit. Matches the last six.
- **5 or more other digits,** with no word free of digits, or starting like a full number: an incomplete number, so no results.

In any other text with 5 or more digits, such as a name with a PIN code, leave out words that are all digits or have 5 or more. Search names for the rest and show "Ignored '500001'". Never correct a wrong digit. Do not use or show the industry digits.

## 3. Ranking

Sort by the first rule that separates two results:

1. Lower total cost: exact words before partial or misspelled ones.
2. Names with exactly the `private`, `limited` and `india` words typed, then names with `india` if it was typed, then the rest.
3. Current name before old name. A company matching on both is listed once, by its lower cost, or as current if equal.
4. Active first, then newest incorporation date, then company number.

The page is **confident** only when, after filters, every main word typed is the same word in the best result and no word or digits were left out. A misspelled best result says "No exact match for 'X'. Showing close spellings"; one that only starts the same way says "Showing names that start the same way".

## 4. The page

- **Order:** search box, one line on what to type, three examples (old name, typo, number; picked from the data by rule, shown only when the box is empty), filters, results.
- **Groups.** Neighbouring results with the same name show it once, with how many results have it. Each company keeps its own row in ranked order, and the name repeats if other results come between.
- **Look-alike note.** When results share a name, state and status, a note says "2 are Active in Telangana. Check the year", or the company number if the years match too.
- State is one choice. Status is checkboxes; none ticked means all. Options come from those columns, A to Z, never from code or the company number, each with its count under the other filter. Each active filter has a remove button.
- Results update while typing. An empty page or an ignored word waits for a pause, Enter or Search. Filters apply at once, from page 1.
- Always show the total ("65 companies, showing 1 to 20"). 20 per page, with Previous, Next and page numbers. The web address keeps the search, filters and page, so Back, refresh and shared links work.

## 5. Page states

| State | When | What the page shows |
|---|---|---|
| Start | Empty search | All companies by ranking rule 4 |
| `filters_hide_matches` | Only filters block a match | "No match in Karnataka. 2 match without filters." Buttons to remove each filter that helps, or all |
| `not_found` | No name matches | "'X' is not in our records." Closest names, marked "Not exact". Offer the search minus one word, or say what to try. For Hindi and other scripts, say the names are in English letters |
| `number_not_found` | Valid number, no match | "This number is not in our records. Check each digit or search by name." |
| `number_incomplete` | Incomplete, or 3 to 4 digits | "Type all 21 characters, or the last 6 digits." |
| `keep_typing` | 1 or 2 characters, no match | "Keep typing. Type at least 3 letters of the name, or the last 6 digits of the number." |
| `add_a_word` | Text, but no main word | "Add a word from the company's name." |
| Load error | Data did not load | "Could not load the companies." Try again button |

Filters and results appear together, so nothing jumps while loading.

Never say a company does not exist. Rows are cards below 640 px and columns above. No sideways scroll at 320 px, 16 px input text, 44 px tap targets, full keyboard use, totals announced to screen readers, and outlines, focus and status dots that show in high contrast mode. Show search and CSV text as text, never as HTML.

## 6. Setup

Vite and strict TypeScript, with no UI framework, search library or server. `npm run build` stops on a bad row or repeated number, and makes a static `dist/`. `search(companies, query, filters)` is a pure function that returns every match in order with the field that matched, or a state from section 5. Vitest runs the golden queries and Playwright checks the page at 390 and 1280 px, both on every push. Vercel hosts it, with a link preview and `noindex`.

## 7. What changes at 3 million+ companies

- **Search** moves to a server with rate limits and private logs, because the file would be about 300 MB.
- **Storage:** Postgres, with old names in their own table and a trigram index to pick candidates for the rules above.
- **Matching:** near spellings collide far more than with today's 37 main words. Re-measure limits, favour rare words.
- **Totals:** show "10,000+" and limit page depth. Suggest a state filter when the last six digits are shared.
- **Data:** scheduled loads with an export date and a golden query run. Expect changed numbers and formats such as LLPs.
