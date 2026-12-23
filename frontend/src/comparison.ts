import { compare } from './catalog'
import { clean, exampleLabel, examples, identity, ingredientGroups } from './knowledge'
import type { CabinetItem, Flag } from './types'

export const exampleItems: CabinetItem[] = examples.map(({ name }) => {
  const label = exampleLabel(name)
  const checks = compare(label)
  return {
    ...label, id: 'example-' + name, origin: 'example', sample: false,
    flags: checks.flags, resolutions: checks.ingredients, checked: true, saved_at: '',
  }
})

export const samplePair = exampleItems.filter(m => m.product_name === 'Biogesic' || m.product_name === 'Bioflu')

export function pendingLines(flags: Flag[]) {
  const indices = new Set<number>()
  for (const flag of flags) {
    const index = /^ingredients\.(\d+)\./.exec(flag.field)?.[1]
    if (index && flag.code !== 'CATALOG_GAP') indices.add(Number(index))
  }
  return indices
}

export function pendingMessage(count: number) {
  return count === 1 ? 'One ingredient still needs confirmation' : count + ' ingredients still need confirmation'
}

// Recheck older records too. A known name can still overlap when the strength is missing.
export function inspectLabel(item: CabinetItem) {
  const flags = [...item.flags, ...compare(item).flags]
  const pending = pendingLines(flags)
  const seen = new Set<string>()
  const lines = item.ingredients.map((ingredient, index) => {
    const key = clean(identity(item, index))
    if (!key || seen.has(key)) pending.add(index)
    seen.add(key)
    return { ingredient, key, index }
  })
  const gap = flags.find(f => f.field === 'ingredients' ||
    (!f.field.startsWith('ingredients.') && f.code !== 'CATALOG_GAP'))
  const reason = !item.checked ? 'Automatic checks were unavailable. Review this label again.'
    : !lines.length ? 'No active ingredients were recorded.' : gap?.reason
  return { item, lines, pending, reason }
}

export function comparePair(first: CabinetItem, second: CabinetItem) {
  const labels = [first, second].map(inspectLabel)
  const shared = ingredientGroups([first, second]).filter(group => group.items.length === 2)
  const pending = labels.reduce((count, label) => count + label.pending.size, 0)
  const incomplete = pending > 0 || labels.some(label => label.reason)
  return { labels, shared, pending, incomplete }
}
