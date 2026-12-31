/** Connects the search to the page. What to show is worked out in view.ts. */
import { filterOptions, type Company } from './company.ts'
import { MAX_QUERY_LENGTH, search, type SearchResult } from './search.ts'
import {
  filterCounts, filterRemovals, fullDate, groupPage, helpfulRemovals, needsEnglishLetters, PAGE_SIZE, pageLinks, pickExamples, readAddress, rupees, writeAddress, yearOf,
  type Group, type Row, type View,
} from './view.ts'

/** Half-typed words wait this long before the page says that nothing matches. */
const PAUSE = 800
/** While typing, the address is saved at once and then at most this often. Safari allows 100 changes in 30 seconds. */
const ADDRESS_GAP = 320

const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const input = byId<HTMLInputElement>('query')
const stateFilter = byId<HTMLSelectElement>('state')
const statusFilter = byId('statuses')
const clear = byId('clear')
const summary = byId('summary')
const loading = byId('loading')
const results = byId('results')

let companies: Company[] = []
let options = filterOptions(companies)
let view: View = { query: '', state: null, statuses: [], page: 1 }
const openDetails = new Set<string>()
let renderTimer = 0
let addressTimer = 0
let announceTimer = 0
let lastTyped = 0
let lastSaved = 0

// ---------- small helpers ----------

/** For names and numbers, so a browser that translates the page leaves them alone. */
const asWritten = { translate: 'no' }
type Child = Node | string | null | false
function el<K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Record<string, string>, ...children: Child[]) {
  const element = document.createElement(tag)
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
  element.append(...children.filter((child) => child !== null && child !== false))
  return element
}
const companiesText = (count: number) => `${count.toLocaleString('en-IN')} ${count === 1 ? 'company' : 'companies'}`
const quoted = (text: string) => `“${text.length > 60 ? `${text.slice(0, 60)}…` : text}”`

/** A real link, so it can be shared or opened in a new tab, that updates this page when clicked. */
function viewLink(attributes: Record<string, string>, next: View, ...children: Child[]): HTMLAnchorElement {
  const link = el('a', { href: writeAddress(next) || location.pathname, ...attributes }, ...children)
  link.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    go(next)
    // Focus reads the new summary out, so it does not need announcing too.
    summary.focus()
    clearTimeout(announceTimer)
  })
  return link
}

function announce(text: string, wait = 0): void {
  clearTimeout(announceTimer)
  announceTimer = window.setTimeout(() => (byId('announcer').textContent = text), wait)
}

// ---------- moving between views ----------

/** Shows a view and adds it to the browser history. */
function go(next: View): void {
  finishTyping()
  view = next
  setQuery(view.query)
  render()
  saveAddress(false)
}

function setQuery(query: string): void {
  input.value = query
  clear.hidden = query === ''
}

function saveAddress(typing: boolean): void {
  clearTimeout(addressTimer)
  lastSaved = Date.now()
  const address = writeAddress(view)
  // Typing one search makes one step in the history, not one step for every letter.
  const sameStep = address === location.search || (typing && history.state?.typing === true)
  history[sameStep ? 'replaceState' : 'pushState']({ typing }, '', address || location.pathname)
}

/** Saves whatever has been typed so far as its own step. It draws nothing, because leaving the box may be a click on a result. */
function finishTyping(): void {
  if (companies.length === 0) return
  if (view.query !== input.value) view = { ...view, query: input.value, page: 1 }
  saveAddress(history.state?.typing === true)
  history.replaceState({ typing: false }, '')
}

function onType(): void {
  clear.hidden = input.value === ''
  if (companies.length === 0) return
  const now = Date.now()
  if (now - lastTyped > 2000 && history.state?.typing) history.replaceState({ typing: false }, '')
  lastTyped = now
  view = { ...view, query: input.value, page: 1 }
  clearTimeout(renderTimer)
  const result = search(companies, view.query, view)
  const halfTyped = result.emptyState !== null || result.matches[0]?.ignoredWord !== undefined
  if (halfTyped) renderTimer = window.setTimeout(() => render(result), PAUSE)
  else render(result)
  clearTimeout(addressTimer)
  const wait = lastSaved + ADDRESS_GAP - now
  if (wait <= 0) saveAddress(true)
  else addressTimer = window.setTimeout(() => saveAddress(true), wait)
}

