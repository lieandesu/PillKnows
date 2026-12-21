import { test, expect } from '@playwright/test'
const publicDemo = process.env.TEST_PUBLIC === '1'

test.beforeEach(async ({ page }) => {
  if (!publicDemo) return
  const unexpected = []
  page.on('request', request => {
    const url = new URL(request.url())
    if (url.protocol === 'blob:' || url.protocol === 'data:') return
    if (request.method() !== 'GET' || url.origin !== 'http://127.0.0.1:4185' || url.pathname.startsWith('/api/'))
      unexpected.push(request.url())
  })
  page.unexpected = unexpected
})
test.afterEach(async ({ page }) => {
  if (publicDemo) expect(page.unexpected).toEqual([])
})

test('public QR page points to the hosted app', async ({ page }) => {
  test.skip(!publicDemo)
  await page.goto('/join/')
  await expect(page.getByRole('link')).toHaveText('https://pillknows.brainycinch2.chatgpt.site/')
  await expect(page.getByAltText(/QR code/)).toHaveJSProperty('complete', true)
  await expect(page.getByText(/same Wi-Fi/)).toHaveCount(0)
})

test('no camera and no automatic checks still allow careful manual entry', async ({ page }) => {
  test.skip(publicDemo)
  await page.addInitScript(() => Object.defineProperty(navigator, 'mediaDevices', { value: undefined }))
  await page.route('**/api/resolve', route => route.fulfill({ status: 503 }))
  await page.goto('/')
  await button(page, 'Scan').click()
  await button(page, 'Scan medicine').click()
  await expect(page.getByText(/Live camera unavailable/)).toBeVisible()
  await button(page, 'Enter manually').click()
  await page.getByLabel('Active ingredient').fill('Unknown test text')
  await expect(page.getByText('Automatic checks unavailable')).toBeVisible()
  await button(page, 'Confirm & explain').click()
  await expect(page.getByText(/don’t have a source-backed guide/)).toBeVisible()
  await expect(page.getByText('How does it work?')).toHaveCount(0)
})

const button = (p, name) => p.getByRole('button', { name, exact: true })

test('caregiver schedule, stock, history and profile isolation', async ({ page }, info) => {
  test.setTimeout(60000)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
  await fit(page)
  await shot(page, info, 'today')
  await button(page, 'Profiles').click()
  await button(page, 'Add profile').click()
  await page.getByLabel('Profile name').fill('Mum')
  await button(page, 'Create profile').click()
  await button(page, 'Add a medicine').click()
  await page.getByRole('button', { name: /Biogesic/ }).click()
  await button(page, 'Confirm & explain').click()
  await button(page, 'Add to My Cabinet').click()
  await page.locator('.shelf').getByRole('button', { name: /Biogesic/ }).click()
  await button(page, 'Inventory & expiration').click()
  await page.getByLabel('Track supply').check()
  await page.getByLabel('Counting unit').fill('pieces')
  await page.getByLabel('Amount on hand').fill('2')
  await page.getByLabel('Amount used per record').fill('1')
  await page.getByLabel('Low supply threshold').fill('1')
  await button(page, 'Save inventory').click()
  await button(page, 'Add schedule').click()
  await page.getByLabel('Existing instructions').fill('Example instructions for testing')
  await page.getByLabel('Time 1').fill('00:00')
  await fit(page)
  await button(page, 'Review schedule').click()
  await expect(page.getByText('Check your schedule')).toBeVisible()
  await button(page, 'Confirm schedule').click()
  await button(page, 'Today').click()
  await page.locator('article').getByRole('button', { name: 'Taken' }).click()
  await expect(page.getByText(/Running low/)).toBeVisible()
  await shot(page, info, 'recorded')
  await page.reload()
  await expect(page.getByText('1 of 1 taken')).toBeVisible()
  await button(page, 'Correct').click()
  await button(page, 'Skipped').click()
  await expect(page.getByText(/Running low/)).toHaveCount(0)
  await button(page, 'Insights').click()
  await button(page, 'Correct').click()
  await button(page, 'Missed').click()
  await expect(page.locator('article .result')).toHaveText('Missed')
  await button(page, 'Profiles').click()
  await page.getByRole('button', { name: /Me 0 medicines/ }).click()
  await expect(page.getByText('Start with a medicine')).toBeVisible()
  await button(page, 'Insights').click()
  await expect(page.getByText('Example instructions for testing')).toHaveCount(0)
  await button(page, 'Profiles').click()
  await page.getByRole('button', { name: /Mum 1 medicine/ }).click()
  await expect(page.locator('article .result')).toHaveText('Missed')
  await button(page, 'Next day').click()
  await expect(page.locator('article')).toContainText('Up next')
  await expect(button(page, 'Taken')).toHaveCount(0)
  await page.setViewportSize({ width: 320, height: 844 })
  await fit(page)
})

