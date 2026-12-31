/** Rules the golden queries cannot reach, on made-up companies with different words, so nothing can rely on companies.csv. */
import { describe, expect, test } from 'vitest'
import { filterOptions, type Company } from '../src/company.ts'
import { MAX_QUERY_LENGTH, search } from '../src/search.ts'
import { companies } from './cases.ts'

let serial = 0
function company(name: string, details: Partial<Company> = {}): Company {
  serial += 1
  return {
    number: `U12345OD1999PTC${String(serial).padStart(6, '0')}`,
    name, oldNames: [], state: 'Odisha', incorporated: '1999-01-01', status: 'Active', paidUpCapitalInr: 100000, ...details,
  }
}
const paper = company('Northwind Paper Mills Private Limited', {
  oldNames: [{ name: 'Acme Stationers Pvt Ltd', changedOn: '2001-04-01' }, { name: 'Northwind Boards Limited' }],
})
const tea = company('Seaside Tea Limited', { state: 'Assam', status: 'Dormant' })
const teaTwin = company('Seaside Tea Limited', { state: 'Assam', status: 'Dormant' })
const toys = company('Woodpecker Toys Private Limited', { state: 'Goa' })
const tools = company('Woodpecker Tools Private Limited', { state: 'Goa', oldNames: [{ name: 'Lanterns Private Limited' }] })
const lantern = company('Lanternz Private Limited')
const digits = company('3M9 Adhesives Private Limited')
const all = [teaTwin, paper, tea, tools, toys, lantern, digits]
const found = (query: string, filters = {}) => search(all, query, filters).matches.map((m) => m.company)

describe('matched field', () => {
  test('says which of several old names matched, with its change date', () => {
    const [match] = search(all, 'acme stationers').matches
    expect(match).toEqual({ company: paper, field: 'oldName', oldName: { name: 'Acme Stationers Pvt Ltd', changedOn: '2001-04-01' } })
  })
  test('lists a company once, as current, when its current and old names both match', () => {
    expect(search(all, 'northwind').matches).toEqual([{ company: paper, field: 'name' }])
  })
  test('marks number matches', () => {
    expect(search(all, toys.number.toLowerCase()).matches).toEqual([{ company: toys, field: 'number' }])
  })
})

test('one wrong digit anywhere in a number finds nothing, never a near number', () => {
  const swap = (text: string, i: number) => text.slice(0, i) + ((Number(text[i]) + 5) % 10) + text.slice(i + 1)
  const digitsOf = (text: string) => [...text].flatMap((c, i) => (/\d/.test(c) ? [i] : []))
  for (const typed of [toys.number, toys.number.slice(-6)]) {
    for (const i of digitsOf(typed)) {
      expect(search(all, swap(typed, i))).toMatchObject({ matches: [], emptyState: 'number_not_found' })
    }
  }
})

describe('ranking', () => {
  test('uses the company number when everything else is equal', () => {
    expect(found('seaside tea')).toEqual([tea, teaTwin])
  })
  test('puts an exact old name before a misspelled current name', () => {
    expect(found('lanterns')).toEqual([tools, lantern])
  })
})

describe('one extra word', () => {
  test('is left out and named when two other words match', () => {
    const result = search(all, 'Seaside Tea Guwahati')
    expect(result.matches.map((m) => m.ignoredWord)).toEqual(['guwahati', 'guwahati'])
    expect(result.confident).toBe(false)
  })
  test('is not left out when the rest match only one word of the name', () => {
    expect(search(all, 'zenith wood pecker').emptyState).toBe('not_found')
    expect(search(all, 'zenith toys').emptyState).toBe('not_found')
  })
  test('is not left out when some company matches every word', () => {
    expect(found('northwind paper mills')).toEqual([paper])
  })
  test('two extra words find nothing', () => {
    expect(found('seaside tea guwahati branch')).toEqual([])
  })
})

describe('confidence', () => {
  test.each([
    ['woodpecker toys', true, false],
    ['wood pecker toys', true, false],
    ['woodpeck toys', false, true],
    ['woodpeker toys', false, true],
  ])('%s', (query, confident, closeSpelling) => {
    expect(search(all, query)).toMatchObject({ matches: [{ company: toys }], confident, closeSpelling })
  })
  test('words with a digit allow no wrong letters', () => {
    expect(found('3m9 adhesives')).toEqual([digits])
    expect(found('3m8 adhesives')).toEqual([])
  })
})

