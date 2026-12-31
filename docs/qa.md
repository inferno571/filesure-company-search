# QA: trying to break the page

Run on 28 December 2026 on the production build, in Edge through `playwright-cli`, plus axe and Lighthouse. Nothing was fixed until the first run was finished.

- **First run:** 70 of 88 checks passed.
- **After the fixes:** 88 of 88 checks passed.

Notes on the checks themselves:

- I22 was added during the first run, K17 and K18 after the design guidelines review, and S14 after looking at the zoom screenshots. All four were run on the old build too.
- The first version of the screen checks also counted the empty part of the "Details" tap area as cut-off text. The check was corrected and run again on the old build before any fix.
- A7 varied a lot from run to run, so both builds were timed again in turn, five rounds each.

## What was wrong

| Failed checks | Root cause | Fix | Test |
|---|---|---|---|
| I12, I13 | Hindi vowel signs were removed as if they were accents, and only 0 to 9 counted as digits | Remove only accents, and read digits of any script | `tests/search.test.ts`, "other scripts" |
| I11 | The advice for no match assumed English typing | Say that the names are in English letters | `tests/view.test.ts` and page state 25 |
| I22 | The cut at 200 characters could split a word | Drop the split word | `tests/search.test.ts`, "never cuts a word in half" |
| S1 to S4, S7 to S9 | From 640 to 799 px, the number column was 0.4 px too narrow | Widen the column and keep the number on one line | `e2e/page.spec.ts`, "stay on one line" |
| S14 | From 640 to about 670 px, the status column was too narrow for the dot and "Amalgamated" | Widen the column and fix the dot beside its word | `e2e/page.spec.ts`, "stay on one line" |
| K14, K15 | "Try again" removed the button that had the keyboard focus | Move focus to the message, then to the results or the new button | `e2e/page.spec.ts`, "never loses the keyboard" |
| P1, P2 | "Loading companies…" was pushed down when the filters appeared above it | Show filters and results together | `e2e/page.spec.ts`, "nothing jumps" |
| K17 | The hover colour also applied to the current page number, giving white on near-white | Leave the current page out of it | `e2e/page.spec.ts`, "readable under the mouse" |
| K18 | Names were not marked for translation tools | Mark names and numbers as not for translation | `e2e/page.spec.ts`, "never translates them" |

## Input