test('open-app reminder, expiration, export and stopping a schedule', async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.clock.setFixedTime(new Date('2026-12-21T09:30:00'))
  await page.goto('/')
  await page.evaluate(() => {
    const item = {
      id: 'stock', product_name: 'Test entry', dosage_form: null, ingredients: [], checked: false,
      sample: false, flags: [], saved_at: new Date().toISOString(), supply: { expiry: '2026-12-30' },
      plan: { start: '2026-12-21', end: '', instructions: 'Example record', times: ['09:30'], days: [1], remind: true },
    }
    localStorage.setItem('pillknows.care.v2', JSON.stringify({
      revision: 1, active: 'self', large: false, notifications: false,
      profiles: [{ id: 'self', name: 'Me', history: [], items: [item] }],
    }))
  })
  await page.reload()
  await expect(page.getByText('Scheduled now')).toBeVisible()
  await button(page, 'Dismiss').click()
  await expect(page.getByText(/Expires soon/)).toBeVisible()
  await fit(page)
  await shot(page, info, 'desktop')
  await button(page, 'Taken').click()
  await button(page, 'Insights').click()
  await expect(page.getByText(/100% of recorded/)).toBeVisible()
  await page.getByText('Export this profile').click()
  const download = page.waitForEvent('download')
  await button(page, 'Download text summary').click()
  const file = await download
  expect(file.suggestedFilename()).toBe('PillKnows-2026-12-21.txt')
  const text = (await import('node:fs/promises')).readFile
  expect(await text(await file.path(), 'utf8')).toContain('Test entry · Taken')
  await button(page, 'Today').click()
  await page.locator('article').getByRole('button', { name: 'Test entry' }).click()
  await button(page, 'Manage schedule').click()
  await button(page, 'Stop schedule').click()
  await button(page, 'Confirm stop').click()
  await button(page, 'Today').click()
  await expect(page.locator('article .result')).toHaveText('Taken')
  await expect(page.getByText('Scheduled now')).toHaveCount(0)
  await button(page, 'Next day').click()
  await expect(page.locator('article')).toHaveCount(0)
})

test('legacy cabinet survives migration and a confirmed label edit', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('pilltwin.cabinet.v1', JSON.stringify([{
    id: 'old', product_name: 'Old entry', dosage_form: null, ingredients: [], checked: false,
    sample: false, flags: [], saved_at: new Date().toISOString(),
  }])))
  await page.reload()
  await button(page, 'Cabinet').click()
  await page.getByRole('button', { name: /Old entry/ }).click()
  await button(page, 'Edit label').click()
  await page.getByLabel('Name on the package').fill('Corrected entry')
  await button(page, 'Confirm label changes').click()
  await expect(page.getByRole('heading', { name: 'Corrected entry' })).toBeVisible()
  await page.reload()
  await button(page, 'Cabinet').click()
  await expect(page.locator('.shelf')).toContainText('Corrected entry')
  await expect(page.locator('.shelf')).not.toContainText('Old entry')
})

test('catalog search separates strengths and links the source', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto('/')
  await button(page, 'Scan').click()
  await button(page, 'Insights').click()
  await button(page, 'Explore').click()
  await button(page, 'Browse all medicine labels').click()
  const labels = page.getByRole('article')
  expect(await labels.count()).toBeGreaterThanOrEqual(80)
  await fit(page)
  const search = page.getByRole('searchbox')
  await search.fill('Biogesic')
  await expect(labels).toHaveCount(4)
  await expect(labels.filter({ hasText: '120 mg/5 mL' })).toHaveCount(1)
  await expect(labels.filter({ hasText: '250 mg/5 mL' })).toHaveCount(1)
  await search.fill('meclizine hydrochloride')
  await expect(labels).toHaveCount(2)
  await expect(labels.filter({ hasText: '12.5 mg' }).getByRole('link')).toHaveAttribute('href', /DR-XY19867$/)
  await search.fill('nonexistent')
  await expect(page.getByText(/No match in this catalog/)).toBeVisible()
})