describe('problems found in review', () => {
  const inFilter = (name: string, state: string, oldName?: string) =>
    company(name, { state, oldNames: oldName ? [{ name: oldName }] : [] })

  test.each(['LG Toys', 'A Toys', 'JK Adhesives', 'Seaside Tea Co Zed'])('a short unmatched word is not hidden as typos: %s', (query) => {
    expect(search(all, query)).toMatchObject({ matches: [], emptyState: 'not_found' })
  })
  test('a short extra word is named, not hidden as typos', () => {
    expect(search(all, 'Seaside Tea Co').matches.map((m) => m.ignoredWord)).toEqual(['co', 'co'])
  })
  test.each(['wood pecker toys', 'wood pecekr toys', 'wod pecker toys'])('split words still match, with a typo too: %s', (query) => {
    expect(found(query)).toEqual([toys])
  })

  test('confidence is judged on the results left after filtering', () => {
    const list = [inFilter('Lark Foods Limited', 'Goa'), inFilter('Larkfield Foods Limited', 'Assam')]
    expect(search(list, 'lark foods')).toMatchObject({ confident: true, closeSpelling: false })
    expect(search(list, 'lark foods', { state: 'Assam' })).toMatchObject({ confident: false, closeSpelling: true })
  })

  test.each(['zebra lamps chairs', 'zebra chairs lamps'])('a current name beats an equal old name in any word order: %s', (query) => {
    const both = inFilter('Zebra Lamps Limited', 'Goa', 'Zebra Chairs Limited')
    expect(search([both], query).matches).toMatchObject([{ field: 'name', ignoredWord: 'chairs' }])
  })

  test('a word close to Private or Limited is a name word unless it ends the text', () => {
    const labs = inFilter('Primate Labs Private Limited', 'Goa')
    const list = [labs, inFilter('Quince Labs Private Limited', 'Goa')]
    expect(search(list, 'primate').matches).toMatchObject([{ company: labs }])
    expect(search(list, 'primate labs').matches).toMatchObject([{ company: labs }])
    expect(search(all, 'primate toys').emptyState).toBe('not_found')
    for (const ending of ['privte limited', 'private limted', 'p limted', 'privte ltd india']) {
      expect(search(list, `quince labs ${ending}`)).toMatchObject({ confident: true, matches: [{ company: list[1] }] })
    }
  })
})

describe('a number with other text around it', () => {
  const number = toys.number
  const spaced = number.replace(/^(.{6})(.{2})(.{4})(.{3})/, '$1 $2 $3 $4 ')
  test.each([
    `CIN: ${number}`, `cin ${number.toLowerCase()}`, `CIN${number}`, `CIN - ${spaced}`, `(${number})`,
  ])('a label is not other text: %s', (query) => {
    expect(search(all, query)).toMatchObject({ matches: [{ company: toys, field: 'number' }], confident: true, numberInText: false })
  })
  test.each([
    `Woodpecker Toys Pvt Ltd (${number})`, `Woodpecker Toys, CIN: ${spaced}, Panaji 403001`, `${number} dated 2024`,
    `CIN: ${number.replace('U12345', 'UI2345').replace('1999', 'I999')} Goa`,
  ])('is found, and the rest is not searched: %s', (query) => {
    expect(search(all, query)).toMatchObject({ matches: [{ company: toys, field: 'number' }], numberInText: true, ignoredDigits: null })
  })
  test('every full number in the text is found', () => {
    expect(found(`${toys.number}, ${tea.number}`)).toHaveLength(2)
  })
  test('one wrong digit still finds nothing, whatever is around it', () => {
    const wrong = number.replace('1999', '1998')
    expect(search(all, `Woodpecker Toys CIN: ${wrong}`)).toMatchObject({ matches: [], emptyState: 'number_not_found' })
  })
  test.each([`${number}5`, `5${number}`, `${spaced}5`, number.slice(0, 12), `CIN: ${number.slice(0, -1)}`, '12345', '1234567'])(
    'a number of the wrong length is never cut or guessed: %s', (query) => {
      expect(search(all, query)).toMatchObject({ matches: [], emptyState: 'number_incomplete' })
    },
  )
})

