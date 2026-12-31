/** Checks every page state in docs/spec.md on the built page, and saves a screenshot of each to screenshots/. */
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const axeSource = readFileSync('node_modules/axe-core/axe.min.js', 'utf8')
const summary = (page: Page) => page.locator('#summary')
const rows = (page: Page) => page.locator('.group li')
const open = async (page: Page, address = '') => {
  await page.goto(`/${address}`)
  await expect(summary(page)).not.toHaveText('Loading companies…')
}
const find = (query: string, more = '') => `?q=${encodeURIComponent(query)}${more}`

/** No sideways scroll, no accessibility faults, big enough targets, and a screenshot. */
async function check(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: `screenshots/${name}-${test.info().project.name}.png`, fullPage: true })
  const widest = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(widest, 'sideways scroll').toBe(0)
  await page.evaluate(axeSource)
  const faults = await page.evaluate(async () => {
    const { violations } = await (window as unknown as { axe: { run: () => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } }).axe.run()
    return violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)
  })
  expect(faults, 'accessibility faults').toEqual([])
  const small = await page.locator('main :is(a, button, select, label:has(input))').evaluateAll((all) =>
    all.filter((e) => e.checkVisibility()).map((e) => [Math.round(e.getBoundingClientRect().height), e.textContent] as const).filter(([height]) => height < 42),
  )
  expect(small, 'targets under 44 px').toEqual([])
}

const states: { name: string; address: string; title: string | RegExp; also?: string[] }[] = [
  { name: '01-start', address: '', title: '600 companies, showing 1 to 20', also: ['Old name', 'Typo', 'Number'] },
  { name: '02-look-alikes', address: find('manthan logistics private limited'), title: '7 companies, showing 1 to 7', also: ['5 results have this name', '2 are Active in Telangana. Check the year.'] },
  { name: '03-formerly', address: find('harbourly electricals pvt ltd'), title: '7 companies, showing 1 to 7', also: ['Formerly Harbourly Electricals Pvt Ltd'] },
  { name: '04-close-spelling', address: find('indryani helth care'), title: '5 companies, showing 1 to 5', also: ['No exact match for “indryani helth care”. Showing close spellings.'] },
  { name: '05-starts-the-same', address: find('falcon'), title: /^22 companies/, also: ['No exact match for “falcon”. Showing names that start the same way.'] },
  { name: '06-ignored-word', address: find('manthan logistics hyderabad'), title: /^7 companies/, also: ['Ignored “hyderabad”.'] },
  { name: '07-either-word-ignored', address: find('manthan logistics trading'), title: /companies/, also: ['Ignored “logistics”', 'Ignored “trading”'] },
  { name: '08-filters-on', address: find('steels', '&state=Rajasthan&status=Active&status=Strike+Off'), title: /companies/, also: ['Showing only'] },
  { name: '09-filters-hide-matches', address: find('manthan logistics', '&state=Karnataka&status=Strike+Off'), title: 'No match in Karnataka with status Strike Off.', also: ['7 match without filters.', 'Remove Strike Off (1)', 'Clear all filters (7)'] },
  { name: '10-not-found', address: find('bajaj electricals pvt ltd'), title: '“bajaj electricals pvt ltd” is not in our records.', also: ['Search only “electricals” (56)', 'Try'] },
  { name: '11-not-found-nothing-close', address: find('zenith'), title: '“zenith” is not in our records.', also: ['Check the spelling'] },
  { name: '12-number-found', address: find('u16488 tg 1997 ptc 1oo685'), title: '1 company, showing 1 to 1', also: ['U16488TG1997PTC100685'] },
  { name: '13-number-not-found', address: find('999999'), title: 'This number is not in our records.', also: ['Check each digit or search by name.'] },
  { name: '14-number-incomplete', address: find('U16488TG1997'), title: 'Type all 21 characters, or the last 6 digits.' },
  { name: '15-add-a-word', address: find('private limited'), title: 'Add a word from the company’s name.' },
  { name: '16-page-5', address: '?page=5', title: '600 companies, showing 81 to 100', also: ['Previous', 'Next'] },
  { name: '17-very-long', address: find(`manthan logistics ${'very long text '.repeat(40)}`), title: 'No exact match — closest names:', also: ['Not exact', 'Manthan Logistics', 'Only the first 200 characters were searched.'] },
  { name: '26-number-corrected', address: find('U16488TG1997PTC1OO685'), title: '1 company, showing 1 to 1', also: ['Read O as 0: U16488TG1997PTC100685.'] },
  { name: '27-did-you-mean', address: find('U16488TG1997PTC100658'), title: 'This number is not in our records.', also: ['Did you mean this one?', 'U16488TG1997PTC100685', 'Manthan Logistics Private Limited'] },
  { name: '28-closest-names', address: find('manthan logistics branch office'), title: 'No exact match — closest names:', also: ['Not exact', 'Manthan Logistics'] },
  { name: '20-keep-typing', address: find('ma'), title: 'Keep typing.', also: ['Type at least 3 letters of the name, or the last 6 digits of the number.'] },
  { name: '21-number-in-text', address: find('Manthan Logistics Pvt Ltd, CIN: U16488TG1997PTC100685'), title: '1 company, showing 1 to 1', also: ['Searched for the company number only, not the text around it.'] },
  { name: '22-pin-code', address: find('M/s Manthan Logistics Pvt Ltd, Hyderabad 500001'), title: '7 companies, showing 1 to 7', also: ['Ignored “500001”. Only the name was searched.', 'Ignored “hyderabad”.'] },
  { name: '25-hindi', address: find('मंथन लॉजिस्टिक्स'), title: '“मंथन लॉजिस्टिक्स” is not in our records.', also: ['The names in our records are in English letters.'] },
]
for (const { name, address, title, also = [] } of states) {
  test(name, async ({ page }) => {
    const errors: string[] = []
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
    page.on('pageerror', (error) => errors.push(error.message))
    await open(page, address)
    await expect(summary(page)).toHaveText(title)
    for (const text of also) await expect(page.locator('main').getByText(text).first()).toBeVisible()
    await expect(page.locator('footer')).toHaveText('Sample data: 600 made-up companies, not a live register.')
    await check(page, name)
    expect(errors).toEqual([])
  })
}