| # | Check | Expected | First run | After the fixes |
|---|---|---|---|---|
| I1 | Empty search, Enter | All 600 companies, examples shown, clean address | **Pass.** 600 companies, showing 1 to 20 \| "" | **Pass.** |
| I2 | Only spaces | Same as empty | **Pass.** 600 companies, showing 1 to 20 \| "" | **Pass.** |
| I3 | Invisible characters only (tab, hard space, zero-width space) | Same as empty, or a message that says what to type | **Pass.** Keep typing. \| Type at least 3 letters of the name, or the last 6 digits of the number. | **Pass.** |
| I4 | One letter | Asks to keep typing, never "not in our records" | **Pass.** Keep typing. Type at least 3 letters of the name, or the last 6 digits of the number. | **Pass.** |
| I5 | "private limited" | Asks for a word from the name | **Pass.** Add a word from the company’s name. Private, Limited and India are in many names, so they cannot find a company alone. | **Pass.** |
| I6 | Symbols only | A message that says what to type, no error | **Pass.** Keep typing. Type at least 3 letters of the name, or the last 6 digits of the number. | **Pass.** |
| I7 | Symbols around a real name | The 7 Manthan Logistics companies | **Pass.** 7 companies, showing 1 to 7 | **Pass.** |
| I8 | Emoji only | A message that says what to type | **Pass.** Keep typing. Type at least 3 letters of the name, or the last 6 digits of the number. | **Pass.** |
| I9 | 5,000 characters, one long word | Under 200 ms, says it was cut at 200, layout holds, refresh works | **Pass.** 5 ms \| “aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa…” is not in our re \| Only the first 200 characters were searched. \| layout: fine \| after refresh: … | **Pass.** |
| I10 | 5,000 characters, many words | Under 200 ms, says it was cut at 200, layout holds, refresh works | **Pass.** 19 ms \| 7 companies, showing 1 to 7 \| Ignored “ma”. No company matches every word. Only the first 200 characters were searched. \| layout: fine \| after refresh: Ignored … | **Pass.** |
| I11 | Hindi name (मंथन लॉजिस्टिक्स) | "Not in our records", and a next step that works for Hindi: the names are in English letters | **FAIL.** a name, old name, number or its last 6 digits. “मंथन लॉजिस्टिक्स” is not in our records. Check the spelling, type just the main word of the name, or search by company … | **Pass.** a name, old name, number or its last 6 digits. “मंथन लॉजिस्टिक्स” is not in our records. The names in our records are in English letters. Type it that way, or search by … |
| I12 | Short Hindi word (टाटा, four characters) | Treated as a full word, not "Keep typing. Type at least 3 letters" | **FAIL.** Keep typing. Type at least 3 letters of the name, or the last 6 digits of the number. | **Pass.** “टाटा” is not in our records.  |
| I13 | Last 6 digits typed in Hindi digits (१००६८५) | Finds U16488TG1997PTC100685, like 100685 does | **FAIL.** “१००६८५” is not in our records.  | **Pass.** 1 company, showing 1 to 1  |
| I14 | &lt;img src=x onerror=alert(1)&gt; typed | Shown as plain text, nothing runs | **Pass.** “&lt;img src=x onerror=alert(1)&gt;” is not in our records. \| alerts 0, images 0 | **Pass.** |
| I15 | The same in the address, as search, state and status | Nothing runs | **Pass.** alerts 0, images 0 | **Pass.** |
| I16 | Full number with O for 0 | Finds U16488TG1997PTC100685 only | **Pass.** 1 company, showing 1 to 1 \| U16488TG1997PTC100685 | **Pass.** |
| I17 | Last 6 digits with o for 0 | Finds U16488TG1997PTC100685 only | **Pass.** 1 company, showing 1 to 1 \| U16488TG1997PTC100685 | **Pass.** |
| I18 | Half a number | Asks for all 21 characters or the last 6 | **Pass.** Type all 21 characters, or the last 6 digits. This looks like part of a company number. | **Pass.** |
| I19 | Valid number that is not in the list | "This number is not in our records", no near number offered | **Pass.** This number is not in our records. Check each digit or search by name. | **Pass.** |
| I20 | Typing very fast over an old search | Ends on the new search | **Pass.** 24 companies, showing 1 to 20 \| Girnar Chemicals Limited | **Pass.** |
| I21 | Errors in the browser console during all of the above | None | **Pass.** none | **Pass.** |
| I22 | A long search cut in the middle of a word (added after I10) | Never says it ignored a word that was not typed | **FAIL.** Ignored “ma”. No company matches every word. Only the first 200 characters were searched. | **Pass.** Only the first 200 characters were searched. |

## Links

