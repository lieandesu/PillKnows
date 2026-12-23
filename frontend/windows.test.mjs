// Run via windows/Test.ps1. The helper runs with an isolated store and silent alarm window.
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { readFile, stat } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'
import { join } from 'node:path'

const dir = process.argv[2]
const origin = 'http://127.0.0.1:18788'
const endpoint = origin + '/windows/alarms'
const saved = async () => JSON.parse(await readFile(join(dir, 'alarms.json'), 'utf8'))
const browser = await chromium.launch()
let deadline
try {
  const page = await browser.newPage()
  const button = name => page.getByRole('button', { name, exact: true })
  const commit = async name => {
    const response = page.waitForResponse(r => r.url() === endpoint)
    await button(name).click()
    assert.equal((await response).status(), 204)
  }
  const cross = await fetch(endpoint, { method: 'POST', headers: {
    'Content-Type': 'application/json', Origin: 'https://example.org',
  }, body: '{}' })
  assert.equal(cross.status, 403)
  await page.goto(origin)
  await page.getByText(/Windows edition/).waitFor()
  await button('Scan').click()
  await page.getByRole('button', { name: /Biogesic/ }).click()
  await button('Confirm & explain').click()
  await commit('Add to My Cabinet')
  await page.locator('.shelf').getByRole('button', { name: /Biogesic/ }).click()
  async function add(time) {
    await button('Add schedule').click()
    await page.getByLabel('Existing instructions').fill('Private test instructions')
    await page.getByLabel('Time 1').fill(time)
    await page.getByLabel('Remind me').check()
    await button('Review schedule').click()
    await commit('Confirm schedule')
    const record = await saved()
    assert.equal(record.Alarms.length, 1)
    assert.deepEqual(record.Alarms[0].Times, [time + ':00'])
    assert.doesNotMatch(JSON.stringify(record), /Biogesic|Private test instructions|Paracetamol/i)
  }
  await add(new Date(Date.now() + 3600000).toTimeString().slice(0, 5))
  await button('Manage schedule').click()
  await button('Stop schedule').click()
  await commit('Confirm stop')
  assert.equal((await saved()).Alarms.length, 0)
  console.log('Schedule cancellation, privacy and origin checks passed')
  deadline = new Date(Date.now() + 85000)
  deadline.setSeconds(0, 0)
  await add(deadline.toTimeString().slice(0, 5))
} finally {
  await browser.close()
}
const closed = Date.now()
assert.ok(closed < +deadline, 'Browser must close before the scheduled minute')
console.log('Chromium closed. Waiting for native alarm at', deadline.toTimeString())
const file = join(dir, 'rang.txt')
while (Date.now() < +deadline + 20000) {
  if (await stat(file).catch(() => null)) break
  await wait(500)
}
assert.ok((await stat(file)).mtimeMs >= +deadline)
assert.match(await readFile(file, 'utf8'), /Scheduled time/)
console.log('Windows alarm appeared after Chromium exited')
