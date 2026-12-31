/** Company search. The rules are in docs/spec.md, sections 2 to 5. */
import type { Company, OldName } from './company.ts'
import { plainDigits, readSearch, swappedBack, WORD } from './number.ts'

export interface Filters {
  /** One state, or null for all. */
  state?: string | null
  /** An empty list means all statuses. */
  statuses?: readonly string[]
}

export interface Match {
  company: Company
  /** What the search matched. Null when nothing was typed. */
  field: 'name' | 'oldName' | 'number' | null
  /** The old name to show as "Formerly ...", when field is "oldName". */
  oldName?: OldName
  /** An extra typed word that was left out to find this company. */
  ignoredWord?: string
}

export type EmptyState =
  | 'filters_hide_matches'
  | 'not_found'
  | 'number_not_found'
  | 'number_incomplete'
  | 'add_a_word'
  | 'keep_typing'

export interface SearchResult {
  /** Every match, in order, across all pages. */
  matches: Match[]
  /** True when every main word typed is the same word in the best match, or the number is equal. */
  confident: boolean
  /** True when the best match is only a partial or misspelled one, so the page says "Showing close spellings". */
  closeSpelling: boolean
  /** True when the best match needed a wrong letter, and not just the start of a word. */
  misspelled: boolean
  /** Why there are no matches, or null when there are some. */
  emptyState: EmptyState | null
  /** How many match once the filters are cleared. */
  countWithoutFilters: number
  /** For "not_found": the same search with one word left out, when that finds companies. */
  suggestions: { query: string; count: number }[]
  /** For "not_found": the nearest names, which are not matches, and how many companies have or had each. */
  closest: { name: string; count: number }[]
  /** Characters of a company number that were read as others, such as "O as 0", and the numbers searched for. */
  corrected: { changes: string[]; numbers: string[] } | null
  /** Companies whose number is the one typed with two neighbouring characters swapped. They are not matches. */
  didYouMean: Company[]
  /** Digits beside a name that were left out of the search, such as a PIN code. */
  ignoredDigits: string | null
  /** True when a full company number was found inside other text, and the rest was not searched. */
  numberInText: boolean
  /** True when only the first part of a very long search was used. */
  wasCut: boolean
}

export const MAX_QUERY_LENGTH = 200
/** Every way an ending is written, and the ending it means. */
const WRITTEN = new Map([['private', 'private'], ['pvt', 'private'], ['limited', 'limited'], ['ltd', 'limited'], ['india', 'india']])
const ENDINGS = [...new Set(WRITTEN.values())]

interface Prepared {
  main: string[]
  /** Each main word joined to the next one. */
  pairs: Pair[]
  /** True when the text ends in a main word, which may be half typed. */
  isLastOpen: boolean
  endings: string
}
interface Pair {
  text: string
  /** Letters in the shorter of the two words. */
  shorter: number
}
interface WordMatch {
  cost: number
  misspelled: boolean
  /** The name's main words that were matched, one bit for each position. */
  used: number
}
interface Ranked {
  match: Match
  cost: number
  misspelled: boolean
  ending: number
}

export function search(companies: readonly Company[], query: string, filters: Filters = {}): SearchResult {
  const text = cut(query)
  const found = findOnce(companies, text)
  const shown = found.ranked.filter(({ match }) => passes(match.company, filters))
  const best = shown[0]
  const emptyState = best ? null : found.ranked.length > 0 ? 'filters_hide_matches' : found.emptyState
  return {
    matches: shown.map((r) => r.match),
    confident: best !== undefined && best.cost === 0 && best.match.ignoredWord === undefined && found.ignoredDigits === null,
    closeSpelling: best !== undefined && best.cost > 0,
    misspelled: best !== undefined && best.misspelled,
    emptyState,
    countWithoutFilters: found.ranked.length,
    suggestions: emptyState === 'not_found' && found.typed ? suggest(companies, found.typed, filters) : [],
    closest: emptyState === 'not_found' && found.typed ? closestNames(companies, found.typed, filters) : [],
    corrected: found.corrected,
    didYouMean: best ? [] : found.didYouMean,
    ignoredDigits: found.ignoredDigits,
    numberInText: found.numberInText,
    wasCut: query.length > MAX_QUERY_LENGTH,
  }
}

