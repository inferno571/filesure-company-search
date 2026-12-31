/** Scores our search, MiniSearch and Fuse.js on the same cases. Run with: npm run bench */
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import Fuse from 'fuse.js'
import MiniSearch from 'minisearch'
import type { Company } from '../src/company.ts'
import { search } from '../src/search.ts'
import {
  absentCases, companies, exactCases, exactFirst, golden, typoCases, typoInTop3, typoRowInTop3, type Engine, type Hit,
} from '../tests/cases.ts'

const ours: Engine = (query) => {
  const result = search(companies, query)
  return {
    hits: result.matches.map((m) => ({ company: m.company, name: m.oldName?.name ?? m.company.name })),
    confident: result.confident,
  }
}

// Both libraries get one entry per name, the same text cleanup, our number search and the owner's tie-breaks.
interface Entry { id: number; company: Company; name: string; text: string; former: boolean }
const clean = (text: string) =>
  text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\bpvt\b/g, 'private').replace(/\bltd\b/g, 'limited').trim()
const ENDINGS = new Set(['private', 'limited', 'india'])
const entries: Entry[] = companies
  .flatMap((company) => [{ company, name: company.name, former: false }, ...company.oldNames.map((o) => ({ company, name: o.name, former: true }))])
  .map((entry, id) => ({ ...entry, id, text: clean(entry.name) }))

/** Higher scores first, then the owner's tie-breaks. Each company once. */
function toHits(scored: { entry: Entry; score: number }[]): Hit[] {
  const key = (n: number) => Math.round(n * 1e6)
  scored.sort((a, b) =>
    key(b.score) - key(a.score) || Number(a.entry.former) - Number(b.entry.former) ||
    Number(b.entry.company.status === 'Active') - Number(a.entry.company.status === 'Active') ||
    b.entry.company.incorporated.localeCompare(a.entry.company.incorporated))
  const seen = new Set<Company>()
  return scored.filter(({ entry }) => !seen.has(entry.company) && seen.add(entry.company)).map(({ entry }) => entry)
}
const withNumbers = (byName: Engine): Engine => (query) => (/\d/.test(query) ? ours(query) : byName(query))

function miniSearch(fuzzy: number | 'spec', required: 'main' | 'all' | 'any'): Engine {
  const index = new MiniSearch<Entry>({ fields: ['text'] })
  index.addAll(entries)
  const options = {
    prefix: (term: string) => term.length >= 3,
    fuzzy: fuzzy === 'spec' ? (term: string) => (term.length >= 8 ? 2 : term.length >= 4 ? 1 : false) : fuzzy,
  }
  return withNumbers((query) => {
    const words = clean(query).split(' ').filter(Boolean)
    const main = words.filter((w) => !ENDINGS.has(w)).join(' ')
    const endings = words.filter((w) => ENDINGS.has(w)).join(' ')
    if (!main) return { hits: [], confident: false }
    const strict = required !== 'any'
    const results = index.search(required === 'all' ? words.join(' ') : main, { ...options, combineWith: strict ? 'AND' : 'OR' })
    // Endings are optional extras: a name that also has the endings typed scores a little higher.
    const extra = new Map(required === 'all' || !endings ? [] : index.search(endings).map((r) => [r.id, r.score / 10]))
    const top = results[0]
    return {
      hits: toHits(results.map((r) => ({ entry: entries[r.id as number]!, score: r.score + (extra.get(r.id) ?? 0) }))),
      confident: top !== undefined && main.split(' ').every((w) => top.terms.includes(w)),
    }
  })
}

function fuse(threshold: number, tokens: boolean, sure: number): Engine {
  const index = new Fuse(entries, {
    keys: ['text'], includeScore: true, ignoreLocation: true, threshold,
    ...(tokens ? { useTokenSearch: true, tokenMatch: 'all' as const } : {}),
  })
  return withNumbers((query) => {
    const text = clean(query)
    if (!text) return { hits: [], confident: false }
    const results = index.search(text.slice(0, 200))
    return {
      hits: toHits(results.map((r) => ({ entry: r.item, score: 1 - (r.score ?? 1) }))),
      confident: results.length > 0 && (results[0]!.score ?? 1) <= sure,
    }
  })
}