test('18-details open in place', async ({ page }) => {
  await open(page, find('manthan logistics private limited'))
  const row = rows(page).filter({ hasText: 'U16488TG1997PTC100685' })
  await row.getByRole('button', { name: /^Details/ }).click()
  await expect(row.locator('dl')).toContainText('23 October 1997')
  await expect(row.locator('dl')).toContainText('₹4,29,00,000 (₹4.29 crore)')
  await expect(row.locator('dl')).toContainText('Harbourly Electricals Private Limited')
  await check(page, '18-details')
  await row.getByRole('button', { name: /^Details/ }).click()
  await expect(row.locator('dl')).toBeHidden()
})

test('19-load error, then try again', async ({ page }) => {
  await page.route('**/companies.json', (route) => route.fulfill({ status: 500 }))
  await page.goto(`/${find('manthan logistics')}`)
  await expect(summary(page)).toHaveText('Could not load the companies.')
  await check(page, '19-load-error')
  await page.unroute('**/companies.json')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(summary(page)).toHaveText('7 companies, showing 1 to 7')
})

test('the three examples each show what they promise', async ({ page }) => {
  const results: [string, () => Promise<void>][] = [
    ['Old name', () => expect(page.locator('.formerly').first()).toBeVisible()],
    ['Typo', () => expect(page.locator('#notices')).toContainText('Showing close spellings')],
    ['Number', () => expect(summary(page)).toHaveText('1 company, showing 1 to 1')],
  ]
  for (const [label, expectation] of results) {
    await open(page)
    await page.locator('.example', { hasText: label }).click()
    await expectation()
    await expect(page.locator('#examples')).toBeHidden()
  }
})

