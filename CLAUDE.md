# FileSure company search

A static TypeScript page that searches the companies in `companies.csv`.

- `docs/spec.md`: what to build. This is the source of truth.
- `tests/golden-queries.json`: 70 searches with the exact results they must return.
- `docs/decisions.md`: every decision, why, and who made it.
- `audit/`: findings about the CSV and the script that produced them.

## Rules

1. **Never edit `companies.csv`.** If a row looks wrong, report it.
2. **Never edit a test to make it pass.** This covers `tests/golden-queries.json` and every other test: no changed expectations, skips or looser checks. If a test looks wrong, stop, show why, and ask the owner. Change it only after they agree, and log the decision. Entries marked `"by": "me"` are the owner's own: never change them.
3. **Never special-case a company, name, number or test query.** Do not write lists of names, states, statuses or word pairs taken from the CSV into the code. Rules must work on a different file with the same columns.
4. **Show proof before saying done.** Run the checks and paste the real output: golden query totals, type check, build, and a phone and laptop screenshot for anything visible. If something fails or was not run, say so.
5. **Stick to the spec.** Do not add features or change behaviour it does not describe. If it is unclear, wrong or silent, ask; then update the spec and the decision log together. Keep the spec within 2 printed pages.
6. **Log every decision in `docs/decisions.md`** when it is made: date, decision, reason, and who made it (Owner or Claude). Add new rows at the end. When a decision changes, mark the old row "Replaced by" the new one; do not delete it.