| # | Check | Expected | First run | After the fixes |
|---|---|---|---|---|
| L1 | ?state=Atlantis | Ignored: all companies, no filter, clean address | **Pass.** 600 companies, showing 1 to 20 \| filters: none \| "" | **Pass.** |
| L2 | ?status=Sleeping | Ignored in the same way | **Pass.** 600 companies, showing 1 to 20 \| filters: none \| "" | **Pass.** |
| L3 | Known and unknown values together | Keeps the search and Active, drops the rest | **Pass.** 18 companies, showing 1 to 18 \| filters: Showing only Active × \| "?q=manthan&amp;status=Active" | **Pass.** |
| L4 | Known values in other capitals | Used, or dropped cleanly. Never an empty page | **Pass.** 600 companies, showing 1 to 20 \| filters: none \| "" | **Pass.** |
| L5 | Broken characters: ?q=% | The page loads and shows a result or a clear message | **Pass.** Keep typing. \| filters: none \| "?q=%25" | **Pass.** |
| L6 | Broken characters: ?q=%ZZ%E0%A4%A | The page loads and shows a result or a clear message | **Pass.** “%ZZ�%A” is not in our records. \| filters: none \| "?q=%25ZZ%EF%BF%BD%25A" | **Pass.** |
| L7 | Broken characters: ?q=manthan%FF%FE | The page loads and shows a result or a clear message | **Pass.** 33 companies, showing 1 to 20 \| filters: none \| "?q=manthan%EF%BF%BD%EF%BF%BD" | **Pass.** |
| L8 | Broken characters: ?state=%C0%80&amp;status=%&amp;page=% | The page loads and shows a result or a clear message | **Pass.** 600 companies, showing 1 to 20 \| filters: none \| "" | **Pass.** |
| L9 | Broken characters: ?q=%00manthan%0A%0D | The page loads and shows a result or a clear message | **Pass.** 33 companies, showing 1 to 20 \| filters: none \| "?q=%00manthan" | **Pass.** |
| L10 | Impossible page: ?page=99999 | A real page (581 to 600) | **Pass.** 600 companies, showing 581 to 600 \| filters: none \| "?page=30" | **Pass.** |
| L11 | Impossible page: ?page=-3 | A real page (1 to 20) | **Pass.** 600 companies, showing 1 to 20 \| filters: none \| "" | **Pass.** |
| L12 | Impossible page: ?page=2.5 | A real page (1 to 20) | **Pass.** 600 companies, showing 1 to 20 \| filters: none \| "" | **Pass.** |
| L13 | Impossible page: ?page=abc | A real page (1 to 20) | **Pass.** 600 companies, showing 1 to 20 \| filters: none \| "" | **Pass.** |
| L14 | Impossible page: ?page=1e2 | A real page (581 to 600 or 1 to 20) | **Pass.** 600 companies, showing 581 to 600 \| filters: none \| "?page=30" | **Pass.** |
| L15 | The same thing twice in the address | Uses one, without an error | **Pass.** 4 companies, showing 1 to 4 \| filters: Showing only Kerala × \| "?q=manthan&amp;state=Kerala" | **Pass.** |
| L16 | Extra tracking text and a # part | The search still works | **Pass.** 33 companies, showing 1 to 20 \| filters: none \| "?q=manthan" | **Pass.** |
| L17 | Refresh with a search, a state and a status on | Everything stays, boxes and list agree | **Pass.** 2 companies, showing 1 to 2 \| filters: Showing only Telangana × Active × \| "?q=manthan&amp;state=Telangana&amp;status=Active" \| controls manthan/Telangana/Active | **Pass.** |
| L18 | Back three times after that refresh | Status goes, then state, then the search | **Pass.** Showing only Telangana × manthan/Telangana/ → none manthan// → none // 600 companies, showing 1 to 20 | **Pass.** |
| L19 | Forward three times | All of it comes back | **Pass.** 2 companies, showing 1 to 2 \| filters: Showing only Telangana × Active × \| "?q=manthan&amp;state=Telangana&amp;status=Active" \| manthan/Telangana/Active | **Pass.** |
| L20 | Leave for another page, then Back | Search and filters come back, boxes and list agree | **Pass.** 2 companies, showing 1 to 2 \| filters: Showing only Telangana × Active × \| "?q=manthan&amp;state=Telangana&amp;status=Active" \| manthan/Telangana/Active | **Pass.** |
| L21 | Filter from page 3, then Back | The filter opens page 1, Back returns to page 3 | **Pass.** 8 companies, showing 1 to 8 \| filters: Showing only Strike Off × \| "?q=steels&amp;status=Strike+Off" → 68 companies, showing 41 to 60 \| filters: none \| "?q=steels&amp;page=3" | **Pass.** |
| L22 | Refresh with details open | The page still works | **Pass.** 7 companies, showing 1 to 7 \| filters: none \| "?q=manthan+logistics" | **Pass.** |
| L23 | Errors in the browser console during all of the above | None | **Pass.** none | **Pass.** |

## Screens