// ---------- drawing ----------

function render(result: SearchResult = search(companies, view.query, view)): void {
  clearTimeout(renderTimer)
  const pages = Math.max(1, Math.ceil(result.matches.length / PAGE_SIZE))
  if (view.page > pages) view = { ...view, page: pages }
  const hasFilters = view.state !== null || view.statuses.length > 0

  document.title = view.query.trim() ? `${view.query.trim().slice(0, 60)} - Company search` : 'Company search'
  byId('examples').hidden = view.query.trim() !== '' && result.emptyState === null
  byId('filters').hidden = result.countWithoutFilters === 0
  if (result.countWithoutFilters > 0) drawFilterCounts()
  byId('active').hidden = !hasFilters
  byId('active').replaceChildren(...(hasFilters ? activeFilters() : []))

  const { title, notices, body } = result.emptyState ? emptyPage(result) : resultsPage(result)
  if (result.ignoredDigits !== null) notices.push(`Ignored ${quoted(result.ignoredDigits)}. Only the name was searched.`)
  if (result.corrected) notices.push(`Read ${result.corrected.changes.join(' and ')}: ${result.corrected.numbers.join(', ')}.`)
  if (result.numberInText) notices.push('Searched for the company number only, not the text around it.')
  if (result.wasCut) notices.push(`Only the first ${MAX_QUERY_LENGTH} characters were searched.`)
  summary.textContent = title
  byId('notices').replaceChildren(...notices.map((text) => el('p', {}, text)))
  results.replaceChildren(...body)
  drawPages(pages)
  announce([title, ...notices].join(' '), 500)
}

function resultsPage({ matches, misspelled, closeSpelling }: SearchResult) {
  const first = (view.page - 1) * PAGE_SIZE + 1
  const last = Math.min(view.page * PAGE_SIZE, matches.length)
  const ignored = new Set(matches.map((match) => match.ignoredWord))
  const [onlyIgnored] = ignored
  const query = quoted(view.query.trim())
  const notices: string[] = []
  if (ignored.size === 1 && onlyIgnored !== undefined) notices.push(`Ignored ${quoted(onlyIgnored)}. No company matches every word.`)
  if (ignored.size > 1) notices.push('No company matches every word. The word ignored is shown with each name.')
  if (closeSpelling) {
    notices.push(`No exact match for ${query}. Showing ${misspelled ? 'close spellings' : 'names that start the same way'}.`)
  }
  const heads = ['State', 'Status', 'Year', 'Company number'].map((text) => el('span', {}, text))
  return {
    title: `${companiesText(matches.length)}, showing ${first.toLocaleString('en-IN')} to ${last.toLocaleString('en-IN')}`,
    notices,
    body: [
      el('div', { class: 'heads', 'aria-hidden': 'true' }, ...heads),
      ...groupPage(matches, view.page).map((group) => drawGroup(group, ignored.size > 1)),
    ],
  }
}

function drawGroup({ name, count, ignoredWord, rows }: Group, showIgnored: boolean): HTMLElement {
  return el('div', { class: 'group' },
    el('h3', asWritten, name),
    count > 1 && el('p', { class: 'shared' }, `${count} results have this name`),
    showIgnored && ignoredWord !== undefined && el('p', { class: 'shared' }, `Ignored ${quoted(ignoredWord)}`),
    el('ul', {}, ...rows.map(drawRow)),
  )
}

