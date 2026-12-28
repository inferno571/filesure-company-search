# Company search: spec

A static page that finds any company in `companies.csv` by name, old name or number, and helps CAs, lawyers and business owners tell similar companies apart. A note always shows: "Sample data: 600 made-up companies, not a live register", with the count taken from the file. Nothing links to filesure.in.

## 1. Fields

| Field | CSV column | On every row | In details |
|---|---|---|---|
| Company number | `company_number` | in full | with a Copy button |
| Name | `name` | never cut short | yes |
| Old names | `old_name` | "Formerly X" if it matched | all, with change date if known |
| State, status | `state`, `status` | yes | yes |
| Incorporated | `incorporated` | year | full date |
| Capital | `paid_up_capital_inr` | no | ₹4,29,00,000 (₹4.29 crore) |

Old names are stored as a list of `{ name, changedOn? }`; this file has at most one per company and no dates. Details open in place under the row. Each CSV row is one result; rows are never merged.

## 2. Matching

**Prepare searches and names the same way.** Lower case, remove accents, and turn anything that is not a letter or digit into a space. `pvt` becomes `private`, `ltd` becomes `limited`, and `p` right before either form of limited becomes `private`. Allow one wrong letter in the full words `private` and `limited`. Every word except `private`, `limited` and `india` is a **main word**. Search only the first 200 characters, and say so when text is cut.

**Name search.** Every main word typed must match a main word in the same name, in any order. Current and old names are checked separately. A typed word can match a name word in these ways:

| Match | Cost |
|---|---|
| Same word | 0 |
| Start of the name word, 3 or more letters typed | 1 |
| One wrong letter, 4 or more letters typed | 2 |
| Two wrong letters, 8 or more letters typed | 3 |

A wrong letter is one added, missing, changed or swapped with its neighbour. If either word has a digit, no wrong letters are allowed. Two neighbouring main words typed may be joined to match one name word ("health care"), and one typed word may match two neighbouring main words of a name joined; the joined word uses the same table. Two typed words may match the same name word.

**Cutoff.** If any main word typed has no match, the company is not a result. There is no whole-name percentage, because "Tata Steels" scores high on one.

**One extra word.** When no company matches every main word typed, one word may be left out if the rest match at least two different main words of the name. So "Manthan Logistics Hyderabad" finds Manthan Logistics, but "Tata Health Care" does not find every Healthcare company. Each result says which word was left out, and the page shows "Ignored 'hyderabad'."

**Number search.** Keep only letters and digits, in upper case. It replaces the name search when the text is one of these:

- **21 characters in the official layout:** L or U, 5 digits, 2 letters, 4 digits, 3 letters, 6 digits. Read `O` and `I` as `0` and `1` where a digit belongs, and the reverse where a letter belongs. Only an equal number matches.
- **6 characters, all digits** after reading `O` and `I` the same way, with at least one real digit. Matches the last six digits.
- **Anything else with 5 or more real digits:** an incomplete number, so no results.

Never correct a wrong digit; it could lead to another company. Do not use or show the industry digits.

## 3. Ranking

Sort by the first rule that separates two results:

1. Lower total cost: exact words before partial or misspelled ones.
2. Names with exactly the `private`, `limited` and `india` words typed, then names with `india` if it was typed, then the rest.
3. Current name before old name. A company matching on both is listed once, by its lower cost, or as current if equal.
4. Active first, then newest incorporation date, then company number.

If the best result needed a wrong-letter match, the heading says "No exact match for 'X'. Showing close spellings."

## 4. Filters and pages

- State is one choice, "All states" by default. Status is checkboxes, all ticked by default; none ticked also means all.
- Options come from the CSV's `state` and `status` columns, sorted A to Z, never from code or the company number.
- Search runs on Enter or the Search button. Filters apply at once and return to page 1.
- Always show the total ("65 companies, showing 1 to 20"). 20 per page, with Previous, Next and page numbers.
- The web address keeps the search, filters and page, so Back and shared links work.

## 5. Page states

| State | When | What the page shows |
|---|---|---|
| Start | Empty search | All companies by ranking rule 4; filters work |
| Results | Any match | Total, rows, pages |
| `filters_hide_matches` | Only filters block a match | "No match in Karnataka. 2 match without filters." Clear filters button |
| `not_found` | No name matches | "'X' is not in our records." Offer the search minus one word, with its count, if that finds any under the same filters |
| `number_not_found` | Valid number, no match | "This number is not in our records. Check each digit or search by name." |
| `number_incomplete` | Incomplete number | "Type all 21 characters, or the last 6 digits." |
| `add_a_word` | Text, but no main word | "Add a word from the company's name." |
| Load error | Data did not load | "Could not load the companies." Try again button |

Check filters first, and blame them only when clearing them finds rows. Never say a company does not exist.

**Phone and laptop.** Rows are cards below 640 px and columns above. No sideways scroll at 320 px, 16 px input text, 44 px tap targets, full keyboard use, and totals announced to screen readers. Show search and CSV text as text, never as HTML.

## 6. Setup

Vite and strict TypeScript, with no UI framework or server; `npm run build` makes a static `dist/`. A build step reads `companies.csv`, stops on a bad row or repeated number, and writes the JSON the page loads. `search(companies, query, filters)` is a pure function that returns every match in order, each with the field that matched, or the state name when empty. Vitest runs it on `tests/golden-queries.json`; Playwright checks the page states at 390 px and 1280 px.

## 7. What changes at 3 million+ companies

- **Search moves to a server.** At 100 bytes a row the file is about 300 MB. The page calls an API with the same inputs and outputs.
- **Storage:** Postgres, with old names in their own table. A trigram index picks candidates, then the rules above check and rank them. Consider OpenSearch if 95% of searches do not finish within 300 ms.
- **Cutoff:** this file has only 37 main words, so near spellings will collide far more. Re-measure on real searches.
- **Ranking:** names vary in length, so add "fewest extra main words" after cost, and favour rare words over common ones.
- **Last six digits** have only 1 million values, so companies will share them. List all and suggest a state filter.
- **Totals and pages:** show "10,000+" for large totals, limit page depth, and ask for another word when one is too common.
- **Data:** scheduled loads with a visible export date. Expect more states and statuses, several old names, changed company numbers, and other number formats such as LLPs.
- **Running it:** rate limits, private search logs, and golden queries re-run on every load.