test('public matching needs a full formulation and supports shared catalog ingredients', async ({ page }) => {
  test.skip(!publicDemo)
  await page.goto('/')
  await button(page, 'Scan').click()
  for (const value of ['12.5', '25']) {
    await button(page, 'Enter manually').click()
    await page.getByLabel('Name on the package').fill('Bonamine')
    await page.getByLabel('Form', { exact: true }).fill('Chewable tablet')
    await page.getByLabel('Active ingredient').fill('Meclizine Hydrochloride')
    await page.getByLabel('Unit', { exact: true }).fill('mg')
    const strength = page.getByLabel('Strength', { exact: true })
    await strength.fill('125')
    await expect(page.getByText('Different from the reference label')).toBeVisible()
    await expect(page.getByText('Compare with the published formulation')).toHaveCount(0)
    await strength.fill(value)
    await expect(page.getByText('Compare with the published formulation')).toHaveAttribute(
      'href', value === '12.5' ? /DR-XY19867$/ : /DR-XY22028$/,
    )
    await button(page, 'Confirm & explain').click()
    await expect(page.getByRole('link', { name: /Philippine FDA/ })).toBeVisible()
    await button(page, 'Add to My Cabinet').click()
    if (value === '12.5') await button(page, 'Scan').click()
  }
  await expect(page.getByRole('heading', { name: 'Shared ingredients' })).toBeVisible()
})
async function fit(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}
async function shot(page, testInfo, label) {
  await page.evaluate(() => document.fonts.ready)
  if (process.env.CAPTURE)
    await page.screenshot({
      path: testInfo.outputPath(label + '.png'),
      animations: 'disabled',
      fullPage: true,
    })
}
for (const width of [320, 390, 1280]) {
  test('cabinet and ingredient flow ' + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/')
    await button(page, 'Scan').click()
    await expect(page.locator('input[type=file]:visible')).toHaveCount(0)
    await fit(page)
    await shot(page, info, 'scan')
    for (const name of ['Biogesic', 'Tempra Forte']) {
      await page.getByRole('button', { name: new RegExp(name) }).click()
      await expect(page.getByLabel('Active ingredient')).toHaveValue('Paracetamol')
      await fit(page)
      await button(page, 'Confirm & explain').click()
      await expect(page.getByText('Automatic checks didn’t run')).toHaveCount(0)
      await expect(page.getByText('Missing detail')).toHaveCount(0)
      await expect(page.getByText(/Relieves mild/)).toBeVisible()
      await fit(page)
      await shot(page, info, 'explanation')
      await button(page, 'Add to My Cabinet').click()
      if (name === 'Biogesic') await button(page, 'Scan').click()
    }
    await expect(page.getByRole('heading', { name: 'Shared ingredients' })).toBeVisible()
    await shot(page, info, 'cabinet')
    await fit(page)
    await button(page, 'Paracetamol').click()
    await expect(page.getByText('Acetaminophen', { exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: /US FDA · Paracetamol and acetaminophen/ }))
      .toHaveAttribute('href', /fda\.gov\/.*\/acetaminophen$/)
    await page.reload()
    await button(page, 'Cabinet').click()
    await button(page, 'List view').click()
    await page.locator('.row').first().click()
    await button(page, 'Remove medicine').click()
    await button(page, 'Remove from cabinet').click()
    await expect(page.getByText('Shared ingredients')).toHaveCount(0)
    await button(page, 'Profiles').click()
    await button(page, 'Settings').click()
    await page.getByLabel('Larger text').check()
    await button(page, 'Insights').click()
    await button(page, 'Explore').click()
    await page.getByRole('searchbox').fill('acetaminophen')
    await expect(page.locator('.row')).toHaveCount(1)
    await fit(page)
  })
}
test('evidence compares complete and incomplete labels without saving examples', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto('/')
  await button(page, 'Scan').click()
  await button(page, 'Insights').click()
  await button(page, 'Evidence').click()
  await page.locator('summary').filter({ hasText: 'Biogesic' }).click()
  const table = page.getByRole('table', { name: 'Biogesic catalog checks' })
  await expect(table.getByRole('row').nth(1)).toContainText('Exact match')
  await expect(table.getByRole('row').nth(2)).toContainText('Missing strength')
  await expect(table.getByRole('row').nth(2)).toContainText('No exact match')
  await expect(page.getByRole('link', { name: /Biogesic label/ })).toHaveAttribute('href', /unilab\.com\.ph\/products\/biogesic/)
  await fit(page)
  await shot(page, info, 'evidence')
  await button(page, 'Explore the example map').click()
  await expect(button(page, 'Paracetamol')).toContainText('4 labels')
  await button(page, 'Center Phenylephrine HCl').click()
  await expect(button(page, 'Phenylephrine HCl')).toContainText('2 labels')
  await fit(page)
  await page.getByRole('button', { name: /Bioflu/ }).click()
  await expect(page.getByRole('heading', { name: 'Bioflu' })).toBeVisible()
  await button(page, 'Cabinet').click()
  await expect(button(page, 'Add your first medicine')).toBeVisible()
})

test('unclear example flags the missing number until the user fills it in', async ({ page }) => {
  await page.goto('/')
  await button(page, 'Scan').click()
  await page.getByRole('button', { name: /Review an unclear label/ }).click()
  const strength = page.getByLabel('Strength', { exact: true })
  await expect(strength).toHaveValue('')
  await expect(strength).toHaveAccessibleDescription(/Missing strength/)
  await expect(page.getByText('Not an exact product match')).toBeVisible()
  await strength.fill('500')
  await expect(page.getByText('Exact catalog match')).toBeVisible()
  await expect(strength).not.toHaveAttribute('aria-describedby')
  await page.getByLabel('Unit', { exact: true }).clear()
  await expect(page.getByText('Missing unit')).toBeVisible()
  await expect(page.getByText('Exact catalog match')).toHaveCount(0)
})

