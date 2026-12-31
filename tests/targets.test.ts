import { expect, test, vi } from 'vitest'
import { search } from '../src/search.ts'
import { absentCases, companies, exactCases, exactFirst, golden, typoCases, typoInTop3, typoRowInTop3, type Engine } from './cases.ts'

// Thousands of searches each, so allow for a slow computer.
vi.setConfig({ testTimeout: 60_000 })

const engine: Engine = (query) => {
  const result = search(companies, query)
  return {
    hits: result.matches.map((m) => ({ company: m.company, name: m.oldName?.name ?? m.company.name })),
    confident: result.confident,
  }
}
const report = (label: string, good: number, total: number) =>
  console.log(`${label}: ${good} of ${total} (${((100 * good) / total).toFixed(1)}%)`)

test('exact names come first', () => {
  const missed = exactCases.filter((c) => !exactFirst(c, engine))
  report('Exact names first', exactCases.length - missed.length, exactCases.length)
  expect(missed).toEqual([])
})

test('golden queries have their best company in the top 3', () => {
  const withResults = golden.filter((q) => q.expected.length > 0)
  const missed = withResults.filter((q) => {
    const top = search(companies, q.query, { state: q.state, statuses: q.status }).matches.slice(0, 3)
    return !top.some((m) => m.company.number === q.expected[0]!.number)
  })
  report('Golden queries in the top 3', withResults.length - missed.length, withResults.length)
  expect(missed).toEqual([])
})

test('at least 95% of single typos find the name in the top 3', () => {
  const found = typoCases.filter((c) => typoInTop3(c, engine)).length
  report('Single typos in the top 3', found, typoCases.length)
  expect(found / typoCases.length).toBeGreaterThanOrEqual(0.95)
})

test('single typos find that exact company in the top 3, unless more than three share its name', () => {
  const rowFound = (c: (typeof typoCases)[number]) => typoRowInTop3(c, engine)
  const full = typoCases.filter((c) => c.full)
  report('Single typos with the exact company in the top 3', typoCases.filter(rowFound).length, typoCases.length)
  report('The same, for names typed in full', full.filter(rowFound).length, full.length)
  expect(full.filter(rowFound).length / full.length).toBeGreaterThanOrEqual(0.95)
  // Whatever is missed must be a name that found its row's twins instead. Those cannot all fit in three places.
  const mainPart = (name: string) => name.toLowerCase().replace(/[()]/g, '').replace(/\b(private|pvt|limited|ltd|india)\b/g, '').trim().replace(/\s+/g, ' ')
  const sharing = (name: string) => companies.filter((c) => [c.name, ...c.oldNames.map((o) => o.name)].some((n) => mainPart(n) === mainPart(name))).length
  expect(typoCases.filter((c) => typoInTop3(c, engine) && !rowFound(c) && sharing(c.name) <= 3)).toEqual([])
})

test('results for a company that is not in the file are labelled, and share two words with the search', () => {
  // Written separately from src/search.ts: two words are alike if they start the same way or differ in one place.
  const words = (text: string) => text.toLowerCase().match(/[a-z]+/g) ?? []
  const shared = (query: string, name: string) => {
    const alike = (a: string, b: string) =>
      a.slice(0, 3) === b.slice(0, 3) || (a.length === b.length && [...a].filter((letter, i) => letter !== b[i]).length === 1)
    const main = words(name).filter((w) => !/^(private|pvt|limited|ltd|india)$/.test(w))
    return main.filter((target) => words(query).some((w) => alike(w, target))).length
  }
  const noisy: string[] = []
  let withResults = 0
  for (const query of absentCases) {
    const result = search(companies, query)
    if (result.matches.length > 0) withResults += 1
    for (const { company, oldName, ignoredWord } of result.matches) {
      const name = oldName?.name ?? company.name
      if (!(result.closeSpelling || ignoredWord !== undefined) || shared(query, name) < 2) noisy.push(`${query} -> ${name}`)
    }
  }
  report('Absent companies with labelled close results', withResults, absentCases.length)
  expect(noisy).toEqual([])
})

test('companies that are not in the file never get a confident match', () => {
  const confident = absentCases.filter((query) => engine(query).confident)
  report('Absent companies with a confident match', confident.length, absentCases.length)
  expect(confident).toEqual([])
})