const goldenHits = golden.filter((q) => q.expected.length > 0 && q.query !== '')
const filtered = (engine: Engine, q: (typeof golden)[number]) =>
  engine(q.query).hits.filter((h) => (!q.state || h.company.state === q.state) && (q.status.length === 0 || q.status.includes(h.company.status)))
const share = <T,>(list: T[], test: (item: T) => boolean) => (100 * list.filter(test).length) / list.length

function score(engine: Engine, step: number) {
  const some = <T,>(list: T[]) => list.filter((_, i) => i % step === 0)
  return {
    exactCount: some(exactCases).length,
    typoCount: some(typoCases).length,
    rowCount: some(typoCases.filter((c) => c.full)).length,
    exact: share(some(exactCases), (c) => exactFirst(c, engine)),
    golden: share(goldenHits, (q) => filtered(engine, q).slice(0, 3).some((h) => h.company.number === q.expected[0]!.number)),
    order: share(goldenHits, (q) => filtered(engine, q).map((h) => h.company.number).join() === q.expected.map((e) => e.number).join()),
    typo: share(some(typoCases), (c) => typoInTop3(c, engine)),
    row: share(some(typoCases.filter((c) => c.full)), (c) => typoRowInTop3(c, engine)),
    sure: some(absentCases).filter((q) => engine(q).confident).length,
    any: some(absentCases).filter((q) => engine(q).hits.length > 0).length,
    absent: some(absentCases).length,
  }
}
type Score = ReturnType<typeof score>
/** Used only to pick each library's best settings: average of the four targets. */
const overall = (s: Score) => (s.exact + s.golden + s.typo + 100 * (1 - s.sure / s.absent)) / 4

/** Tries every setting on a small sample and returns the best one. */
function best(name: string, options: [string, Engine][]): [string, Engine] {
  const scored = options.map(([label, engine]) => ({ label, engine, score: overall(score(engine, 50)) })).sort((a, b) => b.score - a.score)
  return [`${name} (${scored[0]!.label}, best of ${options.length} settings)`, scored[0]!.engine]
}

const pickEngine: Record<string, () => [string, Engine]> = {
  ours: () => ['Our spec rules', ours],
  minisearch: () =>
    best('MiniSearch', ([0.2, 0.3, 'spec'] as const).flatMap((f) =>
      (['main', 'all', 'any'] as const).map((r): [string, Engine] => [`fuzzy ${f}, ${r} words required`, miniSearch(f, r)]))),
  fuse: () =>
    best('Fuse.js', [false, true].flatMap((tokens) => [0.2, 0.3, 0.4].flatMap((threshold) =>
      [0.001, 0.05].map((sure): [string, Engine] =>
        [`threshold ${threshold}, ${tokens ? 'word' : 'whole-text'} search, sure at ${sure}`, fuse(threshold, tokens, sure)])))),
}

const chosen = process.argv[2]
if (chosen) {
  const [name, engine] = pickEngine[chosen]!()
  const start = performance.now()
  // Fuse.js is slow, so it is scored on every 4th case; its golden queries are always all scored.
  const s = score(engine, chosen === 'fuse' ? 4 : 1)
  const searches = (s.exactCount + 2 * goldenHits.length + s.typoCount + s.rowCount + 2 * s.absent)
  console.log(`${name}
  exact names first          ${s.exact.toFixed(1)}% of ${s.exactCount}
  golden queries in top 3    ${s.golden.toFixed(1)}% of ${goldenHits.length}   (whole list in order ${s.order.toFixed(1)}%)
  single typos in top 3      ${s.typo.toFixed(1)}% of ${s.typoCount}   (that exact company, names typed in full: ${s.row.toFixed(1)}%)
  absent, confident hits     ${s.sure} of ${s.absent}   (any result at all ${s.any})
  time per search            ${((performance.now() - start) / searches).toFixed(2)} ms
`)
} else {
  const run = promisify(execFile)
  const reports = await Promise.all(Object.keys(pickEngine).map((name) => run(process.execPath, [import.meta.filename, name])))
  for (const { stdout } of reports) console.log(stdout)
}
