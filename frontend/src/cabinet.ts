import type { CabinetItem } from './types'

const KEY = 'pilltwin.cabinet.v1'

/** Throws if the saved data is damaged, so we never silently replace it. */
export function loadCabinet(): CabinetItem[] {
  const saved = localStorage.getItem(KEY)
  if (saved === null) return []
  const items: unknown = JSON.parse(saved)
  if (!Array.isArray(items)) throw new Error('Saved cabinet is not a list')
  return items as CabinetItem[]
}

export function addToCabinet(item: CabinetItem): void {
  localStorage.setItem(KEY, JSON.stringify([item, ...loadCabinet()]))
}

export function removeFromCabinet(id: string): void {
  localStorage.setItem(KEY, JSON.stringify(loadCabinet().filter((item) => item.id !== id)))
}
