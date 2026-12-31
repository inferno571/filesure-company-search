/** What the page shows, worked out without touching the browser. The rules are in docs/spec.md, sections 4 and 5. */
import type { Company } from './company.ts'
import { mainWords, MAX_QUERY_LENGTH, passes, search, type Filters, type Match } from './search.ts'

export const PAGE_SIZE = 20

// ---------- web address ----------

export interface View {
  query: string
  state: string | null
  statuses: string[]
  page: number
}

/** Reads the address. Unknown states and statuses are dropped, so an old link still works. */
export function readAddress(address: string, options: { states: string[]; statuses: string[] }): View {
  const params = new URLSearchParams(address)
  const state = params.get('state')
  const chosen = params.getAll('status')
  const page = Number(params.get('page'))
  return {
    query: params.get('q') ?? '',
    state: state !== null && options.states.includes(state) ? state : null,
    statuses: options.statuses.filter((status) => chosen.includes(status)),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  }
}

export function writeAddress({ query, state, statuses, page }: View): string {
  const params = new URLSearchParams()
  // One character over the limit, so a shared link still says that the search was cut.
  if (query.trim() !== '') params.set('q', query.trim().slice(0, MAX_QUERY_LENGTH + 1))
  if (state) params.set('state', state)
  for (const status of statuses) params.append('status', status)
  if (page > 1) params.set('page', String(page))
  const text = params.toString()
  return text === '' ? '' : `?${text}`
}

// ---------- other scripts ----------

/** True when a search is written in another script, such as Hindi, and every name in the data uses English letters. */
export function needsEnglishLetters(companies: readonly Company[], query: string): boolean {
  const isOtherScript = (text: string) => /\p{L}/u.test(text) && !/\p{Script=Latin}/u.test(text)
  return isOtherScript(query) && !companies.some(({ name, oldNames }) => [name, ...oldNames.map((old) => old.name)].some(isOtherScript))
}

// ---------- groups ----------

export interface Row {
  match: Match
  /** The fact that tells this company from its look-alikes, if it has any. */
  check: 'year' | 'number' | null
  /** Shown above the first look-alike. */
  note: string | null
}
export interface Group {
  name: string
  /** How many results have this name, on every page. */
  count: number
  ignoredWord: string | undefined
  rows: Row[]
}

/** One page of results, with neighbours that share a name grouped under it. The order never changes. */
export function groupPage(matches: readonly Match[], page: number): Group[] {
  const twinKey = ({ company }: Match) => JSON.stringify([company.name, company.state, company.status])
  const twins = groupBy(matches, twinKey)
  const sameName = groupBy(matches, (match) => match.company.name)
  const groups: Group[] = []
  for (const match of matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)) {
    const { name, state, status } = match.company
    let group = groups.at(-1)
    if (!group || group.name !== name || group.ignoredWord !== match.ignoredWord) {
      group = { name, count: sameName.get(name)!.length, ignoredWord: match.ignoredWord, rows: [] }
      groups.push(group)
    }
    const alike = twins.get(twinKey(match))!
    const years = new Set(alike.map((twin) => yearOf(twin.company)))
    const check = alike.length === 1 ? null : years.size === alike.length ? 'year' : 'number'
    const isFirst = check !== null && !group.rows.some((row) => twinKey(row.match) === twinKey(match))
    const note = `${alike.length} are ${status} in ${state}. Check the ${check === 'year' ? 'year' : 'company number'}.`
    group.rows.push({ match, check, note: isFirst ? note : null })
  }
  return groups
}

function groupBy<T>(items: readonly T[], keyOf: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const group = groups.get(keyOf(item))
    if (group) group.push(item)
    else groups.set(keyOf(item), [item])
  }
  return groups
}

// ---------- filters ----------

/** How many results each filter choice would give, with the other filter left as it is. */
export function filterCounts(companies: readonly Company[], query: string, { state = null, statuses = [] }: Filters) {
  const { matches } = search(companies, query)
  const count = (filters: Filters, key: 'state' | 'status') => {
    const counts = new Map<string, number>()
    for (const { company } of matches) {
      if (passes(company, filters)) counts.set(company[key], (counts.get(company[key]) ?? 0) + 1)
    }
    return counts
  }
  return { states: count({ statuses }, 'state'), statuses: count({ state }, 'status') }
}

/** Each active filter, with the view that is left once it is removed. */
export function filterRemovals(view: View): { label: string; view: View }[] {
  const removals = view.statuses.map((status) => ({
    label: status, view: { ...view, statuses: view.statuses.filter((s) => s !== status), page: 1 },
  }))
  return view.state ? [{ label: view.state, view: { ...view, state: null, page: 1 } }, ...removals] : removals
}

/** The active filters that would show results if removed on their own. */
export function helpfulRemovals(companies: readonly Company[], view: View): { label: string; view: View; count: number }[] {
  return filterRemovals(view)
    .map((option) => ({ ...option, count: search(companies, view.query, option.view).matches.length }))
    .filter(({ count }) => count > 0)
}

// ---------- examples ----------

export interface Examples {
  oldName: string | null
  typo: string | null
  number: string | null
}

/** Three searches to try, picked by rule from whatever data is loaded. Each uses a different company. */
export function pickExamples(companies: readonly Company[]): Examples {
  const ranked = search(companies, '').matches.map((match) => match.company)
  const first = (query: string) => search(companies, query).matches[0]
  const renamed = ranked.find((c) => c.oldNames.some((old) => first(old.name)?.field === 'oldName' && first(old.name)?.company === c))
  const oldName = renamed?.oldNames.find((old) => first(old.name)?.company === renamed)?.name ?? null

  let typo: string | null = null
  const misspelled = ranked.find((c) => {
    if (c === renamed) return false
    typo = withTypo(c.name)
    const result = search(companies, typo)
    return result.misspelled && result.matches[0]?.company.name === c.name
  })
  const numbered = ranked.find((c) => c !== renamed && c !== misspelled)
  return { oldName, typo: misspelled ? typo : null, number: numbered?.number ?? null }
}

/** The main words of a name, with the middle letter of the longest one left out. */
function withTypo(name: string): string {
  const words = mainWords(name)
  const longest = words.reduce((a, b) => (b.length > a.length ? b : a), '')
  const middle = Math.floor(longest.length / 2)
  return words.map((word) => (word === longest ? word.slice(0, middle) + word.slice(middle + 1) : word)).join(' ')
}

// ---------- facts ----------

export const yearOf = (company: Company): string => company.incorporated.slice(0, 4)

// Every row drawn uses these, and making them is slow, so they are made once.
const longDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const indianNumber = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

/** 1997-10-23 becomes 23 October 1997. */
export const fullDate = (date: string): string => longDate.format(new Date(`${date}T00:00:00Z`))

/** 42900000 becomes ₹4,29,00,000 (₹4.29 crore). */
export function rupees(amount: number): string {
  const full = `₹${indianNumber.format(amount)}`
  if (amount >= 1e7) return `${full} (₹${indianNumber.format(amount / 1e7)} crore)`
  if (amount >= 1e5) return `${full} (₹${indianNumber.format(amount / 1e5)} lakh)`
  return full
}

/** The page numbers to link to, with null where some are skipped. */
export function pageLinks(page: number, pages: number): (number | null)[] {
  const shown = [1, page - 1, page, page + 1, pages].filter((n, i, all) => n >= 1 && n <= pages && all.indexOf(n) === i)
  return shown.flatMap((n, i) => {
    const before = shown[i - 1]
    if (before === undefined || n - before === 1) return [n]
    return n - before === 2 ? [n - 1, n] : [null, n]
  })
}