describe('digits beside a name', () => {
  test.each([
    ['Woodpecker Toys 403001', '403001'], ['Woodpecker Toys - 403 001', '403 001'], ['403001 Woodpecker Toys', '403001'],
    ['Woodpecker Toys Ph: +91 98765 43210', '91 98765 43210'], ['Woodpecker Toys U12345OD19', 'U12345OD19'],
  ])('are ignored and named: %s', (query, ignoredDigits) => {
    expect(search(all, query)).toMatchObject({ matches: [{ company: toys }], ignoredDigits, confident: false })
  })
  test('do not stop an absent name from being reported as a name', () => {
    expect(search(all, 'Zenith Boats 403001')).toMatchObject({ matches: [], emptyState: 'not_found', ignoredDigits: '403001' })
  })
  test('stay part of the name when there are few of them', () => {
    expect(search(all, '3m9 adhesives')).toMatchObject({ matches: [{ company: digits }], confident: true, ignoredDigits: null })
    expect(search(all, '3m9 adhesives 403001')).toMatchObject({ matches: [{ company: digits }], ignoredDigits: '403001' })
  })
})

describe('business prefixes', () => {
  test.each(['M/s Woodpecker Toys', 'm/s. woodpecker toys', 'M / S Woodpecker Toys', '"M/s" Woodpecker Toys', 'Messrs Woodpecker Toys', 'MESSRS. Woodpecker Toys Pvt Ltd'])(
    'are not part of the name: %s', (query) => {
      expect(search(all, query)).toMatchObject({ matches: [{ company: toys }], confident: true })
    },
  )
  test('are dropped from names in the data too', () => {
    const shop = company('M/s Quill Traders Limited')
    expect(search([shop], 'quill traders')).toMatchObject({ matches: [{ company: shop }], confident: true })
  })
  test('initials, and the same letters elsewhere, stay words of the name', () => {
    const list = [company('MS Boats Limited'), company('Boats Limited')]
    expect(search(list, 'ms boats').matches).toMatchObject([{ company: list[0] }])
    expect(search(list, 'messrsmith boats').matches).toEqual([])
    const smith = company('Messrsmith Boats Limited')
    expect(search([smith, company('Mith Boats Limited')], 'messrsmith boats').matches).toMatchObject([{ company: smith }])
    expect(search(all, 'M/s LG Toys')).toMatchObject({ matches: [], emptyState: 'not_found' })
  })
})

describe('half-typed words', () => {
  test.each(['w', 'wo', 'zz', 'M/s', '1', '12', 'U1'])('one or two characters ask for more: %s', (query) => {
    expect(search(all, query)).toMatchObject({ matches: [], emptyState: 'keep_typing' })
  })
  test('a real two-letter name is still found', () => {
    const short = company('ZQ Limited')
    expect(search([short], 'zq')).toMatchObject({ matches: [{ company: short }], confident: true })
  })
  test.each(['123', '1234', 'U123'])('a few digits are part of a number, not a missing name: %s', (query) => {
    expect(search(all, query)).toMatchObject({ matches: [], emptyState: 'number_incomplete' })
  })
  test.each(['p', 'pr', 'pri', 'privat', 'pv', 'private l', 'private lim', 'pvt lt', 'i', 'indi', 'india priv'])(
    'the last word can start Private, Limited or India: woodpecker toys %s', (ending) => {
      expect(search(all, `woodpecker toys ${ending}`)).toMatchObject({ matches: [{ company: toys }], ignoredDigits: null })
      expect(search(all, `woodpecker toys ${ending}`).matches[0]!.ignoredWord).toBeUndefined()
    },
  )
  test('a word of the name comes before an ending', () => {
    const list = [company('Zebra Prints Limited'), company('Zebra Private Limited')]
    expect(search(list, 'zebra pri').matches).toMatchObject([{ company: list[0] }])
  })
  test.each(['l', 'li', 'lt', 'limi'])('right after Private, the last word is Limited, not a name word: %s', (last) => {
    const list = [company('Zebra Lime Private Limited'), company('Zebra Toys Private Limited')]
    expect(search(list, `zebra private ${last}`)).toMatchObject({ confident: true, matches: [{}, {}] })
    expect(search(list, `zebra pvt ${last}`).matches).toHaveLength(2)
  })
  test('one or two letters can start the last word only', () => {
    expect(found('woodpecker to')).toEqual(expect.arrayContaining([toys, tools]))
    expect(found('to woodpecker')).toEqual([])
    expect(search(all, 'woodpecker to toys').matches).toMatchObject([{ company: toys, ignoredWord: 'to' }])
    expect(found('woodpecker w')).toEqual([])
    expect(found('woodpecker zz')).toEqual([])
  })
  test('typing any name in the data, letter by letter, never says it is missing', () => {
    const names = [...new Set(companies.flatMap((c) => [c.name, ...c.oldNames.map((o) => o.name)]))]
    const missing: string[] = []
    // Every seventh name keeps this quick and still covers every kind of ending.
    for (const name of names.filter((_, i) => i % 7 === 0)) {
      for (let end = 1; end <= name.length; end++) {
        const { emptyState } = search(companies, name.slice(0, end))
        if (emptyState !== null && emptyState !== 'keep_typing') missing.push(name.slice(0, end))
      }
    }
    expect(missing).toEqual([])
  }, 30_000)
})

