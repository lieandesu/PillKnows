import assert from 'node:assert/strict'
import { runnerImport } from 'vite'
const { module: { localDate, scheduled, timeline, record, newProfile, remaining, alerts } } =
  await runnerImport('./src/care.ts')
const now = new Date(2026, 11, 21, 9, 0)
const date = localDate(now)
assert.equal(date, '2026-12-21')
assert.equal(localDate(new Date(2027, 0, 1), -1), '2026-12-31')
const plan = { start: date, end: '2026-12-28', days: [1, 3], instructions: 'Test record', times: ['08:00', '12:00'] }
assert.equal(scheduled(plan, '2026-12-14'), false)
assert.equal(scheduled(plan, date), true)
assert.equal(scheduled(plan, '2026-12-22'), false)
assert.equal(scheduled(plan, '2026-12-23'), true)
assert.equal(scheduled(plan, '2026-12-28'), true)
assert.equal(scheduled(plan, '2026-12-30'), false)
const stock = { count: 2, unit: 'pieces', perUse: 0.5, low: 1.5, since: date, batch: 'first' }
const item = { id: 'a', product_name: 'Test', plan, supply: { stock, expiry: '2027-01-01' } }
const profile = { ...newProfile('Me'), items: [item] }
const [first, later] = timeline(profile, date)
assert.equal(timeline(newProfile('Other'), date).length, 0)
assert.equal(record(profile, later, 'Taken', now), profile)
const taken = record(profile, first, 'Taken', now)
assert.equal(record(taken, first, 'Taken', now), taken)
assert.equal(remaining(item, taken), 1.5)
assert.equal(alerts(item, taken, now).length, 2)
const corrected = record(taken, first, 'Missed', now)
assert.equal(remaining(item, corrected), 2)
assert.equal(corrected.history.length, 1)
assert.equal(record(corrected, first, null, now).history.length, 0)
assert.equal(remaining({ ...item, supply: { stock: { ...stock, batch: 'next' } } }, taken), 2)
assert.equal(timeline({ ...taken, items: [] }, date)[0].log.status, 'Taken')
assert.equal(timeline({ ...taken, items: [] }, date).length, 1)
assert.equal(timeline(taken, '2026-12-23')[0].log, undefined)
assert.equal(remaining(item, record(profile, first, 'Skipped', now)), 2)
console.log('Schedule, profile, correction and inventory checks passed')