function drawRow({ match: { company, field, oldName }, check, note }: Row): HTMLElement {
  const { number, name, state, status } = company
  const year = yearOf(company)
  const detailsId = `details-${number}`
  const marked = (text: string, isMarked: boolean) => (isMarked ? el('mark', {}, text) : text)

  const numberText = el('span', { class: 'digits', ...asWritten }, marked(number, check === 'number'))
  const copy = el('button', { type: 'button', class: 'copy', 'aria-label': `Copy ${number}` }, 'Copy')
  copy.addEventListener('click', () => copyNumber(number, copy, numberText))

  const details = el('dl', { id: detailsId, class: 'details' },
    el('div', {}, el('dt', {}, 'Incorporated'), el('dd', {}, fullDate(company.incorporated))),
    el('div', {}, el('dt', {}, 'Paid-up capital'), el('dd', {}, rupees(company.paidUpCapitalInr))),
    el('div', {},
      el('dt', {}, company.oldNames.length > 1 ? 'Old names' : 'Old name'),
      ...(company.oldNames.length === 0 ? [el('dd', {}, 'None recorded')] : []),
      ...company.oldNames.map((old) => el('dd', {}, el('span', asWritten, old.name), old.changedOn ? `, until ${fullDate(old.changedOn)}` : null)),
    ),
  )
  const toggle = el('button', { type: 'button', class: 'toggle', 'aria-controls': detailsId, 'aria-label': `Details of ${name}, ${state}, ${year}` }, 'Details')
  const setOpen = (open: boolean) => {
    details.hidden = !open
    toggle.setAttribute('aria-expanded', String(open))
    if (open) openDetails.add(number)
    else openDetails.delete(number)
  }
  setOpen(openDetails.has(number))
  toggle.addEventListener('click', () => setOpen(details.hidden !== false))

  return el('li', {},
    note !== null && el('p', { class: 'note' }, note),
    field === 'oldName' && oldName !== undefined && el('p', { class: 'formerly' }, 'Formerly ', el('span', asWritten, oldName.name)),
    el('div', { class: 'facts' },
      el('span', { class: 'state' }, state),
      el('span', { class: status === 'Active' ? 'status active' : 'status' }, status),
      el('span', { class: 'year' }, el('span', { class: 'year-label' }, 'Incorporated '), marked(year, check === 'year')),
      el('span', { class: 'number' }, numberText, copy),
      toggle,
    ),
    details,
  )
}

async function copyNumber(number: string, button: HTMLButtonElement, text: HTMLElement): Promise<void> {
  document.querySelector('.copy-help')?.remove()
  try {
    await navigator.clipboard.writeText(number)
    button.textContent = 'Copied'
    announce(`Copied ${number}`)
    setTimeout(() => (button.textContent = 'Copy'), 2000)
  } catch {
    // Some browsers block copying. Select the number and say how to copy it, right below the button.
    getSelection()?.selectAllChildren(text)
    const how = matchMedia('(pointer: coarse)').matches ? 'Press and hold the number.' : 'Press Ctrl+C or ⌘C instead.'
    const help = `Couldn’t copy. ${how}`
    button.closest('.facts')?.append(el('p', { class: 'copy-help' }, help))
    announce(help)
  }
}

function emptyPage(result: SearchResult): { title: string; notices: string[]; body: HTMLElement[] } {
  const everything = { ...view, state: null, statuses: [], page: 1 }
  switch (result.emptyState) {
    case 'filters_hide_matches': {
      const where = view.state ? ` in ${view.state}` : ''
      const which = view.statuses.length > 0 ? ` with status ${view.statuses.join(' or ')}` : ''
      const removals = helpfulRemovals(companies, view)
      const actions = removals.map(({ label, view: next, count }) => viewLink({ class: 'action' }, next, `Remove ${label} (${count})`))
      const isOnlyFilter = (view.state ? 1 : 0) + view.statuses.length === 1
      if (!isOnlyFilter) actions.push(viewLink({ class: 'action' }, everything, `Clear all filters (${result.countWithoutFilters})`))
      return {
        title: `No match${where}${which}.`,
        notices: [`${result.countWithoutFilters} ${result.countWithoutFilters === 1 ? 'matches' : 'match'} without filters.`],
        body: [el('div', { class: 'actions' }, ...actions)],
      }
    }
    case 'number_not_found':
      if (result.didYouMean.length > 0) return didYouMean(result.didYouMean)
      return { title: 'This number is not in our records.', notices: ['Check each digit or search by name.'], body: [] }
    case 'number_incomplete':
      if (result.didYouMean.length > 0) return didYouMean(result.didYouMean)
      return { title: 'Type all 21 characters, or the last 6 digits.', notices: ['This looks like part of a company number.'], body: [] }
    case 'keep_typing':
      return { title: 'Keep typing.', notices: ['Type at least 3 letters of the name, or the last 6 digits of the number.'], body: [] }
    case 'add_a_word':
      return { title: 'Add a word from the company’s name.', notices: ['Private, Limited and India are in many names, so they cannot find a company alone.'], body: [] }
    default:
      return {
        title: result.closest.length > 0 ? 'No exact match — closest names:' : `${quoted(view.query.trim())} is not in our records.`,
        notices: [],
        body: nextSteps(result),
      }
  }
}

