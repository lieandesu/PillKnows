import { newProfile, type Care, type Entry, type Profile } from './care'
import type { CabinetItem } from './types'

const CARE_KEY = 'pillknows.care.v2'
const KEY = 'pilltwin.cabinet.v1'

const textOrNull = (value: unknown) => value === null || typeof value === 'string'

function isItem(value: unknown): value is CabinetItem {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<CabinetItem>
  return (
    typeof item.id === 'string' &&
    typeof item.saved_at === 'string' &&
    textOrNull(item.product_name) &&
    textOrNull(item.dosage_form) &&
    Array.isArray(item.ingredients) &&
    item.ingredients.every(
      (i) =>
        i &&
        textOrNull(i.name) &&
        textOrNull(i.unit) &&
        textOrNull(i.raw_text) &&
        (i.strength_value === null || Number.isFinite(i.strength_value)),
    ) &&
    Array.isArray(item.flags) &&
    item.flags.every(
      (f) =>
        f && typeof f.field === 'string' && typeof f.reason === 'string' && typeof f.code === 'string',
    ) &&
    (item.resolutions === undefined ||
      (Array.isArray(item.resolutions) &&
        item.resolutions.every((r) => r === null || (r && textOrNull(r.ingredient)))))
  )
}

function validEntry(item: Entry) {
  if (!isItem(item)) return false
  const { plan, supply } = item
  if (plan && !(typeof plan.instructions === 'string' && Array.isArray(plan.days)
    && plan.days.every(day => Number.isInteger(day) && day >= 0 && day <= 6)
    && Array.isArray(plan.times) && plan.times.every(time => /^([01]\d|2[0-3]):[0-5]\d$/.test(time))
    && typeof plan.start === 'string' && typeof plan.end === 'string')) return false
  const stock = supply?.stock
  return (!supply || typeof supply.expiry === 'string') && (!stock || (typeof stock.unit === 'string'
    && Number.isFinite(stock.count) && Number.isFinite(stock.perUse) && Number.isFinite(stock.low)
    && typeof stock.batch === 'string' && typeof stock.since === 'string'))
}

export function validProfile(p: Profile) {
  return typeof p.id === 'string' && typeof p.name === 'string'
    && Array.isArray(p.items) && p.items.every(validEntry)
    && Array.isArray(p.history) && p.history.every(h => typeof h.name === 'string'
      && typeof h.time === 'string' && typeof h.date === 'string' && typeof h.medicineId === 'string'
      && typeof h.instructions === 'string' && typeof h.recorded === 'string'
      && ['Taken', 'Skipped', 'Missed'].includes(h.status))
}

export function initialCare(): Care {
  const me = { ...newProfile('Me'), id: 'self' }
  return { active: me.id, profiles: [me], revision: 0, large: false, notifications: false }
}

export function loadCare(): Care {
  const stored = localStorage.getItem(CARE_KEY)
  if (stored !== null) {
    const data: Care = JSON.parse(stored)
    if (Number.isInteger(data.revision) && data.profiles.every(validProfile)
      && data.profiles.some(p => p.id === data.active)) return data
    throw new Error('Invalid care data')
  }
  const data = initialCare()
  const old = localStorage.getItem(KEY)
  if (old !== null) {
    const items = JSON.parse(old)
    if (!Array.isArray(items) || !items.every(isItem)) throw new Error('Invalid cabinet')
    data.profiles[0].items = items
  }
  return data
}

export function writeCare(next: Care) {
  if (loadCare().revision !== next.revision) throw new Error('Another tab changed the cabinet. Reload before editing.')
  const saved = { ...next, revision: next.revision + 1 }
  localStorage.setItem(CARE_KEY, JSON.stringify(saved))
  if (next.revision === 0) localStorage.removeItem(KEY)
  return saved
}
