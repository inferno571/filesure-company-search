export interface OldName {
  name: string
  /** YYYY-MM-DD, when the source records it. */
  changedOn?: string
}

export interface Company {
  number: string
  name: string
  oldNames: OldName[]
  state: string
  /** YYYY-MM-DD */
  incorporated: string
  status: string
  paidUpCapitalInr: number
}

/** The official 21-character layout: listing, industry, state, year, type, registration number. */
export const COMPANY_NUMBER = /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/

/** Filter choices, taken from the data and sorted A to Z. */
export function filterOptions(companies: readonly Company[]): { states: string[]; statuses: string[] } {
  const sorted = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b))
  return { states: sorted(companies.map((c) => c.state)), statuses: sorted(companies.map((c) => c.status)) }
}
