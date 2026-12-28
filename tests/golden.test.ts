import { describe, expect, test } from 'vitest'
import { search, type Match } from '../src/search.ts'
import { companies, golden } from './cases.ts'

const rows = (matches: Match[]) =>
  matches.map((m) => ({ number: m.company.number, match: m.field === 'oldName' ? 'former' : 'current' }))

describe('golden queries: the whole list, in order', () => {
  test.each(golden)('$id $type: $query', (entry) => {
    const result = search(companies, entry.query, { state: entry.state, statuses: entry.status })
    expect(rows(result.matches)).toEqual(entry.expected)
    expect(result.emptyState).toBe(entry.empty_state ?? null)
    expect([...new Set(result.matches.map((m) => m.ignoredWord))]).toEqual(entry.expected.length > 0 ? [entry.ignored_word] : [])
    if (entry.confident !== undefined) expect(result.confident).toBe(entry.confident)
    if (entry.without_filters) {
      expect(rows(search(companies, entry.query).matches)).toEqual(entry.without_filters)
      expect(result.countWithoutFilters).toBe(entry.without_filters.length)
    }
  })
})