/** Offered as a question, never as a result, because the number typed could also be a real one that is missing here. */
function didYouMean(found: Company[]): { title: string; notices: string[]; body: HTMLElement[] } {
  const items = found.map(({ number, name, state }) =>
    el('li', {},
      viewLink(asWritten, { ...view, query: number, page: 1 }, el('span', { class: 'digits' }, number)),
      el('span', asWritten, name), el('span', { class: 'quiet' }, state),
    ),
  )
  return {
    title: 'This number is not in our records.',
    notices: ['Did you mean this one? Two characters next to each other are swapped.'],
    body: [el('ul', { class: 'closest' }, ...items)],
  }
}

function nextSteps({ closest, suggestions }: SearchResult): HTMLElement[] {
  const searchFor = (query: string): View => ({ ...view, query, page: 1 })
  const steps: HTMLElement[] = []
  if (closest.length > 0) {
    const names = closest.map(({ name, count }) =>
      el('li', {}, viewLink(asWritten, searchFor(name), name), el('span', { class: 'tag' }, 'Not exact'), el('span', { class: 'quiet' }, companiesText(count))),
    )
    steps.push(el('ul', { class: 'closest' }, ...names))
  }
  if (suggestions.length > 0) {
    const links = suggestions.map(({ query, count }) =>
      viewLink({ class: 'action' }, searchFor(query), `Search only ${quoted(query)} (${count})`),
    )
    steps.push(el('div', { class: 'actions' }, ...links))
  }
  const tip = needsEnglishLetters(companies, view.query)
    ? 'The names in our records are in English letters. Type it that way, or search by company number.'
    : 'Check the spelling, type just the main word of the name, or search by company number.'
  steps.push(el('p', { class: 'tip' }, tip))
  return steps
}

// ---------- filters and pages ----------

function buildFilters(): void {
  stateFilter.replaceChildren(...['', ...options.states].map((value) => el('option', { value })))
  const boxes = options.statuses.map((value) =>
    el('label', {}, el('input', { type: 'checkbox', value }), el('span', {}, value, ' ', el('span', { class: 'count' }))),
  )
  statusFilter.replaceChildren(statusFilter.firstElementChild!, el('div', {}, ...boxes))
}

function drawFilterCounts(): void {
  const { states, statuses } = filterCounts(companies, view.query, view)
  const all = [...states.values()].reduce((sum, count) => sum + count, 0)
  for (const option of stateFilter.options) {
    option.textContent = option.value ? `${option.value} (${states.get(option.value) ?? 0})` : `All states (${all})`
  }
  stateFilter.value = view.state ?? ''
  for (const box of statusFilter.querySelectorAll('input')) {
    box.checked = view.statuses.includes(box.value)
    box.parentElement!.querySelector('.count')!.textContent = `(${statuses.get(box.value) ?? 0})`
  }
}

function activeFilters(): HTMLElement[] {
  const links = filterRemovals(view).map(({ label, view: next }) =>
    viewLink({ class: 'remove', 'aria-label': `Remove filter ${label}` }, next, label, el('span', { 'aria-hidden': 'true' }, '×')),
  )
  return [el('span', {}, 'Showing only'), ...links]
}

