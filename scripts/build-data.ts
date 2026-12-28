/** Checks companies.csv and writes the JSON the page loads. Stops, listing every problem, if a row is bad. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { parse } from 'csv-parse/sync'
import { COMPANY_NUMBER, type Company } from '../src/company.ts'

const COLUMNS = ['company_number', 'name', 'old_name', 'state', 'incorporated', 'status', 'paid_up_capital_inr'] as const
type Row = Record<(typeof COLUMNS)[number], string>

export function parseCompanies(csv: string): Company[] {
  const lines = parse(csv, { bom: true, info: true, relax_column_count: true }) as unknown as {
    info: { lines: number }
    record: string[]
  }[]
  const header = lines.shift()?.record.join(',')
  if (header !== COLUMNS.join(',')) throw new Error(`Expected columns ${COLUMNS.join(',')} but found ${header ?? 'nothing'}`)
  if (lines.length === 0) throw new Error('The file has no companies')

  const problems: string[] = []
  const lineOf = new Map<string, number>()
  const companies = lines.map(({ record, info }) => {
    const problem = (text: string) => problems.push(`line ${info.lines}: ${text}`)
    if (record.length !== COLUMNS.length) problem(`${record.length} fields, expected ${COLUMNS.length}`)
    const row = Object.fromEntries(COLUMNS.map((column, i) => [column, record[i] ?? ''])) as Row

    for (const column of COLUMNS) {
      if (column !== 'old_name' && row[column].trim() === '') problem(`${column} is blank`)
      else if (row[column] !== row[column].trim()) problem(`${column} has stray spaces`)
    }
    if (!COMPANY_NUMBER.test(row.company_number)) problem(`company number "${row.company_number}" has the wrong layout`)
    const firstLine = lineOf.get(row.company_number)
    if (firstLine !== undefined) problem(`company number ${row.company_number} is already on line ${firstLine}`)
    else lineOf.set(row.company_number, info.lines)
    if (!isDate(row.incorporated)) problem(`"${row.incorporated}" is not a YYYY-MM-DD date`)
    if (!/^\d+$/.test(row.paid_up_capital_inr)) problem(`capital "${row.paid_up_capital_inr}" is not a whole number`)

    return {
      number: row.company_number,
      name: row.name,
      oldNames: row.old_name === '' ? [] : [{ name: row.old_name }],
      state: row.state,
      incorporated: row.incorporated,
      status: row.status,
      paidUpCapitalInr: Number(row.paid_up_capital_inr),
    }
  })
  if (problems.length > 0) throw new Error(`${problems.length} problem(s) in the CSV:\n${problems.join('\n')}`)
  return companies
}

function isDate(text: string): boolean {
  const date = new Date(`${text}T00:00:00Z`)
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text)
}

if (import.meta.main) {
  try {
    const companies = parseCompanies(readFileSync('companies.csv', 'utf8'))
    mkdirSync('public', { recursive: true })
    writeFileSync('public/companies.json', JSON.stringify(companies))
    console.log(`Wrote ${companies.length} companies to public/companies.json`)
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  }
}