/** The first part of a very long search. The last word is dropped if the limit falls inside it, unless it is the only one. */
function cut(query: string): string {
  const start = query.slice(0, MAX_QUERY_LENGTH)
  if (!/^\S/.test(query.slice(MAX_QUERY_LENGTH))) return start
  const wholeWords = start.replace(/\S+$/, '')
  return wholeWords.trim() === '' ? start : wholeWords
}

interface Found {
  /** Every match in order, before filters. */
  ranked: Ranked[]
  /** What to say if there are none. */
  emptyState: EmptyState
  /** The words searched for, when it was a name. */
  typed: Prepared | null
  ignoredDigits: string | null
  numberInText: boolean
  corrected: SearchResult['corrected']
  didYouMean: Company[]
}

/** The page needs each search several times, for the results and every filter count, so the last one is kept. */
let last: { companies: readonly Company[]; text: string; found: Found } | null = null
function findOnce(companies: readonly Company[], text: string): Found {
  if (last?.companies !== companies || last.text !== text) last = { companies, text, found: find(companies, text) }
  return last.found
}

function find(companies: readonly Company[], text: string): Found {
  const nothing: Found = {
    ranked: [], emptyState: 'not_found', typed: null, ignoredDigits: null, numberInText: false, corrected: null, didYouMean: [],
  }
  const exact = (list: readonly Company[], field: Match['field']) =>
    list.map((company): Ranked => ({ match: { company, field }, cost: 0, misspelled: false, ending: 0 })).sort(compareRanked)
  if (text.trim() === '') return { ...nothing, ranked: exact(companies, null) }

  const reading = readSearch(text)
  const swapped = (typed: readonly string[]) => {
    const numbers = typed.flatMap(swappedBack)
    return numbers.length > 0 ? companies.filter((c) => numbers.includes(c.number)) : []
  }
  if (reading.kind === 'incomplete') return { ...nothing, emptyState: 'number_incomplete', didYouMean: swapped([reading.plain]) }
  if (reading.kind === 'number') {
    const matches = companies.filter((c) => reading.endings.some((ending) => c.number.endsWith(ending)))
    return {
      ...nothing,
      ranked: exact(matches, 'number'),
      emptyState: 'number_not_found',
      numberInText: reading.hasOtherText,
      corrected: reading.corrections.length > 0 ? { changes: reading.corrections, numbers: reading.endings } : null,
      didYouMean: matches.length > 0 ? [] : swapped(reading.endings),
    }
  }

  const { ignoredDigits, ifNothing } = reading
  let typed = prepare(reading.text)
  let ranked = matchNames(companies, typed, null)
  const withEnding = ranked.length === 0 ? finishEnding(typed) : null
  if (withEnding) {
    typed = withEnding
    ranked = matchNames(companies, typed, null)
  }
  if (typed.main.length === 0) return { ...nothing, emptyState: ifNothing === 'keep_typing' ? ifNothing : 'add_a_word' }
  if (ranked.length === 0 && typed.main.length > 2) ranked = matchWithoutOneWord(companies, typed)
  return { ...nothing, ranked: ranked.sort(compareRanked), emptyState: ifNothing, typed, ignoredDigits }
}

export function passes(company: Company, { state, statuses }: Filters): boolean {
  return (!state || company.state === state) && (!statuses?.length || statuses.includes(company.status))
}

function suggest(companies: readonly Company[], typed: Prepared, filters: Filters): SearchResult['suggestions'] {
  if (typed.main.length < 2) return []
  return typed.main
    // Leaving out either copy of a repeated word gives the same search.
    .flatMap((word, left) => (typed.main.indexOf(word) === left ? [left] : []))
    .map((left) => {
      const rest = withoutWord(typed, left)
      const matches = matchNames(companies, rest, null).filter((r) => passes(r.match.company, filters))
      return { query: rest.main.join(' '), count: matches.length }
    })
    .filter(({ count }) => count > 0)
}

