import seed from '../../data/seed.json'
import { clean, guides } from './knowledge'
import type { Checks, Flag, Medicine, Resolution } from './types'

// A conservative offline subset of the server checks. Never complete a label from a brand.
export const products = seed.products.filter(p => p.status === 'VERIFIED' && p.source)
export const names = new Set([
  ...products.flatMap(p => p.ingredients.map(i => clean(i.name))),
  ...guides.flatMap(g => [clean(g.name), clean(g.alias)]).filter(Boolean),
])
const unit = (s: string | null) => clean(s).replaceAll(' ', '').replace(/[µμ]g/g, 'mcg')
const units = new Set(['mg', 'mcg', 'g', 'ml', 'iu', 'unit', 'units', '%', 'mmol',
  'mg/ml', 'mg/5ml', 'mg/10ml', 'mcg/ml', 'mg/g', 'mcg/dose', 'mg/dose', 'iu/ml'])
const form = (s: string | null) => clean(s).replace('film coated', 'film-coated')
  .replace(/(tablet|capsule|caplet|lozenge)s$/, '$1')

function signature(items: Pick<Medicine['ingredients'][number], 'name' | 'strength_value' | 'unit'>[]) {
  return JSON.stringify(items.map(i => JSON.stringify([clean(i.name), i.strength_value, unit(i.unit)])).sort())
}

export function labelSource(label: Medicine) {
  const match = products.find(p => clean(p.name) === clean(label.product_name)
    && form(p.dosage_form) === form(label.dosage_form)
    && signature(p.ingredients) === signature(label.ingredients))
  if (!match) return
  return { name: match.name, url: match.source, publisher: publisher(match.source) }
}

export function publisher(source: string) {
  const host = new URL(source).hostname
  if (host === 'verification.fda.gov.ph') return 'Philippine FDA'
  if (host.endsWith('.unilab.com.ph')) return 'Unilab'
  if (host === 'www.strepsils.com.ph') return 'Strepsils Philippines'
  return host
}

// Compare only against compatible variants. Never combine two strengths or fill gaps.
export function compare(label: Medicine): Checks {
  const flags: Flag[] = []
  const flag = (field: string, code: Flag['code'], reason: string) =>
    flags.push({ field, code, reason })
  const variants = products.filter(p => clean(p.name) === clean(label.product_name))
  const sameForm = variants.filter(p => form(p.dosage_form) === form(label.dosage_form))
  const match = labelSource(label)
  if (!label.product_name) flag('product_name', 'FIELD_UNREADABLE', 'The product name is blank. Copy it from the package.')
  else if (!variants.length) flag('product_name', 'CATALOG_GAP', 'This product name isn’t in the catalog. Check the spelling.')
  else if (!match && label.dosage_form && label.ingredients.length &&
    label.ingredients.every(i => i.name && i.strength_value !== null && i.unit)) {
    flag('product_name', 'SEED_MISMATCH', 'No listed version matches all these details together.')
  }
  if (!label.dosage_form) flag('dosage_form', 'FIELD_UNREADABLE', 'The form is blank. Check for words like tablet or syrup.')
  else if (!sameForm.length) flag('dosage_form', 'CATALOG_GAP', variants.length
    ? 'This form isn’t listed for that product.' : 'No matching product to check this form against.')
  if (!label.ingredients.length) flag('ingredients', 'FIELD_UNREADABLE', 'No active ingredient was recorded.')

  const ingredients = label.ingredients.map((item, index): Resolution | null => {
    const base = 'ingredients.' + index + '.'
    const name = clean(item.name)
    const number = item.strength_value
    const u = unit(item.unit)
    const listed = sameForm.flatMap(p => p.ingredients).filter(i => clean(i.name) === name)
    const known = names.has(name)
    if (!name) flag(base + 'name', 'FIELD_UNREADABLE', 'The ingredient name is blank. Copy only text you can read.')
    else if (!known) flag(base + 'name', 'NAME_UNRESOLVED', 'No exact ingredient name found. Check the spelling on the package.')
    else if (!listed.length) flag(base + 'name', 'CATALOG_GAP', sameForm.length
      ? 'This name is known but isn’t listed for this product and form.'
      : 'Ingredient recognized separately. Its presence in this product is unconfirmed.')
    else if (label.ingredients.slice(0, index).some(i => clean(i.name) === name))
      flag(base + 'name', 'CATALOG_GAP', 'This ingredient appears more than once. Check for a repeated line.')

    const unmatched = 'No matching formulation to check this '
    if (number === null) flag(base + 'strength', 'STRENGTH_MISSING', 'Copy the number only if you can read it.')
    else if (number <= 0) flag(base + 'strength', 'STRENGTH_ODD', 'Check the number against the package.')
    else if (item.raw_text && !item.raw_text.match(/\d+(?:\.\d+)?/g)?.some(n => Number(n) === number))
      flag(base + 'strength', 'STRENGTH_ODD', 'This number differs from the text read from the photo.')
    else if (!listed.some(i => i.strength_value === number))
      flag(base + 'strength', 'CATALOG_GAP', listed.length
        ? 'This number differs from the listed strengths.' : unmatched + 'number against.')

    if (!u) flag(base + 'unit', 'FIELD_UNREADABLE', 'The unit is blank. Include any volume printed after the slash.')
    else if (!units.has(u)) flag(base + 'unit', 'STRENGTH_ODD', 'This unit is unfamiliar. Check the complete printed unit.')
    else if (!listed.some(i => unit(i.unit) === u))
      flag(base + 'unit', 'CATALOG_GAP', listed.length
        ? 'This unit differs from the listed units.' : unmatched + 'unit against.')
    else if (listed.some(i => i.strength_value === number) &&
      !listed.some(i => i.strength_value === number && unit(i.unit) === u))
      flag(base + 'unit', 'CATALOG_GAP', 'The number and unit do not occur together on a listed label.')

    if (!name) return null
    if (!known) return { status: 'unresolved', ingredient: null, method: null, rxcui: null }
    return { status: 'resolved', ingredient: name, method: 'catalog', rxcui: null }
  })
  if (sameForm.length && sameForm.every(p => p.ingredients.length > ingredients.length))
    flag('ingredients', 'CATALOG_GAP', 'Listed versions have more ingredients. Check for another active ingredient on the package.')
  return { flags, ingredients, label_source: match?.url ?? null }
}
