import { validProfile } from './cabinet'
import { localDate, record, timeline, type Entry, type Profile } from './care'
import { compare, products } from './catalog'
import { catalogLabel } from './knowledge'

export const demoId = 'demo'
const key = 'pillknows.demo.v1'

export function createDemo(now: Date): Profile {
  const start = localDate(now, -7)
  function medicine(name: string, form = 'tablet'): Entry {
    const product = products.find(p => p.name === name && p.dosage_form === form)!
    const label = catalogLabel(product)
    const checks = compare(label)
    return {
      ...label, id: 'demo-' + name, origin: 'example', sample: false,
      flags: checks.flags, resolutions: checks.ingredients, checked: true,
      saved_at: new Date(start + 'T00:00').toISOString(),
    }
  }
  const morning = medicine('Allerta')
  const evening = medicine('Solmux', 'capsule')
  const practice = (time: string) => ({
    instructions: 'Practice recording a scheduled time.', times: [time],
    days: [0, 1, 2, 3, 4, 5, 6], start, end: '', remind: false,
  })
  morning.plan = practice('08:00')
  evening.plan = practice('18:00')
  morning.supply = { expiry: '', stock: {
    count: 8, unit: 'tablets', perUse: 1, low: 3, since: start, batch: 'demo-stock',
  } }
  evening.supply = { expiry: localDate(now, 12) }
  let profile: Profile = {
    id: demoId, name: 'Demo', history: [],
    items: [medicine('Biogesic'), medicine('Bioflu'), morning, evening, medicine('Medicol Advance 400', 'softgel capsule')],
  }
  // Use the normal recording logic so corrections also update estimated stock.
  for (let day = -7; day < 0; day++) {
    const date = localDate(now, day)
    for (const slot of timeline(profile, date)) {
      const status = day === -4 && slot.medicineId === morning.id ? 'Skipped'
        : day === -2 && slot.medicineId === evening.id ? 'Missed' : 'Taken'
      profile = record(profile, slot, status, new Date(date + 'T' + slot.time))
    }
  }
  return profile
}

// Keep demo edits across reloads without adding a profile to personal care or alarm sync.
export function loadDemo(): Profile | null {
  try {
    const profile = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    return profile?.id === demoId && validProfile(profile) ? profile : null
  } catch {
    return null
  }
}

export function storeDemo(profile: Profile | null) {
  try {
    if (profile) sessionStorage.setItem(key, JSON.stringify(profile))
    else sessionStorage.removeItem(key)
  } catch {
    // The demo still works in memory when storage is disabled.
  }
}
