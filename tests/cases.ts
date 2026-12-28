/**
 * Test cases for the search targets, made from the data plus a fixed list of words that are not in it.
 * The same cases score our search and the libraries in bench/compare.ts.
 */
import { readFileSync } from 'node:fs'
import { parseCompanies } from '../scripts/build-data.ts'
import type { Company } from '../src/company.ts'

export interface GoldenQuery {
  id: number
  type: string
  by?: 'me'
  query: string
  state: string | null
  status: string[]
  empty_state?: string
  ignored_word?: string
  confident?: boolean
  expected: { number: string; match: 'current' | 'former' }[]
  without_filters?: { number: string; match: 'current' | 'former' }[]
}

/** What every engine must return, best match first. */
export interface Hit {
  company: Company
  /** The current or old name that matched. */
  name: string
}
export type Engine = (query: string) => { hits: Hit[]; confident: boolean }

export const companies = parseCompanies(readFileSync('companies.csv', 'utf8'))
export const golden = (JSON.parse(readFileSync('tests/golden-queries.json', 'utf8')) as { queries: GoldenQuery[] }).queries

/** Written here separately from src/search.ts, so a mistake there cannot hide itself. */
const words = (name: string) => name.toLowerCase().replace(/[()]/g, '').replace('pvt', 'private').replace('ltd', 'limited').split(/\s+/)
export const sameName = (a: string, b: string) => words(a).join(' ') === words(b).join(' ')
const mainWords = (name: string) => words(name).filter((w) => !['private', 'limited', 'india'].includes(w)).join(' ')

const allNames = companies.flatMap((c) => [c.name, ...c.oldNames.map((o) => o.name)])

// ---------- exact names ----------

export interface ExactCase {
  query: string
  holders: number
}
/** Every name in the file, typed in full. Every company that has or had it must come first. */
export const exactCases: ExactCase[] = [...new Set(allNames)].map((query) => ({
  query,
  holders: companies.filter((c) => [c.name, ...c.oldNames.map((o) => o.name)].some((n) => sameName(n, query))).length,
}))
export function exactFirst({ query, holders }: ExactCase, engine: Engine): boolean {
  const top = engine(query).hits.slice(0, holders)
  return top.length === holders && top.every((hit) => sameName(hit.name, query))
}

// ---------- one typo ----------

function random(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const next = random(20261228)
const pick = (n: number) => Math.floor(next() * n)
const randomLetter = () => String.fromCharCode(97 + pick(26))

/** Drops, changes, adds or swaps one letter anywhere in the text. Spaces and brackets stay. */
function typo(text: string): string {
  for (;;) {
    const i = pick(text.length)
    if (!/[a-z]/i.test(text[i]!)) continue
    const before = text.slice(0, i)
    const after = text.slice(i + 1)
    const changed = [
      () => before + after,
      () => before + randomLetter() + after,
      () => before + randomLetter() + text.slice(i),
      () => (/[a-z]/i.test(after[0] ?? '') ? before + after[0] + text[i] + after.slice(1) : text),
    ][pick(4)]!()
    if (changed.toLowerCase() !== text.toLowerCase()) return changed
  }
}

export interface TypoCase {
  query: string
  name: string
  company: Company
  full: boolean
}
/** Each company's names, twice typed in full and twice without Private, Limited or India, with one typo each. */
export const typoCases: TypoCase[] = companies.flatMap((company) =>
  [company.name, ...company.oldNames.map((o) => o.name)].flatMap((name) =>
    [true, true, false, false].map((full) => ({ query: typo(full ? name : mainWords(name)), name, company, full })),
  ),
)
/** Several companies can share a name, so the right name counts, not the exact row. */
export function typoInTop3({ query, name, full }: TypoCase, engine: Engine): boolean {
  return engine(query)
    .hits.slice(0, 3)
    .some((hit) => (full ? sameName(hit.name, name) : mainWords(hit.name) === mainWords(name)))
}
export const typoRowInTop3 = ({ query, company }: TypoCase, engine: Engine) =>
  engine(query).hits.slice(0, 3).some((hit) => hit.company === company)

// ---------- companies that are not in the file ----------

/** First words of other company names. Some are the start of a word in the file, or one or two letters from one. */
const OTHER_WORDS = `tata reliance infosys wipro mahindra birla bajaj godrej adani ambani sharma gupta kumar everest falcon lotus
  orchid mehta patel shah agarwal jindal vedanta essar kirloskar thermax cipla lupin biocon dabur marico britannia parle amul
  nestle bharat hindustan national eastern western southern northern global universal supreme royal star sun moon ganga yamuna
  narmada godavari krishna kaveri nilgiri sahyadri himalaya vindhya aravali udaan uday udyog vasudha vasant yash yashoda deepak
  chandan chandra indra indian mantra parvati lakshmi ganesh shiva durga saraswati rainbow harbour evergreen evershine blue
  bluestar bluechip peak westside westbury zenith zephyr quality quantum falguni jalan jal aarav aaron tara tarang tarini devi
  rangoli ranga harbor`.split(/\s+/)

const inFile = new Set(allNames.map(mainWords))
const firstWords = [...new Set([...inFile].map((n) => n.split(' ')[0]!))]
const secondWords = [...new Set([...inFile].map((n) => n.split(' ')[1]!))]
export const absentCases: string[] = [
  ...OTHER_WORDS.flatMap((first) => [`${first} ${secondWords[first.length % secondWords.length]!}`, ...secondWords.map((w) => `${first} ${w} private limited`)]),
  // Another company's word in front of a real name.
  ...OTHER_WORDS.map((first, i) => `${first} ${[...inFile][i]!}`),
  ...firstWords.flatMap((first) => secondWords.map((second) => `${first} ${second}`)).filter((name) => !inFile.has(name)),
  ...golden.filter((q) => q.type === 'no match').map((q) => q.query),
  ...golden.filter((q) => q.confident === false).map((q) => q.query),
]
