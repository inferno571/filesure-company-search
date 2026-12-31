/** Page logic, on made-up companies with different words, so nothing can rely on companies.csv. */
import { describe, expect, test } from 'vitest'
import type { Company } from '../src/company.ts'
import { search } from '../src/search.ts'
import {
  filterCounts, fullDate, groupPage, helpfulRemovals, needsEnglishLetters, pageLinks, pickExamples, readAddress, rupees, writeAddress, type View,
} from '../src/view.ts'

let serial = 0
function company(name: string, state: string, year: number, status = 'Active', oldName?: string): Company {
  serial += 1
  return {
    number: `U12345OD${year}PTC${String(serial).padStart(6, '0')}`, name, state, status,
    oldNames: oldName ? [{ name: oldName }] : [], incorporated: `${year}-05-09`, paidUpCapitalInr: 100000,
  }
}
const lamps = [
  company('Zebra Lamps Limited', 'Goa', 2010),
  company('Zebra Lamps Limited', 'Assam', 2008),
  company('Zebra Lamps Limited', 'Goa', 2005),
  company('Zebra Lamps Limited', 'Goa', 2001, 'Dormant'),
]
const chairs = company('Zebra Chairs Limited', 'Assam', 2006)
const renamed = company('Quince Labs Limited', 'Goa', 2003, 'Active', 'Walrus Clocks Limited')
const all = [...lamps, chairs, renamed]
const groups = (companies: Company[], query: string, page = 1) => groupPage(search(companies, query).matches, page)

describe('groups', () => {
  test('neighbours share one heading, in ranked order', () => {
    const [group, ...rest] = groups(all, 'zebra lamps')
    expect(rest).toEqual([])
    expect(group).toMatchObject({ name: 'Zebra Lamps Limited', count: 4 })
    expect(group!.rows.map((row) => row.match.company)).toEqual(lamps)
  })
  test('the name is repeated when another result comes between', () => {
    expect(groups(all, 'zebra').map((g) => [g.name, g.count, g.rows.length])).toEqual([
      ['Zebra Lamps Limited', 4, 2], ['Zebra Chairs Limited', 1, 1], ['Zebra Lamps Limited', 4, 2],
    ])
  })
  test('every result has exactly one row, on every page', () => {
    const many = Array.from({ length: 45 }, (_, i) => company('Zebra Lamps Limited', 'Goa', 1950 + i))
    const pages = [1, 2, 3].map((page) => groups(many, 'zebra', page).flatMap((g) => g.rows.map((r) => r.match.company)))
    expect(pages.map((page) => page.length)).toEqual([20, 20, 5])
    expect(pages.flat()).toEqual(search(many, 'zebra').matches.map((m) => m.company))
  })
})

describe('look-alike note', () => {
  test('points to the year for the same name, state and status', () => {
    const rows = groups(all, 'zebra lamps')[0]!.rows
    expect(rows.map((row) => row.note)).toEqual(['2 are Active in Goa. Check the year.', null, null, null])
    expect(rows.map((row) => row.check)).toEqual(['year', null, 'year', null])
  })
  test('points to the number when the years match too', () => {
    const twins = [company('Zebra Lamps Limited', 'Goa', 2010), company('Zebra Lamps Limited', 'Goa', 2010), company('Zebra Lamps Limited', 'Goa', 2009)]
    const rows = groups(twins, 'zebra lamps')[0]!.rows
    expect(rows[0]!.note).toBe('3 are Active in Goa. Check the company number.')
    expect(rows.map((row) => row.check)).toEqual(['number', 'number', 'number'])
  })
})

describe('filters', () => {
  test('counts show what each choice would give with the other filter on', () => {
    const { states, statuses } = filterCounts(all, 'zebra', { state: 'Goa', statuses: ['Active'] })
    expect(Object.fromEntries(states)).toEqual({ Goa: 2, Assam: 2 })
    expect(Object.fromEntries(statuses)).toEqual({ Active: 2, Dormant: 1 })
  })
  test('only offers to remove a filter that helps', () => {
    const view: View = { query: 'zebra', state: 'Assam', statuses: ['Dormant'], page: 1 }
    expect(helpfulRemovals(all, view).map(({ label, count }) => [label, count])).toEqual([['Assam', 1], ['Dormant', 2]])
    expect(helpfulRemovals(all, { ...view, query: 'quince' }).map(({ label }) => label)).toEqual([])
  })
})

describe('web address', () => {
  const options = { states: ['Assam', 'Goa'], statuses: ['Active', 'Dormant'] }
  test.each<View>([
    { query: '', state: null, statuses: [], page: 1 },
    { query: 'a & b = "c" #5?', state: 'Goa', statuses: ['Active', 'Dormant'], page: 3 },
  ])('keeps everything: %j', (view) => expect(readAddress(writeAddress(view), options)).toEqual(view))
  test('drops what it does not know', () => {
    expect(readAddress('?q=x&state=Mars&status=Lost&page=1.5&other=1', options)).toEqual({ query: 'x', state: null, statuses: [], page: 1 })
  })
})

describe('closest names', () => {
  test('puts the name missing the fewest letters first, and counts its companies', () => {
    const { closest, matches } = search(all, 'zebro lamps shop trust')
    expect(matches).toEqual([])
    expect(closest[0]).toEqual({ name: 'Zebra Lamps Limited', count: 4 })
  })
  test('includes old names, and keeps to the filters', () => {
    expect(search(all, 'walooruss').closest).toEqual([{ name: 'Walrus Clocks Limited', count: 1 }])
    expect(search(all, 'walooruss', { state: 'Assam' }).closest).toEqual([])
  })
  test('offers nothing when nothing is close', () => expect(search(all, 'pqrstuv').closest).toEqual([]))
})

test('asks for English letters only when the search has none and the data has nothing else', () => {
  for (const query of ['ज़ेबरा लैंप', 'ஜீப்ரா', 'Зебра']) expect(needsEnglishLetters(all, query)).toBe(true)
  for (const query of ['zebra', 'zebra लैंप', 'Zébra', '१२३४५६', '?!', '']) expect(needsEnglishLetters(all, query)).toBe(false)
  expect(needsEnglishLetters([...all, company('ज़ेबरा लिमिटेड', 'Goa', 2011)], 'लैंप')).toBe(false)
})

test('examples are picked from the data and do what they say', () => {
  const { oldName, typo, number } = pickExamples(all)
  expect(search(all, oldName!).matches[0]).toMatchObject({ company: renamed, field: 'oldName' })
  expect(search(all, typo!)).toMatchObject({ misspelled: true, confident: false })
  expect(search(all, number!).matches).toMatchObject([{ field: 'number' }])
  expect(pickExamples([])).toEqual({ oldName: null, typo: null, number: null })
})

test('facts are written the Indian way', () => {
  expect([42900000, 600000, 99999, 0].map(rupees)).toEqual(['₹4,29,00,000 (₹4.29 crore)', '₹6,00,000 (₹6 lakh)', '₹99,999', '₹0'])
  expect(fullDate('1997-10-23')).toBe('23 October 1997')
})

test('page links', () => {
  expect([pageLinks(1, 1), pageLinks(1, 30), pageLinks(5, 30), pageLinks(3, 5)]).toEqual([
    [1], [1, 2, null, 30], [1, null, 4, 5, 6, null, 30], [1, 2, 3, 4, 5],
  ])
})
