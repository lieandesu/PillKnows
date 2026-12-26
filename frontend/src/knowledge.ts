import seed from '../../data/seed.json'
import type { CabinetItem, Ingredient, Medicine } from './types'

export const genericSource = 'https://www.fda.gov/drugs/generic-drugs/generic-drug-facts'
export const aliasSource =
  'https://www.fda.gov/drugs/safe-use-over-counter-pain-relievers-and-fever-reducers/acetaminophen'

export interface Guide {
  name: string
  alias?: string
  uses: string
  mechanism: string
  publisher: string
  url: string
}
export const guides: Guide[] = [
  {
    name: 'Paracetamol',
    alias: 'Acetaminophen',
    uses: 'Relieves mild to moderate pain and reduces fever.',
    mechanism: 'It changes how your body feels pain and helps your body cool down during a fever.',
    publisher: 'MedlinePlus',
    url: 'https://medlineplus.gov/druginfo/meds/a681004.html',
  },
  {
    name: 'Ibuprofen',
    uses: 'Helps relieve pain, reduce swelling and lower fever.',
    mechanism: 'It slows the production of substances in your body that cause pain, swelling and fever.',
    publisher: 'MedlinePlus',
    url: 'https://medlineplus.gov/druginfo/meds/a682159.html',
  },
  {
    name: 'Loratadine',
    uses: 'Helps relieve sneezing, a runny nose and itchy eyes caused by allergies.',
    mechanism: 'It blocks the action of histamine, a substance involved in allergy symptoms.',
    publisher: 'MedlinePlus',
    url: 'https://medlineplus.gov/druginfo/meds/a697038.html',
  },
  {
    name: 'Chlorphenamine maleate',
    uses: 'An antihistamine used for allergy symptoms such as sneezing and watery eyes.',
    mechanism: 'Chlorphenamine reduces allergy symptoms by blocking the effects of histamine.',
    publisher: 'NHS',
    url: 'https://www.nhs.uk/medicines/chlorphenamine-including-piriton/common-questions-about-chlorphenamine/',
  },
  {
    name: 'Phenylephrine HCl',
    uses: 'Some oral cold products list this as a decongestant.',
    mechanism: 'The US FDA’s review found that the evidence does not support its effectiveness for nasal congestion when taken by mouth.',
    publisher: 'US FDA',
    url: 'https://www.fda.gov/news-events/press-announcements/fda-proposes-ending-use-oral-phenylephrine-otc-monograph-nasal-decongestant-active-ingredient-after',
  },
  {
    name: 'Cetirizine',
    uses: 'Helps ease allergy symptoms such as sneezing and itchy eyes.',
    mechanism:
      'It blocks the effects of histamine, a substance your body releases during an allergic reaction.',
    publisher: 'NHS',
    url: 'https://www.nhs.uk/medicines/cetirizine/common-questions-about-cetirizine/',
  },
]

export const examples = ['Biogesic', 'Tempra Forte', 'Bioflu', 'Neozep Forte'].map(name =>
  seed.products.find(p => p.name === name && p.dosage_form === 'tablet' && p.status === 'VERIFIED')!,
)
export function exampleLabel(name: string): Medicine {
  return catalogLabel(examples.find(p => p.name === name)!)
}

export function catalogLabel(product: typeof seed.products[number]): Medicine {
  return {
    product_name: product.name, dosage_form: product.dosage_form[0].toUpperCase() + product.dosage_form.slice(1),
    ingredients: product.ingredients.map(i => ({
      ...i, name: i.name[0].toUpperCase() + i.name.slice(1).replace(/hcl$/, 'HCl'), raw_text: null,
    })),
  }
}

export const clean = (s?: string | null) => s?.trim().toLowerCase().replace(/\s+/g, ' ') || ''
export const findGuide = (name: string) =>
  guides.find((g) => clean(g.name) === clean(name) || (!!g.alias && clean(g.alias) === clean(name)))
export const nameOf = (m: Medicine) =>
  m.product_name || m.ingredients.find((i) => i.name)?.name || 'Name not recorded'
export const amount = (i: Ingredient) => [i.strength_value, i.unit].filter((x) => x !== null).join(' ')
export const summary = (m: Medicine) =>
  m.ingredients
    .map((i) => [i.name, amount(i)].filter(Boolean).join(' '))
    .filter(Boolean)
    .join(' + ') ||
  m.dosage_form ||
  'Incomplete label'

// Only attach educational content to an exact name. A spelling suggestion is never an identity.
export function identity(m: CabinetItem, index: number) {
  const text = m.ingredients[index]?.name?.trim()
  if (!text || m.sample) return null
  const match = m.resolutions?.[index]
  if (match?.method === 'fuzzy' || m.flags.some((f) => f.field === 'ingredients.' + index + '.name' && f.code !== 'CATALOG_GAP'))
    return null
  const guide = findGuide(text)
  if (guide) return guide.name
  if (match?.status !== 'resolved' || !match.ingredient) return null
  if (match.method === 'alias' ||
    ((match.method === 'catalog' || match.method === 'rxnorm') && clean(match.ingredient) === clean(text)))
    return match.ingredient
  return null
}
export function ingredientGroups(items: CabinetItem[]) {
  const groups = new Map<string, { name: string; items: CabinetItem[] }>()
  for (const m of items)
    m.ingredients.forEach((_, index) => {
      const name = identity(m, index)
      if (!name) return
      const key = clean(name)
      const group = groups.get(key) ?? { name, items: [] }
      if (!group.items.includes(m)) group.items.push(m)
      groups.set(key, group)
    })
  return Array.from(groups.values())
}
export const terms = {
  'Brand name':
    'The name a company sells a medicine under. Different brands can contain the same ingredient.',
  'Generic name':
    'The common name of the active ingredient. It can appear under a larger brand name on a package.',
  'Active ingredient':
    'The part of a medicine that produces its intended effect. Some medicines have more than one.',
  Strength:
    'How much active ingredient is in a stated amount of medicine. For example, mg means milligrams. Strength alone does not tell you how much to take.',
  Form: 'What the medicine comes as, such as a tablet, capsule or liquid.',
}
