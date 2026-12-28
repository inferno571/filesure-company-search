import { expect, test, vi } from 'vitest'
import { search } from '../src/search.ts'
import { absentCases, companies, exactCases, exactFirst, golden, typoCases, typoInTop3, type Engine } from './cases.ts'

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

test('companies that are not in the file never get a confident match', () => {
  const confident = absentCases.filter((query) => engine(query).confident)
  report('Absent companies with a confident match', confident.length, absentCases.length)
  expect(confident).toEqual([])
})