const MAX_CLOSEST = 5

/**
 * Up to five different names that miss the fewest typed letters. Two typed words must each be close to a different word
 * of the name, or the only one typed, so "Bajaj Electricals" does not list everyone else's Electricals.
 */
function closestNames(companies: readonly Company[], typed: Prepared, filters: Filters): SearchResult['closest'] {
  const missed = remember((word, target) => (target.startsWith(word) ? 0 : wrongLetters(word, target, Infinity)))
  const byName = new Map<string, { count: number; ranked: Ranked }>()
  for (const company of companies) {
    if (!passes(company, filters)) continue
    for (const { prepared, oldName } of namesOf(company)) {
      const name = oldName?.name ?? company.name
      const close = new Set<number>()
      let total = 0
      for (const word of typed.main) {
        const wrong = prepared.main.map((target) => missed(word, target))
        const fewest = Math.min(word.length, ...wrong)
        if (word.length >= 4 && fewest <= word.length * 0.4) close.add(wrong.indexOf(fewest))
        total += fewest
      }
      if (close.size < Math.min(2, typed.main.length)) continue
      const field = oldName ? 'oldName' : 'name'
      const ranked: Ranked = { match: { company, field }, cost: total, misspelled: true, ending: endingRank(typed, prepared) }
      const same = byName.get(name)
      if (!same) byName.set(name, { count: 1, ranked })
      else {
        same.count += 1
        if (compareRanked(ranked, same.ranked) < 0) same.ranked = ranked
      }
    }
  }
  return [...byName]
    .sort(([, a], [, b]) => compareRanked(a.ranked, b.ranked))
    .slice(0, MAX_CLOSEST)
    .map(([name, { count }]) => ({ name, count }))
}

// ---------- names ----------

/** The words of a name that identify it, without Private, Limited or India. */
export const mainWords = (name: string): string[] => prepare(name).main

/** "M/s" or "Messrs" in front of a name, which only means "the company". The slash tells it from initials like "MS". */
const BUSINESS_PREFIX = /^[^\p{L}\p{N}]*(?:m\s*[/\\\u2044\u2215]\s*s|messrs)(?![\p{L}\p{N}])/u

function prepare(text: string): Prepared {
  // Only accents are removed. Other marks, such as Hindi vowel signs, are part of the word.
  const plain = plainDigits(text).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(BUSINESS_PREFIX, ' ')
  const words = plain.match(WORD) ?? []
  const full = words.map((word) => WRITTEN.get(word) ?? word)
  // A misspelled ending counts only at the end, after another word: "Foods Privte Limited", but not "Primate Foods".
  for (let i = full.length - 1; i > 0; i--) {
    const meant = ENDINGS.includes(full[i]!) ? full[i] : ['private', 'limited'].find((e) => wrongLetters(full[i]!, e, 1) <= 1)
    if (meant) full[i] = meant
    else if (full[i] !== 'p') break
  }
  const fixed = full.map((word, i) => (word === 'p' && full[i + 1] === 'limited' ? 'private' : word))
  // Right after Private, a half-typed last word is Limited rather than the start of a name word.
  const last = fixed.length - 1
  if (fixed[last - 1] === 'private' && ['limited', 'ltd'].some((word) => word.startsWith(fixed[last]!))) fixed[last] = 'limited'
  return prepareWords(fixed)
}

function prepareWords(words: readonly string[]): Prepared {
  const main = words.filter((word) => !ENDINGS.includes(word))
  return {
    main,
    pairs: joinNeighbours(main),
    isLastOpen: main.length > 0 && main.at(-1) === words.at(-1),
    endings: ENDINGS.filter((word) => words.includes(word)).join(' '),
  }
}