describe('other scripts', () => {
  const hindi = company('टाटा स्टील लिमिटेड')
  test('a Hindi word is a whole word, with its vowel signs', () => {
    expect(search(all, 'टाटा')).toMatchObject({ matches: [], emptyState: 'not_found' })
    expect(search([hindi], 'टाटा स्टील')).toMatchObject({ matches: [{ company: hindi }], confident: true })
    expect(search([hindi], 'टीटी सटल').matches).toEqual([])
  })
  test('accents on English letters still do not matter', () => {
    expect(search(all, 'Séaside Teå')).toMatchObject({ confident: true, matches: [{}, {}] })
  })
  test.each(['०१२३४५६७८९', '٠١٢٣٤٥٦٧٨٩', '০১২৩৪৫৬৭৮৯', '௦௧௨௩௪௫௬௭௮௯'])('digits of any script are digits: %s', (ten) => {
    const inScript = (text: string) => text.replace(/\d/g, (digit) => [...ten][Number(digit)]!)
    expect(found(inScript(toys.number))).toEqual([toys])
    expect(found(inScript(toys.number.slice(-6)))).toEqual([toys])
    expect(search(all, `woodpecker toys ${inScript('403001')}`)).toMatchObject({ matches: [{ company: toys }], ignoredDigits: '403001' })
  })
})

describe('nothing found', () => {
  test('offers the search minus one word, counted under the same filters', () => {
    expect(search(all, 'woodpecker boats').suggestions).toEqual([{ query: 'woodpecker', count: 2 }])
    expect(search(all, 'woodpecker boats', { state: 'Assam' }).suggestions).toEqual([])
  })
  test('blames the filters only when clearing them helps', () => {
    expect(search(all, 'seaside', { state: 'Goa' })).toMatchObject({ emptyState: 'filters_hide_matches', countWithoutFilters: 2 })
    expect(search(all, 'zenith', { state: 'Goa' })).toMatchObject({ emptyState: 'not_found', countWithoutFilters: 0 })
  })
})

describe('words used once', () => {
  test('a repeated word needs a second word in the name', () => {
    expect(found('woodpecker woodpecker')).toEqual([])
    expect(found('toys toy')).toEqual([])
    expect(search(all, 'woodpecker woodpecker').suggestions).toEqual([{ query: 'woodpecker', count: 2 }])
    expect(search(all, 'woodpecker toys toys').matches).toMatchObject([{ company: toys, ignoredWord: 'toys' }])
    const twice = company('Tango Tango Limited')
    expect(search([twice], 'tango tango')).toMatchObject({ confident: true, matches: [{ company: twice }] })
  })
  test.each(['lan lantern', 'lantern lan', 'lantern lanz', 'lanz lantern'])('an early word does not take the only place of a later one: %s', (query) => {
    const both = company('Lantern Lanz Limited')
    expect(search([both], query).matches).toMatchObject([{ company: both }])
  })
})

