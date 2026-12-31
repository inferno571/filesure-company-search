# Company search

Find a company by name, old name or number, and tell look-alikes apart. The data is 600 made-up companies.

**Live:** https://filesure-company-search-sand.vercel.app

![Search results with a note on two similar companies](docs/live-laptop.png)

## Try these

| Search | Shows |
|---|---|
| `manthan logistics private limited` | 7 companies; two need a year check |
| `harbourly electricals pvt ltd` | An old name |
| `indryani helth care` | Two typos and a split word |
| `U16488 TG 1997 PTC 1OO685` | Letter O typed for zero |
| `manthan logistics hyderabad` | An extra word, ignored and named |

## How search works

Every main word must match: exactly, by its start, or with one or two wrong letters. "Private", "Limited" and "India" only affect order. Closer matches rank first, then current names, active companies and newer ones. Wrong digits are never corrected.

Measured with `npm run bench`:

| | Ours | MiniSearch | Fuse.js* |
|---|---|---|---|
| Exact name first | 100% of 481 | 98.1% | 100% |
| One typo, name in top 3 | 99.3% of 2,760 | 98.7% | 95.7% |
| Golden queries, best in top 3 | 100% of 50 | 76% | 84% |
| Missing company shown as sure | 0 of 1,512 | 0 | 0 |

*Fuse.js ran on a quarter of the cases, except golden queries. Libraries use their best settings. Our rules were tuned on these golden queries, so expect lower real scores.

## Why this setup

The built data file is 117 KB (16 KB gzipped), so static TypeScript searches it in the browser. Median name search: 0.7 ms on a laptop.

Scaled up to 3 million companies, the raw CSV is about 300 MB and the built data file about 586 MB.

Search moves to a server, with a Postgres trigram index feeding the same rules. Typo limits need re-measuring, and companies would share last-six digits. See [the spec](docs/spec.md).

## Known limits

- Names must be typed in English letters.
- Some pasted symbols, such as an emoji-style ®, cause a false "not in our records".
- Past 200 characters, whole words can be lost.
- Tested only in Edge, not Safari, Firefox or real phones.

## Run it

Tested on Node 26. Page tests need Edge.

```
npm ci
npm run dev
npm test
npm run test:page
```

[Decision log](docs/decisions.md)
