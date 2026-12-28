import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { parseCompanies } from '../scripts/build-data.ts'

const csv = readFileSync('companies.csv', 'utf8')
const header = csv.slice(0, csv.indexOf('\n') + 1)
const good = 'U12345OD1999PTC000001,Acme Private Limited,,Odisha,1999-01-31,Active,100000\n'

test('reads every row of companies.csv', () => {
  const companies = parseCompanies(csv)
  expect(companies).toHaveLength(csv.trim().split('\n').length - 1)
  expect(companies[3]).toEqual({
    number: 'U91543WB1991PTC100411', name: 'Quillon Agro India Private Limited', oldNames: [{ name: 'Everline Foods Pvt Ltd' }],
    state: 'West Bengal', incorporated: '1991-10-04', status: 'Active', paidUpCapitalInr: 47400000,
  })
  expect(companies[0]!.oldNames).toEqual([])
})

test('reads quoted names with commas', () => {
  expect(parseCompanies(header + good.replace('Acme Private Limited', '"Acme, Sons Private Limited"'))[0]!.name).toBe('Acme, Sons Private Limited')
})

describe('stops on a bad row and says where', () => {
  test.each([
    ['repeated number', good + good, 'line 3: company number U12345OD1999PTC000001 is already on line 2'],
    ['wrong number layout', good.replace('U12345', 'U1234'), 'line 2: company number "U1234OD1999PTC000001" has the wrong layout'],
    ['blank state', good.replace('Odisha', ''), 'line 2: state is blank'],
    ['stray space', good.replace('Active', 'Active '), 'line 2: status has stray spaces'],
    ['impossible date', good.replace('1999-01-31', '1999-02-30'), 'line 2: "1999-02-30" is not a YYYY-MM-DD date'],
    ['capital with commas', good.replace('100000\n', '"1,00,000"\n'), 'line 2: capital "1,00,000" is not a whole number'],
    ['missing field', good.replace(',100000', ''), 'line 2: 6 fields, expected 7'],
    ['extra field', good.replace(',100000', ',100000,x'), 'line 2: 8 fields, expected 7'],
  ])('%s', (_, rows, message) => {
    expect(() => parseCompanies(header + rows)).toThrow(message)
  })
  test('wrong columns', () => expect(() => parseCompanies('cin,name\nx,y\n')).toThrow('Expected columns'))
  test('no companies', () => expect(() => parseCompanies(header)).toThrow('no companies'))
})
