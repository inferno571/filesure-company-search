# Design notes from filesure.in

Read on 28 December 2026 in a normal browser window, at 390 px and 1280 px. Values come from the home page's own styles, including the real company section and results table shown on it. Company pages asked for a human check, so they were not studied.

## What FileSure does

**Fonts.** Geist for everything, and Geist Mono for company numbers. Both are open source (SIL Open Font License). Weights are 400, 500 and 600.

| Use | Size / line height | Weight |
|---|---|---|
| Home headline | 56/64, phone 32/38, letter spacing -0.03em and -0.02em | 600 |
| Page heading | 24/32 | 600 |
| Section heading | 20/26 | 500 |
| Search text and emphasis | 16/24 | 400 |
| Body, buttons, company names | 14/20 | 400 to 600 |
| Labels and company numbers | 12/18 | 400 |

**Colours.**

| Colour | Value | Where |
|---|---|---|
| Ink | `#192839` | Headings, names, typed text |
| Text | `#545454` | Body |
| Muted | `#6b6e78` | Labels, company numbers |
| Purple | `#a860b9` | Buttons, links, selected controls |
| Dark purple | `#864d94` | Hover, small links |
| Pale purple | `#f6eff8`, `#e4cee9` | Selected areas |
| Warm tint | `#fff6ed` with `#864606` text | Notes and warnings |
| Lines | `#e5e7eb`, inputs `#d1d5db` | Dividers and borders |
| Quiet surface | `#f9fafb` | Table headings, filter bar |

**Spacing.** Steps of 4, 8, 12, 16, 24, 32, 40 and 48 px. Page edges are 16 px on a phone. The search field is 56 px high, 48 px on a phone. Corners are 6 px on buttons, 10 px on fields, 14 px on cards, and fully round on example links and filters.

**Layout.** One search box with the button inside it, then a "Try" row of round example links. Tables have a pale heading row, thin lines between rows, and the company number under or beside the name.

**Tone.** Short and factual, in sentence case. It speaks to the reader ("Know any company before you deal with it"), names sources, and labels things plainly: "Search", "Try", "No email", "85,913 companies".

## What our page uses

- The same two fonts, colours, spacing steps, corners, search box and "Try" row, so it feels like part of the same site.
- **Dark purple for text and buttons.** White on `#a860b9` has a contrast of 4.2 to 1, below the 4.5 needed for small text. `#864d94` has 6.0. The lighter purple is kept for outlines.
- **Larger small text.** Company numbers are 14 px, not 12, because people read and compare them here.
- **The warm tint means one thing:** two look-alikes need a closer check. It is used nowhere else, and always comes with words.
- Status is always written out. Its dot is filled for Active and hollow for the rest, so it does not rely on colour.

## What our page leaves out

FileSure's logo and name, header, home page gradients and pattern, marketing copy, decorative icons, number tiles and chat button.
