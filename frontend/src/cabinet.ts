import type { CabinetItem } from './types'

// Keep the original storage key so existing PillTwin users retain their cabinet.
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

/** Throws if the saved data is damaged, so we never silently replace it. */
export function loadCabinet(): CabinetItem[] {
  const saved = localStorage.getItem(KEY)
  if (saved === null) return []
  const items: unknown = JSON.parse(saved)
  if (!Array.isArray(items) || !items.every(isItem)) throw new Error('Invalid saved cabinet')
  return items
}

export function addToCabinet(item: CabinetItem): void {
  localStorage.setItem(KEY, JSON.stringify([item, ...loadCabinet()]))
}

export function removeFromCabinet(id: string): void {
  localStorage.setItem(KEY, JSON.stringify(loadCabinet().filter((item) => item.id !== id)))
}