describe('sound-alike spellings', () => {
  const list = ['Alphard Foods', 'Wavecrest Infra', 'Kestrel Cocoa'].map((name) => company(`${name} Limited`))
  test.each([
    ['alfard foods', 0], ['alphard phoods', 0], ['alfard phoods', 0], ['wavecrest inphra', 1], ['vavecrest infra', 1], ['wawecrest infra', 1],
    ['cestrel cocoa', 2], ['kestrel kocoa', 2], ['cestrel cokoa', 2],
  ] as const)('ph and f, w and v, k and c are one wrong letter: %s', (query, i) => {
    expect(search(list, query)).toMatchObject({ matches: [{ company: list[i] }], misspelled: true, confident: false })
  })
  test('two wrong letters are still too many for a short word', () => {
    expect(search(list, 'alphard phoode').matches).toEqual([])
  })
})

describe('company number help', () => {
  test('says which characters were read as others', () => {
    const typed = toys.number.replace('1999', 'I999').replace('PTC0', 'PTCO').replace('OD', '0D')
    expect(search(all, typed)).toMatchObject({
      matches: [{ company: toys }], corrected: { changes: ['0 as O', 'I as 1', 'O as 0'], numbers: [toys.number] },
    })
    expect(search(all, toys.number.toLowerCase()).corrected).toBeNull()
    expect(search(all, toys.number.slice(-6).replace('0', 'O')).corrected).toEqual({ changes: ['O as 0'], numbers: [toys.number.slice(-6)] })
  })
  test('asks "did you mean" for any two swapped neighbours, and never calls it a match', () => {
    const only = company('Quartz Clocks Limited', { number: 'U12345OD1998PTC246813' })
    for (let i = 0; i < 20; i++) {
      const swapped = only.number.slice(0, i) + only.number[i + 1] + only.number[i] + only.number.slice(i + 2)
      if (swapped === only.number) continue
      expect(search([only], swapped), swapped).toMatchObject({ matches: [], confident: false, didYouMean: [only] })
    }
  })
  test('offers nothing for a wrong digit, two swaps, or the last six digits alone', () => {
    const only = company('Quartz Clocks Limited', { number: 'U12345OD1998PTC246813' })
    for (const typed of ['U12345OD1998PTC246814', 'U21345OD1998PTC246831', '246831', 'U12345OD1998PTC24683']) {
      expect(search([only], typed), typed).toMatchObject({ matches: [], didYouMean: [] })
    }
  })
})

test('closest names need more than one shared word', () => {
  expect(search(all, 'zenith toys')).toMatchObject({ emptyState: 'not_found', closest: [], suggestions: [{ query: 'toys', count: 1 }] })
  expect(search(all, 'wodpeckr tooyz zenith').closest.map((c) => c.name)).toContain('Woodpecker Toys Private Limited')
})

describe('odd input', () => {
  test.each(['<script>alert(1)</script>', '.*+?^${}()|[]\\', '%00', 'a'.repeat(100_000), 'x '.repeat(5_000), '🙂', 'ß ﬁ'])('%#', (query) => {
    expect(search(all, query).matches).toEqual([])
  })
  test('uses only the first part of a very long search and says so', () => {
    const query = `woodpecker toys${' '.repeat(MAX_QUERY_LENGTH)}zenith`
    expect(search(all, query)).toMatchObject({ matches: [{ company: toys }], wasCut: true })
  })
  test('never cuts a word in half, unless it is the only one', () => {
    // The limit falls at each letter of "guwahatibranch" in turn.
    for (let extra = 1; extra < 14; extra++) {
      expect(search(all, `woodpecker toys${' '.repeat(MAX_QUERY_LENGTH - 15 - extra)}guwahatibranch`)).toMatchObject({ confident: true, wasCut: true, matches: [{ company: toys }] })
    }
    expect(search(all, 'woodpecker'.repeat(30))).toMatchObject({ emptyState: 'not_found', wasCut: true })
  })
  test('leaves the list it was given alone', () => {
    const before = [...all]
    search(all, '')
    expect(all).toEqual(before)
  })
})

test('filter options come from the data, A to Z', () => {
  expect(filterOptions(all)).toEqual({ states: ['Assam', 'Goa', 'Odisha'], statuses: ['Active', 'Dormant'] })
})