test('manual entry and missing information', async ({ page }) => {
  await page.goto('/')
  await button(page, 'Scan').click()
  await button(page, 'Enter manually').click()
  await page.getByLabel('Name on the package').fill('Test label')
  await page.getByLabel('Form', { exact: true }).fill('Tablet')
  await button(page, 'Add another ingredient').click()
  await page.getByLabel('Active ingredient').nth(1).fill('Paracetamol')
  await expect(page.locator('fieldset').first().getByText('Missing detail')).toBeVisible()
  await expect(page.locator('fieldset').nth(1).getByText('Missing detail')).toHaveCount(0)
  await button(page, 'Remove ingredient 1').click()
  await button(page, 'Confirm & explain').click()
  await expect(page.getByText('Missing strength')).toBeVisible()
  await button(page, 'Scan').click()
  await button(page, 'Cabinet').click()
  await expect(page.getByText('Add your first medicine')).toBeVisible()
})
test('camera and failed scan can recover without storing photos', async ({ page }) => {
  test.skip(publicDemo)
  await page.route('**/api/scan', (route) =>
    route.fulfill({ status: 503, json: { detail: 'Photo reading is not set up.' } }),
  )
  await page.goto('/')
  await button(page, 'Scan').click()
  await button(page, 'Scan medicine').click()
  await button(page, 'Capture label').click({ timeout: 26000 })
  await expect(page.getByText('Photo not read')).toBeVisible()
  await expect(page.getByText('Recently scanned')).toHaveCount(0)
  await button(page, 'Enter manually').click()
  await expect(page.getByLabel('Active ingredient')).toHaveValue('')
})

test((publicDemo ? 'Browser' : 'Windows') + ' OCR review and cabinet persistence', async ({ page, request }) => {
  if (!publicDemo) {
    const { provider } = await (await request.get('/api/reader')).json()
    test.skip(provider !== 'windows', 'Uses the installed Windows reader only')
  }
  test.setTimeout(90000)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await button(page, 'Scan').click()
  const upload = page.locator('input[type=file]:not([capture])').first()
  const textImage = async (lines) => {
    const data = await page.evaluate((lines) => {
      const canvas = document.createElement('canvas')
      canvas.width = 1000
      canvas.height = 450
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, 1000, 450)
      ctx.fillStyle = 'black'
      ctx.font = 'bold 64px Arial'
      lines.forEach((line, i) => ctx.fillText(line, 35, 80 + i * 90))
      return canvas.toDataURL().split(',')[1]
    }, lines)
    return { name: 'label.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') }
  }
  await upload.setInputFiles(await textImage(['Shopping list']))
  await button(page, 'Review photo and enter details').click({ timeout: 40000 })
  await expect(page.getByLabel('Active ingredient')).toHaveValue('')
  await page.locator('.transcript summary').click()
  await expect(page.getByRole('region', { name: 'Photo transcript' })).toContainText('Shopping')
  await button(page, 'Try a different photo').click()
  const lookups = []
  page.on('request', req => {
    if (req.url().endsWith('/api/resolve')) lookups.push(req.postData())
  })
  const real = !publicDemo && process.env.TEST_LABEL
  await upload.setInputFiles(real || await textImage(['Biogesic', 'Paracetamol', '500 mg', 'Tablet']))
  const name = real ? 'TopCare health' : 'Biogesic'
  await expect(page.getByLabel('Name on the package')).toHaveValue(name, { timeout: 30000 })
  await expect(page.getByLabel('Active ingredient')).toHaveValue(real ? 'Ibuprofen' : 'Paracetamol')
  await expect(page.getByLabel('Strength', { exact: true })).toHaveValue(real ? '200' : '500')
  await expect(page.getByLabel('Unit', { exact: true })).toHaveValue('mg')
  await page.locator('.transcript summary').click()
  await fit(page)
  await button(page, 'Confirm & explain').click()
  if (!publicDemo) expect(lookups.length).toBeGreaterThan(0)
  expect(lookups.join('')).not.toContain('review_lines')
  const cabinet = () => page.evaluate(() => localStorage.getItem('pillknows.care.v2'))
  expect(await cabinet()).toBeNull()
  await button(page, 'Add to My Cabinet').click()
  await page.reload()
  await button(page, 'Cabinet').click()
  await expect(page.locator('.shelf')).toContainText(name)
  expect(await cabinet()).not.toMatch(/review_lines|data:image|blob:/)
})