function onFilter(): void {
  const statuses = [...statusFilter.querySelectorAll<HTMLInputElement>('input:checked')].map((box) => box.value)
  go({ ...view, query: input.value, state: stateFilter.value || null, statuses, page: 1 })
}

function drawPages(pages: number): void {
  const nav = byId('pages')
  nav.hidden = pages === 1
  if (pages === 1) return nav.replaceChildren()
  const step = (text: string, page: number) =>
    page >= 1 && page <= pages ? viewLink({ class: 'step' }, { ...view, page }, text) : el('span', { class: 'step off' }, text)
  nav.replaceChildren(
    step('Previous', view.page - 1),
    el('ol', {}, ...pageLinks(view.page, pages).map((page) => {
      if (page === null) return el('li', { class: 'gap' }, '…')
      const current: Record<string, string> = page === view.page ? { 'aria-current': 'page' } : {}
      return el('li', {}, viewLink({ 'aria-label': `Page ${page}`, ...current }, { ...view, page }, String(page)))
    })),
    step('Next', view.page + 1),
  )
}

function buildExamples(): void {
  const { oldName, typo, number } = pickExamples(companies)
  const example = (label: string, query: string | null) =>
    query !== null && viewLink({ class: 'example' }, { query, state: null, statuses: [], page: 1 }, el('span', {}, label), ' ', el('b', asWritten, query))
  byId('examples').replaceChildren(
    ...[el('span', { class: 'try' }, 'Try'), example('Old name', oldName), example('Typo', typo), example('Number', number)].filter((item) => item !== false),
  )
}

// ---------- start ----------

/** Results stay hidden until the filters above them are ready, so nothing jumps down the page. */
function showLoading(isLoading: boolean): void {
  loading.hidden = !isLoading
  summary.parentElement!.hidden = isLoading
}

async function load(): Promise<void> {
  try {
    const response = await fetch('companies.json')
    if (!response.ok) throw new Error(`companies.json: ${response.status}`)
    companies = (await response.json()) as Company[]
  } catch (error) {
    console.error(error)
    summary.textContent = 'Could not load the companies.'
    const again = el('button', { type: 'button', class: 'action' }, 'Try again')
    again.addEventListener('click', () => void retry())
    results.replaceChildren(el('p', { class: 'tip' }, 'Check your internet connection.'), el('div', { class: 'actions' }, again))
    showLoading(false)
    announce('Could not load the companies.')
    return
  }
  options = filterOptions(companies)
  buildFilters()
  buildExamples()
  byId('footer').textContent = `Sample data: ${companies.length.toLocaleString('en-IN')} made-up companies, not a live register.`
  byId('sample').textContent = `Sample data: ${companiesText(companies.length).replace(' ', ' made-up ')}.`
  view = { ...readAddress(location.search, options), query: input.value }
  render()
  showLoading(false)
  history.replaceState({ typing: false }, '', writeAddress(view) || location.pathname)
}

/** The button goes away while loading, so keep the keyboard's place: on the message, then the results or the new button. */
async function retry(): Promise<void> {
  showLoading(true)
  loading.focus()
  await load()
  if (document.activeElement !== document.body && document.activeElement !== loading) return
  const next = companies.length === 0 ? results.querySelector('button') : summary
  next?.focus()
}

byId('search').addEventListener('submit', (event) => {
  event.preventDefault()
  if (companies.length === 0) return
  finishTyping()
  render()
  // On a phone, close the keyboard so the results can be seen.
  if (matchMedia('(pointer: coarse)').matches) input.blur()
})
clear.addEventListener('click', () => {
  if (companies.length > 0) go({ ...view, query: '', page: 1 })
  else setQuery('')
  input.focus()
})
input.addEventListener('input', onType)
input.addEventListener('change', finishTyping)
stateFilter.addEventListener('change', onFilter)
statusFilter.addEventListener('change', onFilter)
addEventListener('popstate', () => {
  clearTimeout(addressTimer)
  view = readAddress(location.search, options)
  setQuery(view.query)
  if (companies.length > 0) render()
})

setQuery(readAddress(location.search, options).query)
void load()