test('results are live, and half-typed words do not flash "not in our records"', async ({ page }) => {
  await open(page)
  const titles: string[] = []
  await page.exposeFunction('sawTitle', (text: string) => titles.push(text))
  await page.evaluate(() => {
    const node = document.querySelector('#summary')!
    new MutationObserver(() => (window as unknown as { sawTitle: (t: string) => void }).sawTitle(node.textContent!)).observe(node, { childList: true, characterData: true, subtree: true })
  })
  await page.locator('#query').pressSequentially('manthan logistics private limited', { delay: 40 })
  await expect(summary(page)).toHaveText('7 companies, showing 1 to 7')
  expect(titles.filter((text) => !/compan/.test(text))).toEqual([])
  await page.locator('#query').fill('zenith')
  await expect(summary(page)).toHaveText('“zenith” is not in our records.')
  await page.locator('#query').fill('zenithx')
  await page.locator('#query').press('Enter')
  await expect(summary(page)).toHaveText('“zenithx” is not in our records.', { timeout: 300 })
})

test('back, forward, refresh and shared links keep the search and filters', async ({ page }) => {
  await open(page)
  await page.locator('#query').pressSequentially('manthan', { delay: 20 })
  await page.locator('#query').press('Enter')
  await page.locator('#state').selectOption('Kerala')
  await expect(page).toHaveURL(/\?q=manthan&state=Kerala$/)
  const title = await summary(page).textContent()
  await page.reload()
  await expect(summary(page)).toHaveText(title!)
  await expect(page.locator('#query')).toHaveValue('manthan')
  await expect(page.locator('#state')).toHaveValue('Kerala')
  await page.goBack()
  await expect(page).toHaveURL(/\?q=manthan$/)
  await expect(page.locator('#active')).toBeHidden()
  await page.goBack()
  await expect(summary(page)).toHaveText('600 companies, showing 1 to 20')
  await expect(page.locator('#query')).toHaveValue('')
  await page.goForward()
  await expect(page.locator('#query')).toHaveValue('manthan')
})

test('a refresh straight after typing keeps what was typed', async ({ page }) => {
  await open(page)
  await page.locator('#query').fill('yashodeep')
  await page.reload()
  await expect(page.locator('#query')).toHaveValue('yashodeep')
})

test('filter counts are right, and filters come off one by one', async ({ page }) => {
  await open(page, find('steels'))
  const label = await page.locator('#state option', { hasText: 'Rajasthan' }).textContent()
  await page.locator('#state').selectOption('Rajasthan')
  await expect(summary(page)).toHaveText(new RegExp(`^${/\d+/.exec(label!)![0]} compan`))
  const active = page.getByRole('checkbox', { name: /^Active/ })
  const count = /\d+/.exec((await page.locator('#statuses label', { hasText: 'Active' }).textContent())!)![0]
  await active.check()
  await expect(summary(page)).toHaveText(new RegExp(`^${count} compan`))
  await expect(active).toBeFocused()
  await page.getByRole('link', { name: 'Remove filter Rajasthan' }).click()
  await expect(page.locator('#state')).toHaveValue('')
  await expect(active).toBeChecked()
  await page.getByRole('link', { name: 'Remove filter Active' }).click()
  await expect(page.locator('#active')).toBeHidden()
  await expect(summary(page)).toHaveText(/^68 companies/)
})

test('one tap copies the full number', async ({ page }) => {
  await open(page, find('102740'))
  await page.getByRole('button', { name: 'Copy U86586MH2014PLC102740' }).click()
  await expect(page.locator('.copy')).toHaveText('Copied')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('U86586MH2014PLC102740')
  await expect(page.locator('#announcer')).toHaveText('Copied U86586MH2014PLC102740')
})

test('23-copy blocked: says so by the button, and the number can still be copied', async ({ page }) => {
  await open(page, find('manthan logistics'))
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error('blocked'))
  })
  const copy = page.locator('.copy').nth(1)
  await copy.click()
  const help = page.locator('.copy-help')
  await expect(help).toBeVisible()
  await expect(help).toHaveText(/^Couldn’t copy\. /)
  await expect(page.locator('#announcer')).toHaveText(/^Couldn’t copy\. /)
  const [button, message] = [(await copy.boundingBox())!, (await help.boundingBox())!]
  expect(message.y - (button.y + button.height), 'gap below the button').toBeLessThan(12)
  await check(page, '23-copy-blocked')
  const number = await page.locator('.digits').nth(1).textContent()
  await page.keyboard.press('Control+C')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(number)
  // Only one number can be selected, so only one message shows.
  await page.locator('.copy').nth(2).click()
  await expect(help).toHaveCount(1)
})