| # | Check | Expected | First run | After the fixes |
|---|---|---|---|---|
| S1 | start, details open, 21 widths from 320 to 1920 px | No sideways scroll, cut or overlapping text, or split words | **FAIL.** 640 px: word split: company number in digits \| 641 px: word split: company number in digits \| 700 px: word split: company number in digits \| 768 px: word split: company … | **Pass.** fine at every width |
| S2 | look-alikes, details open, 21 widths from 320 to 1920 px | No sideways scroll, cut or overlapping text, or split words | **FAIL.** 640 px: word split: company number in digits \| 641 px: word split: company number in digits \| 700 px: word split: company number in digits \| 768 px: word split: company … | **Pass.** fine at every width |
| S3 | old names, details open, 21 widths from 320 to 1920 px | No sideways scroll, cut or overlapping text, or split words | **FAIL.** 640 px: word split: company number in digits \| 641 px: word split: company number in digits \| 700 px: word split: company number in digits \| 768 px: word split: company … | **Pass.** fine at every width |
| S4 | longest name, details open, 21 widths from 320 to 1920 px | No sideways scroll, cut or overlapping text, or split words | **FAIL.** 640 px: word split: company number in digits \| 641 px: word split: company number in digits \| 700 px: word split: company number in digits \| 768 px: word split: company … | **Pass.** fine at every width |
| S5 | filters hide matches, details open, 21 widths from 320 to 1920 px | No sideways scroll, cut or overlapping text, or split words | **Pass.** fine at every width | **Pass.** |
| S6 | not found, details open, 21 widths from 320 to 1920 px | No sideways scroll, cut or overlapping text, or split words | **Pass.** fine at every width | **Pass.** |
| S7 | page 15, details open, 21 widths from 320 to 1920 px | No sideways scroll, cut or overlapping text, or split words | **FAIL.** 640 px: word split: company number in digits \| 641 px: word split: company number in digits \| 700 px: word split: company number in digits \| 768 px: word split: company … | **Pass.** fine at every width |
| S8 | 200% zoom on a 1280 × 800 screen, all 7 views | Same as above, and the search box is still on the first screen | **FAIL.** start: word split: company number in digits \| look-alikes: word split: company number in digits \| old names: word split: company number in digits \| longest name: word … | **Pass.** fine |
| S9 | 200% zoom on a 1366 × 768 screen, all 7 views | Same as above, and the search box is still on the first screen | **FAIL.** start: word split: company number in digits \| look-alikes: word split: company number in digits \| old names: word split: company number in digits \| longest name: word … | **Pass.** fine |
| S10 | 200% zoom on a 1920 × 1080 screen, all 7 views | Same as above, and the search box is still on the first screen | **Pass.** fine | **Pass.** |
| S11 | 400% zoom on a 1280 × 800 screen, all 7 views | Same as above, and the search box is still on the first screen | **Pass.** fine | **Pass.** |
| S12 | The longest name at 320 px (Orchidale Electricals (India) Private Limited) | Shown in full, never cut short | **Pass.** {"text":"Orchidale Electricals (India) Private Limited","clipped":false} | **Pass.** |
| S13 | Tap targets on phones | 44 px or more | **Pass.** all fine | **Pass.** |
| S14 | State and status at 11 widths on a sharp screen (added after seeing the 200% zoom screenshot, run on both builds) | One-word values stay on one line, beside the status dot | **FAIL.** Amalgamated at 640 px, Amalgamated at 660 px | **Pass.** fine at every width |

## Keyboard and mouse

| # | Check | Expected | First run | After the fixes |
|---|---|---|---|---|
| K1 | Tab through the start page | Starts at the search box, every stop has a visible ring, order runs down the page, no trap | **Pass.** 54 stops, first query; no ring: none; jumps back up: none | **Pass.** |
| K2 | Tab through ?q=manthan+logistics&amp;status=Active | Starts at the search box, every stop has a visible ring, order runs down the page, no trap | **Pass.** 16 stops, first query; no ring: none; jumps back up: none | **Pass.** |
| K3 | Tab through ?q=bajaj+electricals | Starts at the search box, every stop has a visible ring, order runs down the page, no trap | **Pass.** 8 stops, first query; no ring: none; jumps back up: none | **Pass.** |
| K4 | Tab through ?q=manthan+logistics&amp;state=Karnataka&amp;status=Strike+Off | Starts at the search box, every stop has a visible ring, order runs down the page, no trap | **Pass.** 11 stops, first query; no ring: none; jumps back up: none | **Pass.** |
| K5 | Type a name and press Enter | 33 companies, still in the box | **Pass.** 33 companies, showing 1 to 20 \| on query | **Pass.** |
| K6 | Choose a state by typing "Tel" | Telangana only, focus stays on State | **Pass.** 2 companies, showing 1 to 2 \| ?q=manthan&amp;state=Telangana \| on state | **Pass.** |
| K7 | Tick a status with Space | Filter on, focus stays on the box | **Pass.** ?q=manthan&amp;state=Telangana&amp;status=Active \| on Active | **Pass.** |
| K8 | Remove one filter with Enter | Only that filter goes, focus is not lost | **Pass.** ?q=manthan&amp;status=Active \| on summary | **Pass.** |
| K9 | Copy with Enter | The full number is copied, focus stays | **Pass.** U70026RJ2018PTC132469 \| on Copy U70026RJ2018PTC132469 | **Pass.** |
| K10 | Details with Space, then Enter | Opens, then closes | **Pass.** 1 open, then 0 | **Pass.** |
| K11 | Open a closest name with Enter | Its results, focus not lost | **Pass.** Udayan Electricals India Private Limited: 5 companies, showing 1 to 5 \| on summary | **Pass.** |
| K12 | Next page with Enter | Page 2, focus and screen move to the top of the list | **Pass.** 68 companies, showing 21 to 40 \| on summary, heading 234 px from the top | **Pass.** |
| K13 | Escape in the search box | Clears the search and shows all companies | **Pass.** 600 companies, showing 1 to 20 \| box "" | **Pass.** |
| K14 | Try again with Enter, while it still fails | Focus is not lost, so Enter works again | **FAIL.** on nothing | **Pass.** on Try again |
| K15 | Try again with Enter, and it works | Results show and focus is not lost | **FAIL.** 600 companies, showing 1 to 20 \| on nothing | **Pass.** 600 companies, showing 1 to 20 \| on summary |
| K16 | Back, then carry on by keyboard | The page still takes focus | **Pass.** query | **Pass.** |
| K17 | Mouse over every link and button (added after the guidelines review, run on both builds) | Text stays readable, 4.5 to 1 or more | **FAIL.** "2" 1.1 to 1 on ?page=2 | **Pass.** all fine |
| K18 | Browser translation, for example to Hindi (added after the guidelines review, run on both builds) | Names and numbers are marked to stay as written | **FAIL.** 17 names and numbers not marked | **Pass.** all marked |