/** Reads a half-typed last word such as "pri", "pv" or "lim" as the ending it starts, or returns null. */
function finishEnding(typed: Prepared): Prepared | null {
  const last = typed.main.at(-1)
  if (!typed.isLastOpen || last === undefined) return null
  const meant = [...WRITTEN].find(([written]) => written.startsWith(last))?.[1]
  return meant === undefined ? null : prepareWords([...typed.main.slice(0, -1), ...typed.endings.split(' ').filter(Boolean), meant])
}

const joinNeighbours = (words: readonly string[]): Pair[] =>
  words.slice(1).map((word, i) => ({ text: words[i]! + word, shorter: Math.min(words[i]!.length, word.length) }))

function withoutWord(typed: Prepared, left: number): Prepared {
  const main = typed.main.filter((_, i) => i !== left)
  return { ...typed, main, pairs: joinNeighbours(main), isLastOpen: false }
}

const preparedNames = new WeakMap<Company, { prepared: Prepared; oldName?: OldName }[]>()
function namesOf(company: Company) {
  let names = preparedNames.get(company)
  if (!names) {
    names = [
      { prepared: prepare(company.name) },
      ...company.oldNames.map((oldName) => ({ prepared: prepare(oldName.name), oldName })),
    ]
    preparedNames.set(company, names)
  }
  return names
}

/** Companies with a name that matches every main word typed. Each is listed once, by its closest name. */
function matchNames(companies: readonly Company[], typed: Prepared, ignoredWord: string | null): Ranked[] {
  const cost = remember(wordCost)
  const ranked: Ranked[] = []
  for (const company of companies) {
    let best: Ranked | null = null
    for (const { prepared, oldName } of namesOf(company)) {
      const words = matchWords(typed, prepared, cost)
      if (!words || (ignoredWord !== null && countBits(words.used) < 2) || (best && best.cost <= words.cost)) continue
      best = {
        match: {
          company,
          ...(oldName ? { field: 'oldName', oldName } : { field: 'name' }),
          ...(ignoredWord === null ? {} : { ignoredWord }),
        },
        cost: words.cost,
        misspelled: words.misspelled,
        ending: endingRank(typed, prepared),
      }
    }
    if (best) ranked.push(best)
  }
  return ranked
}

/** Leaves out one typed word, as long as the rest match two different words of the name. */
function matchWithoutOneWord(companies: readonly Company[], typed: Prepared): Ranked[] {
  const best = new Map<Company, Ranked>()
  typed.main.forEach((ignoredWord, left) => {
    for (const ranked of matchNames(companies, withoutWord(typed, left), ignoredWord)) {
      const other = best.get(ranked.match.company)
      const losesCurrentName = other?.match.field === 'name' && ranked.match.field === 'oldName'
      if (!other || ranked.cost < other.cost || (ranked.cost === other.cost && !losesCurrentName)) {
        best.set(ranked.match.company, ranked)
      }
    }
  })
  return [...best.values()]
}

/**
 * The cheapest way to match every typed word, or null. Each word of the name is used once. Neighbouring words may be joined
 * on either side, but only with fewer wrong letters than the shorter word has. Otherwise "LG Steels" would match "Steels"
 * with "LG" as two typos.
 */