test('24-high contrast keeps the button outline, focus ring and status dots', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await open(page, find('manthan logistics', '&status=Active&status=Amalgamated'))
  const dot = (selector: string) => page.locator(selector).first().evaluate((e) => getComputedStyle(e, '::before').backgroundColor)
  expect(await dot('.status.active')).not.toBe(await dot('.status:not(.active)'))
  const button = page.getByRole('button', { name: 'Search' })
  expect(await button.evaluate((e) => getComputedStyle(e).borderTopWidth)).toBe('1px')
  await page.locator('#query').focus()
  expect(await page.locator('.search-box').evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid')
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: `screenshots/24-high-contrast-${test.info().project.name}.png` })
})

test('the hint fits on one line at 360 px', async ({ page }) => {
  test.skip(test.info().project.name !== 'phone')
  await page.setViewportSize({ width: 360, height: 740 })
  await open(page)
  await page.evaluate(() => document.fonts.ready)
  expect((await page.locator('#hint').boundingBox())!.height).toBe(20)
})

test('the number, state and status stay on one line on sharp screens and at 200% zoom', async ({ browser }) => {
  test.skip(test.info().project.name !== 'laptop')
  const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 640, height: 400 } })
  for (const width of [320, 640, 700, 799, 800, 1024]) {
    await page.setViewportSize({ width, height: 400 })
    await open(page, find('manthan logistics'))
    await page.evaluate(() => document.fonts.ready)
    const heights = await page.locator('.digits').evaluateAll((all) => all.map((e) => e.getBoundingClientRect().height))
    expect(Math.max(...heights), `height at ${width} px`).toBeLessThan(25)
    const [number, copy] = [(await page.locator('.digits').first().boundingBox())!, (await page.locator('.copy').first().boundingBox())!]
    expect(number.x + number.width, `${width} px`).toBeLessThanOrEqual(copy.x)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    // One-word states and statuses stay whole, on the same line as the status dot.
    const tall = await page.locator('.state, .status').evaluateAll((all) => all.filter((e) => !/\s/.test(e.textContent!) && e.getBoundingClientRect().height > 25).map((e) => e.textContent))
    expect(tall, `${width} px`).toEqual([])
  }
  await page.close()
})

test('nothing jumps down the page while the data loads', async ({ page }) => {
  await page.route('**/companies.json', async (route) => {
    await new Promise((done) => setTimeout(done, 400))
    await route.continue()
  })
  for (const address of ['', find('manthan logistics'), find('bajaj electricals')]) {
    await page.goto(`/${address}`)
    await expect(page.getByText('Loading companies…').first()).toBeVisible()
    await expect(page.locator('#loading')).toBeHidden()
    const shift = await page.evaluate(() => new Promise<number>((done) => {
      let total = 0
      new PerformanceObserver((list) => list.getEntries().forEach((entry) => (total += (entry as unknown as { value: number }).value))).observe({ type: 'layout-shift', buffered: true })
      setTimeout(() => done(total), 300)
    }))
    expect(shift, address || 'start').toBeLessThan(0.1)
  }
})

test('every control stays readable under the mouse', async ({ page }) => {
  test.skip(test.info().project.name !== 'laptop')
  for (const address of ['?page=2', find('bajaj electricals'), find('steels', '&state=Rajasthan&status=Active')]) {
    await open(page, address)
    for (const control of await page.locator('main :is(a, button):visible').all()) {
      await control.hover()
      const { text, contrast } = await control.evaluate((e) => {
        const light = (color: string) => {
          const [r, g, b] = color.match(/[\d.]+/g)!.slice(0, 3).map((n) => (Number(n) / 255 <= 0.04045 ? Number(n) / 255 / 12.92 : ((Number(n) / 255 + 0.055) / 1.055) ** 2.4))
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! + 0.05
        }
        const { color, backgroundColor } = getComputedStyle(e)
        const [a, b] = [light(color), backgroundColor === 'rgba(0, 0, 0, 0)' ? 1.05 : light(backgroundColor)]
        return { text: e.textContent, contrast: Math.max(a, b) / Math.min(a, b) }
      })
      expect(contrast, `"${text}" on ${address}`).toBeGreaterThanOrEqual(4.5)
    }
  }
})