## axe and speed

| # | Check | Expected | First run | After the fixes |
|---|---|---|---|---|
| A1 | axe on 11 views, phone, WCAG 2.2 AA and best practice rules | No faults | **Pass.** none | **Pass.** |
| A2 | axe on 11 views, laptop, WCAG 2.2 AA and best practice rules | No faults | **Pass.** none | **Pass.** |
| A3 | axe with the "Couldn’t copy" message showing | No faults | **Pass.** none | **Pass.** |
| A4 | axe on the load error | No faults | **Pass.** none | **Pass.** |
| A5 | axe while the data loads | No faults | **Pass.** none | **Pass.** |
| A6 | Slow connection: type a new search before the data arrives | The new search is used, not the one in the address | **Pass.** 24 companies, showing 1 to 20 \| ?q=girnar \| box "girnar" | **Pass.** |
| A7 | Time per letter typed on a 6× slower processor (middle of 5 rounds, 71 letters each) | Under 100 ms for 95 of 100 letters | **Pass.** Typical 26 ms, 95 of 100 letters within 50 ms, worst 62 ms | **Pass.** |

## Lighthouse

| # | Check | Expected | First run | After the fixes |
|---|---|---|---|---|
| P1 | Lighthouse on mobile, start page | Performance 90 or more, layout shift under 0.1 | **FAIL.** Performance 79, layout shift 0.444, main content after 0.8 s | **Pass.** Performance 99, layout shift 0.075, main content after 0.8 s |
| P2 | Lighthouse on mobile, results | Performance 90 or more, layout shift under 0.1 | **FAIL.** Performance 77, layout shift 0.581, main content after 0.8 s | **Pass.** Performance 99, layout shift 0.068, main content after 0.8 s |
| P3 | Lighthouse on mobile, not found | Performance 90 or more, layout shift under 0.1 | **Pass.** Performance 99, layout shift 0.001, main content after 1.2 s | **Pass.** Performance 100, layout shift 0.000, main content after 1.2 s |
| P4 | Lighthouse on mobile, other scores on all three pages | Accessibility, best practices and SEO 90 or more | **Pass.** Lowest: accessibility 100, best practices 100, SEO 91 | **Pass.** Lowest: accessibility 100, best practices 100, SEO 91 |

## Not tested

- Safari, Firefox, real phones and real screen readers.
- Zoom was tested by giving the page the size and sharpness that zoom gives it, not with the browser's own zoom button.
- A browser setting that enlarges only the text. Sizes are in pixels, so that setting has no effect here; page zoom does.
- Lighthouse's SEO score of 91 comes from the local test server, which answers `/robots.txt` with the page itself. Check it again on the real host.