function matchWords(typed: Prepared, name: Prepared, cost: typeof wordCost): WordMatch | null {
  // For the first words typed, the cheapest way to use each set of the name's words. A set used early can block a later word.
  const ways: Map<number, WordMatch>[] = [new Map([[0, { cost: 0, misspelled: false, used: 0 }]])]
  const extend = (end: number, before: Map<number, WordMatch> | undefined, added: number | null, positions: number, shorter = Infinity) => {
    if (!before || added === null || added - 1 >= shorter) return
    for (const way of before.values()) {
      if (way.used & positions) continue
      const next = { cost: way.cost + added, misspelled: way.misspelled || added >= 2, used: way.used | positions }
      const current = ways[end]!.get(next.used)
      if (!current || next.cost < current.cost) ways[end]!.set(next.used, next)
    }
  }
  for (let end = 1; end <= typed.main.length; end++) {
    ways[end] = new Map()
    const word = typed.main[end - 1]!
    const joined = typed.pairs[end - 2]
    // The last word may be half typed, so one or two letters can start a word of the name.
    const isHalfTyped = typed.isLastOpen && end === typed.main.length && end > 1 && word.length < 3
    name.main.forEach((target, i) => {
      extend(end, ways[end - 1], cost(word, target) ?? (isHalfTyped && target.startsWith(word) ? 1 : null), 1 << i)
      if (joined) extend(end, ways[end - 2], cost(joined.text, target), 1 << i, joined.shorter)
    })
    name.pairs.forEach((pair, i) => extend(end, ways[end - 1], cost(word, pair.text), 3 << i, pair.shorter))
    if (ways[end]!.size === 0 && ways[end - 1]!.size === 0) return null
  }
  let best: WordMatch | null = null
  for (const way of ways[typed.main.length]!.values()) {
    if (!best || way.cost < best.cost || (way.cost === best.cost && countBits(way.used) > countBits(best.used))) best = way
  }
  return best
}

const countBits = (bits: number) => bits.toString(2).replaceAll('0', '').length

/** Keeps the answer for each pair of words, because names share many words. */
function remember<T>(compare: (typed: string, target: string) => T): (typed: string, target: string) => T {
  const known = new Map<string, Map<string, T>>()
  return (typed, target) => {
    let targets = known.get(typed)
    if (!targets) known.set(typed, (targets = new Map()))
    let answer = targets.get(target)
    if (answer === undefined) targets.set(target, (answer = compare(typed, target)))
    return answer
  }
}

/** 0 the same, 1 the start of the word, 2 one wrong letter, 3 two wrong letters, null no match. */
function wordCost(typed: string, target: string): number | null {
  if (typed === target) return 0
  if (typed.length >= 3 && target.startsWith(typed)) return 1
  const allowed = typed.length >= 8 ? 2 : typed.length >= 4 ? 1 : 0
  if (allowed === 0 || /\p{N}/u.test(typed + target)) return null
  const wrong = wrongLetters(typed, target, allowed)
  return wrong <= allowed ? wrong + 1 : null
}

/** Letters added, missing, changed or swapped with a neighbour, and "ph" for "f" or the reverse. Stops, with a count above the limit, once that is certain. */
function wrongLetters(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1
  let twoBack: number[] = []
  let last = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1]
      row[j] = Math.min(last[j]! + 1, row[j - 1]! + 1, last[j - 1]! + (same ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j]!, twoBack[j - 2]! + 1)
      if (b[j - 1] === 'f' && a.slice(i - 2, i) === 'ph') row[j] = Math.min(row[j]!, twoBack[j - 1]! + 1)
      if (a[i - 1] === 'f' && b.slice(j - 2, j) === 'ph') row[j] = Math.min(row[j]!, last[j - 2]! + 1)
    }
    // Counts never fall by later rows, and a swap or "ph" adds one to the row before, so this cannot come back under the limit.
    if (Math.min(...row) > limit) return limit + 1
    twoBack = last
    last = row
  }
  return last[b.length]!
}

// ---------- ranking ----------

function endingRank(typed: Prepared, name: Prepared): number {
  if (typed.endings !== '' && typed.endings === name.endings) return 0
  return typed.endings.includes('india') && name.endings.includes('india') ? 1 : 2
}

function compareRanked(a: Ranked, b: Ranked): number {
  const former = (r: Ranked) => (r.match.field === 'oldName' ? 1 : 0)
  return a.cost - b.cost || a.ending - b.ending || former(a) - former(b) || compareCompanies(a.match.company, b.match.company)
}

/** Active first, then newest, then company number. */
function compareCompanies(a: Company, b: Company): number {
  const inactive = (c: Company) => (c.status === 'Active' ? 0 : 1)
  const compare = (x: string, y: string) => (x < y ? -1 : x > y ? 1 : 0)
  return inactive(a) - inactive(b) || compare(b.incorporated, a.incorporated) || compare(a.number, b.number)
}