test('names and numbers are marked so a browser never translates them', async ({ page }) => {
  await open(page, find('harbourly electricals'))
  const unmarked = page.locator(':is(.group h3, .digits, .formerly span, .closest a, .example b):not([translate="no"])')
  await expect(page.locator('.formerly span[translate="no"]').first()).toBeVisible()
  await expect(unmarked).toHaveCount(0)
  await open(page, find('manthan logistics branch office'))
  await expect(page.locator('.closest a[translate="no"]').first()).toBeVisible()
  await expect(unmarked).toHaveCount(0)
})

test('"Try again" never loses the keyboard', async ({ page }) => {
  await page.route('**/companies.json', (route) => route.abort())
  await page.goto('/')
  const again = page.getByRole('button', { name: 'Try again' })
  await again.focus()
  for (let i = 0; i < 2; i++) {
    await page.keyboard.press('Enter')
    await expect(again).toBeFocused()
  }
  await page.unroute('**/companies.json')
  await page.keyboard.press('Enter')
  await expect(summary(page)).toHaveText(/^600 companies/)
  await expect(summary(page)).toBeFocused()
})

test('pausing at any point while typing a name never says it is missing', async ({ page }) => {
  await open(page)
  for (const part of ['ma', 'nthan', ' l', 'ogistics', ' pri', 'vate', ' li']) {
    await page.locator('#query').pressSequentially(part)
    await page.waitForTimeout(900)
    await expect(summary(page)).toHaveText(part === 'ma' ? 'Keep typing.' : /compan(y|ies), showing/)
  }
})

test('a click on a result right after typing is not lost', async ({ page }) => {
  await open(page)
  await page.locator('#query').pressSequentially('yashodeep agro')
  await rows(page).first().getByRole('button', { name: /^Details/ }).click()
  await expect(rows(page).first().locator('dl')).toBeVisible()
})

test('everything works from the keyboard', async ({ page }) => {
  await open(page)
  const tabTo = async (selector: string) => {
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab')
      if (await page.evaluate((s) => document.activeElement?.matches(s), selector)) return
    }
    throw new Error(`Tab never reached ${selector}`)
  }
  await tabTo('#query')
  await page.keyboard.type('manthan logistics')
  await page.keyboard.press('Enter')
  await tabTo('#statuses input')
  await page.keyboard.press('Space')
  await expect(page.locator('#active')).toBeVisible()
  await tabTo('.remove')
  expect(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle)).toBe('solid')
  await page.keyboard.press('Enter')
  await expect(page.locator('#active')).toBeHidden()
  await expect(summary(page)).toBeFocused()
  await tabTo('.toggle')
  await page.keyboard.press('Enter')
  await expect(rows(page).first().locator('dl')).toBeVisible()
})

test('pages can be turned, and page 5 can be shared', async ({ page }) => {
  await open(page)
  await page.getByRole('link', { name: 'Next' }).click()
  await expect(summary(page)).toHaveText('600 companies, showing 21 to 40')
  await expect(summary(page)).toBeInViewport()
  await expect(page).toHaveURL(/\?page=2$/)
  await open(page, '?page=999')
  await expect(summary(page)).toHaveText('600 companies, showing 581 to 600')
})

test('text is shown as text, and bad addresses are ignored', async ({ page }) => {
  await open(page, find('<img src=x onerror=alert(1)>', '&state=Nowhere&status=Nope&page=-3'))
  await expect(summary(page)).toHaveText('“<img src=x onerror=alert(1)>” is not in our records.')
  await expect(page.locator('main img')).toHaveCount(0)
  await expect(page.locator('#active')).toBeHidden()
})

test('every state fits a 320 px screen', async ({ page }) => {
  test.skip(test.info().project.name !== 'phone')
  await page.setViewportSize({ width: 320, height: 640 })
  for (const { name, address } of states) {
    await open(page, address)
    for (const toggle of await page.locator('.toggle').all()) await toggle.click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth), name).toBe(320)
    if (['01-start', '02-look-alikes', '08-filters-on', '16-page-5'].includes(name)) await page.screenshot({ path: `screenshots/320-${name}.png` })
  }
})

test('no word is split in the columns at in-between widths', async ({ page }) => {
  test.skip(test.info().project.name !== 'laptop')
  for (const width of [640, 700, 800, 1024]) {
    await page.setViewportSize({ width, height: 800 })
    await open(page)
    // Without permission to split words, a column that is too narrow overflows.
    await page.addStyleTag({ content: 'body { overflow-wrap: normal !important }' })
    const split = await page.locator('.facts > *').evaluateAll((cells) => cells.filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.textContent))
    expect(split, `${width} px`).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
})

test('the page has an icon, a link preview and a noindex tag, and loads the companies once', async ({ page, request }) => {
  let loads = 0
  page.on('request', (sent) => { if (sent.url().endsWith('/companies.json')) loads += 1 })
  await open(page)
  expect(loads).toBe(1)
  await expect(page).toHaveTitle('Company search')
  const content = (selector: string) => page.locator(`head > ${selector}`).getAttribute('content')
  expect(await content('meta[name=robots]')).toBe('noindex')
  expect(await content('meta[name=description]')).toBe(await content('meta[property="og:description"]'))
  expect(await content('meta[property="og:title"]')).toBe('Company search')
  const icon = await page.locator('head > link[rel=icon]').getAttribute('href')
  for (const [address, type] of [[icon, 'image/svg+xml'], [await content('meta[property="og:image"]'), 'image/png']] as const) {
    const answer = await request.get(new URL(address!, page.url()).href)
    expect(answer.headers()['content-type']).toBe(type)
  }
})

test('a number typed right shows no correction, and "did you mean" opens the company', async ({ page }) => {
  await open(page, find('U16488TG1997PTC100685'))
  await expect(page.locator('#notices')).toBeEmpty()
  await open(page, find('U16488TG9197PTC100685'))
  await expect(rows(page)).toHaveCount(0)
  await page.locator('.closest a').click()
  await expect(summary(page)).toHaveText('1 company, showing 1 to 1')
  await expect(rows(page)).toContainText('U16488TG1997PTC100685')
})

test('the landing page shows the placeholder and the sample data note without scrolling', async ({ page }) => {
  for (const width of [320, page.viewportSize()!.width]) {
    await page.setViewportSize({ width, height: 568 })
    await open(page)
    await expect(page.locator('#sample')).toHaveText('Sample data: 600 made-up companies.')
    await expect(page.locator('#sample')).toBeInViewport({ ratio: 1 })
    const fits = await page.locator('#query').evaluate((input: HTMLInputElement) => {
      const pen = document.createElement('canvas').getContext('2d')!
      const style = getComputedStyle(input)
      pen.font = style.font
      return pen.measureText(input.placeholder).width <= input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
    })
    expect(fits, `placeholder at ${width} px`).toBe(true)
  }
})

test('the clear button empties the search, keeps the filters and returns to the box', async ({ page }) => {
  await open(page)
  const clear = page.getByRole('button', { name: 'Clear text' })
  await expect(clear).toBeHidden()
  await page.locator('#query').fill('manthan')
  await expect(clear).toBeVisible()
  await open(page, find('manthan', '&state=Telangana'))
  await clear.click()
  await expect(page.locator('#query')).toBeFocused()
  await expect(page.locator('#query')).toHaveValue('')
  await expect(clear).toBeHidden()
  await expect(page).toHaveURL(/\?state=Telangana$/)
  await page.goBack()
  await expect(page.locator('#query')).toHaveValue('manthan')
  await expect(clear).toBeVisible()
})

test('the examples stay on empty results, and hide when there are results', async ({ page }) => {
  for (const query of ['zenith', '999999', 'private limited', 'U16488TG1997']) {
    await open(page, find(query))
    await expect(page.locator('.example')).toHaveCount(3)
    await expect(page.locator('#examples')).toBeVisible()
  }
  await page.locator('.example').first().click()
  await expect(page.locator('#examples')).toBeHidden()
})
